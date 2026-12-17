import { _electron as electron, test as base, expect, type ElectronApplication, type Page } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { signEnvelope, testKey, type TestKey } from '../helpers/academy'

// End-to-end tests drive the real app: the built main process, preload and React UI in Electron, with no window on the
// screen (Ozone headless on Linux). Answers come from MockModel, a local OpenAI-compatible server, so no key and no
// network are needed, and every request the app sends can be checked.

export const ROOT = resolve(__dirname, '..', '..')
export const FILES = join(__dirname, 'files')
export const FIXTURES = join(ROOT, 'tests', 'fixtures')

export interface ChatRequest {
  model: string
  messages: { role: string; content: unknown }[]
  max_tokens?: number
  max_completion_tokens?: number
  stream?: boolean
}

const textOf = (content: unknown): string =>
  typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.map((p: { type?: string; text?: string }) => (p?.type === 'text' ? (p.text ?? '') : '')).join('\n')
      : ''

export const systemOf = (r: ChatRequest): string => textOf(r.messages.find((m) => m.role === 'system')?.content)
export const userOf = (r: ChatRequest): string => textOf(r.messages.filter((m) => m.role === 'user').at(-1)?.content)
export const questionOf = (r: ChatRequest): string | null => /<question>\n([^\n]+)\n<\/question>/.exec(userOf(r))?.[1] ?? null

export type Lang = 'uk' | 'ru' | 'en'
export type Mode = 'lab' | 'homework' | 'module'

export function langOf(r: ChatRequest): Lang | null {
  const m = /Always answer in (Ukrainian|Russian|English)/.exec(systemOf(r))
  return m ? ({ Ukrainian: 'uk', Russian: 'ru', English: 'en' } as const)[m[1] as 'Ukrainian' | 'Russian' | 'English'] : null
}

export function modeOf(r: ChatRequest): Mode | null {
  const s = systemOf(r)
  if (s.includes('- Mode: Lab defense:')) return 'lab'
  if (s.includes('- Mode: Homework or coursework check:')) return 'homework'
  if (s.includes('- Mode: Oral module or exam on theory:')) return 'module'
  return null
}

/** What kind of answer a request asks for, read from its task and format lines. */
export function kindOf(r: ChatRequest): string {
  const u = userOf(r)
  if (u === 'OK') return 'warmup'
  if (u.includes('<previous_answer>')) {
    if (u.includes('ONE or TWO short spoken sentences')) return 'refine-shorter'
    if (u.includes('much simpler words')) return 'refine-simpler'
    if (u.includes("Explain in detail the student's code")) return 'refine-code'
    if (u.includes('ONE concrete, short example')) return 'refine-example'
    return 'refine'
  }
  if (u.includes('Task: work on the image')) return 'screen'
  if (u.includes('Task: drill')) return 'drill'
  if (/Format: Write (ONLY the core definition|ONE or TWO natural spoken sentences)/.test(u)) return 'say'
  if (/Format: Write the second part of the answer|bullet points|numbered steps/.test(u)) return 'points'
  return 'deep'
}

const SAY: Record<Lang, string> = {
  uk: 'Я ділю масив навколо **опорного елемента**: менші значення йдуть ліворуч, більші праворуч.',
  ru: 'Я делю массив вокруг **опорного элемента**: меньшие значения идут влево, большие вправо.',
  en: 'I split the array around a **pivot**: smaller values go left and larger values go right.'
}

const DRILL_QUESTIONS: Record<Lang, string[]> = {
  uk: [
    'Що робить функція partition?',
    'Як працює ваш quicksort?',
    'Чому опорним елементом обрано останній?',
    'Яка складність вашого сортування?',
    'Що буде з порожнім масивом?',
    'Коли quicksort працює за O(n²)?'
  ],
  ru: [
    'Что делает функция partition?',
    'Как работает ваш quicksort?',
    'Почему опорным выбран последний элемент?',
    'Какая сложность вашей сортировки?',
    'Что будет с пустым массивом?',
    'Когда quicksort работает за O(n²)?'
  ],
  en: [
    'What does the partition function do?',
    'How does your quicksort work?',
    'Why is the last element the pivot?',
    'What is the complexity of your sort?',
    'What happens with an empty array?',
    'When does quicksort take O(n²)?'
  ]
}

/**
 * A drill as models really return it: a sentence first, then the JSON array in a code fence. The first answer carries
 * the tag, so a test can see which mode and language the request asked for.
 */
export function drillAnswer(lang: Lang, tag: string): string {
  const levels = ['basic', 'basic', 'deeper', 'deeper', 'tricky', 'tricky']
  const items = DRILL_QUESTIONS[lang].map((question, i) => ({
    level: levels[i],
    question,
    answer: i === 0 ? `${SAY[lang]} ${tag}` : `${SAY[lang]} (${i + 1})`,
    source: i < 4 ? `quicksort.py:${3 + i}-${9 + i}` : ''
  }))
  return `Here are the questions:\n\`\`\`json\n${JSON.stringify(items, null, 2)}\n\`\`\``
}

/** True when the request asks for the answer as speech to read aloud (the teleprompter is on). */
export const spokenOf = (r: ChatRequest): boolean => userOf(r).includes('Delivery: teleprompter')

// What a model writes for the teleprompter: paragraphs that open with a spoken transition, key terms in bold.
const SPOKEN_POINTS: Record<Lang, string> = {
  uk: 'Далі, **partition** проходить масив один раз, тобто за O(n).\n\nТобто в середньому все сортування займає **O(n log n)**.',
  ru: 'Дальше, **partition** проходит массив один раз, то есть за O(n).\n\nТо есть в среднем вся сортировка занимает **O(n log n)**.',
  en: 'Then, **partition** walks the array once, so it takes O(n).\n\nIn other words, the whole sort takes **O(n log n)** on average.'
}

/** The default script: a short, recognisable answer for each kind, tagged with what the request asked for. */
export function defaultResponder(r: ChatRequest): string {
  const kind = kindOf(r)
  if (kind === 'warmup') return 'OK'
  const lang = langOf(r) ?? 'uk'
  const tag = `⟦${kind}·${modeOf(r) ?? '?'}·${lang}⟧`
  if (kind === 'drill') return drillAnswer(lang, tag)
  if (kind === 'points' && spokenOf(r)) return `${SPOKEN_POINTS[lang]}\n\n${tag}`
  if (kind === 'points') return `• Partition is O(n) per pass\n• Average case O(n log n)\n• Empty input returns at once\n${tag}`
  if (kind.startsWith('refine')) return `Follow-up answer ${tag}`
  return `${SAY[lang]} ${tag}`
}

/** What the bot does with the next sign-in request: the student approves or declines, has no Pro, or the answer is forged. */
export type AcademyVerdict = 'approve' | 'deny' | 'not_pro' | 'tamper'

/**
 * A local Capri Academy (the n8n webhook of the bot): Telegram sign-in with a verdict the test chooses, session envelopes
 * signed with a test key (the QA build is given its public half), and a small library. It records every request, so a
 * test can check that no answer, question or material ever goes this way.
 */
export class MockAcademy {
  readonly key: TestKey = testKey()
  readonly requests: Record<string, unknown>[] = []
  next: AcademyVerdict = 'approve'
  /** Polls answered "pending" before the verdict: the student needs a moment to tap the button. */
  waitPolls = 0
  readonly library = {
    lectures: [
      { file_name: 'lecture1.md', folder: 'Алгоритми', content: '# Лекція 1. Швидке сортування\n\nОпорний елемент ділить масив на дві частини. ⟦lecture-1⟧' },
      { file_name: 'lecture2.md', folder: 'Алгоритми', content: '# Лекція 2. Хеш-таблиці\n\nКолізії розв’язують ланцюжками. ⟦lecture-2⟧' }
    ],
    skills: [{ file_name: 'answer-style.md', folder: 'Скіли', content: '# Як відповідати\n\nСпочатку означення, потім приклад.' }],
    works: [
      {
        id: 'cheatsheet_1765000000000',
        kind: 'cheatsheet',
        title: 'Шпаргалка: сортування',
        url: 'https://telegra.ph/x',
        content: '## Сортування\n\nO(n log n)'
      }
    ]
  }
  private logins = new Map<string, { verdict: AcademyVerdict; polls: number; done: boolean }>()
  private sessions = new Map<string, string>()

  handle(body: Record<string, unknown>): { status: number; json: unknown } {
    this.requests.push(body)
    const ok = (json: unknown) => ({ status: 200, json })
    if (body.action === 'login_start') {
      const token = randomBytes(16).toString('hex')
      this.logins.set(token, { verdict: this.next, polls: 0, done: false })
      return ok({
        ok: true,
        login_token: token,
        bot_username: 'Capri_Academy_AI_bot',
        deep_link: `https://t.me/Capri_Academy_AI_bot?start=copilot_${token}`,
        check_code: '0420',
        expires_in: 300,
        push: body.identifier ? 'sent' : 'none'
      })
    }
    if (body.action === 'login_poll') {
      const login = this.logins.get(String(body.login_token))
      if (!login || login.done) return ok({ ok: true, status: 'expired' })
      if (login.polls++ < this.waitPolls) return ok({ ok: true, status: 'pending', linked: true })
      login.done = true
      if (login.verdict === 'deny') return ok({ ok: true, status: 'denied' })
      if (login.verdict === 'not_pro') return ok({ ok: true, status: 'not_pro' })
      const secret = randomBytes(32).toString('hex')
      this.sessions.set(secret, '555')
      const envelope = signEnvelope(this.key)
      // A forged answer: a later paid-until date than the server signed.
      if (login.verdict === 'tamper') envelope.paid_until = '2099-12-31T23:59:59.000Z'
      return ok({ ok: true, status: 'approved', envelope, session_secret: secret })
    }
    if (body.action === 'session_refresh' || body.action === 'library_list' || body.action === 'logout') {
      const chat = this.sessions.get(String(body.session_secret))
      if (!chat || chat !== String(body.chat_id))
        return { status: 401, json: { ok: false, error: 'session_revoked', message: 'This session has ended. Sign in again.' } }
      if (body.action === 'logout') {
        this.sessions.delete(String(body.session_secret))
        return ok({ ok: true, status: 'signed_out' })
      }
      if (body.action === 'session_refresh') return ok({ ok: true, status: 'approved', envelope: signEnvelope(this.key) })
      return ok({ ok: true, status: 'approved', chat_id: chat, generated_at: new Date().toISOString(), folders: [], ...this.library })
    }
    return { status: 400, json: { ok: false, error: 'unknown_action' } }
  }
}

/** A local OpenAI-compatible server. It records every chat request and streams the scripted answer back in small pieces. */
export class MockModel {
  readonly requests: ChatRequest[] = []
  respond: (r: ChatRequest) => string = defaultResponder
  /** The Capri Academy webhook on the same local server. */
  readonly academy = new MockAcademy()
  /** Milliseconds between streamed pieces; a test makes it long to catch a request while it runs. */
  pace: (r: ChatRequest) => number = () => 5
  private server: Server | null = null
  private port = 0

  get baseUrl(): string {
    return `http://127.0.0.1:${this.port}/v1`
  }

  get academyUrl(): string {
    return `http://127.0.0.1:${this.port}/webhook/capri-copilot`
  }

  /** The requests that carry a question, without the warm-up a session start sends to a local model. */
  asked(): ChatRequest[] {
    return this.requests.filter((r) => kindOf(r) !== 'warmup')
  }

  async start(): Promise<void> {
    this.server = createServer((req, res) => {
      const chunks: Buffer[] = []
      req.on('data', (c: Buffer) => chunks.push(c))
      req.on('end', () => {
        if (req.method === 'POST' && req.url === '/webhook/capri-copilot') {
          let body: Record<string, unknown> = {}
          try {
            body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>
          } catch {
            /* answered as an unknown action */
          }
          const r = this.academy.handle(body)
          res.writeHead(r.status, { 'content-type': 'application/json' }).end(JSON.stringify(r.json))
          return
        }
        if (req.method === 'GET' && req.url?.endsWith('/models')) {
          res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data: [{ id: 'mock-model', object: 'model' }] }))
          return
        }
        if (req.method !== 'POST' || !req.url?.endsWith('/chat/completions')) {
          res.writeHead(404).end()
          return
        }
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as ChatRequest
        this.requests.push(body)
        const text = this.respond(body)
        if (!body.stream) {
          res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: text } }] }))
          return
        }
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
        const pieces = text.match(/[\s\S]{1,24}/g) ?? ['']
        const pace = this.pace(body)
        let i = 0
        // The app may cancel the request halfway; nothing is written to a closed connection.
        let closed = false
        res.on('close', () => (closed = true))
        const tick = () => {
          if (closed) return
          if (i < pieces.length) {
            res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: pieces[i++] } }] })}\n\n`)
            setTimeout(tick, pace)
            return
          }
          res.write(`data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 100, completion_tokens: 20 } })}\n\n`)
          res.end('data: [DONE]\n\n')
        }
        tick()
      })
    })
    await new Promise<void>((ok) => this.server!.listen(0, '127.0.0.1', ok))
    this.port = (this.server.address() as AddressInfo).port
  }

  async stop(): Promise<void> {
    await new Promise<void>((ok) => (this.server ? this.server.close(() => ok()) : ok()))
  }
}

/** A finished setup, as onboarding leaves it, with the mock model as the only provider. */
export function seed(dataDir: string, baseUrl: string, settings: Record<string, unknown> = {}): void {
  const target = { providerId: 'mock', model: 'mock-model' }
  writeFileSync(
    join(dataDir, 'settings.json'),
    JSON.stringify({
      onboarded: true,
      uiLang: 'en',
      answerLang: 'uk',
      defenseMode: 'lab',
      autoAnswer: true,
      // No audio capture in tests: questions are typed.
      audio: { captureMic: false, captureSystem: false },
      consent: { mic: true, system: true, screen: true, cloud: false, history: true, participants: true, acceptedAt: 1_765_000_000_000 },
      roles: { quick_answer: target, deep_answer: target, vision: null, classification: null, post_session_summary: null },
      window: { minimizeToTray: false, protectFromCapture: false, panicQuits: false },
      ...settings
    })
  )
  writeFileSync(
    join(dataDir, 'providers.json'),
    JSON.stringify([{ id: 'mock', label: 'Mock model', preset: 'custom', protocol: 'openai', baseUrl, hasKey: false, allowFallback: false, timeoutMs: 20_000 }])
  )
}

/**
 * What would stop a student from using the page: a button, field or link that another element covers (a click would land
 * on that element instead), one that sits outside the window, and content wider than the page. Each control is scrolled
 * into view first, so a long page is checked from top to bottom.
 */
export async function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const describe = (el: Element | null): string => {
      if (!el) return 'nothing'
      const label = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 40)
      const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : ''
      return `<${el.tagName.toLowerCase()}${cls}> "${label}"`
    }
    const problems: string[] = []
    const main = document.querySelector('main')
    if (main && main.scrollWidth > main.clientWidth + 1) problems.push(`the page is wider than the window (${main.scrollWidth} > ${main.clientWidth} px)`)
    for (const el of document.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], summary, [role="button"]')) {
      if (!el.getClientRects().length || el.closest('details:not([open]) > :not(summary)')) continue
      const style = getComputedStyle(el)
      if (style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      el.scrollIntoView({ block: 'center', inline: 'center' })
      const r = el.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) continue
      const x = r.left + r.width / 2
      const y = r.top + r.height / 2
      if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) {
        problems.push(`${describe(el)} is outside the window`)
        continue
      }
      const hit = document.elementFromPoint(x, y)
      const ok = !!hit && (hit === el || el.contains(hit) || hit.closest('label')?.control === el)
      if (!ok) problems.push(`${describe(el)} is covered by ${describe(hit)}`)
    }
    return problems
  })
}

/** A build without the QA banner ignores --user-data-dir and would write into the real app data, so I refuse it. */
function assertQaBuild(): void {
  let head = ''
  try {
    head = readFileSync(join(ROOT, 'out', 'main', 'index.js'), 'utf8').slice(0, 64)
  } catch {
    /* reported below */
  }
  if (!head.includes('copilot-qa-build')) throw new Error('E2E needs the QA bundle in out/: run `npm run test:e2e` (it builds with --mode qa first).')
}

// Without a screen size, headless Chromium reports a 1×1 display and every window shrinks to its minimum size. I give it a
// laptop-sized screen, so windows open at their real default size; layout.spec.ts resizes on purpose.
const HEADLESS = process.platform === 'linux' && !process.env.E2E_HEADED ? ['--ozone-platform=headless', '--ozone-override-screen-size=1600,1000'] : []

export interface Capri {
  app: ElectronApplication
  /** The dashboard window. */
  page: Page
  model: MockModel
  /** The local Capri Academy server (model.academy). */
  academy: MockAcademy
  dataDir: string
  /** Console errors and uncaught page errors from every window of the app. */
  errors: string[]
  /** Closes the app and starts it again on the same data, as a student would the next day. */
  restart(): Promise<void>
  /** The next native «Open» dialog returns these paths instead of opening. */
  stubOpenDialog(paths: string[]): Promise<void>
  /** The next native «Save» dialog returns this path instead of opening. */
  stubSaveDialog(path: string): Promise<void>
  /** Links the app opens in the browser are recorded instead of opened; opened() lists them. */
  stubOpenExternal(): Promise<void>
  opened(): Promise<string[]>
  /** Signs in from the login screen with a request to «@pro_student», as the student would. */
  signIn(): Promise<void>
  /** Opens a page of the dashboard by its name in the side bar. */
  go(name: 'Home' | 'Session' | 'Study context' | 'Pre-defense drill' | 'History' | 'Settings'): Promise<void>
  /** Resizes the dashboard window (outer size), as a student would to put it next to the call. */
  resize(width: number, height: number): Promise<void>
  /** The overlay window, once the app has opened it. */
  overlay(): Promise<Page>
}

/**
 * The login screen comes first: a request to the student's own account, approved by MockAcademy. Without the gate (a
 * session restored after a restart) there is nothing to do.
 */
export async function signIn(page: Page): Promise<void> {
  const gate = page.locator('.gate')
  if (!(await gate.isVisible())) return
  await page.getByRole('textbox', { name: 'Telegram: @username, phone number or ID' }).fill('@pro_student')
  await page.getByRole('button', { name: 'Send a request to Telegram' }).click()
  await gate.waitFor({ state: 'detached', timeout: 20_000 })
}

async function launch(dataDir: string, errors: string[], academy: MockModel): Promise<{ app: ElectronApplication; page: Page }> {
  // Only a QA build reads these two: the local Capri Academy and the public half of its test key.
  const env = { ...process.env, XDG_CONFIG_HOME: dataDir, CAPRI_ACADEMY_URL: academy.academyUrl, CAPRI_ACADEMY_KEY: academy.academy.key.spki } as Record<
    string,
    string
  >
  delete env.ELECTRON_RENDERER_URL
  const app = await electron.launch({
    args: [ROOT, ...HEADLESS, `--user-data-dir=${dataDir}`, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    cwd: ROOT,
    env,
    timeout: 30_000
  })
  const watch = (w: Page) => {
    w.on('console', (m) => {
      if (m.type() === 'error') errors.push(`${w.url().split('/').pop()}: ${m.text()}`)
    })
    w.on('pageerror', (e) => errors.push(`${w.url().split('/').pop()}: ${e.message}`))
  }
  app.on('window', watch)
  const page = await app.firstWindow()
  for (const w of app.windows()) if (w !== page) watch(w)
  watch(page)
  await page.waitForLoadState('domcontentloaded')
  // The side bar once set up, the login screen or the first step of onboarding before that.
  await page.locator('aside nav, .onb').first().waitFor()
  return { app, page }
}

export const test = base.extend<{ capri: Capri; settings: Record<string, unknown>; signedIn: boolean }>({
  settings: [{}, { option: true }],
  /** Most specs start signed in; the login specs start on the login screen. */
  signedIn: [true, { option: true }],
  capri: async ({ settings, signedIn }, use) => {
    assertQaBuild()
    const model = new MockModel()
    await model.start()
    const dataDir = mkdtempSync(join(tmpdir(), 'capri-e2e-'))
    seed(dataDir, model.baseUrl, settings)
    const errors: string[] = []
    let { app, page } = await launch(dataDir, errors, model)
    if (signedIn) await signIn(page)
    const capri: Capri = {
      get app() {
        return app
      },
      get page() {
        return page
      },
      model,
      academy: model.academy,
      dataDir,
      errors,
      async restart() {
        await app.close()
        ;({ app, page } = await launch(dataDir, errors, model))
      },
      async stubOpenExternal() {
        await app.evaluate(({ shell }) => {
          const g = globalThis as unknown as { __opened: string[] }
          g.__opened = []
          shell.openExternal = (async (url: string) => {
            g.__opened.push(url)
          }) as typeof shell.openExternal
        })
      },
      async opened() {
        return app.evaluate(() => (globalThis as unknown as { __opened?: string[] }).__opened ?? [])
      },
      async signIn() {
        await signIn(page)
      },
      async stubOpenDialog(paths) {
        await app.evaluate(({ dialog }, filePaths) => {
          dialog.showOpenDialog = (async () => ({ canceled: false, filePaths })) as typeof dialog.showOpenDialog
        }, paths)
      },
      async stubSaveDialog(path) {
        await app.evaluate(({ dialog }, filePath) => {
          dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
        }, path)
      },
      async go(name) {
        // The Settings page has a navigation of its own (its tabs), so I look in the side bar only.
        await page.getByRole('complementary').getByRole('navigation').getByRole('button', { name, exact: true }).click()
      },
      async resize(width, height) {
        await app.evaluate(
          ({ BrowserWindow }, [w, h]) => {
            BrowserWindow.getAllWindows()
              .find((win) => win.webContents.getURL().includes('index.html'))
              ?.setSize(w, h)
          },
          [width, height] as const
        )
        // On Windows with a fractional display scale (125%, 150%) Electron itself grows a framed window by up to
        // 2 DIP after setSize(): getSize() then reports 1182×782 for 1180×780. I allow exactly that rounding there,
        // and keep the exact check everywhere else.
        const slack = await app.evaluate(({ screen }) => (process.platform === 'win32' && screen.getPrimaryDisplay().scaleFactor % 1 !== 0 ? 2 : 0))
        await expect
          .poll(() => page.evaluate(([w, s]) => window.outerWidth >= w && window.outerWidth - w <= s, [width, slack] as const), {
            message: `window width ${width} (+${slack})`
          })
          .toBe(true)
      },
      async overlay() {
        const find = () => app.windows().find((w) => w.url().includes('overlay.html'))
        return find() ?? (await app.waitForEvent('window', { predicate: (w) => w.url().includes('overlay.html') }))
      }
    }
    await use(capri)
    await app.close().catch(() => {})
    await model.stop()
    rmSync(dataDir, { recursive: true, force: true })
  }
})

export { expect }
