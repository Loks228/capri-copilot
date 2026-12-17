import type { DefenseQuestion, DeskReply, StudioRect, StudioScreen } from '@shared/copilot'
import type { AcademyLibrary, AcademySyncResult, LicenseView } from '@shared/license'
import type { MediaAccessReport, PrivacyPane } from '@shared/media'
import type {
  AnswerKind,
  AppSnapshot,
  AsrInstallResult,
  CutWhen,
  AsrStatus,
  DeepPartial,
  DefenseMode,
  DiagReport,
  Drill,
  DrillBusy,
  DrillView,
  ImportReport,
  KnowledgeDoc,
  ModelInfo,
  OutgoingPreview,
  Profile,
  ProviderConfig,
  UiLang,
  ProviderPreset,
  RefineAction,
  RefineSource,
  ResumableSession,
  ScreenTask,
  SessionSummary,
  Settings,
  Source,
  ShortcutAction,
  ShortcutResult,
  PlaybackDevice,
  SystemAudioMessage,
  SystemAudioStart,
  Workspace
} from '@shared/types'

interface Bridge {
  platform: string
  importDropped(profileId: string, files: File[]): Promise<ImportReport>
  invoke<T>(channel: string, ...args: unknown[]): Promise<T>
  onSnapshot(cb: (s: AppSnapshot) => void): () => void
  onSettings(cb: (s: Settings) => void): () => void
  onAsr(cb: (s: AsrStatus) => void): () => void
  onCapture(cb: (m: CaptureMsg) => void): () => void
  onSystemAudio(cb: (m: SystemAudioMessage) => void): () => void
  onScroll(cb: (dir: number) => void): () => void
  onPickerInit(cb: (m: PickerInit) => void): () => void
  onDrill(cb: (busy: DrillBusy | null) => void): () => void
  onLicense(cb: (v: LicenseView) => void): () => void
  sendAudio(m: unknown): void
  sendAudioCut(id: number, cut: boolean): void
  sendLevel(m: unknown): void
  sendAudioStatus(m: unknown): void
}

export type CaptureMsg =
  | { action: 'start'; sessionId: string; startedAt: number }
  | { action: 'stop' | 'pause' | 'resume' }
  | { action: 'cut'; id: number; sources: Source[]; when: CutWhen }
export interface PickerInit {
  dataUrl: string
  scale: number
  hasVision: boolean
  ocr: boolean
  uiLang: UiLang
}

export interface PresetInfo {
  label: string
  protocol: string
  baseUrl: string
  needsKey: boolean
  keyUrl?: string
  note: string
}

export interface InitialState {
  snapshot: AppSnapshot
  settings: Settings
  interrupted: number
  presets: Record<ProviderPreset, PresetInfo>
  asr: AsrStatus
  preview: OutgoingPreview
  resumable: ResumableSession | null
  version: string
  license: LicenseView
}

export interface ProviderTestReport {
  models: { ok: true; latencyMs: number; models: number } | { ok: false; error: { code: string; message: string; detail?: string } }
  text: { ok: boolean; ms: number | null; sample?: string; error?: string } | null
  vision: { ok: boolean; error?: string } | null
}

export const km = (window as unknown as { km: Bridge }).km
const call = km.invoke
export const isMac = km.platform === 'darwin'

export const api = {
  state: () => call<InitialState>('km:getState'),
  patchSettings: (p: DeepPartial<Settings>) => call<Settings>('km:settings:patch', p),
  setShortcut: (action: ShortcutAction, accel: string) => call<ShortcutResult>('km:shortcut:set', action, accel),
  systemAudio: {
    devices: () => call<PlaybackDevice[]>('km:system-audio:devices'),
    start: (token: string, deviceId: string) => call<SystemAudioStart>('km:system-audio:start', token, deviceId),
    stop: (token: string) => call<void>('km:system-audio:stop', token)
  },
  providers: {
    list: () => call<ProviderConfig[]>('km:providers:list'),
    upsert: (cfg: ProviderConfig, apiKey?: string | null) => call<{ provider: ProviderConfig; warning: string | null }>('km:providers:upsert', cfg, apiKey),
    remove: (id: string) => call<void>('km:providers:remove', id),
    models: (id: string, refresh = false) => call<ModelInfo[]>('km:providers:models', id, refresh),
    test: (id: string, model: string | null) => call<ProviderTestReport>('km:providers:test', id, model)
  },
  session: {
    start: (mode: 'practice' | 'live' | 'meeting') => call<string>('km:session:start', mode),
    resume: () => call<string | null>('km:session:resume'),
    stop: () => call<void>('km:session:stop'),
    toggleListen: () => call<void>('km:session:toggleListen'),
    answerNow: (kind?: AnswerKind) => call<void>('km:session:answerNow', kind),
    askTyped: (text: string) => call<void>('km:session:askTyped', text),
    confirm: (id: string) => call<void>('km:session:confirm', id),
    dismiss: (id: string) => call<void>('km:session:dismiss', id),
    edit: (text: string) => call<void>('km:session:edit', text),
    next: () => call<void>('km:session:next'),
    panic: () => call<void>('km:session:panic'),
    /** A quick follow-up on an answer: shorter, simpler, the code in detail, an example. */
    refine: (action: RefineAction, of?: RefineSource) => call<void>('km:session:refine', action, of),
    setMode: (mode: DefenseMode) => call<Settings>('km:session:mode', mode),
    /** PNG or JPEG bytes of an image the student pasted or attached; main checks them again. */
    image: (bytes: Uint8Array) => call<void>('km:session:image', bytes),
    /** The image on the clipboard, read by the main process. */
    clipboardImage: () => call<void>('km:session:clipboardImage'),
    recap: () => call<string>('km:session:recap'),
    recapExport: () => call<string | null>('km:session:recapExport')
  },
  approveBudget: () => call<void>('km:budget:approve'),
  preview: () => call<OutgoingPreview>('km:preview'),
  overlay: {
    toggle: () => call<void>('km:overlay:toggle'),
    expand: (v: boolean) => call<void>('km:overlay:expand', v),
    fit: (h: number) => call<void>('km:overlay:fit', h)
  },
  copy: (text: string) => call<void>('km:copy', text),
  screen: {
    begin: () => call<void>('km:screen:begin'),
    submit: (png: string, task: ScreenTask, withCode: boolean, codeLang: string) => call<void>('km:screen:submit', png, task, withCode, codeLang),
    cancel: () => call<void>('km:screen:cancel')
  },
  /** Saved subject workspaces (the profiles table). */
  profiles: {
    list: () => call<Workspace[]>('km:profiles:list'),
    create: (name: string) => call<Workspace>('km:profiles:create', name),
    rename: (id: string, name: string) => call<void>('km:profiles:rename', id, name),
    activate: (id: string) => call<void>('km:profiles:activate', id),
    update: (id: string, fields: Partial<Pick<Profile, 'style' | 'notes' | 'assignment'>>) => call<void>('km:profiles:update', id, fields),
    setAssignment: (id: string, text: string) => call<void>('km:profiles:assignment', id, text),
    remove: (id: string) => call<void>('km:profiles:remove', id)
  },
  /** The pre-defense drill of the open workspace. generate() resolves to null when it was cancelled. */
  drill: {
    get: () => call<DrillView>('km:drill:get'),
    generate: () => call<Drill | null>('km:drill:generate'),
    cancel: () => call<void>('km:drill:cancel')
  },
  knowledge: {
    list: (profileId: string) => call<KnowledgeDoc[]>('km:knowledge:list', profileId),
    import: (profileId: string) => call<ImportReport | null>('km:knowledge:import', profileId),
    importFolder: (profileId: string) => call<ImportReport | null>('km:knowledge:importFolder', profileId),
    importDropped: (profileId: string, files: File[]) => km.importDropped(profileId, files),
    addText: (profileId: string, name: string, text: string) =>
      call<{ name: string; chunks: number; chars: number }>('km:knowledge:addText', profileId, name, text),
    remove: (id: string) => call<void>('km:knowledge:remove', id),
    clear: (profileId: string) => call<number>('km:knowledge:clear', profileId)
  },
  history: {
    list: (q?: string) => call<SessionSummary[]>('km:history:list', q),
    get: (id: string) =>
      call<{ session: Record<string, unknown>; segments: Record<string, unknown>[]; questions: Record<string, unknown>[]; answers: Record<string, unknown>[] }>(
        'km:history:get',
        id
      ),
    remove: (id: string) => call<void>('km:history:remove', id),
    removeAll: () => call<void>('km:history:removeAll'),
    export: (id: string, fmt: 'md' | 'json') => call<string | null>('km:history:export', id, fmt)
  },
  asr: {
    status: () => call<AsrStatus>('km:asr:status'),
    install: (backend: 'cpu' | 'cuda', model: string, force = false) => call<AsrInstallResult>('km:asr:install', backend, model, force)
  },
  installOcr: () => call<void>('km:ocr:install'),
  hasNvidia: () => call<boolean>('km:gpu'),
  media: {
    access: () => call<MediaAccessReport>('km:media:access'),
    openPrivacy: (kind: PrivacyPane) => call<void>('km:media:openPrivacy', kind)
  },
  diagnostics: () => call<DiagReport>('km:diagnostics'),
  diagReport: () => call<string>('km:diagnostics:report'),
  diagLog: () => call<{ at: number; kind: string; data: string }[]>('km:diagnostics:log'),
  open: (url: string) => call<void>('km:open', url),
  /** The Capri Academy sign-in: Telegram push approval and the signed session envelope stay in the main process. */
  license: {
    get: () => call<LicenseView>('km:license:get'),
    login: (identifier: string | null) => call<LicenseView>('km:license:login', identifier),
    openLink: () => call<void>('km:license:openLink'),
    cancel: () => call<LicenseView>('km:license:cancel'),
    refresh: () => call<LicenseView>('km:license:refresh'),
    logout: () => call<LicenseView>('km:license:logout')
  },
  /** Capri CoPilot desk (Start test-drive vs Pro): the server decides, the main process holds the session. */
  copilot: {
    status: () => call<DeskReply>('km:copilot:status'),
    projects: () => call<DeskReply>('km:copilot:projects'),
    importWork: (id: string) => call<DeskReply>('km:copilot:import', id),
    subjects: () => call<string[]>('km:copilot:subjects'),
    sessionStart: (subject: string) => call<DeskReply>('km:copilot:sessionStart', subject),
    ask: (a: { sessionId: string; question: string; mode: 'defense' | 'explain' | 'cue' }) => call<DeskReply>('km:copilot:ask', a),
    questions: (sessionId: string) => call<DeskReply>('km:copilot:questions', sessionId),
    sessionEnd: (sessionId: string) => call<DeskReply>('km:copilot:sessionEnd', sessionId),
    pdf: (a: { title: string; items: DefenseQuestion[] }) => call<DeskReply>('km:copilot:pdf', a)
  },
  /** «💬 Студія Capri»: a separate view over this window; the page reports where it should sit. */
  studio: {
    show: (screen: StudioScreen, rect: StudioRect) => call<{ status: string; message?: string }>('km:studio:show', screen, rect),
    bounds: (rect: StudioRect) => call<void>('km:studio:bounds', rect),
    hide: () => call<void>('km:studio:hide')
  },
  academy: {
    list: () => call<AcademyLibrary>('km:academy:list'),
    sync: () => call<AcademySyncResult>('km:academy:sync'),
    add: (profileId: string, itemId: string) => call<{ name: string; chunks: number; chars: number }>('km:academy:add', profileId, itemId)
  }
}
