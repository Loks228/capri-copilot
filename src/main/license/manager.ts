import type { Account, LicenseView, SignOutReason } from '@shared/license'
import type { PromptTemplates } from '../context/templates'
import { registerSecret, unregisterSecret } from '../storage/redact'
import { AcademyError, type AcademyClient, type AppAction, type DeskAction, type Library, type LoginStarted, type SessionAuth } from './academy'
import type { LicenseStore } from './store'
import { freshness, verifyEnvelope, type AcademyKey, type License } from './verifier'

export interface LicenseDeps {
  client: Pick<AcademyClient, 'loginStart' | 'loginPoll' | 'refresh' | 'library' | 'logout' | 'desk' | 'app'>
  store: Pick<LicenseStore, 'load' | 'save' | 'clear'>
  key: AcademyKey
  now(): number
  /** Opens the bot with the login token (shell.openExternal); only a link built by AcademyClient reaches it. */
  openExternal(url: string): void
  changed(view: LicenseView): void
  log(kind: string, data: unknown): void
  timers?: { set(fn: () => void, ms: number): unknown; clear(handle: unknown): void }
}

const POLL_MS = 2000
// The envelope is valid for 7 days; with less than 3 left I renew it in the background.
const RENEW_BEFORE_MS = 3 * 24 * 3600_000
const RETRY_MS = 3600_000
const DAY_MS = 24 * 3600_000

const DEEP_LINK = /^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=copilot_[a-f0-9]{32}$/

interface Pending {
  started: LoginStarted
  via: 'link' | 'push'
  expiresAt: number
}

/**
 * The Capri Academy sign-in: Telegram push approval, then a signed session envelope. Defenses and drills take their prompt
 * templates from here, and get none while nobody is signed in or the envelope is out of date.
 */
export class LicenseManager {
  private session: { license: License; secret: string } | null = null
  /** The 2-hour desktop token for the App API; it stays in the main process. */
  private appToken: { token: string; until: number } | null = null
  private pending: Pending | null = null
  private current: LicenseView = { state: 'signed_out', reason: null }
  private pollTimer: unknown = null
  private renewTimer: unknown = null
  private polling = false
  private readonly timers: NonNullable<LicenseDeps['timers']>

  constructor(private d: LicenseDeps) {
    this.timers = d.timers ?? { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) }
  }

  /** Restores the saved session: its envelope is verified again, never trusted from disk. */
  start(): void {
    const saved = this.d.store.load()
    if (!saved) return
    const verdict = verifyEnvelope(saved.envelope, this.d.key)
    if (!verdict.ok) {
      this.d.log('license_rejected', { reason: verdict.reason, at: 'start' })
      this.d.store.clear()
      this.set({ state: 'signed_out', reason: 'tampered' })
      return
    }
    this.adopt(verdict.license, saved.sessionSecret, false)
  }

  view(): LicenseView {
    if (this.session && this.current.state === 'active' && freshness(this.session.license, this.d.now()) !== 'valid')
      this.adopt(this.session.license, this.session.secret, false)
    return this.current
  }

  /** The prompt texts of a verified, up-to-date envelope. */
  templates(): PromptTemplates | null {
    return this.view().state === 'active' && this.session ? this.session.license.templates : null
  }

  account(): Account | null {
    return this.session ? accountOf(this.session.license) : null
  }

  /** Starts a sign-in. Without an identifier it opens the bot; with one, the bot sends the confirmation card to that account. */
  async beginLogin(identifier: string | null): Promise<LicenseView> {
    this.stopPolling()
    const started = await this.d.client.loginStart(identifier ?? undefined)
    const via = identifier ? 'push' : 'link'
    this.pending = { started, via, expiresAt: this.d.now() + started.expiresIn * 1000 }
    if (via === 'link') this.openLink()
    this.set({ state: 'pending', via, push: started.push, botUsername: started.botUsername, checkCode: started.checkCode, expiresAt: this.pending.expiresAt })
    this.schedulePoll()
    return this.current
  }

  /** Opens the bot again for the sign-in in progress (the student closed the browser tab, or the push did not arrive). */
  openLink(): void {
    const link = this.pending?.started.deepLink
    if (link && DEEP_LINK.test(link)) this.d.openExternal(link)
  }

  cancelLogin(): LicenseView {
    this.stopPolling()
    this.pending = null
    if (this.current.state === 'pending') this.set(this.session ? this.viewOf(this.session.license) : { state: 'signed_out', reason: null })
    return this.current
  }

  /** «Refresh subscription»: a new envelope with the current paid-until date. */
  async refresh(): Promise<LicenseView> {
    const auth = this.auth()
    if (!auth) return this.current
    try {
      const r = await this.d.client.refresh(auth)
      if (r.status === 'not_pro') {
        this.set({ state: 'expired', account: accountOf(this.session!.license), why: 'not_pro' })
        return this.current
      }
      this.accept(r.envelope, auth.sessionSecret, 'refresh')
      return this.current
    } catch (e) {
      if (e instanceof AcademyError && e.code === 'revoked') {
        this.forget('revoked')
        return this.current
      }
      throw e
    }
  }

  /** Ends the session on the server when it can, and forgets it here in any case. */
  async logout(): Promise<LicenseView> {
    this.stopPolling()
    this.pending = null
    const auth = this.auth()
    if (auth) {
      try {
        await this.d.client.logout(auth)
      } catch (e) {
        this.d.log('logout_offline', { code: e instanceof AcademyError ? e.code : 'unknown' })
      }
    }
    this.forget('signed_out')
    return this.current
  }

  /** The student's Capri Academy library; only for an active session. */
  /** A Capri CoPilot desk action with the session of this app; a revoked session signs the student out. */
  async desk(action: DeskAction, extra: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const auth = this.view().state === 'active' ? this.auth() : null
    if (!auth) throw new AcademyError('bad_request', 'not_signed_in')
    let r: Record<string, unknown>
    try {
      r = await this.d.client.desk(auth, action, extra)
    } catch (e) {
      if (e instanceof AcademyError && e.code === 'revoked') this.forget('revoked')
      throw e
    }
    // the plan ended on the server (Free now): the same state as a lapsed subscription
    if (r.status === 'not_pro') this.set({ state: 'expired', account: accountOf(this.session!.license), why: 'not_pro' })
    return r
  }

  /**
   * A Capri Cloud App API action (live defense, the weekly pool) with the desktop token. A token close to its end, or one
   * the server refused (401), is replaced once by a fresh one from the Copilot webhook.
   */
  async app(action: AppAction, extra: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    for (let attempt = 0; ; attempt++) {
      const token = await this.cloudToken(attempt > 0)
      try {
        return await this.d.client.app(token, action, extra)
      } catch (e) {
        if (attempt === 0 && e instanceof AcademyError && e.code === 'revoked') continue
        throw e
      }
    }
  }

  private async cloudToken(fresh: boolean): Promise<string> {
    const now = this.d.now()
    if (!fresh && this.appToken && this.appToken.until - now > 5 * 60_000) return this.appToken.token
    if (this.appToken) unregisterSecret(this.appToken.token)
    this.appToken = null
    const r = await this.desk('app_token')
    const token = typeof r.token === 'string' && /^cdt1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{86}$/.test(r.token) ? r.token : ''
    if (r.status !== 'approved' || !token) throw new AcademyError('bad_response', 'app_token')
    const until = typeof r.expires_at === 'string' ? Date.parse(r.expires_at) : NaN
    this.appToken = { token, until: Number.isFinite(until) ? until : now + 3600_000 }
    registerSecret(token)
    return token
  }

  async library(): Promise<Library> {
    const auth = this.view().state === 'active' ? this.auth() : null
    if (!auth) throw new AcademyError('bad_request', 'not_signed_in')
    let lib: Library | 'not_pro'
    try {
      lib = await this.d.client.library(auth)
    } catch (e) {
      if (e instanceof AcademyError && e.code === 'revoked') this.forget('revoked')
      throw e
    }
    if (lib === 'not_pro') {
      this.set({ state: 'expired', account: accountOf(this.session!.license), why: 'not_pro' })
      throw new AcademyError('bad_request', 'not_pro')
    }
    return lib
  }

  dispose(): void {
    this.stopPolling()
    if (this.renewTimer) this.timers.clear(this.renewTimer)
    this.renewTimer = null
  }

  private auth(): SessionAuth | null {
    return this.session ? { chatId: this.session.license.chatId, sessionSecret: this.session.secret } : null
  }

  private schedulePoll(): void {
    this.pollTimer = this.timers.set(() => void this.poll(), POLL_MS)
  }

  private stopPolling(): void {
    if (this.pollTimer) this.timers.clear(this.pollTimer)
    this.pollTimer = null
  }

  private async poll(): Promise<void> {
    const p = this.pending
    if (!p || this.polling) return
    this.polling = true
    try {
      const r = await this.d.client.loginPoll(p.started.loginToken)
      if (this.pending !== p) return
      if (r.status === 'pending') {
        if (this.d.now() > p.expiresAt) this.endLogin('expired')
        else this.schedulePoll()
        return
      }
      if (r.status === 'approved') {
        this.pending = null
        this.accept(r.envelope, r.sessionSecret, 'login')
        return
      }
      this.endLogin(r.status)
    } catch (e) {
      // A lost connection does not end the sign-in: the student may still approve it in time.
      this.d.log('login_poll_failed', { code: e instanceof AcademyError ? e.code : 'unknown' })
      if (this.pending !== p) return
      if (this.d.now() > p.expiresAt) this.endLogin('expired')
      else this.schedulePoll()
    } finally {
      this.polling = false
    }
  }

  private endLogin(reason: SignOutReason): void {
    this.pending = null
    this.stopPolling()
    this.set({ state: 'signed_out', reason })
  }

  /** A new envelope from the server: kept only when its signature holds. */
  private accept(envelope: unknown, secret: string, at: 'login' | 'refresh'): void {
    const verdict = verifyEnvelope(envelope, this.d.key)
    if (!verdict.ok) {
      this.d.log('license_rejected', { reason: verdict.reason, at })
      if (at === 'login') this.set({ state: 'signed_out', reason: 'tampered' })
      return
    }
    const kept = this.d.store.save({ envelope, sessionSecret: secret, savedAt: this.d.now() })
    this.d.log('license_saved', { at, kept })
    this.adopt(verdict.license, secret, true)
  }

  private adopt(license: License, secret: string, fresh: boolean): void {
    if (this.session && this.session.secret !== secret) unregisterSecret(this.session.secret)
    registerSecret(secret)
    this.session = { license, secret }
    this.set(this.viewOf(license))
    this.planRenewal(fresh)
  }

  private viewOf(license: License): LicenseView {
    const f = freshness(license, this.d.now())
    if (f === 'valid') return { state: 'active', account: accountOf(license), validUntil: license.validUntil }
    return { state: 'expired', account: accountOf(license), why: f === 'lapsed' ? 'not_pro' : 'stale' }
  }

  /** Renews the envelope before its 7 days run out; a failed attempt is tried again in an hour. */
  private planRenewal(fresh: boolean): void {
    if (this.renewTimer) this.timers.clear(this.renewTimer)
    this.renewTimer = null
    if (!this.session) return
    const due = Date.parse(this.session.license.validUntil) - RENEW_BEFORE_MS - this.d.now()
    // Right after a renewal I wait at least an hour, so a short-lived envelope cannot make it ask in a loop.
    const wait = Math.min(Math.max(due, fresh ? RETRY_MS : 0), DAY_MS)
    this.renewTimer = this.timers.set(() => {
      this.renewTimer = null
      if (!this.session) return
      // Long waits are cut into days: the computer may sleep, and a timer must not outlive the date it was set for.
      if (Date.parse(this.session.license.validUntil) - RENEW_BEFORE_MS > this.d.now()) return this.planRenewal(false)
      const retry = () => {
        if (!this.renewTimer && this.session) this.renewTimer = this.timers.set(() => this.planRenewal(false), RETRY_MS)
      }
      void this.refresh().then(retry, retry)
    }, wait)
  }

  private forget(reason: SignOutReason): void {
    if (this.session) unregisterSecret(this.session.secret)
    this.session = null
    if (this.appToken) unregisterSecret(this.appToken.token)
    this.appToken = null
    if (this.renewTimer) this.timers.clear(this.renewTimer)
    this.renewTimer = null
    this.d.store.clear()
    this.set({ state: 'signed_out', reason })
  }

  private set(v: LicenseView): void {
    this.current = v
    this.d.changed(v)
  }
}

function accountOf(l: License): Account {
  return { chatId: l.chatId, username: l.username, paidUntil: l.paidUntil, tier: l.tier }
}
