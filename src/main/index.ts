import { detectUiLang, profileName, setLang, t, tk } from '@shared/i18n'
import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  safeStorage,
  screen,
  session,
  shell,
  Tray,
  WebContentsView
} from 'electron'
import { renewScript, STUDIO_PARTITION, studioAllows, studioOrigin, studioRect, studioScreen, studioUrl } from './studio'
import type { StudioRect } from '@shared/copilot'
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { lstat } from 'node:fs/promises'
import { cpus, homedir, release, totalmem, userInfo } from 'node:os'
import { basename, isAbsolute, join } from 'node:path'
import type { PrivacyPane } from '@shared/media'
import type {
  AnswerKind,
  AppSnapshot,
  AsrInstallResult,
  DeepPartial,
  DefenseMode,
  ImportReport,
  Lang,
  ModelRole,
  OutgoingPreview,
  Profile,
  ProviderConfig,
  ScreenTask,
  Settings,
  ShortcutAction,
  ShortcutResult,
  Source
} from '@shared/types'
import { AsrAssets, type AsrBackend } from './asr/assets'
import { fallbackNotifier } from './audioNotice'
import { NativeLoopback } from './audio/loopback'
import { SYSTEM_FALLBACK } from '@shared/loopback'
import { AsrManager } from './asr/manager'
import { checkEnvironment, checkServer, systemPreflightDeps, type EnvFacts } from './asr/preflight'
import { SileroGate } from './asr/silero'
import { BudgetManager } from './budget/budget'
import { extractInProcess } from './context/import-host'
import { LOCAL_TEMPLATES } from './context/local-templates'
import { MAX_CHARS } from './context/importers'
import { stopImports } from './context/isolate'
import { chunkText } from './context/retrieval'
import { estimateTokens } from './context/budget'
import { LIMITS, readMaterial, safeName, SkipError, STUDY_EXTENSIONS, walkFolder } from './context/study'
import { runDiagnostics } from './diagnostics'
import { exportSession } from './export'
import { bypassProxyForLoopback, forbiddenSwitch, ignoreDevServer, requireValidCertificates } from './lockdown'
import { buildReport } from './report'
import { ensureMicrophone, mediaAccess, openPrivacyPane, screenSources } from './media/permissions'
import { checkEndpoint, NetGuard } from './net/guard'
import { PRESETS } from './providers/presets'
import { ProviderRegistry } from './providers/registry'
import { runStream } from './providers/runner'
import { qaDataDir } from './qaData'
import { Ocr } from './screen/ocr'
import { msgStatus, SessionManager } from './session/manager'
import { SpeechSettler } from './session/settle'
import { Db } from './storage/db'
import { DrillRunner } from './drill'
import { defenseSync, workspaceName } from './workspaces'
import { redact, redactDeep } from './storage/redact'
import { SecretStore, type Cipher } from './storage/secrets'
import { ACADEMY_URL, AcademyClient, AcademyError } from './license/academy'
import { LicenseManager } from './license/manager'
import { LicenseStore } from './license/store'
import { ACADEMY_KEY, kidOf } from './license/verifier'
import { normalizeAccelerator } from '@shared/shortcuts'
import { isDefenseMode, isRefineAction, isRefineSource, MODE_ICON, MODE_LABEL, SCREEN_TASKS } from '@shared/modes'
import { flag, num, oneOf, str } from './ipcArgs'
import { SettingsStore } from './storage/settings'
import { appIcon, trayTemplateIcon } from './util/png'
import { createDashboard, createOverlay, createPicker, displayProtectionSupported, sanitizeBounds } from './windows/windows'

bypassProxyForLoopback(process.env)
// Chromium opens the debugging port only after this script has run, so leaving here means it never opens.
if (forbiddenSwitch(app, __COPILOT_QA__)) process.exit(1)
ignoreDevServer(app, process.env)
requireValidCertificates(app, process.env)
app.setAppUserModelId(__COPILOT_QA__ ? 'app.capri-copilot.qa' : 'app.capri-copilot')
// I keep runtime data outside OneDrive/Cyrillic paths: whisper.cpp opens model files with ANSI APIs.
// Capri CoPilot starts with a data folder of its own: documents of the earlier app version never become study materials.
const dataHome = app.getPath('appData')
const appData = join(dataHome, 'capri-copilot')
const qaData = __COPILOT_QA__
  ? qaDataDir({ switched: app.commandLine.getSwitchValue('user-data-dir'), appData: dataHome, home: homedir(), ownHome: userInfo().homedir })
  : null
app.setPath('userData', qaData ?? appData)
// I key the lock by userData, so it has to come after setPath; app.quit() alone would leave this module
// running, and a second instance would run migrations and mark the live session as interrupted.
if (!app.requestSingleInstanceLock()) process.exit(0)

const dataDir = app.getPath('userData')
const loopbackExe = app.isPackaged ? join(process.resourcesPath, 'loopback.exe') : join(app.getAppPath(), 'resources/bin/loopback.exe')
const systemAudio = new NativeLoopback(loopbackExe, (kind, data) => log(kind, data))
mkdirSync(dataDir, { recursive: true })

const guard = new NetGuard()
const settings = new SettingsStore(join(dataDir, 'settings.json'), join(dataDir, 'providers.json'), detectUiLang(app.getPreferredSystemLanguages()))
setLang(settings.get().uiLang)
const db = new Db(join(dataDir, 'capri.db'))
const interrupted = db.recoverInterrupted()
let secrets: SecretStore
let license: LicenseManager
let registry: ProviderRegistry
let asr: AsrManager
let assets: AsrAssets
let ocr: Ocr
let sessionMgr: SessionManager
let drills: DrillRunner
let budget: BudgetManager

let dashboard: BrowserWindow | null = null
let overlay: BrowserWindow | null = null
let picker: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false
const settler = new SpeechSettler({
  cut: (id, sources, when) => {
    if (!dashboard || dashboard.isDestroyed()) return false
    dashboard.webContents.send('km:capture', { action: 'cut', id, sources, when })
    return true
  },
  transcribed: (sources) => asr.settled(sources)
})
const shortcutConflicts: string[] = []
// The last ASR environment check, for the diagnostics report.
let lastEnv: EnvFacts | null = null

function log(kind: string, data: unknown): void {
  try {
    db.logDiag(kind, redactDeep(data))
  } catch {
    // I never let diagnostics break the app
  }
}

process.on('uncaughtException', (e) => log('uncaught', { message: redact(String(e?.stack ?? e)) }))
process.on('unhandledRejection', (e) => log('unhandled', { message: redact(String((e as Error)?.stack ?? e)) }))

function s(): Settings {
  return settings.get()
}

function ensureDefaultProfile(): void {
  if (!db.listProfiles().length) {
    db.upsertProfile({ id: 'default', name: t('Основной'), style: 'natural', assignment: '', notes: '' })
  }
}

function profile(): Profile {
  const all = db.listProfiles()
  const p = all.find((p) => p.id === s().activeProfileId) ?? all[0]
  return { ...p, name: profileName(p) }
}

/** A workspace id from the renderer has to name a workspace that exists. */
function courseId(id: unknown): string {
  if (typeof id !== 'string' || !db.listProfiles().some((p) => p.id === id)) throw new Error(t('Профиль предмета не найден'))
  return id
}

function workspace(id: string): Profile {
  const p = db.listProfiles().find((x) => x.id === courseId(id))!
  return { id: p.id, name: p.name, style: p.style, assignment: p.assignment, notes: p.notes }
}

/** Names as the student sees them (the default workspace is translated), except the one being renamed. */
function takenNames(except?: string): string[] {
  return db
    .listProfiles()
    .filter((p) => p.id !== except)
    .map(profileName)
}

const STYLES = new Set<Profile['style']>(['short', 'natural', 'academic', 'simple'])
const MAX_ASSIGNMENT = 200_000
const MAX_NOTES = 20_000

/** The renderer is not trusted with sizes or enum values: only known fields of the right type change, the rest stays. */
function withContent(p: Profile, fields: unknown): Profile {
  const f = fields && typeof fields === 'object' ? (fields as Record<string, unknown>) : {}
  const text = (v: unknown, max: number, keep: string) => (typeof v === 'string' ? v.slice(0, max) : keep)
  return {
    ...p,
    style: STYLES.has(f.style as Profile['style']) ? (f.style as Profile['style']) : p.style,
    assignment: text(f.assignment, MAX_ASSIGNMENT, p.assignment),
    notes: text(f.notes, MAX_NOTES, p.notes)
  }
}

/** The active workspace and the settings agree on the defense mode and answer language (see defenseSync). */
function syncWorkspaceDefense(prev: Settings | null): void {
  const sync = defenseSync(prev, s(), db.listProfiles())
  if (sync.kind === 'apply') settings.patch({ defenseMode: sync.defenseMode, answerLang: sync.answerLang })
  else if (sync.kind === 'save') db.setDefense(sync.id, sync.defenseMode, sync.answerLang)
}

/**
 * Switches the subject workspace: its materials, assignment, defense mode and answer language follow. Not during a
 * session: the answers of a running defense must not change their materials halfway through.
 */
function activateWorkspace(id: string): void {
  if (id === s().activeProfileId) return
  if (sessionMgr.active) throw new Error(t('Остановите сессию, чтобы переключить профиль предмета.'))
  const prev = structuredClone(s())
  settings.patch({ activeProfileId: id })
  applySettings(prev)
}

/** One file at a time, each in its own transaction: a big batch never holds every text in memory, and one bad file skips alone. */
async function importFiles(profileId: string, files: { abs: string; name: string }[], report: ImportReport): Promise<void> {
  for (const f of files) {
    try {
      const m = await readMaterial(f.abs, f.name, extractInProcess)
      db.addDocument(
        { id: randomUUID(), profileId, name: m.name, kind: m.kind, lang: m.lang, body: m.body, lines: m.lines, tokens: m.tokens },
        m.chunks.map((c) => ({ id: randomUUID(), ...c }))
      )
      report.added.push({ name: m.name, kind: m.kind, tokens: m.tokens })
      if (m.warning) report.warnings.push(`${m.name}: ${m.warning}`)
    } catch (e) {
      if (!(e instanceof SkipError)) log('import_error', { message: redact(String((e as Error)?.message ?? e)) })
      report.skipped.push({ name: f.name, reason: e instanceof SkipError ? e.message : t('Не удалось импортировать') })
    }
  }
}

/** Files and folders picked in a dialog or dropped on the window. A folder keeps its name in front of every relative path. */
async function importPaths(profileId: string, paths: string[]): Promise<ImportReport> {
  const report: ImportReport = { added: [], skipped: [], warnings: [], truncated: false }
  const loose: { abs: string; name: string }[] = []
  for (const p of paths.slice(0, LIMITS.maxFiles)) {
    const st = await lstat(p).catch(() => null)
    if (!st || st.isSymbolicLink()) {
      report.skipped.push({ name: safeName(p), reason: t('Файл не найден') })
      continue
    }
    if (st.isDirectory()) {
      const folder = safeName(p)
      const w = await walkFolder(p)
      await importFiles(
        profileId,
        w.files.map((f) => ({ abs: f.abs, name: `${folder}/${f.rel}` })),
        report
      )
      report.skipped.push(...w.skipped.map((x) => ({ ...x, name: `${folder}/${x.name}` })))
      report.truncated ||= w.truncated
    } else if (st.isFile()) loose.push({ abs: p, name: safeName(p) })
  }
  await importFiles(profileId, loose, report)
  sessionMgr.reloadKnowledge()
  return report
}

// I coalesce the snapshot broadcast: streaming emits per token, the UI needs ≤ 30 fps.
let emitTimer: NodeJS.Timeout | null = null
function emit(): void {
  if (emitTimer) return
  emitTimer = setTimeout(() => {
    emitTimer = null
    const snap: AppSnapshot = sessionMgr.snap
    for (const w of [dashboard, overlay]) if (w && !w.isDestroyed()) w.webContents.send('km:snapshot', snap)
  }, 33)
}

function broadcast(channel: string, payload: unknown): void {
  for (const w of [dashboard, overlay]) if (w && !w.isDestroyed()) w.webContents.send(channel, payload)
}

function asrConfig() {
  const a = s().asr
  const language: 'auto' | Lang = a.language
  return { backend: a.backend as AsrBackend, model: a.model, language, vocabulary: a.vocabulary, threads: a.threads }
}

function updateLlmStatus(): void {
  const st = s()
  const quick = registry.resolve('quick_answer', st)
  const vision = registry.resolve('vision', st)
  const tOk = quick ? registry.textOk.get(`${quick.cfg.id}/${quick.model}`) : undefined
  sessionMgr.snap.status.llm = quick
    ? {
        state: st.offline && !quick.isLocal ? 'error' : tOk ? 'ok' : tOk === false ? 'error' : 'warn',
        label: [
          quick.cfg.label,
          quick.model,
          quick.isLocal ? t('локально') : t('облако'),
          tOk === undefined ? t('не проверено') : tOk ? '' : t('последний запрос с ошибкой')
        ]
          .filter(Boolean)
          .join(' · ')
      }
    : { state: 'warn', label: t('модель не выбрана') }
  const vOk = vision ? registry.visionOk.get(`${vision.cfg.id}/${vision.model}`) : undefined
  sessionMgr.snap.status.vision = vision
    ? {
        state: vOk === false ? 'error' : vOk ? 'ok' : 'warn',
        label: vOk ? vision.model : `${vision.model} · ${vOk === false ? t('проверка не пройдена') : t('не проверено')}`
      }
    : { state: ocr.installed() ? 'warn' : 'off', label: ocr.installed() ? t('только локальный OCR') : t('выкл.') }
  sessionMgr.snap.status.network = st.offline ? { state: 'warn', label: t('офлайн-режим: внешние вызовы заблокированы') } : { state: 'ok', label: t('онлайн') }
  emit()
}

function applySettings(prev: Settings | null): void {
  syncWorkspaceDefense(prev)
  const st = s()
  setLang(st.uiLang)
  if (prev && prev.uiLang !== st.uiLang) {
    refreshTray()
    applyProtection()
    sessionMgr.retranslateStatuses()
  }
  guard.setOffline(st.offline)
  budget.update(st.budget, st.pricing)
  asr.setConfig(asrConfig())
  sessionMgr.settingsChanged()
  if (!prev || prev.activeProfileId !== st.activeProfileId || prev.contextBudget !== st.contextBudget) sessionMgr.reloadKnowledge()
  if (!prev || JSON.stringify(prev.shortcuts) !== JSON.stringify(st.shortcuts)) registerShortcuts()
  if (overlay && prev) {
    const o = st.overlay
    overlay.setAlwaysOnTop(o.pinned, 'screen-saver')
    if (prev.overlay.protect !== o.protect) applyProtection()
  }
  if (!prev || prev.window.protectFromCapture !== st.window.protectFromCapture) applyWindowProtection()
  updateLlmStatus()
  broadcast('km:settings', st)
}

// Windows gives no feedback on whether a capture tool honours the flag, so I never show 'set' as a green guarantee.
function applyProtection(): void {
  const want = s().overlay.protect
  const supported = displayProtectionSupported()
  const live = !!overlay && !overlay.isDestroyed()
  if (live) overlay!.setContentProtection(want && supported)
  sessionMgr.setStatus(
    'protection',
    !want
      ? { state: 'off', label: t('выкл.') }
      : !supported
        ? { state: 'error', label: t('не поддерживается этой версией Windows') }
        : live
          ? { state: 'warn', label: t('флаг установлен — работает не со всеми программами захвата, проверьте у получателя') }
          : { state: 'warn', label: t('включится при показе подсказок') }
  )
}

function ensureOverlay(): BrowserWindow {
  if (overlay && !overlay.isDestroyed()) return overlay
  overlay = createOverlay(s().overlay)
  let saveTimer: NodeJS.Timeout | null = null
  const save = () => {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      if (!overlay || overlay.isDestroyed()) return
      const b = overlay.getBounds()
      settings.patch({ overlay: { bounds: b, displayId: screen.getDisplayMatching(b).id } })
    }, 400)
  }
  overlay.on('moved', save)
  overlay.on('resized', save)
  overlay.on('closed', () => {
    overlay = null
    sessionMgr.setStatus('overlay', msgStatus('off', tk('скрыт')))
  })
  overlay.webContents.once('did-finish-load', () => {
    overlay?.webContents.send('km:settings', s())
    overlay?.webContents.send('km:snapshot', sessionMgr.snap)
  })
  applyProtection()
  return overlay
}

function showOverlay(): void {
  const w = ensureOverlay()
  w.setBounds(sanitizeBounds(w.getBounds()))
  // I show it inactive so the foreground window (IDE, Zoom) keeps keyboard focus (spike S1).
  w.showInactive()
  sessionMgr.setStatus('overlay', msgStatus('ok', s().overlay.expanded ? tk('развёрнут') : tk('компактный')))
}

function toggleOverlay(): void {
  if (overlay?.isVisible()) {
    overlay.hide()
    sessionMgr.setStatus('overlay', msgStatus('off', tk('скрыт')))
  } else showOverlay()
}

function showDashboard(): void {
  if (!dashboard || dashboard.isDestroyed()) dashboard = makeDashboard()
  if (dashboard.isMinimized()) dashboard.restore()
  dashboard.show()
  dashboard.focus()
}

function makeDashboard(): BrowserWindow {
  const w = createDashboard()
  w.on('closed', () => systemAudio.stopAll())
  w.webContents.on('render-process-gone', () => systemAudio.stopAll())
  w.webContents.on('did-start-loading', () => systemAudio.stopAll())
  let trayHintShown = false
  const toTray = () => {
    w.hide()
    // I nudge once so the window doesn't just "vanish" the first time.
    if (!trayHintShown && tray) {
      trayHintShown = true
      tray.displayBalloon?.({ title: 'Capri CoPilot', content: t('Свёрнуто в трей. Нажмите значок, чтобы открыть.') })
    }
  }
  w.on('close', (e) => {
    // I hide to tray on close unless the user is quitting; the session (and its capture) keeps running.
    if (!quitting && (s().window.minimizeToTray || sessionMgr.active)) {
      e.preventDefault()
      toTray()
    }
  })
  // 'minimize' fires after the fact and preventDefault is unreliable, so I hide the already-minimized window instead.
  w.on('minimize', () => {
    if (!quitting && s().window.minimizeToTray) toTray()
  })
  w.on('closed', () => {
    dashboard = null
    if (!quitting) app.quit()
  })
  w.setContentProtection(s().window.protectFromCapture && displayProtectionSupported())
  return w
}

// I tie the main window and the region picker to one flag; the overlay keeps its own (overlay.protect).
function applyWindowProtection(): void {
  const want = s().window.protectFromCapture && displayProtectionSupported()
  if (dashboard && !dashboard.isDestroyed()) dashboard.setContentProtection(want)
  if (picker && !picker.isDestroyed()) picker.setContentProtection(want)
}

function afterStart(id: string, mode: 'practice' | 'live' | 'meeting'): string {
  // A drill still being made would hold one of the request slots the answers of the defense need.
  drills.cancel()
  asr.resetSession()
  void asr.ensure()
  warmLocalModel()
  dashboard?.webContents.send('km:capture', { action: 'start', sessionId: id, startedAt: Date.now() - sessionMgr.sessionClockMs() })
  if (mode !== 'meeting') showOverlay()
  refreshTray()
  return id
}

/**
 * The prompt texts of this moment: Capri Cloud uses the signed envelope; local mode uses the open-source defaults shipped
 * with the app (local-templates.ts) and the student's own provider key.
 */
function promptTemplates(): ReturnType<LicenseManager['templates']> {
  return license.templates() ?? (s().appMode === 'local' ? LOCAL_TEMPLATES : null)
}

/** Answers use the prompt templates of the signed session envelope (or the local defaults): otherwise the dashboard opens on the login. */
function licensed(): boolean {
  if (promptTemplates()) return true
  showDashboard()
  return false
}

function needLicense(): void {
  if (!licensed()) throw new Error(t('Войдите через Telegram: ответы и прогон доступны с Capri Academy Pro'))
}

function startSession(mode: 'practice' | 'live' | 'meeting'): string {
  return afterStart(sessionMgr.start({ mode }), mode)
}

function resumeSession(): string | null {
  const r = db.lastResumable()
  if (!r) return null
  return afterStart(sessionMgr.continuePrevious(db.sessionSegments(r.id), r.mode), r.mode)
}

// A cold local model costs 20–60 s on its first request, so I load it while the user is still settling in.
function warmLocalModel(): void {
  const t = registry.resolve('quick_answer', s())
  if (!t?.isLocal) return
  void runStream(
    t.adapter,
    { model: t.model, messages: [{ role: 'user', content: 'OK' }], maxTokens: 1, temperature: 0 },
    AbortSignal.timeout(120_000),
    { onText: () => {} },
    { timeoutMs: 120_000, retries: 0 }
  ).catch(() => {})
}

function stopSession(): void {
  sessionMgr.stop()
  dashboard?.webContents.send('km:capture', { action: 'stop' })
  refreshTray()
}

function toggleListen(): void {
  if (!sessionMgr.active) {
    if (licensed()) startSession('live')
    return
  }
  if (sessionMgr.snap.listening) {
    sessionMgr.pause()
    dashboard?.webContents.send('km:capture', { action: 'pause' })
  } else {
    sessionMgr.resume()
    dashboard?.webContents.send('km:capture', { action: 'resume' })
  }
  refreshTray()
}

function panic(): void {
  sessionMgr.panic()
  asr.stop()
  dashboard?.webContents.send('km:capture', { action: 'stop' })
  overlay?.hide()
  picker?.close()
  refreshTray()
  // Opt-in: emergency stop leaves nothing running — the whole app quits after capture is down.
  if (s().window.panicQuits) {
    quitting = true
    app.quit()
  }
}

const SHORTCUT_ACTIONS: Record<ShortcutAction, () => void> = {
  toggleOverlay,
  toggleListen,
  answerNow: () => sessionMgr.answerNow('say', 'hotkey'),
  snapRegion: () => void beginRegion(),
  scrollUp: () => overlay?.webContents.send('km:scroll', -1),
  scrollDown: () => overlay?.webContents.send('km:scroll', 1),
  expand: () => {
    const expanded = !s().overlay.expanded
    settings.patch({ overlay: { expanded } })
    broadcast('km:settings', s())
    if (expanded && !sessionMgr.snap.answers.deep) sessionMgr.answerNow('deep', 'hotkey')
  },
  modeLab: () => setDefenseMode('lab'),
  modeHomework: () => setDefenseMode('homework'),
  modeModule: () => setDefenseMode('module'),
  panic
}

/** From the global hotkeys: the window may be hidden, so the overlay says which mode is on now. */
function setDefenseMode(mode: DefenseMode): void {
  if (s().defenseMode !== mode) {
    const prev = structuredClone(s())
    settings.patch({ defenseMode: mode })
    applySettings(prev)
  }
  sessionMgr.notice(t('Режим: {mode}', { mode: `${MODE_ICON[mode]} ${t(MODE_LABEL[mode])}` }))
}

/** I register OS hotkeys, not a keyboard hook, so nothing can leak if the app crashes (FR-O05). */
/** Tries the combination with Electron before it is saved: a rejected or taken one must not replace a working binding. */
function setShortcut(action: ShortcutAction, accel: string): ShortcutResult {
  if (!(action in SHORTCUT_ACTIONS) || typeof accel !== 'string' || !accel || accel.length > 60) return { ok: false, reason: 'invalid' }
  const cur = s().shortcuts
  const norm = normalizeAccelerator(accel)
  const other = (Object.keys(cur) as ShortcutAction[]).find((a) => a !== action && cur[a] && normalizeAccelerator(cur[a]) === norm)
  if (other) return { ok: false, reason: 'duplicate', other }
  if (norm === normalizeAccelerator(cur[action])) return { ok: true }
  let taken: boolean
  try {
    taken = !globalShortcut.register(accel, SHORTCUT_ACTIONS[action])
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (taken) return { ok: false, reason: 'busy' }
  // registerShortcuts below re-registers everything, so the trial registration goes away first.
  globalShortcut.unregister(accel)
  const prev = structuredClone(s())
  settings.patch({ shortcuts: { [action]: accel } })
  applySettings(prev)
  return { ok: true }
}

function registerShortcuts(): void {
  globalShortcut.unregisterAll()
  shortcutConflicts.length = 0
  for (const [action, accel] of Object.entries(s().shortcuts) as [ShortcutAction, string][]) {
    if (!accel) continue
    try {
      if (!globalShortcut.register(accel, SHORTCUT_ACTIONS[action])) shortcutConflicts.push(t('{accel} ({action}) занято другой программой', { accel, action }))
    } catch {
      shortcutConflicts.push(t('{accel} ({action}) — некорректное сочетание', { accel, action }))
    }
  }
  if (shortcutConflicts.length) log('shortcut_conflicts', shortcutConflicts)
}

const SCREEN_DENIED = tk('Снимки экрана выключены — разрешите их в «Настройки → Приватность»')

async function beginRegion(): Promise<void> {
  if (picker) return
  if (!s().consent.screen) {
    sessionMgr.notice(t(SCREEN_DENIED))
    return
  }
  const cursor = screen.getCursorScreenPoint()
  const display = screen.getDisplayNearestPoint(cursor)
  const overlayWasVisible = !!overlay?.isVisible()
  // On macOS the flag is no promise, so there I hide the hints before a screenshot anyway.
  const protectedOverlay = s().overlay.protect && displayProtectionSupported() && process.platform !== 'darwin'
  if (overlayWasVisible && !protectedOverlay) overlay!.hide()
  try {
    const size = { width: Math.round(display.size.width * display.scaleFactor), height: Math.round(display.size.height * display.scaleFactor) }
    const sources = await screenSources({ types: ['screen'], thumbnailSize: size })
    const src = sources.find((x) => x.display_id === String(display.id)) ?? sources[0]
    if (!src) throw new Error(t('Не удалось получить изображение экрана'))
    const dataUrl = src.thumbnail.toDataURL()
    picker = createPicker(display)
    applyWindowProtection()
    picker.on('closed', () => {
      picker = null
      if (overlayWasVisible && !protectedOverlay) overlay?.showInactive()
    })
    picker.webContents.once('did-finish-load', () => {
      picker?.webContents.send('km:picker-init', {
        dataUrl,
        scale: display.scaleFactor,
        hasVision: !!registry.resolve('vision', s()),
        ocr: ocr.installed(),
        uiLang: s().uiLang
      })
      picker?.show()
      picker?.focus()
    })
  } catch (e) {
    if (overlayWasVisible && !protectedOverlay) overlay?.showInactive()
    sessionMgr.notice(e instanceof Error ? e.message : String(e))
  }
}

async function submitRegion(pngBase64: string, task: ScreenTask, withCode: boolean, codeLang: string): Promise<void> {
  picker?.close()
  if (!s().consent.screen) {
    sessionMgr.notice(t(SCREEN_DENIED))
    return
  }
  await solveImage(nativeImage.createFromBuffer(Buffer.from(pngBase64, 'base64')), task, withCode, codeLang, 'screen')
}

// Bigger than any screenshot a student pastes; the renderer converts and shrinks images before they get here.
const MAX_IMAGE_BYTES = 20 * 1024 * 1024
const IMAGE_MAGIC: Buffer[] = [Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from([0xff, 0xd8, 0xff])]

/** An image the student pasted or attached: PNG or JPEG bytes, checked here, never trusted from the page. */
async function submitImage(bytes: unknown): Promise<void> {
  const buf = bytes instanceof Uint8Array ? Buffer.from(bytes) : bytes instanceof ArrayBuffer ? Buffer.from(new Uint8Array(bytes)) : null
  if (!buf || !buf.length || buf.length > MAX_IMAGE_BYTES || !IMAGE_MAGIC.some((m) => buf.subarray(0, m.length).equals(m))) {
    sessionMgr.notice(t('Это не изображение PNG или JPEG (или оно больше 20 МБ)'))
    return
  }
  await solveImage(nativeImage.createFromBuffer(buf), 'solve', false, '', 'image')
}

/** Ctrl+V in the overlay or the button: the image is read from the clipboard here, not sent by the page. */
async function submitClipboardImage(): Promise<void> {
  let png: Buffer | null = null
  try {
    for (const item of await clipboard.read()) {
      const type = item.types.find((x) => x === 'image/png' || x === 'image/jpeg')
      if (!type) continue
      const blob = await item.getType(type)
      png = Buffer.from(await blob.arrayBuffer())
      break
    }
  } catch (e) {
    log('clipboard_read_failed', { message: e instanceof Error ? e.message : String(e) })
  }
  if (!png || png.length > MAX_IMAGE_BYTES) {
    sessionMgr.notice(t('В буфере обмена нет изображения. Скопируйте снимок экрана (Win+Shift+S) или картинку и повторите.'))
    return
  }
  await solveImage(nativeImage.createFromBuffer(png), 'solve', false, '', 'image')
}

/** The vision model when there is a working one, otherwise local OCR of the text in the image. */
async function solveImage(source: Electron.NativeImage, task: ScreenTask, withCode: boolean, codeLang: string, origin: 'screen' | 'image'): Promise<void> {
  if (source.isEmpty()) {
    sessionMgr.notice(t('Не удалось прочитать изображение'))
    return
  }
  let img = source
  const { width, height } = img.getSize()
  // Vision models read about 1.5 megapixels; a larger image only costs more tokens and time.
  if (width > 1600) img = img.resize({ width: 1600, quality: 'best' })
  if (img.getSize().height > 2400) img = img.resize({ height: 2400, quality: 'best' })
  const png = img.toPNG()
  log('image', { origin, task, width, height, bytes: png.length })
  const target = registry.resolve('vision', s())
  const visionKnownBad = target ? registry.visionOk.get(`${target.cfg.id}/${target.model}`) === false : true
  if (target && !visionKnownBad) {
    await sessionMgr.screen({ mime: 'image/png', base64: png.toString('base64') }, null, task, withCode, codeLang, origin)
    return
  }
  try {
    sessionMgr.notice(t('Модель без vision — использован локальный OCR (качество зависит от чёткости текста)'))
    const text = await ocr.recognize(png)
    await sessionMgr.screen(null, text || t('(OCR не нашёл текста)'), task, withCode, codeLang, origin)
  } catch (e) {
    sessionMgr.notice(t('Снимок не отправлен: {v}', { v: e instanceof Error ? e.message : String(e) }))
  }
}

function outgoingPreview(): OutgoingPreview {
  const st = s()
  const roles: ModelRole[] = ['quick_answer', 'deep_answer', 'vision']
  const seen = new Map<string, OutgoingPreview['recipients'][number]>()
  for (const r of roles) {
    const t = registry.resolve(r, st)
    if (t) seen.set(t.cfg.id, { label: t.cfg.label, baseUrl: t.cfg.baseUrl, local: t.isLocal })
  }
  return {
    recipients: [...seen.values()],
    items: [
      t('Аудио не покидает компьютер — распознаётся локально (whisper.cpp)'),
      t(
        'Провайдеру ответов уходит: текст текущего вопроса, последние минуты транскрипта, задание и учебные материалы курса (целиком или подходящие фрагменты) и заметки'
      ),
      t('Снимки экрана — только после вашего выделения и подтверждения'),
      st.history && st.consent.history ? t('История сохраняется только на этом компьютере (SQLite)') : t('История не сохраняется')
    ]
  }
}

function trayImage(icon: Electron.NativeImage): Electron.NativeImage {
  if (process.platform !== 'darwin') return icon.resize({ width: 16, height: 16 })
  const img = nativeImage.createEmpty()
  img.addRepresentation({ scaleFactor: 1, buffer: trayTemplateIcon(18) })
  img.addRepresentation({ scaleFactor: 2, buffer: trayTemplateIcon(36) })
  img.setTemplateImage(true)
  return img
}

function refreshTray(): void {
  if (!tray) return
  const active = sessionMgr.active
  tray.setToolTip(active ? (sessionMgr.snap.listening ? t('Capri CoPilot — слушает') : t('Capri CoPilot — пауза')) : 'Capri CoPilot')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: t('Открыть Capri CoPilot'), click: showDashboard },
      { label: t('Показать/скрыть подсказки'), click: toggleOverlay },
      active
        ? { label: sessionMgr.snap.listening ? t('Пауза') : t('Продолжить'), click: toggleListen }
        : {
            label: t('Начать сессию'),
            click: () => {
              if (licensed()) startSession('live')
            }
          },
      ...(active ? [{ label: t('Завершить сессию'), click: stopSession }] : []),
      { type: 'separator' },
      { label: t('Аварийная остановка'), click: panic },
      { label: t('Выход'), click: () => app.quit() }
    ])
  )
}

function lockDownSessions(): void {
  const dev = process.env.ELECTRON_RENDERER_URL
  const devOrigin = dev ? new URL(dev).origin : null
  // I never let the UI touch the network: provider calls go through main → NetGuard only.
  session.defaultSession.webRequest.onBeforeRequest((details, cb) => {
    const u = details.url
    const allowed =
      u.startsWith('file:') ||
      u.startsWith('devtools:') ||
      u.startsWith('data:') ||
      u.startsWith('blob:') ||
      u.startsWith('chrome-extension:') ||
      (devOrigin !== null && (u.startsWith(devOrigin) || u.startsWith(devOrigin.replace('http', 'ws'))))
    if (!allowed) log('renderer_blocked', { url: u.split('?')[0] })
    cb({ cancel: !allowed })
  })
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb, details) => {
    if (process.platform === 'darwin' && permission === 'media' && 'mediaTypes' in details && details.mediaTypes?.includes('audio')) {
      void ensureMicrophone().then(cb)
      return
    }
    cb(permission === 'media' || permission === 'display-capture' || permission === 'clipboard-sanitized-write')
  })
  session.defaultSession.setDisplayMediaRequestHandler(
    (_req, cb) => {
      void screenSources({ types: ['screen'] }).then(
        // I use only the audio loopback; the renderer stops the video track immediately.
        (sources) => cb(sources[0] ? { video: sources[0], audio: 'loopback' } : {}),
        (e: unknown) => {
          log('display_media_fail', { message: e instanceof Error ? e.message : String(e), access: mediaAccess().screen })
          // Without an answer getDisplayMedia() in the renderer would wait forever.
          cb(null)
        }
      )
    },
    { useSystemPicker: false }
  )
  app.on('web-contents-created', (_e, wc) => {
    wc.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\//.test(url)) void shell.openExternal(url)
      return { action: 'deny' }
    })
    wc.on('will-navigate', (e, url) => {
      if (!devOrigin || !url.startsWith(devOrigin)) e.preventDefault()
    })
  })
}

async function hasNvidia(): Promise<boolean> {
  const info = (await app.getGPUInfo('basic')) as { gpuDevice?: { vendorId: number; active?: boolean }[] }
  return (info.gpuDevice ?? []).some((g) => g.vendorId === 0x10de)
}

function handle(channel: string, fn: (...args: never[]) => unknown): void {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return { ok: true, value: await (fn as (...a: unknown[]) => unknown)(...args) }
    } catch (e) {
      const message = redact(e instanceof Error ? e.message : String(e))
      log('ipc_error', { channel, message })
      return { ok: false, error: message }
    }
  })
}

function registerIpc(): void {
  for (const action of ['devices', 'start', 'stop'] as const) {
    ipcMain.handle(`km:system-audio:${action}`, async (event, token: string, deviceId: string) => {
      if (event.sender !== dashboard?.webContents) return { ok: false, error: t('Недопустимое окно захвата') }
      try {
        const value =
          action === 'devices'
            ? await systemAudio.devices()
            : action === 'stop'
              ? await systemAudio.stop(token)
              : await systemAudio.tryStart(token, deviceId, (message) => {
                  if (!event.sender.isDestroyed()) event.sender.send('km:system-audio', message)
                })
        return { ok: true, value }
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) }
      }
    })
  }
  handle('km:getState', () => ({
    snapshot: sessionMgr.snap,
    settings: s(),
    interrupted,
    presets: PRESETS,
    asr: asr.status,
    preview: outgoingPreview(),
    resumable: db.lastResumable(),
    version: app.getVersion(),
    license: license.view()
  }))
  handle('km:shortcut:set', (action: ShortcutAction, accel: string) => setShortcut(action, accel))
  handle('km:settings:patch', (p: DeepPartial<Settings>) => {
    const prev = structuredClone(s())
    // The workspace changes only through km:profiles:activate, which checks that it exists and that no session runs.
    if (p && typeof p === 'object' && 'activeProfileId' in p) {
      const { activeProfileId: _, ...rest } = p
      p = rest
    }
    settings.patch(p)
    applySettings(prev)
    return s()
  })

  handle('km:providers:list', () => registry.list())
  handle('km:providers:upsert', (cfg: ProviderConfig, apiKey?: string | null) => {
    const check = checkEndpoint(cfg.baseUrl)
    if (!check.ok) throw new Error(check.error)
    const saved = registry.upsert({ ...cfg, id: cfg.id || randomUUID().slice(0, 8), protocol: PRESETS[cfg.preset].protocol }, apiKey)
    updateLlmStatus()
    return { provider: saved, warning: check.warning ?? null }
  })
  handle('km:providers:remove', (id: string) => {
    registry.remove(id)
    updateLlmStatus()
    broadcast('km:settings', s())
  })
  handle('km:providers:models', (id: string, refresh?: boolean) => registry.models(id, refresh))
  handle('km:providers:test', async (id: string, model: string | null) => {
    const r = await registry.test(id, model)
    updateLlmStatus()
    return r
  })

  const SESSION_MODES = ['practice', 'live', 'meeting'] as const
  handle('km:session:start', (mode: unknown) => {
    const m = oneOf(mode, SESSION_MODES, 'mode')
    needLicense()
    return startSession(m)
  })
  handle('km:session:resume', () => {
    needLicense()
    return resumeSession()
  })
  handle('km:session:stop', () => stopSession())
  handle('km:session:toggleListen', () => toggleListen())
  handle('km:session:answerNow', (kind?: AnswerKind) => sessionMgr.answerNow(kind === 'deep' ? 'deep' : 'say', 'manual'))
  handle('km:session:refine', (action: unknown, of: unknown) => {
    if (!isRefineAction(action) || (of !== undefined && !isRefineSource(of))) throw new Error('invalid refinement')
    sessionMgr.refine(action, of ?? 'say')
  })
  handle('km:session:mode', (mode: unknown) => {
    if (!isDefenseMode(mode)) throw new Error('invalid mode')
    const prev = structuredClone(s())
    settings.patch({ defenseMode: mode })
    applySettings(prev)
    return s()
  })
  handle('km:session:image', (bytes: unknown) => submitImage(bytes))
  handle('km:session:clipboardImage', () => submitClipboardImage())
  handle('km:session:recap', () => sessionMgr.recap())
  handle('km:session:recapExport', async () => {
    const content = sessionMgr.recap()
    const day = new Date().toISOString().slice(0, 10)
    const r = await dialog.showSaveDialog(dashboard!, {
      defaultPath: `capri-recap-${day}.md`,
      filters: [{ name: 'Markdown', extensions: ['md'] }]
    })
    if (r.canceled || !r.filePath) return null
    writeFileSync(r.filePath, content, 'utf8')
    return r.filePath
  })
  handle('km:session:askTyped', (text: unknown) => {
    const q = str(text, 4000, 'question')
    if (!sessionMgr.active) {
      needLicense()
      startSession('practice')
    }
    sessionMgr.askTyped(q)
  })
  handle('km:session:confirm', (id: unknown) => sessionMgr.confirmPending(str(id, 100, 'id')))
  handle('km:session:dismiss', (id: unknown) => sessionMgr.dismissPending(str(id, 100, 'id')))
  handle('km:session:edit', (text: unknown) => sessionMgr.editQuestion(str(text, 4000, 'question')))
  handle('km:session:next', () => sessionMgr.nextQuestion())
  handle('km:session:panic', () => panic())
  handle('km:budget:approve', () => sessionMgr.approveBudget())
  handle('km:preview', () => outgoingPreview())

  ipcMain.on(
    'km:audio',
    (
      _e,
      m: { sessionId: string; utteranceId: string; source: Source; pcm: ArrayBuffer; startAt: number; endAt: number; final: boolean; clipped?: boolean }
    ) => {
      if (!sessionMgr.active || m.sessionId !== sessionMgr.snap.sessionId || !sessionMgr.snap.listening) return
      const startedAt = Date.now() - sessionMgr.sessionClockMs()
      asr.push({
        sessionId: m.sessionId,
        utteranceId: m.utteranceId,
        source: m.source,
        pcm: new Int16Array(m.pcm),
        startMs: Math.max(0, m.startAt - startedAt),
        endMs: Math.max(0, m.endAt - startedAt),
        final: m.final,
        clipped: !m.final && m.clipped === true
      })
    }
  )
  ipcMain.on('km:audio-cut', (e, id: number, cut: boolean) => {
    if (e.sender === dashboard?.webContents) settler.acknowledge(id, cut === true)
  })
  ipcMain.on('km:csp', (_e, m: { url: string; directive: string }) => {
    log('renderer_blocked', { url: String(m.url).split('?')[0].slice(0, 200), by: 'csp', directive: String(m.directive).slice(0, 40) })
  })
  ipcMain.on('km:level', (_e, m: { source: Source; rms: number }) => {
    if ((m?.source !== 'user' && m?.source !== 'remote') || typeof m.rms !== 'number' || !Number.isFinite(m.rms)) return
    sessionMgr.setLevel(m.source, m.rms)
    emit()
  })
  const noteFallback = fallbackNotifier(sessionMgr)
  ipcMain.on('km:audio-status', (_e, m: { source: Source; state: 'ok' | 'off' | 'warn' | 'error'; k: string; v?: Record<string, string | number> }) => {
    if (!m || !['ok', 'off', 'warn', 'error'].includes(m.state)) return
    sessionMgr.setStatus(
      m.source === 'user' ? 'mic' : 'system',
      msgStatus(m.state, String(m.k).slice(0, 400), m.v && typeof m.v === 'object' ? m.v : undefined)
    )
    noteFallback({ ...m, k: String(m.k).slice(0, 400), v: m.v && typeof m.v === 'object' ? m.v : undefined })
    if (m.state === 'error') log('audio_error', m)
    else if (m.k === SYSTEM_FALLBACK) log('audio_fallback', m)
  })

  handle('km:overlay:toggle', () => toggleOverlay())
  handle('km:overlay:expand', (value: unknown) => {
    const v = flag(value)
    settings.patch({ overlay: { expanded: v } })
    broadcast('km:settings', s())
    if (v && !sessionMgr.snap.answers.deep && sessionMgr.snap.activeQuestion) sessionMgr.answerNow('deep', 'manual')
  })
  handle('km:overlay:fit', (h: unknown) => {
    const height = num(h, 0, 10_000, 'height')
    if (!overlay) return
    const b = overlay.getBounds()
    overlay.setBounds({ ...b, height: Math.max(120, Math.min(900, Math.round(height))) })
  })
  handle('km:copy', (text: unknown) => clipboard.writeText(str(text, 2_000_000)))

  handle('km:screen:begin', () => beginRegion())
  handle('km:screen:submit', (png: unknown, task: unknown, withCode: unknown, codeLang: unknown) =>
    submitRegion(str(png, 60_000_000, 'image'), oneOf(task, SCREEN_TASKS, 'task'), flag(withCode), str(codeLang, 40, 'language'))
  )
  handle('km:screen:cancel', () => picker?.close())

  // Saved subject workspaces. The renderer sends ids and text; names, sizes and enum values are checked here.
  handle('km:profiles:list', () => db.listProfiles().map((p) => ({ ...p, name: profileName(p) })))
  handle('km:profiles:create', (name: unknown) => {
    const id = randomUUID().slice(0, 8)
    db.upsertProfile({ id, name: workspaceName(name, takenNames(), t('Новый предмет')), style: 'natural', assignment: '', notes: '' })
    // A new workspace starts with the mode and language in use; during a session it is only created, not opened.
    db.setDefense(id, s().defenseMode, s().answerLang)
    if (!sessionMgr.active) activateWorkspace(id)
    return db.listProfiles().find((p) => p.id === id)
  })
  handle('km:profiles:rename', (id: unknown, name: unknown) => {
    const p = workspace(courseId(id))
    db.renameProfile(p.id, workspaceName(name, takenNames(p.id), profileName(p)))
    if (p.id === s().activeProfileId) sessionMgr.reloadKnowledge()
  })
  handle('km:profiles:activate', (id: unknown) => activateWorkspace(courseId(id)))
  handle('km:profiles:update', (id: unknown, fields: unknown) => {
    const p = workspace(courseId(id))
    db.upsertProfile(withContent(p, fields))
    if (p.id === s().activeProfileId) sessionMgr.reloadKnowledge()
  })
  handle('km:profiles:remove', (id: unknown) => {
    const wid = courseId(id)
    if (db.listProfiles().length <= 1) throw new Error(t('Нельзя удалить последний профиль предмета'))
    const active = wid === s().activeProfileId
    if (active && sessionMgr.active) throw new Error(t('Остановите сессию, чтобы удалить открытый профиль предмета.'))
    // The next one is opened before the deletion, so the settings never name a workspace that is gone.
    if (active) activateWorkspace(db.listProfiles().find((p) => p.id !== wid)!.id)
    db.deleteProfile(wid)
  })
  handle('km:profiles:assignment', (id: unknown, text: unknown) => {
    const p = workspace(courseId(id))
    db.upsertProfile(withContent(p, { assignment: text }))
    if (p.id === s().activeProfileId) sessionMgr.reloadKnowledge()
  })
  handle('km:knowledge:list', (profileId: string) => db.listDocs(courseId(profileId)))
  handle('km:knowledge:import', async (profileId: string) => {
    const id = courseId(profileId)
    const r = await dialog.showOpenDialog(dashboard!, {
      title: t('Выберите файлы кода и документы'),
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: t('Код и документы'), extensions: [...STUDY_EXTENSIONS] },
        { name: t('Все файлы'), extensions: ['*'] }
      ]
    })
    if (r.canceled || !r.filePaths.length) return null
    return importPaths(id, r.filePaths)
  })
  handle('km:knowledge:importFolder', async (profileId: string) => {
    const id = courseId(profileId)
    const r = await dialog.showOpenDialog(dashboard!, { title: t('Выберите папку проекта или лабораторной'), properties: ['openDirectory'] })
    if (r.canceled || !r.filePaths[0]) return null
    return importPaths(id, [r.filePaths[0]])
  })
  // Paths of files the student dropped on the window: the preload takes them from real File objects only.
  handle('km:knowledge:importDropped', (profileId: string, paths: string[]) => {
    const id = courseId(profileId)
    if (!Array.isArray(paths) || paths.length > LIMITS.maxFiles || !paths.every((p) => typeof p === 'string' && p.length < 4096 && isAbsolute(p)))
      throw new Error(t('Не удалось импортировать'))
    return importPaths(id, paths)
  })
  handle('km:knowledge:addText', (profileId: string, name: string, text: string) => {
    const id = courseId(profileId)
    if (typeof text !== 'string' || !text.trim()) throw new Error(t('В документе нет текста'))
    const body = text.replace(/\r\n?/g, '\n').slice(0, MAX_CHARS)
    const title = safeName(typeof name === 'string' && name.trim() ? name : t('Текст'))
    const pieces = chunkText(body)
    db.addDocument(
      { id: randomUUID(), profileId: id, name: title, kind: 'doc', lang: 'text', body, lines: body.split('\n').length, tokens: estimateTokens(body) },
      pieces.map((p) => ({ id: randomUUID(), section: p.section, text: p.text }))
    )
    sessionMgr.reloadKnowledge()
    return { name: title, chunks: pieces.length, chars: body.length }
  })
  handle('km:knowledge:remove', (docId: string) => {
    if (typeof docId !== 'string' || !db.docProfile(docId)) return
    db.deleteDoc(docId)
    sessionMgr.reloadKnowledge()
  })
  // «Clear the context»: the files, the assignment and the notes of the course; the course itself stays.
  handle('km:knowledge:clear', (profileId: string) => {
    const id = courseId(profileId)
    const removed = db.clearDocs(id)
    db.deleteDrill(id)
    const p = db.listProfiles().find((x) => x.id === id)!
    db.upsertProfile({ ...p, assignment: '', notes: '' })
    sessionMgr.reloadKnowledge()
    return removed
  })

  // The pre-defense drill of the open workspace: before the defense, not during it.
  handle('km:drill:get', () => drills.view())
  handle('km:drill:generate', () => {
    if (sessionMgr.active) throw new Error(t('Остановите сессию, чтобы запустить прогон.'))
    return drills.generate()
  })
  handle('km:drill:cancel', () => drills.cancel())

  handle('km:history:list', (q?: unknown) => db.listSessions(q === undefined || q === null ? undefined : str(q, 200, 'query')))
  handle('km:history:get', (id: unknown) => db.sessionDetail(str(id, 100, 'id')))
  handle('km:history:remove', (id: unknown) => db.deleteSession(str(id, 100, 'id')))
  handle('km:history:removeAll', () => db.deleteAllHistory())
  handle('km:history:export', async (sessionId: unknown, format: unknown) => {
    const id = str(sessionId, 100, 'id')
    const fmt = oneOf(format, ['md', 'json'] as const, 'format')
    const content = exportSession(db.sessionDetail(id), fmt)
    const r = await dialog.showSaveDialog(dashboard!, {
      defaultPath: `capri-session-${id.slice(0, 8)}.${fmt}`,
      filters: [{ name: fmt.toUpperCase(), extensions: [fmt] }]
    })
    if (r.canceled || !r.filePath) return null
    writeFileSync(r.filePath, content, 'utf8')
    return r.filePath
  })

  handle('km:asr:status', () => asr.status)
  handle('km:asr:install', async (backend: AsrBackend, model: string, force?: boolean): Promise<AsrInstallResult> => {
    const progress = (p: { name: string; received: number; total: number }) => {
      asr.setDownload(p)
    }
    try {
      // I check what usually breaks whisper-server (VC++ runtime, AVX, loopback port) before the large downloads,
      // instead of explaining an exit code after 160–600 MB have already been fetched.
      const deps = systemPreflightDeps(loopbackExe)
      const env = await checkEnvironment(deps)
      lastEnv = env.facts
      log('asr_preflight', { backend, model, facts: env.facts, issues: env.issues.map((i) => i.id) })
      const block = (issues: typeof env.issues): AsrInstallResult | null => {
        const fatal = issues.filter((i) => i.fatal)
        if (!fatal.length || force) return null
        asr.setDownload(null, fatal.map((i) => i.message).join(' '))
        return { ok: false, blocked: fatal }
      }
      const early = block(env.issues)
      if (early) return early
      if (!assets.serverPath(backend)) await assets.downloadBinary(backend, progress)
      const server = assets.serverPath(backend)
      const serverIssues = server && process.platform === 'win32' ? await checkServer(deps, server) : []
      if (serverIssues.length) log('asr_preflight_server', { backend, issues: serverIssues.map((i) => i.message) })
      const late = block(serverIssues)
      if (late) return late
      if (!assets.hasModel(model)) await assets.downloadModel(model, progress)
      asr.setDownload(null)
      const prev = structuredClone(s())
      settings.patch({ asr: { backend, model } })
      applySettings(prev)
      const running = await asr.ensure()
      // Non-fatal findings only matter when the server then fails to start.
      return { ok: true, running, warnings: running ? [] : env.issues.filter((i) => !i.fatal) }
    } catch (e) {
      asr.setDownload(null, e instanceof Error ? e.message : String(e))
      throw e
    }
  })
  handle('km:ocr:install', () => ocr.install().then(updateLlmStatus))
  handle('km:gpu', () => hasNvidia())

  handle('km:diagnostics', () =>
    runDiagnostics({
      settings: s(),
      registry,
      asr,
      ocr,
      secretsOk: secrets.available(),
      shortcutConflicts: [...shortcutConflicts],
      protectionSupported: displayProtectionSupported(),
      db,
      guard
    })
  )
  handle('km:diagnostics:log', () => db.recentDiag(100))
  handle('km:diagnostics:report', async () => {
    if (!lastEnv) lastEnv = (await checkEnvironment(systemPreflightDeps(loopbackExe)).catch(() => null))?.facts ?? null
    const st = s()
    return buildReport({
      version: app.getVersion(),
      electron: process.versions.electron,
      platform: process.platform,
      osRelease: release(),
      arch: process.arch,
      cpu: cpus()[0]?.model?.trim() ?? '?',
      cores: cpus().length,
      ramGb: Math.round(totalmem() / 2 ** 30),
      homeDir: homedir(),
      nvidia: await hasNvidia().catch(() => null),
      asr: asr.status,
      asrBackend: st.asr.backend,
      asrThreads: st.asr.threads,
      env: lastEnv,
      log: db.recentDiag(200)
    })
  })
  handle('km:media:access', () => mediaAccess())
  handle('km:media:openPrivacy', (kind: PrivacyPane) => openPrivacyPane(kind))
  handle('km:open', (url: string) => {
    if (/^https:\/\//.test(url)) void shell.openExternal(url)
  })
  handle('km:license:get', () => license.view())
  handle('km:license:login', (identifier: unknown) => {
    const who = identifierArg(identifier)
    // signing in is the way from local mode to Capri Cloud
    if (s().appMode !== 'cloud') settings.patch({ appMode: 'cloud' })
    broadcast('km:settings', s())
    return academyCall(() => license.beginLogin(who))
  })
  handle('km:license:openLink', () => license.openLink())
  handle('km:license:cancel', () => license.cancelLogin())
  handle('km:license:refresh', () => academyCall(() => license.refresh()))
  handle('km:license:logout', async () => {
    const v = await license.logout()
    db.clearAcademy()
    closeStudio()
    return v
  })
  // ---- Capri CoPilot desk (Copilot webhook): works, import, PDF, Studio. The live defense and the weekly pool are App API
  // actions (thin client, owner spec 2026-12-16): only {session_id, question} leaves this computer per answer.
  handle('km:copilot:status', async () => {
    const r = await academyCall(() => license.app('copilot_status'))
    return { ...r, status: r.ok === true ? 'approved' : String(r.error ?? 'ai_error') }
  })
  handle('km:copilot:projects', () => academyCall(() => license.desk('projects_list')))
  handle('km:copilot:import', (id: unknown) => academyCall(() => license.desk('defense_import', { work_id: workId(id) })))
  handle('km:copilot:subjects', async () => {
    const r = await academyCall(() => license.app('subjects'))
    const list = Array.isArray(r.subjects) ? r.subjects : []
    const names = list
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && (x as Record<string, unknown>).section === 'subjects')
      .map((x) => String(x.name ?? '').slice(0, 48))
      .filter(Boolean)
    return [...new Set(names)].slice(0, 100)
  })
  // «▶ Старт суфлера»: I pick and read the file here (the renderer never names a path), the server keeps the text 90 minutes
  handle('km:copilot:sessionStart', async (subjectArg: unknown) => {
    const subject = subjectArg ? str(subjectArg, 48, 'subject') : ''
    const pick = await dialog.showOpenDialog(dashboard!, {
      properties: ['openFile'],
      filters: [{ name: t('Работа (PDF, DOCX, MD, TXT)'), extensions: ['pdf', 'docx', 'md', 'txt'] }]
    })
    if (pick.canceled || !pick.filePaths[0]) return { status: 'cancelled' }
    const abs = pick.filePaths[0]
    if (!/\.(pdf|docx|md|txt)$/i.test(abs)) throw new Error(t('Нужен файл .pdf, .docx, .md или .txt'))
    let text: string
    try {
      text = (await readMaterial(abs, safeName(basename(abs)), extractInProcess)).body
    } catch (e) {
      throw new Error(e instanceof SkipError ? e.message : t('Не удалось прочитать файл'), { cause: e })
    }
    const fileName = basename(abs).slice(0, 120)
    const r = await academyCall(() => license.app('copilot_session_start', { text: text.slice(0, 120_000), subject, file_name: fileName }))
    return { ...r, status: r.ok === true ? 'ok' : String(r.error ?? 'ai_error'), file_name: fileName }
  })
  const sessionArg = (v: unknown): string => {
    const id = str(v, 32, 'session')
    if (!/^[0-9a-f]{32}$/.test(id)) throw new Error(t('Сессия суфлёра не найдена — нажмите «Старт суфлёра»'))
    return id
  }
  const cloudReply = (r: Record<string, unknown>) => ({ ...r, status: r.ok === true ? 'ok' : String(r.error ?? 'ai_error') })
  handle('km:copilot:ask', async (a: unknown) => {
    const o = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>
    const question = str(o.question, 600, 'question').trim()
    if (!question) throw new Error(t('Вставьте вопрос преподавателя'))
    const mode = o.mode === 'cue' ? 'cue' : o.mode === 'explain' ? 'explain' : 'defense'
    return cloudReply(await academyCall(() => license.app('copilot_ask', { session_id: sessionArg(o.sessionId), question, mode })))
  })
  handle('km:copilot:questions', async (id: unknown) => cloudReply(await academyCall(() => license.app('copilot_questions', { session_id: sessionArg(id) }))))
  handle('km:copilot:sessionEnd', async (id: unknown) =>
    cloudReply(await academyCall(() => license.app('copilot_session_end', { session_id: sessionArg(id) })))
  )
  handle('km:copilot:pdf', async (a: unknown) => {
    const o = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>
    const items = (Array.isArray(o.items) ? o.items.slice(0, 20) : []).map((x) => {
      const q = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
      return { q: String(q.q ?? '').slice(0, 600), thesis: String(q.thesis ?? '').slice(0, 600), justify: String(q.justify ?? '').slice(0, 800) }
    })
    const r = await academyCall(() => license.desk('defense_pdf', { title: str(o.title ?? '', 200, 'title'), items }))
    if (r.status !== 'ok' || typeof r.pdf_base64 !== 'string') return r
    const pdf = Buffer.from(r.pdf_base64, 'base64')
    // I check the bytes myself: only a real PDF is written to the student's disk
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') return { ...r, status: 'ai_error', pdf_base64: undefined }
    const name = typeof r.file_name === 'string' && /^[\w.-]{1,80}\.pdf$/.test(r.file_name) ? r.file_name : 'capri-defense.pdf'
    const d = await dialog.showSaveDialog(dashboard!, { defaultPath: name, filters: [{ name: 'PDF', extensions: ['pdf'] }] })
    const saved = d.canceled || !d.filePath ? null : d.filePath
    if (saved) writeFileSync(saved, pdf)
    return { ...r, pdf_base64: undefined, saved }
  })
  handle('km:studio:show', (screenArg: unknown, rect: unknown) => showStudio(studioScreen(screenArg), studioRect(rect)))
  handle('km:studio:bounds', (rect: unknown) => {
    const r = studioRect(rect)
    if (r && studio) studio.view.setBounds(r)
  })
  handle('km:studio:hide', () => {
    if (studio) studio.view.setVisible(false)
  })
  handle('km:academy:list', () => {
    const a = license.account()
    const items = a ? db.academyItems(a.chatId) : []
    return { items, syncedAt: items.length ? Math.max(...items.map((i) => i.syncedAt)) : null }
  })
  handle('km:academy:sync', async () => {
    const lib = await academyCall(() => license.library())
    const a = license.account()
    if (!a) throw new Error(t('Войдите через Telegram'))
    db.replaceAcademy(a.chatId, [
      ...lib.lectures.map((f) => ({ id: `lecture:${f.name}`, kind: 'lecture' as const, folder: f.folder, title: f.name, body: f.content })),
      ...lib.skills.map((f) => ({ id: `skill:${f.name}`, kind: 'skill' as const, folder: f.folder, title: f.name, body: f.content })),
      ...lib.works.map((w) => ({ id: w.id, kind: w.kind, folder: '', title: w.title || w.id, body: w.content }))
    ])
    return { lectures: lib.lectures.length, skills: lib.skills.length, works: lib.works.length }
  })
  // A copy of a library file becomes a material of the workspace, like a pasted text; a later sync does not change it.
  handle('km:academy:add', (profileId: unknown, itemId: unknown) => {
    const id = courseId(profileId)
    const a = license.view().state === 'active' ? license.account() : null
    if (!a) throw new Error(t('Войдите через Telegram'))
    const item = db.academyBody(a.chatId, str(itemId, 400, 'item'))
    if (!item) throw new Error(t('Файла уже нет в библиотеке — синхронизируйте её ещё раз'))
    const body = item.body.replace(/\r\n?/g, '\n').slice(0, MAX_CHARS)
    if (!body.trim()) throw new Error(t('В документе нет текста'))
    const name = safeName(item.title)
    const pieces = chunkText(body)
    db.addDocument(
      { id: randomUUID(), profileId: id, name, kind: 'doc', lang: 'markdown', body, lines: body.split('\n').length, tokens: estimateTokens(body) },
      pieces.map((p) => ({ id: randomUUID(), section: p.section, text: p.text }))
    )
    sessionMgr.reloadKnowledge()
    return { name, chunks: pieces.length, chars: body.length }
  })
}

/** «@username», a phone number or a Telegram ID; the server checks the form, here only its size and invisible characters. */
function identifierArg(v: unknown): string | null {
  if (v === null || v === undefined) return null
  const s = str(v, 200, 'identifier')
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '')
    .trim()
  if (s.length > 64) throw new Error(t('Введите @username, номер телефона или Telegram ID'))
  return s || null
}

/** Errors of the Capri Academy calls already speak the UI language; the two internal ones get their text here. */
function workId(v: unknown): string {
  const id = str(v, 40, 'work')
  if (!/^[a-z0-9]{6,40}$/.test(id)) throw new Error(t('Работа не найдена'))
  return id
}

// ---- «💬 Студія Capri»: one WebContentsView over the dashboard, in its own in-memory session (see studio.ts)
let studio: { view: WebContentsView; origin: string; renew: ReturnType<typeof setInterval> | null } | null = null
const STUDIO_RENEW_MS = 90 * 60 * 1000

async function studioToken(screenName: string): Promise<{ url: string; token: string; screen: string } | { status: string; message: string }> {
  const r = await academyCall(() => license.desk('studio_token', { screen: screenName }))
  if (r.status !== 'approved' || typeof r.token !== 'string' || !/^cdt1\.[A-Za-z0-9_.-]{20,900}$/.test(r.token) || !studioOrigin(r.url))
    return { status: String(r.status), message: typeof r.message === 'string' ? r.message : t('Студия сейчас недоступна') }
  return { url: String(r.url), token: r.token, screen: screenName }
}

async function showStudio(screenName: ReturnType<typeof studioScreen>, rect: StudioRect | null): Promise<{ status: string; message?: string }> {
  if (!dashboard) return { status: 'unavailable' }
  const got = await studioToken(screenName)
  if (!('token' in got)) return got
  const origin = studioOrigin(got.url)!
  if (!studio || studio.origin !== origin) {
    closeStudio()
    const ses = session.fromPartition(STUDIO_PARTITION)
    ses.webRequest.onBeforeRequest((details, cb) => cb({ cancel: !studioAllows(details.url, origin) }))
    ses.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'clipboard-sanitized-write'))
    const view = new WebContentsView({
      webPreferences: { partition: STUDIO_PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false }
    })
    view.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\//.test(url)) void shell.openExternal(url)
      return { action: 'deny' }
    })
    view.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith(origin + '/')) e.preventDefault()
    })
    dashboard.contentView.addChildView(view)
    studio = { view, origin, renew: null }
    // the token lives 2 hours: I put a fresh one into the open page, so the Studio keeps what the student typed
    studio.renew = setInterval(() => {
      void studioToken('chat').then(
        (n) => {
          if (studio && 'token' in n) void studio.view.webContents.executeJavaScript(renewScript(n.token)).catch(() => {})
        },
        () => {}
      )
    }, STUDIO_RENEW_MS)
  }
  if (rect) studio.view.setBounds(rect)
  studio.view.setVisible(true)
  await studio.view.webContents
    .loadURL(studioUrl(got.url, screenName, got.token))
    .catch((e: unknown) => log('studio_load_fail', { message: e instanceof Error ? e.message : String(e) }))
  return { status: 'approved' }
}

function closeStudio(): void {
  if (!studio) return
  if (studio.renew) clearInterval(studio.renew)
  try {
    dashboard?.contentView.removeChildView(studio.view)
    studio.view.webContents.close()
  } catch {
    /* the window is already gone */
  }
  studio = null
  void session.fromPartition(STUDIO_PARTITION).clearStorageData()
}

async function academyCall<T>(fn: () => Promise<T>): Promise<T> {
  // local mode never touches Capri servers: the cloud features stay locked until the student signs in with Telegram
  if (s().appMode === 'local') throw new Error(t('Это функция Capri Cloud — войдите через Telegram'))
  try {
    return await fn()
  } catch (e) {
    if (e instanceof AcademyError && e.message === 'not_pro')
      throw new Error(t('Подписка Pro закончилась — продлите её в боте и нажмите «Обновить подписку».'), { cause: e })
    if (e instanceof AcademyError && e.message === 'not_signed_in') throw new Error(t('Войдите через Telegram'), { cause: e })
    throw e
  }
}

app.whenReady().then(() => {
  ensureDefaultProfile()
  db.adoptDefense(s().defenseMode, s().answerLang)
  const cipher: Cipher = {
    available: () => safeStorage.isEncryptionAvailable(),
    encrypt: (v) => safeStorage.encryptString(v),
    decrypt: (b) => safeStorage.decryptString(b)
  }
  secrets = new SecretStore(join(dataDir, 'secrets.bin'), cipher)
  // A release knows one server and one public key. Only the QA build (end-to-end tests) can be given a local server and its key.
  const qaKey = __COPILOT_QA__ ? process.env.CAPRI_ACADEMY_KEY : undefined
  license = new LicenseManager({
    client: new AcademyClient(guard.fetch, (__COPILOT_QA__ && process.env.CAPRI_ACADEMY_URL) || ACADEMY_URL),
    store: new LicenseStore(join(dataDir, 'license.bin'), cipher, { plainFallback: __COPILOT_QA__ }),
    key: qaKey ? { kid: kidOf(qaKey), spki: qaKey } : ACADEMY_KEY,
    now: Date.now,
    openExternal: (url) => void shell.openExternal(url),
    changed: (view) => broadcast('km:license', view),
    log
  })
  license.start()
  registry = new ProviderRegistry(settings, secrets, guard)
  assets = new AsrAssets(join(dataDir, 'asr'), guard.fetch)
  ocr = new Ocr(join(dataDir, 'ocr'), guard.fetch)
  const dayStart = new Date()
  dayStart.setHours(0, 0, 0, 0)
  budget = new BudgetManager(s().budget, s().pricing, { now: Date.now, spentTodayBefore: () => db.spentSince(dayStart.getTime()) })
  sessionMgr = new SessionManager({
    settings: s,
    db,
    profile,
    templates: () => promptTemplates(),
    resolve: (role) => registry.resolve(role, s()),
    fallback: (role, exclude) => registry.fallback(role, exclude, s()),
    budget,
    newId: () => randomUUID(),
    now: Date.now,
    emit,
    log,
    settleSpeech: (sources) => settler.settle(sources),
    outcome: (providerId, model, ok) => {
      const key = `${providerId}/${model}`
      if (registry.textOk.get(key) === ok) return
      registry.textOk.set(key, ok)
      updateLlmStatus()
    }
  })
  drills = new DrillRunner({
    settings: s,
    db,
    profile,
    templates: () => promptTemplates(),
    resolve: (role) => registry.resolve(role, s()),
    fallback: (role, exclude) => registry.fallback(role, exclude, s()),
    budget,
    newId: () => randomUUID(),
    now: Date.now,
    log,
    changed: (busy) => broadcast('km:drill', busy),
    outcome: (providerId, model, ok) => {
      const key = `${providerId}/${model}`
      if (registry.textOk.get(key) === ok) return
      registry.textOk.set(key, ok)
      updateLlmStatus()
    }
  })
  const sileroModel = app.isPackaged ? join(process.resourcesPath, 'silero_vad.onnx') : join(app.getAppPath(), 'resources', 'silero_vad.onnx')
  const silero = new SileroGate(sileroModel, log)
  asr = new AsrManager(
    assets,
    guard.fetch,
    asrConfig(),
    {
      segment: (seg) => sessionMgr.onSegment(seg),
      status: (st) => {
        sessionMgr.snap.status.asr = st.download
          ? {
              state: 'busy',
              label: t('загрузка {name}: {v}%', { name: st.download.name, v: Math.round((st.download.received / Math.max(1, st.download.total)) * 100) })
            }
          : st.error
            ? { state: 'error', label: st.error }
            : !st.binary || !st.modelPresent
              ? { state: 'warn', label: t('не установлено') }
              : st.running
                ? {
                    state: 'ok',
                    label: st.lastLatencyMs
                      ? t('whisper {model} · локально · {ms} мс', { model: st.model, ms: st.lastLatencyMs })
                      : t('whisper {model} · локально', { model: st.model })
                  }
                : { state: 'ok', label: t('whisper {model} · установлен', { model: st.model }) }
        broadcast('km:asr', st)
        emit()
      },
      log,
      notice: (text) => sessionMgr.notice(text)
    },
    silero,
    // whisper-server holds ~300 MB; I keep it for a quick restart, then give the memory back. This also covers a server
    // started by diagnostics, the installer or a settings change outside a session.
    { idleStopMs: 3 * 60_000, inUse: () => sessionMgr.active }
  )
  guard.onBlocked((url, reason) => log('blocked', { url, reason }))
  lockDownSessions()
  registerIpc()
  applySettings(null)
  applyProtection()
  if (interrupted) sessionMgr.snap.notice = t('Прошлая сессия завершилась аварийно — её транскрипт сохранён в «Истории».')

  const icon = nativeImage.createFromBuffer(appIcon(64))
  tray = new Tray(trayImage(icon))
  tray.on('click', showDashboard)
  refreshTray()
  dashboard = makeDashboard()
  dashboard.setIcon(icon)
})

app.on('second-instance', showDashboard)
// macOS only: a click on the Dock icon or a relaunch while the window is hidden to the tray.
app.on('activate', () => {
  if (dashboard) showDashboard()
})
app.on('before-quit', () => {
  systemAudio.stopAll()
  stopImports()
  quitting = true
  sessionMgr?.stop()
  license?.dispose()
  asr?.dispose()
  void ocr?.dispose()
  globalShortcut.unregisterAll()
  db.close()
})
app.on('window-all-closed', () => {
  if (quitting) app.quit()
})
