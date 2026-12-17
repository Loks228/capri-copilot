import { t, tk } from '@shared/i18n'
import type { PushResult } from '@shared/license'
import { ProviderError } from '../net/guard'

/**
 * The Capri Academy endpoint (an n8n webhook): sign-in, the library, the desk actions. In Capri Cloud mode the live defense
 * answers go through the App API (APP_URL) with a 2-hour desktop token; in local mode the app never calls either.
 */
export const ACADEMY_URL = 'https://n8n.ontimedent.com.ua/webhook/capri-copilot'
/** The App API next to the Copilot webhook (same host, path capri-app). */
export const appUrlOf = (academyUrl: string): string => academyUrl.replace(/\/capri-copilot$/, '/capri-app')

export type AcademyErrorCode = 'offline' | 'network' | 'blocked' | 'server' | 'rate_limited' | 'bad_request' | 'revoked' | 'bad_response'

/** A failed call, with a message for the student in the UI language. */
export class AcademyError extends Error {
  constructor(
    readonly code: AcademyErrorCode,
    message: string,
    readonly status?: number
  ) {
    super(message)
  }
}

export interface LoginStarted {
  loginToken: string
  botUsername: string
  deepLink: string
  checkCode: string
  expiresIn: number
  push: PushResult
}

export type PollResult =
  { status: 'pending'; linked: boolean } | { status: 'denied' | 'not_pro' | 'expired' } | { status: 'approved'; envelope: unknown; sessionSecret: string }

export type RefreshResult = { status: 'approved'; envelope: unknown } | { status: 'not_pro' }

export interface LibraryFile {
  name: string
  folder: string
  content: string
}

export interface LibraryWork {
  id: string
  kind: 'cheatsheet' | 'test'
  title: string
  content: string
}

export interface Library {
  lectures: LibraryFile[]
  skills: LibraryFile[]
  works: LibraryWork[]
}

export interface SessionAuth {
  chatId: string
  sessionSecret: string
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>
type Json = Record<string, unknown>

// Small answers for the sign-in; the library carries whole lectures (the server stops at ~6 M characters).
const MAX_SMALL = 256 * 1024
const MAX_LIBRARY = 24 * 1024 * 1024
const MAX_WORK = 1024 * 1024
const MAX_PDF = 12 * 1024 * 1024

export const DESK_ACTIONS = ['copilot_status', 'studio_token', 'app_token', 'projects_list', 'defense_import', 'defense_pdf'] as const
/** App API actions the desktop may call with its desktop token. */
export const APP_ACTIONS = ['copilot_status', 'copilot_session_start', 'copilot_ask', 'copilot_questions', 'copilot_session_end', 'subjects'] as const
export type AppAction = (typeof APP_ACTIONS)[number]
export type DeskAction = (typeof DESK_ACTIONS)[number]

// Control, zero-width and bidirectional characters: they could make a file name look like another one.
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu
const clean = (v: unknown, max: number): string => (typeof v === 'string' ? v.normalize('NFC').replace(UNSAFE, '').trim().slice(0, max) : '')

const SERVER_TEXT: Record<string, string> = {
  too_many_requests: tk('Слишком много запросов на вход — подождите 10 минут или войдите кнопкой Telegram'),
  bad_identifier: tk('Введите @username, номер телефона или Telegram ID'),
  telegram_unavailable: tk('Telegram сейчас недоступен — попробуйте через минуту')
}

async function readCapped(res: Response, max: number): Promise<string> {
  const declared = Number(res.headers.get('content-length') ?? 0)
  if (declared > max) throw new AcademyError('bad_response', t('Ответ Capri Academy не распознан'), res.status)
  if (!res.body) return ''
  const reader = res.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel().catch(() => {})
      throw new AcademyError('bad_response', t('Ответ Capri Academy не распознан'), res.status)
    }
    parts.push(value)
  }
  return Buffer.concat(parts).toString('utf8')
}

export class AcademyClient {
  constructor(
    private fetch: Fetch,
    private url: string = ACADEMY_URL,
    private timeoutMs = 20_000
  ) {}

  async loginStart(identifier?: string): Promise<LoginStarted> {
    const r = await this.post(identifier ? { action: 'login_start', identifier } : { action: 'login_start' }, MAX_SMALL)
    const token = r.login_token
    const bot = r.bot_username
    if (typeof token !== 'string' || !/^[a-f0-9]{32}$/.test(token) || typeof bot !== 'string' || !/^[A-Za-z0-9_]{5,32}$/.test(bot)) throw this.badResponse()
    const code = typeof r.check_code === 'string' && /^\d{4}$/.test(r.check_code) ? r.check_code : ''
    const push = (['none', 'sent', 'not_found', 'failed'] as const).find((p) => p === r.push) ?? 'none'
    const expiresIn = typeof r.expires_in === 'number' && r.expires_in > 0 ? Math.min(r.expires_in, 900) : 300
    // I build the link myself from checked parts instead of opening whatever URL came back.
    return { loginToken: token, botUsername: bot, deepLink: `https://t.me/${bot}?start=copilot_${token}`, checkCode: code, expiresIn, push }
  }

  async loginPoll(token: string): Promise<PollResult> {
    const r = await this.post({ action: 'login_poll', login_token: token }, MAX_SMALL)
    if (r.status === 'pending') return { status: 'pending', linked: r.linked === true }
    if (r.status === 'denied' || r.status === 'not_pro' || r.status === 'expired') return { status: r.status }
    if (
      r.status === 'approved' &&
      typeof r.session_secret === 'string' &&
      /^[a-f0-9]{64}$/.test(r.session_secret) &&
      r.envelope &&
      typeof r.envelope === 'object'
    )
      return { status: 'approved', envelope: r.envelope, sessionSecret: r.session_secret }
    throw this.badResponse()
  }

  async refresh(s: SessionAuth): Promise<RefreshResult> {
    const r = await this.post({ action: 'session_refresh', chat_id: s.chatId, session_secret: s.sessionSecret }, MAX_SMALL)
    if (r.status === 'not_pro') return { status: 'not_pro' }
    if (r.status === 'approved' && r.envelope && typeof r.envelope === 'object') return { status: 'approved', envelope: r.envelope }
    throw this.badResponse()
  }

  async library(s: SessionAuth): Promise<Library | 'not_pro'> {
    const r = await this.post({ action: 'library_list', chat_id: s.chatId, session_secret: s.sessionSecret }, MAX_LIBRARY)
    if (r.status === 'not_pro') return 'not_pro'
    if (r.status !== 'approved') throw this.badResponse()
    const files = (v: unknown): LibraryFile[] =>
      (Array.isArray(v) ? v.slice(0, 2000) : [])
        .map((f: Json) => ({
          name: clean(f?.file_name, 200),
          folder: clean(f?.folder, 80) || 'Capri Academy',
          content: typeof f?.content === 'string' ? f.content.slice(0, 400_000) : ''
        }))
        .filter((f) => f.name && f.content.trim())
    const works = (Array.isArray(r.works) ? r.works.slice(0, 100) : [])
      .map((w: Json) => ({
        id: clean(w?.id, 80),
        kind: w?.kind === 'test' ? ('test' as const) : ('cheatsheet' as const),
        title: clean(w?.title, 200),
        content: typeof w?.content === 'string' ? w.content.slice(0, 400_000) : ''
      }))
      .filter((w) => /^(cheatsheet|test)_\d{1,16}$/.test(w.id) && w.content.trim())
    return { lectures: files(r.lectures), skills: files(r.skills), works }
  }

  /**
   * A Capri CoPilot desk action (copilot_status, studio_token, projects_list, defense_*). The server answers with a status
   * and its own texts; I return the raw object and the caller checks the fields it needs. 401 = revoked, as everywhere.
   */
  async desk(s: SessionAuth, action: DeskAction, extra: Json = {}): Promise<Json> {
    const max = action === 'defense_pdf' ? MAX_PDF : action === 'defense_import' ? MAX_WORK : MAX_SMALL
    const r = await this.post({ ...extra, action, chat_id: s.chatId, session_secret: s.sessionSecret }, max)
    if (typeof r.status !== 'string') throw this.badResponse()
    return r
  }

  /**
   * An App API action with the desktop token. Refusals come back as {ok:false, error, message} (HTTP 200) and are returned
   * as they are; HTTP 401 means the token ran out (the caller gets a new one once).
   */
  async app(token: string, action: AppAction, extra: Json = {}): Promise<Json> {
    // a live answer runs a model on the server: a longer wait than the sign-in calls
    return this.post({ ...extra, action, desktopToken: token }, MAX_SMALL, appUrlOf(this.url), true, Math.max(this.timeoutMs, 60_000))
  }

  /** Ends the session on the server; the app forgets it locally whatever the answer. */
  async logout(s: SessionAuth): Promise<void> {
    await this.post({ action: 'logout', chat_id: s.chatId, session_secret: s.sessionSecret }, MAX_SMALL)
  }

  private badResponse(status?: number): AcademyError {
    return new AcademyError('bad_response', t('Ответ Capri Academy не распознан'), status)
  }

  private async post(body: Json, max: number, url: string = this.url, refusalsOk = false, timeoutMs = this.timeoutMs): Promise<Json> {
    let res: Response
    try {
      res = await this.fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      })
    } catch (e) {
      if (e instanceof ProviderError && e.appError.code === 'offline_blocked')
        throw new AcademyError('offline', t('Офлайн-режим: вход через Telegram недоступен'))
      if (e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError'))
        throw new AcademyError('network', t('Capri Academy не ответила вовремя'))
      throw new AcademyError('network', t('Нет связи с Capri Academy — проверьте интернет'))
    }
    const text = await readCapped(res, max)
    let json: Json | null = null
    try {
      const parsed: unknown = JSON.parse(text)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) json = parsed as Json
    } catch {
      json = null
    }
    if (!json) {
      // A firewall in front of the server answers with an HTML page of its own.
      if (res.status === 403 || res.status === 503)
        throw new AcademyError('blocked', t('Сервер Capri Academy отклонил подключение (HTTP {status})', { status: res.status }), res.status)
      throw new AcademyError(res.ok ? 'bad_response' : 'server', t('Сервер Capri Academy вернул ошибку (HTTP {status})', { status: res.status }), res.status)
    }
    if (res.ok && json.ok === true) return json
    if (refusalsOk && res.ok && json.ok === false && typeof json.error === 'string') return json
    const code = typeof json.error === 'string' ? json.error : ''
    if (res.status === 401) throw new AcademyError('revoked', t('Сессия завершена — войдите снова.'), 401)
    if (SERVER_TEXT[code])
      throw new AcademyError(res.status === 429 ? 'rate_limited' : res.status >= 500 ? 'server' : 'bad_request', t(SERVER_TEXT[code]), res.status)
    if (res.status === 429) throw new AcademyError('rate_limited', t(SERVER_TEXT.too_many_requests), 429)
    throw new AcademyError(
      res.status >= 500 ? 'server' : 'bad_request',
      t('Сервер Capri Academy вернул ошибку (HTTP {status})', { status: res.status }),
      res.status
    )
  }
}
