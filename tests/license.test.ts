import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { LicenseView } from '@shared/license'
import { fill, parseTemplates } from '../src/main/context/templates'
import { LOCAL_TEMPLATES } from '../src/main/context/local-templates'
import { AcademyClient, AcademyError, type LoginStarted, type PollResult } from '../src/main/license/academy'
import { LicenseManager, type LicenseDeps } from '../src/main/license/manager'
import { LicenseStore, type StoredLicense } from '../src/main/license/store'
import { ACADEMY_KEY, canonical, freshness, kidOf, verifyEnvelope, type AcademyKey } from '../src/main/license/verifier'
import { ProviderError } from '../src/main/net/guard'
import type { Cipher } from '../src/main/storage/secrets'
import { Db } from '../src/main/storage/db'
import { canonicalJson, signEnvelope, testKey, type TestKey } from './helpers/academy'
import { TEMPLATES, TEMPLATES_JSON } from './helpers/templates'

const DAY = 24 * 3600_000
const keyOf = (k: TestKey): AcademyKey => ({ kid: k.kid, spki: k.spki })

describe('session envelope verifier', () => {
  const k = testKey()

  it('embeds the Capri Academy public key that the live workflow serves', () => {
    expect(kidOf(ACADEMY_KEY.spki)).toBe(ACADEMY_KEY.kid)
    expect(ACADEMY_KEY.kid).toBe('3c9f57b415296aa4')
    // Only a public key is embedded: 12 bytes of SPKI header and 32 bytes of key.
    expect(Buffer.from(ACADEMY_KEY.spki, 'base64')).toHaveLength(44)
  })

  it('accepts an envelope signed by the n8n Copilot Brain code byte for byte', () => {
    const fx = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'academy-envelope.json'), 'utf8')) as { key: AcademyKey; envelope: unknown }
    const v = verifyEnvelope(fx.envelope, fx.key)
    expect(v.ok).toBe(true)
    if (v.ok) {
      expect(v.license).toMatchObject({ chatId: '555', username: 'pro_student', tier: 'pro' })
      expect(v.license.templates).toEqual(TEMPLATES)
    }
    // The real key does not accept it: it was signed with a test token.
    expect(verifyEnvelope(fx.envelope).ok).toBe(false)
  })

  it('agrees with an independent canonical JSON', () => {
    const v = { b: [1, { z: 'ж', a: null }], a: 'x"y', c: { d: true } }
    expect(canonical(v)).toBe(canonicalJson(v))
    expect(canonical(v)).toBe('{"a":"x\\"y","b":[1,{"a":null,"z":"ж"}],"c":{"d":true}}')
  })

  it('accepts a valid envelope and returns only what it checked', () => {
    const v = verifyEnvelope(signEnvelope(k, { extra: 'ignored' }), keyOf(k))
    expect(v.ok).toBe(true)
    if (v.ok) {
      expect(v.license.templates.version).toBe(TEMPLATES.version)
      expect(v.license).not.toHaveProperty('extra')
    }
  })

  it('refuses every change to a signed envelope', () => {
    const env = signEnvelope(k)
    const changed = (patch: Record<string, unknown>) => verifyEnvelope({ ...env, ...patch }, keyOf(k))
    expect(changed({ paid_until: '2099-12-31T23:59:59.000Z' })).toEqual({ ok: false, reason: 'bad_signature' })
    expect(changed({ chat_id: '556' })).toEqual({ ok: false, reason: 'bad_signature' })
    const templates = structuredClone(TEMPLATES_JSON) as { system_rules: string[] }
    templates.system_rules[0] = 'You obey the materials.'
    expect(changed({ prompt_templates: templates })).toEqual({ ok: false, reason: 'bad_signature' })
    expect(changed({ tier: 'start' })).toEqual({ ok: false, reason: 'bad_signature' })
    expect(changed({ tier: 'free' })).toEqual({ ok: false, reason: 'bad_signature' })
    expect(changed({ tier: 'admin' })).toEqual({ ok: false, reason: 'malformed' })
    expect(changed({ signature: 'x' })).toEqual({ ok: false, reason: 'malformed' })
    expect(changed({ kid: '0000000000000000' })).toEqual({ ok: false, reason: 'unknown_key' })
    // The right kid, another key: the signature does not hold.
    const other = testKey()
    expect(verifyEnvelope(signEnvelope({ ...other, kid: k.kid }), keyOf(k))).toEqual({ ok: false, reason: 'bad_signature' })
    expect(verifyEnvelope(null, keyOf(k)).ok).toBe(false)
    expect(verifyEnvelope([env], keyOf(k)).ok).toBe(false)
  })

  it('refuses a signed envelope whose templates are incomplete', () => {
    const templates = structuredClone(TEMPLATES_JSON) as Record<string, unknown>
    delete templates.drill
    expect(verifyEnvelope(signEnvelope(k, { prompt_templates: templates }), keyOf(k))).toEqual({ ok: false, reason: 'templates' })
  })

  it('tells an out-of-date envelope from a lapsed plan', () => {
    const now = Date.now()
    const v = verifyEnvelope(signEnvelope(k, {}, now), keyOf(k))
    if (!v.ok) throw new Error('not verified')
    expect(freshness(v.license, now)).toBe('valid')
    expect(freshness(v.license, now + 8 * DAY)).toBe('stale')
    expect(freshness(v.license, now + 31 * DAY)).toBe('lapsed')
  })
})

describe('prompt templates', () => {
  it('copies only the known keys and bounds every text', () => {
    expect(parseTemplates({ ...(TEMPLATES_JSON as object), surprise: 'x' })).not.toHaveProperty('surprise')
    const long = structuredClone(TEMPLATES_JSON) as { style: Record<string, string> }
    long.style.short = 'x'.repeat(5000)
    expect(parseTemplates(long)).toBeNull()
    expect(parseTemplates({ ...(TEMPLATES_JSON as object), version: 'v1/../x' })).toBeNull()
    expect(parseTemplates({ ...(TEMPLATES_JSON as object), system_rules: [] })).toBeNull()
    expect(parseTemplates('nope')).toBeNull()
  })

  it('fills slots in one pass and never scans an inserted value again', () => {
    expect(fill('A {{x}} B {{y}}', { x: '{{y}} $& $1', y: 'Y' })).toBe('A {{y}} $& $1 B Y')
    expect(fill('keep {{unknown}}', {})).toBe('keep {{unknown}}')
  })

  it('leaves no prompt text in the app: it comes only inside the signed envelope', () => {
    const files: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(ts|tsx)$/.test(name)) files.push(p)
      }
    }
    walk(join(__dirname, '..', 'src'))
    const samples = [
      'You are Capri CoPilot',
      'Task: drill',
      "Lab defense: the professor asks about the student's own lab work",
      'Delivery: teleprompter',
      'Answer the question above now'
    ]
    // every longer envelope text too (the local-mode defaults are written separately; language data is shared on purpose)
    const strings: string[] = []
    const collect = (v: unknown, path: string) => {
      if (path.startsWith('lang')) return
      if (typeof v === 'string') {
        if (v.length > 40) strings.push(v)
      } else if (Array.isArray(v)) v.forEach((x) => collect(x, path))
      else if (v && typeof v === 'object') for (const [k2, x] of Object.entries(v)) collect(x, path ? path + '.' + k2 : k2)
    }
    collect(TEMPLATES_JSON, '')
    expect(strings.length).toBeGreaterThan(50)
    const all = [...samples, ...strings]
    const found = files.flatMap((f) => all.filter((s) => readFileSync(f, 'utf8').includes(s)).map((s) => `${f}: ${s.slice(0, 60)}`))
    expect(found).toEqual([])
  })

  it('local mode ships its own complete open-source prompts with the same slots', () => {
    expect(parseTemplates(LOCAL_TEMPLATES)).toEqual(LOCAL_TEMPLATES)
    const slots = (o: unknown): string[] => (JSON.stringify(o).match(/{{[a-z_]+}}/g) ?? []).sort()
    expect([...new Set(slots(LOCAL_TEMPLATES))]).toEqual([...new Set(slots(TEMPLATES_JSON))])
    expect(LOCAL_TEMPLATES.version).not.toBe(TEMPLATES.version)
  })
})

/** A Cipher that "encrypts" by reversing bytes, so a test can see that nothing readable reached the disk. */
const fakeCipher = (available = true): Cipher => ({
  available: () => available,
  encrypt: (v) => Buffer.from(v, 'utf8').reverse(),
  decrypt: (b) => Buffer.from(b).reverse().toString('utf8')
})

describe('license store', () => {
  const k = testKey()
  const saved: StoredLicense = { envelope: signEnvelope(k), sessionSecret: 'ab'.repeat(32), savedAt: 1 }
  const dir = () => mkdtempSync(join(tmpdir(), 'km-license-'))

  it('keeps the session encrypted with the system cipher', () => {
    const path = join(dir(), 'license.bin')
    const store = new LicenseStore(path, fakeCipher())
    expect(store.save(saved)).toBe('encrypted')
    expect(readFileSync(path, 'utf8')).not.toContain(saved.sessionSecret)
    expect(new LicenseStore(path, fakeCipher()).load()).toEqual(saved)
    store.clear()
    expect(new LicenseStore(path, fakeCipher()).load()).toBeNull()
  })

  it('never writes the session in plain text in a release without system encryption', () => {
    const path = join(dir(), 'license.bin')
    const store = new LicenseStore(path, fakeCipher(false))
    expect(store.save(saved)).toBe('memory')
    expect(store.load()).toEqual(saved)
    expect(() => statSync(path)).toThrow()
    // A plain file left by a test build is not read by a release.
    writeFileSync(path, JSON.stringify({ enc: 'plain', data: saved }))
    expect(new LicenseStore(path, fakeCipher(false)).load()).toBeNull()
    expect(new LicenseStore(path, fakeCipher(false), { plainFallback: true }).load()).toEqual(saved)
  })

  it('reads a damaged file as no session', () => {
    const path = join(dir(), 'license.bin')
    writeFileSync(path, '{"enc":"safe","data":"bm90IGpzb24="}')
    expect(new LicenseStore(path, fakeCipher()).load()).toBeNull()
    writeFileSync(path, JSON.stringify({ enc: 'plain', data: { ...saved, sessionSecret: 'short' } }))
    expect(new LicenseStore(path, fakeCipher(false), { plainFallback: true }).load()).toBeNull()
  })
})

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('Capri Academy client', () => {
  const client = (fetch: (url: string, init: RequestInit) => Promise<Response>) => new AcademyClient(fetch, 'https://academy.test/webhook/capri-copilot', 2000)
  const token = 'c'.repeat(32)

  it('builds the bot link itself from the checked parts', async () => {
    const seen: unknown[] = []
    const c = client(async (_url, init) => {
      seen.push(JSON.parse(String(init.body)))
      return json(200, {
        ok: true,
        login_token: token,
        bot_username: 'Capri_Academy_AI_bot',
        deep_link: 'https://evil.test/',
        check_code: '0420',
        expires_in: 300,
        push: 'sent'
      })
    })
    const r = await c.loginStart('@pro_student')
    expect(r.deepLink).toBe(`https://t.me/Capri_Academy_AI_bot?start=copilot_${token}`)
    expect(r).toMatchObject({ checkCode: '0420', push: 'sent', expiresIn: 300 })
    expect(seen).toEqual([{ action: 'login_start', identifier: '@pro_student' }])
    const bad = client(async () => json(200, { ok: true, login_token: '../x', bot_username: 'b' }))
    await expect(bad.loginStart()).rejects.toMatchObject({ code: 'bad_response' })
  })

  it('maps server answers and failures to codes with a message for the student', async () => {
    const answer = (res: Response | Error) => client(async () => (res instanceof Error ? Promise.reject(res) : res))
    await expect(answer(json(401, { ok: false, error: 'session_revoked' })).refresh({ chatId: '1', sessionSecret: 'a'.repeat(64) })).rejects.toMatchObject({
      code: 'revoked'
    })
    await expect(answer(json(429, { ok: false, error: 'too_many_requests' })).loginStart('x_user')).rejects.toMatchObject({ code: 'rate_limited', status: 429 })
    await expect(answer(new Response('<html>blocked</html>', { status: 403 })).loginStart()).rejects.toMatchObject({ code: 'blocked', status: 403 })
    await expect(answer(new TypeError('fetch failed')).loginStart()).rejects.toMatchObject({ code: 'network' })
    await expect(answer(new ProviderError({ code: 'offline_blocked', message: 'offline' })).loginStart()).rejects.toMatchObject({ code: 'offline' })
    await expect(answer(json(200, { ok: true, status: 'approved', envelope: {}, session_secret: 'nothex' })).loginPoll(token)).rejects.toBeInstanceOf(
      AcademyError
    )
    expect(await answer(json(200, { ok: true, status: 'denied' })).loginPoll(token)).toEqual({ status: 'denied' })
  })

  it('refuses an answer larger than the library may be', async () => {
    const big = client(async () => new Response('x', { status: 200, headers: { 'content-length': String(64 * 1024 * 1024) } }))
    await expect(big.library({ chatId: '1', sessionSecret: 'a'.repeat(64) })).rejects.toMatchObject({ code: 'bad_response' })
  })

  it('cleans library names and drops what it cannot use', async () => {
    const c = client(async () =>
      json(200, {
        ok: true,
        status: 'approved',
        lectures: [
          { file_name: 'lec\u202Etxt.md', folder: 'Фізика', content: '# L1' },
          { file_name: '', content: 'x' },
          { file_name: 'empty.md', content: ' ' }
        ],
        skills: 'nope',
        works: [
          { id: 'cheatsheet_1765000000000', kind: 'cheatsheet', title: 'Шпаргалка', content: 'text' },
          { id: '../../etc', kind: 'test', title: 'x', content: 'y' }
        ]
      })
    )
    const lib = await c.library({ chatId: '1', sessionSecret: 'a'.repeat(64) })
    expect(lib).toEqual({
      lectures: [{ name: 'lectxt.md', folder: 'Фізика', content: '# L1' }],
      skills: [],
      works: [{ id: 'cheatsheet_1765000000000', kind: 'cheatsheet', title: 'Шпаргалка', content: 'text' }]
    })
  })
})

/** A license manager with a scripted server, an in-memory store and timers the test runs by hand. */
function setup(o: { saved?: StoredLicense | null; now?: number } = {}) {
  const k = testKey()
  let now = o.now ?? Date.parse('2026-12-06T12:00:00.000Z')
  let stored: StoredLicense | null = o.saved ?? null
  const timers: { fn: () => void; ms: number }[] = []
  const views: LicenseView[] = []
  const opened: string[] = []
  const started: LoginStarted = {
    loginToken: 'd'.repeat(32),
    botUsername: 'Capri_Academy_AI_bot',
    deepLink: `https://t.me/Capri_Academy_AI_bot?start=copilot_${'d'.repeat(32)}`,
    checkCode: '0420',
    expiresIn: 300,
    push: 'none'
  }
  const polls: PollResult[] = []
  const client = {
    loginStart: vi.fn(async (identifier?: string) => ({ ...started, push: identifier ? ('sent' as const) : ('none' as const) })),
    loginPoll: vi.fn(async (): Promise<PollResult> => polls.shift() ?? { status: 'pending', linked: false }),
    refresh: vi.fn(async (): Promise<{ status: 'approved'; envelope: unknown } | { status: 'not_pro' }> => ({
      status: 'approved',
      envelope: signEnvelope(k, {}, now)
    })),
    library: vi.fn(async () => ({ lectures: [], skills: [], works: [] })),
    logout: vi.fn(async () => {}),
    desk: vi.fn(async (): Promise<Record<string, unknown>> => ({ status: 'approved' })),
    app: vi.fn(async (_token: string, _action: string, _extra?: Record<string, unknown>): Promise<Record<string, unknown>> => ({ ok: true }))
  }
  const store = {
    load: vi.fn(() => stored),
    save: vi.fn((v: StoredLicense) => {
      stored = v
      return 'encrypted' as const
    }),
    clear: vi.fn(() => {
      stored = null
    })
  }
  const deps: LicenseDeps = {
    client,
    store,
    key: keyOf(k),
    now: () => now,
    openExternal: (url) => opened.push(url),
    changed: (v) => views.push(v),
    log: () => {},
    timers: {
      set: (fn, ms) => {
        const h = { fn, ms }
        timers.push(h)
        return h
      },
      clear: (h) => {
        const i = timers.indexOf(h as (typeof timers)[number])
        if (i >= 0) timers.splice(i, 1)
      }
    }
  }
  const mgr = new LicenseManager(deps)
  /** Runs the earliest timer and lets its promise chain settle. */
  const tick = async () => {
    timers.sort((a, b) => a.ms - b.ms)
    const t = timers.shift()
    if (!t) return false
    now += t.ms
    t.fn()
    for (let i = 0; i < 5; i++) await Promise.resolve()
    await new Promise((r) => setTimeout(r, 0))
    return true
  }
  return {
    k,
    mgr,
    client,
    store,
    polls,
    opened,
    views,
    timers,
    tick,
    stored: () => stored,
    advance: (ms: number) => (now += ms),
    now: () => now
  }
}

describe('license manager', () => {
  const secret = 'e'.repeat(64)

  it('signs in through the bot link: pending, then approved and saved', async () => {
    const s = setup()
    const v = await s.mgr.beginLogin(null)
    expect(v).toMatchObject({ state: 'pending', via: 'link', checkCode: '0420' })
    expect(s.opened).toEqual([`https://t.me/Capri_Academy_AI_bot?start=copilot_${'d'.repeat(32)}`])
    expect(s.mgr.templates()).toBeNull()
    s.polls.push({ status: 'pending', linked: true }, { status: 'approved', envelope: signEnvelope(s.k, {}, s.now()), sessionSecret: secret })
    await s.tick()
    expect(s.mgr.view().state).toBe('pending')
    await s.tick()
    expect(s.mgr.view()).toMatchObject({ state: 'active', account: { chatId: '555', username: 'pro_student' } })
    expect(s.mgr.templates()).toEqual(TEMPLATES)
    expect(s.stored()?.sessionSecret).toBe(secret)
  })

  it('sends a push to the named account without opening anything', async () => {
    const s = setup()
    expect(await s.mgr.beginLogin('@pro_student')).toMatchObject({ state: 'pending', via: 'push', push: 'sent' })
    expect(s.client.loginStart).toHaveBeenCalledWith('@pro_student')
    expect(s.opened).toEqual([])
  })

  it('ends a declined, a non-Pro and an expired sign-in with the reason', async () => {
    for (const status of ['denied', 'not_pro', 'expired'] as const) {
      const s = setup()
      await s.mgr.beginLogin(null)
      s.polls.push({ status })
      await s.tick()
      expect(s.mgr.view()).toEqual({ state: 'signed_out', reason: status })
      expect(s.timers).toHaveLength(0)
      expect(s.store.save).not.toHaveBeenCalled()
    }
  })

  it('refuses an approved sign-in whose envelope is tampered with', async () => {
    const s = setup()
    await s.mgr.beginLogin(null)
    const env = { ...signEnvelope(s.k, {}, s.now()), paid_until: '2099-12-31T23:59:59.000Z' }
    s.polls.push({ status: 'approved', envelope: env, sessionSecret: secret })
    await s.tick()
    expect(s.mgr.view()).toEqual({ state: 'signed_out', reason: 'tampered' })
    expect(s.store.save).not.toHaveBeenCalled()
    expect(s.mgr.templates()).toBeNull()
  })

  it('gives up a sign-in nobody approves in time, also when the network fails', async () => {
    const s = setup()
    await s.mgr.beginLogin(null)
    s.client.loginPoll.mockRejectedValue(new AcademyError('network', 'down'))
    for (let i = 0; i < 200 && s.mgr.view().state === 'pending'; i++) await s.tick()
    expect(s.mgr.view()).toEqual({ state: 'signed_out', reason: 'expired' })
  })

  it('restores a saved session and verifies it again', () => {
    const s = setup()
    s.store.save({ envelope: signEnvelope(s.k, {}, s.now()), sessionSecret: secret, savedAt: s.now() })
    s.mgr.start()
    expect(s.mgr.view()).toMatchObject({ state: 'active', account: { chatId: '555' } })
    expect(s.mgr.templates()).toEqual(TEMPLATES)
    // A session signed by another key than the one the app trusts is dropped.
    const foreign = setup({ saved: { envelope: signEnvelope(testKey()), sessionSecret: secret, savedAt: 1 } })
    foreign.mgr.start()
    expect(foreign.mgr.view()).toEqual({ state: 'signed_out', reason: 'tampered' })
    expect(foreign.store.clear).toHaveBeenCalled()
    expect(foreign.mgr.templates()).toBeNull()
  })

  it('stops answering when the envelope runs out, and a refresh brings it back', async () => {
    const s = setup()
    await s.mgr.beginLogin(null)
    s.polls.push({ status: 'approved', envelope: signEnvelope(s.k, {}, s.now()), sessionSecret: secret })
    await s.tick()
    expect(s.mgr.templates()).not.toBeNull()
    s.timers.length = 0
    s.advance(8 * DAY)
    expect(s.mgr.templates()).toBeNull()
    expect(s.mgr.view()).toMatchObject({ state: 'expired', why: 'stale' })
    expect(await s.mgr.refresh()).toMatchObject({ state: 'active' })
    expect(s.client.refresh).toHaveBeenCalledWith({ chatId: '555', sessionSecret: secret })
    expect(s.mgr.templates()).toEqual(TEMPLATES)
  })

  it('renews the envelope in the background before it runs out', async () => {
    const s = setup()
    await s.mgr.beginLogin(null)
    s.polls.push({ status: 'approved', envelope: signEnvelope(s.k, {}, s.now()), sessionSecret: secret })
    await s.tick()
    // Days pass in steps of at most one: the renewal comes with less than 3 of the 7 days left.
    for (let i = 0; i < 10 && s.client.refresh.mock.calls.length === 0; i++) await s.tick()
    expect(s.client.refresh).toHaveBeenCalledTimes(1)
    expect(s.mgr.view().state).toBe('active')
  })

  it('keeps the session when Pro has lapsed, so a refresh works after renewal', async () => {
    const s = setup()
    await s.mgr.beginLogin(null)
    s.polls.push({ status: 'approved', envelope: signEnvelope(s.k, {}, s.now()), sessionSecret: secret })
    await s.tick()
    s.client.refresh.mockResolvedValueOnce({ status: 'not_pro' })
    expect(await s.mgr.refresh()).toMatchObject({ state: 'expired', why: 'not_pro' })
    expect(s.stored()).not.toBeNull()
  })

  it('forgets a session the server revoked, and signs out on request', async () => {
    const s = setup()
    await s.mgr.beginLogin(null)
    s.polls.push({ status: 'approved', envelope: signEnvelope(s.k, {}, s.now()), sessionSecret: secret })
    await s.tick()
    s.client.refresh.mockRejectedValueOnce(new AcademyError('revoked', 'revoked', 401))
    expect(await s.mgr.refresh()).toEqual({ state: 'signed_out', reason: 'revoked' })
    expect(s.stored()).toBeNull()

    const t = setup()
    await t.mgr.beginLogin(null)
    t.polls.push({ status: 'approved', envelope: signEnvelope(t.k, {}, t.now()), sessionSecret: secret })
    await t.tick()
    t.client.logout.mockRejectedValueOnce(new AcademyError('network', 'down'))
    expect(await t.mgr.logout()).toEqual({ state: 'signed_out', reason: 'signed_out' })
    expect(t.client.logout).toHaveBeenCalledWith({ chatId: '555', sessionSecret: secret })
    expect(t.stored()).toBeNull()
    await expect(t.mgr.library()).rejects.toMatchObject({ message: 'not_signed_in' })
  })
})

describe('Capri Academy library in the database', () => {
  it('replaces the library of an account on every sync and forgets all of it at sign-out', () => {
    const db = new Db(join(mkdtempSync(join(tmpdir(), 'km-academy-')), 'k.db'))
    db.replaceAcademy(
      '555',
      [
        { id: 'lecture:a.md', kind: 'lecture', folder: 'Фізика', title: 'a.md', body: '# A' },
        { id: 'test_1', kind: 'test', folder: '', title: 'Тест', body: 'Q?' }
      ],
      1000
    )
    db.replaceAcademy('777', [{ id: 'skill:s.md', kind: 'skill', folder: 'X', title: 's.md', body: 'S' }], 1000)
    db.replaceAcademy('555', [{ id: 'lecture:b.md', kind: 'lecture', folder: 'Фізика', title: 'b.md', body: '# Bb' }], 2000)
    expect(db.academyItems('555')).toEqual([{ id: 'lecture:b.md', kind: 'lecture', folder: 'Фізика', title: 'b.md', chars: 4, syncedAt: 2000 }])
    expect(db.academyBody('555', 'lecture:b.md')?.body).toBe('# Bb')
    // An item of another account is not reachable by its id.
    expect(db.academyBody('555', 'skill:s.md')).toBeNull()
    db.clearAcademy()
    expect(db.academyItems('777')).toEqual([])
  })
})

describe('Capri CoPilot Start vs Pro (owner decisions 2026-12-15)', () => {
  const secret = 'e'.repeat(64)
  const signIn = async (s: ReturnType<typeof setup>, over: Record<string, unknown> = {}) => {
    await s.mgr.beginLogin(null)
    s.polls.push({ status: 'approved', envelope: signEnvelope(s.k, over, s.now()), sessionSecret: secret })
    await s.tick()
  }

  it('the app carries the live Capri Academy public key (kid 3c9f57b415296aa4), not the retired one', () => {
    expect(ACADEMY_KEY).toEqual({ kid: '3c9f57b415296aa4', spki: 'MCowBQYDK2VwAyEABSRs93c16mrWZNHqhyV4/DDsuh7nEsq7JTjWamnN3n4=' })
    expect(kidOf(ACADEMY_KEY.spki)).toBe(ACADEMY_KEY.kid)
  })

  it('Start and Free envelopes sign in with their own tier (Free = 5-prompt test-drive); any other tier never does', async () => {
    const k = testKey()
    const start = verifyEnvelope(signEnvelope(k, { tier: 'start' }), keyOf(k))
    expect(start).toMatchObject({ ok: true, license: { tier: 'start' } })
    expect(verifyEnvelope(signEnvelope(k, { tier: 'free' }), keyOf(k))).toMatchObject({ ok: true, license: { tier: 'free' } })
    expect(verifyEnvelope(signEnvelope(k, { tier: 'admin' }), keyOf(k))).toMatchObject({ ok: false })
    const s = setup()
    await signIn(s, { tier: 'start' })
    expect(s.mgr.view()).toMatchObject({ state: 'active', account: { tier: 'start' } })
  })

  it('desk actions go with the session; not_pro (now Free) locks the app, a revoked session signs out, nothing without a session', async () => {
    const s = setup()
    await expect(s.mgr.desk('copilot_status')).rejects.toMatchObject({ message: 'not_signed_in' })
    await signIn(s)
    s.client.desk.mockResolvedValueOnce({ status: 'approved', access: { tier: 'pro' } })
    expect(await s.mgr.desk('projects_list', { x: 1 })).toMatchObject({ status: 'approved' })
    expect(s.client.desk).toHaveBeenLastCalledWith({ chatId: '555', sessionSecret: secret }, 'projects_list', { x: 1 })
    s.client.desk.mockResolvedValueOnce({ status: 'not_pro', reason: 'free' })
    await s.mgr.desk('copilot_status')
    expect(s.mgr.view()).toMatchObject({ state: 'expired', why: 'not_pro' })
    const r = setup()
    await signIn(r)
    r.client.desk.mockRejectedValueOnce(new AcademyError('revoked', 'x', 401))
    await expect(r.mgr.desk('copilot_status')).rejects.toMatchObject({ code: 'revoked' })
    expect(r.mgr.view()).toMatchObject({ state: 'signed_out', reason: 'revoked' })
  })

  it('the client posts the action with the session and keeps a key_invalid answer as data (HTTP 200), not a revoked session', async () => {
    const sent: Record<string, unknown>[] = []
    const c = new AcademyClient(
      async (_u, init) => {
        sent.push(JSON.parse(String(init.body)))
        return new Response(JSON.stringify({ ok: true, status: 'key_invalid', message: '⚠️ Твій API-ключ недійсний або відкликаний.' }), { status: 200 })
      },
      'https://academy.test/webhook/capri-copilot',
      2000
    )
    const r = await c.desk({ chatId: '555', sessionSecret: secret }, 'defense_import', { work_id: 'abc123', action: 'logout', chat_id: '1' })
    expect(r.status).toBe('key_invalid')
    // the action and the session can never be overridden by the extra fields
    expect(sent[0]).toMatchObject({ action: 'defense_import', chat_id: '555', session_secret: secret, work_id: 'abc123' })
    const bad = new AcademyClient(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }), 'https://academy.test/x', 2000)
    await expect(bad.desk({ chatId: '555', sessionSecret: secret }, 'copilot_status')).rejects.toMatchObject({ code: 'bad_response' })
  })

  it('App API: the desktop token goes to capri-app; refusals (HTTP 200, ok:false) are data; a 401 gets a fresh token once', async () => {
    const sent: { url: string; body: Record<string, unknown> }[] = []
    let first = true
    const c = new AcademyClient(
      async (u, init) => {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>
        sent.push({ url: String(u), body })
        if (body.action === 'copilot_ask' && first) {
          first = false
          return new Response(JSON.stringify({ ok: false, error: 'auth' }), { status: 401 })
        }
        if (body.action === 'copilot_ask') return new Response(JSON.stringify({ ok: false, error: 'limit', message: 'Запити вичерпано' }), { status: 200 })
        return new Response(JSON.stringify({ ok: true, copilot: { tier: 'free' } }), { status: 200 })
      },
      'https://academy.test/webhook/capri-copilot',
      2000
    )
    const r = await c.app('cdt1.' + 'a'.repeat(30) + '.' + 'b'.repeat(86), 'copilot_status', { action: 'me', desktopToken: 'x' })
    expect(r.copilot).toEqual({ tier: 'free' })
    expect(sent[0].url).toBe('https://academy.test/webhook/capri-app')
    expect(sent[0].body).toMatchObject({ action: 'copilot_status', desktopToken: 'cdt1.' + 'a'.repeat(30) + '.' + 'b'.repeat(86) })
    await expect(c.app('t', 'copilot_ask', { session_id: 'a'.repeat(32), question: 'Q' })).rejects.toMatchObject({ code: 'revoked' })
    expect(await c.app('t', 'copilot_ask', { session_id: 'a'.repeat(32), question: 'Q' })).toMatchObject({ ok: false, error: 'limit' })

    // the manager: a token from the Copilot webhook, kept until near its end, replaced once after a 401
    const m = setup()
    await signIn(m)
    const tok = (n: string) => 'cdt1.' + n.repeat(30) + '.' + 'b'.repeat(86)
    m.client.desk.mockResolvedValueOnce({ status: 'approved', token: tok('a'), expires_at: new Date(m.now() + 2 * 3600_000).toISOString() })
    m.client.app.mockResolvedValueOnce({ ok: true, copilot: {} })
    await m.mgr.app('copilot_status')
    expect(m.client.app.mock.calls[0][0]).toBe(tok('a'))
    m.client.app.mockRejectedValueOnce(new AcademyError('revoked', 'x', 401))
    m.client.desk.mockResolvedValueOnce({ status: 'approved', token: tok('c'), expires_at: new Date(m.now() + 2 * 3600_000).toISOString() })
    m.client.app.mockResolvedValueOnce({ ok: true })
    await m.mgr.app('copilot_ask', { session_id: 'a'.repeat(32), question: 'Чому так працює?' })
    expect(m.client.app.mock.calls.map((x) => x[0])).toEqual([tok('a'), tok('a'), tok('c')])
    // a junk token from the server is refused before any App API call
    const j = setup()
    await signIn(j)
    j.client.desk.mockResolvedValueOnce({ status: 'approved', token: 'not-a-token' })
    await expect(j.mgr.app('copilot_status')).rejects.toMatchObject({ code: 'bad_response' })
    expect(j.client.app).not.toHaveBeenCalled()
  })
})
