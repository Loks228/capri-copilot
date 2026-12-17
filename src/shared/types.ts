export type Source = 'user' | 'remote'
export interface PlaybackDevice {
  id: string
  label: string
}
/** Why a selected playback device is not captured: it is gone or busy, or the capture helper itself does not work. */
export type LoopbackFailure = 'device' | HelperFailure
export type HelperFailure = 'helper_missing' | 'helper_failed' | 'helper_timeout'
// A value, not an error: an error loses everything but its text on the way through the context bridge.
export type SystemAudioStart = { label: string } | { failed: LoopbackFailure }
export interface SystemAudioMessage {
  token: string
  pcm?: ArrayBuffer
  failed?: LoopbackFailure
}
export type Lang = 'ru' | 'uk' | 'en'
// The interface language; speech recognition and answers stay limited to Lang.
export type UiLang = Lang | 'zh'

export interface TranscriptSegment {
  sessionId: string
  segmentId: string
  source: Source
  startMs: number
  endMs: number
  text: string
  isFinal: boolean
  lang: string | null
}

export type UtteranceKind = 'question' | 'follow_up' | 'statement' | 'small_talk' | 'coding_task' | 'screen_reference' | 'unknown'

export type ConvState =
  | 'idle'
  | 'listening'
  | 'partial_transcript'
  | 'question_pending'
  | 'question_confirmed'
  | 'generating'
  | 'answer_ready'
  | 'superseded'
  | 'paused'
  | 'stopped'
  | 'error'

export type QuestionTrigger = 'auto' | 'manual' | 'hotkey' | 'typed'
export type QuestionStatus = 'pending' | 'confirmed' | 'superseded' | 'answered' | 'dismissed'

export interface QuestionEvent {
  sessionId: string
  questionId: string
  revision: number
  source: Source
  text: string
  startMs: number
  endMs: number
  kind: UtteranceKind
  status: QuestionStatus
  supersedes: string | null
  trigger: QuestionTrigger
}

/** refine: a quick follow-up on the answer shown (shorter, simpler, the code in detail, an example). */
export type AnswerKind = 'say' | 'points' | 'deep' | 'screen' | 'refine'
export type RefineAction = 'shorter' | 'simpler' | 'code' | 'example'
/** The answers a refinement can start from; say stands for the main answer together with its points. */
export type RefineSource = 'say' | 'deep' | 'screen' | 'refine'
/** solve: answer what an image shows in the active defense mode (pasted, attached or a screen region). */
export type ScreenTask = 'solve' | 'explain' | 'approach' | 'review'
export type AnswerStatus = 'streaming' | 'done' | 'cancelled' | 'error' | 'stale' | 'blocked'

export interface Usage {
  inputTokens: number
  outputTokens: number
  exact: boolean
}

export interface AnswerEvent {
  sessionId: string
  questionId: string
  revision: number
  answerId: string
  kind: AnswerKind
  provider: string
  model: string
  promptPreset: string
  text: string
  status: AnswerStatus
  firstTokenMs: number | null
  latencyMs: number | null
  usage: Usage | null
  usageCostUsd: number | null
  error: AppError | null
  /** Only on kind 'refine': which quick action made it and from which answer. */
  refine?: { action: RefineAction; of: RefineSource }
}

export type ErrorCode =
  | 'auth'
  | 'quota'
  | 'rate_limit'
  | 'server'
  | 'timeout'
  | 'network'
  | 'offline_blocked'
  | 'budget_blocked'
  | 'bad_request'
  | 'not_found'
  | 'cancelled'
  | 'unsupported'
  | 'asr_unavailable'
  | 'device_unavailable'
  | 'license_required'
  | 'unknown'

export interface AppError {
  code: ErrorCode
  message: string
  detail?: string
  status?: number
  /** From a Retry-After header, already clamped by the runner. */
  retryAfterMs?: number
}

export type ProviderProtocol = 'openai' | 'anthropic' | 'gemini'
export type ProviderPreset = 'openai' | 'anthropic' | 'gemini' | 'anymodel' | 'ollama' | 'lmstudio' | 'custom'

export interface ProviderConfig {
  id: string
  label: string
  preset: ProviderPreset
  protocol: ProviderProtocol
  baseUrl: string
  hasKey: boolean
  allowFallback: boolean
  timeoutMs: number
}

export type ModelRole = 'quick_answer' | 'deep_answer' | 'vision' | 'classification' | 'post_session_summary'
export interface RoleTarget {
  providerId: string
  model: string
}
export type RoleMap = Partial<Record<ModelRole, RoleTarget | null>>

export interface ModelInfo {
  id: string
  label?: string
  vision: boolean | null
}

export interface ChatImage {
  mime: string
  base64: string
}
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  images?: ChatImage[]
}
export interface ChatRequest {
  model: string
  messages: ChatMessage[]
  maxTokens: number
  temperature: number
}
export type StreamChunk = { type: 'text'; text: string } | { type: 'usage'; inputTokens: number; outputTokens: number }

export interface BudgetLimits {
  perSessionUsd: number | null
  perDayUsd: number | null
  requestsPerMinute: number
  maxConcurrent: number
}
export interface ModelPrice {
  inputPerMTok: number
  outputPerMTok: number
}

/** How answers are shaped: 🔬 lab defense, 📝 homework / coursework, 🎓 oral module / exam. */
export type DefenseMode = 'lab' | 'homework' | 'module'
export type AnswerStyle = 'short' | 'natural' | 'academic' | 'simple'

/**
 * A subject (course): the study context of a defense. Its materials, assignment text and notes go into every answer.
 * The name «profile» stays in code and storage; the interface calls it a subject workspace.
 */
export interface Profile {
  id: string
  name: string
  style: AnswerStyle
  /** Task / lab assignment / module questions, typed or pasted by the student. */
  assignment: string
  notes: string
}

/**
 * A saved subject workspace («ООП Лаба 4», «Вишмат Модуль»): a profile with its materials, plus the defense mode and
 * answer language it was last used with. Switching to it brings all of them back.
 */
export interface Workspace extends Profile {
  defenseMode: DefenseMode
  answerLang: Lang
  /** How many materials it holds. */
  files: number
}

/** Pre-defense drill: the questions a professor is most likely to ask, from basic ones to tricky edge cases. */
export type DrillLevel = 'basic' | 'deeper' | 'tricky'

export interface DrillItem {
  level: DrillLevel
  /** The professor's question. */
  question: string
  /** What the student can say: short spoken sentences, key terms in **bold**. */
  answer: string
  /** file:line in the materials the question is about, or ''. */
  source: string
}

/** The last drill of a workspace, kept until the next one replaces it. */
export interface Drill {
  profileId: string
  createdAt: number
  mode: DefenseMode
  lang: Lang
  model: string
  items: DrillItem[]
}

/** The drill being made right now; there is at most one at a time. */
export interface DrillBusy {
  profileId: string
  startedAt: number
}

/** What the drill page shows for the open workspace. */
export interface DrillView {
  drill: Drill | null
  /** The files, assignment, notes, mode or language changed after the drill was made. */
  stale: boolean
  /** No files, assignment or notes: there is nothing to make questions from. */
  empty: boolean
  busy: DrillBusy | null
}

export type MaterialKind = 'code' | 'doc'

export interface KnowledgeDoc {
  id: string
  profileId: string
  /** Relative path inside an imported folder, or the file name: the model sees it, so it never holds an absolute path. */
  name: string
  kind: MaterialKind
  /** Language of a code file (python, cpp, …) or the format of a document (pdf, docx, md, txt, text). */
  lang: string
  chars: number
  lines: number
  /** Estimated tokens of the text; the context budget is counted in these. */
  tokens: number
  chunks: number
  createdAt: number
}

export interface ContextStats {
  files: number
  codeFiles: number
  docFiles: number
  /** Estimated tokens of all materials plus the assignment and notes. */
  tokens: number
  budgetTokens: number
  /** Everything reaches the model whole; otherwise the biggest files go in as excerpts that match the question. */
  fits: boolean
}

export interface ImportReport {
  added: { name: string; kind: MaterialKind; tokens: number }[]
  skipped: { name: string; reason: string }[]
  warnings: string[]
  /** A folder had more study files than the limits allow; only the first ones were imported. */
  truncated: boolean
}

export type ShortcutResult = { ok: true } | { ok: false; reason: 'invalid' | 'busy' | 'duplicate'; other?: ShortcutAction }
export type ShortcutAction =
  'toggleOverlay' | 'toggleListen' | 'answerNow' | 'snapRegion' | 'scrollUp' | 'scrollDown' | 'expand' | 'modeLab' | 'modeHomework' | 'modeModule' | 'panic'

export interface OverlaySettings {
  bounds: { x: number; y: number; width: number; height: number } | null
  displayId: number | null
  opacity: number
  fontScale: number
  expanded: boolean
  theme: 'dark' | 'light'
  protect: boolean
  pinned: boolean
}

export interface Consent {
  mic: boolean
  system: boolean
  screen: boolean
  cloud: boolean
  history: boolean
  participants: boolean
  acceptedAt: number | null
}

/** 'cloud' = Capri Cloud (Telegram sign-in, server prompts and pool); 'local' = offline/BYOK, never talks to Capri servers. */
export type AppMode = 'cloud' | 'local'

export interface Settings {
  onboarded: boolean
  /** null until the student picks one of the two entry buttons. */
  appMode: AppMode | null
  uiLang: UiLang
  /** Answers are always written in this language, whatever language the question was asked in. */
  answerLang: Lang
  defenseMode: DefenseMode
  /** Tokens of course materials one answer may carry; the rest goes in as ranked excerpts. */
  contextBudget: number
  offline: boolean
  autoAnswer: boolean
  /** «Live speech / teleprompter»: answers written as speech to read aloud (short paragraphs, key terms in bold) in large type. */
  teleprompter: boolean
  asr: { backend: 'cpu' | 'cuda'; model: string; language: 'auto' | Lang; vocabulary: string[]; threads: number }
  audio: { micDeviceId: string | null; systemDeviceId: string | null; captureMic: boolean; captureSystem: boolean; endOfSpeech: EndOfSpeech }
  contextWindowMin: number
  overlay: OverlaySettings
  shortcuts: Record<ShortcutAction, string>
  history: boolean
  budget: BudgetLimits
  pricing: Record<string, ModelPrice>
  roles: RoleMap
  activeProfileId: string
  consent: Consent
  window: WindowSettings
}

export interface WindowSettings {
  /** Close/minimize hides the main window to the tray instead of quitting; the session keeps running. */
  minimizeToTray: boolean
  /** Apply WDA_EXCLUDEFROMCAPTURE to the main window and region picker too, so a shared screen does not reveal them. */
  protectFromCapture: boolean
  /** Emergency stop fully quits the app (process gone) instead of only stopping capture and hiding the overlay. */
  panicQuits: boolean
}

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] }

export type ComponentState = 'ok' | 'off' | 'warn' | 'error' | 'busy'
/** A status text kept as a key plus values, so the main process can translate it again when the language changes. */
export interface StatusMsg {
  k: string
  v?: Record<string, string | number>
}
export interface ComponentStatus {
  state: ComponentState
  label: string
  msg?: StatusMsg
}

export interface ActiveQuestion {
  questionId: string
  revision: number
  text: string
  source: Source
  kind: UtteranceKind
  trigger: QuestionTrigger
}

export interface PendingQuestion {
  questionId: string
  text: string
  kind: UtteranceKind
  reason: string
  /** A clear question that waits because the user is reading an answer. */
  held?: boolean
}

/** When answer-now ends the phrase being spoken: at its next short pause, at once, or not any more. */
export type CutWhen = 'pause' | 'now' | 'never'

export interface SessionCost {
  usd: number | null
  unknownPriced: number
  requests: number
}

export interface AppSnapshot {
  sessionId: string | null
  state: ConvState
  listening: boolean
  activeQuestion: ActiveQuestion | null
  pendingQuestions: PendingQuestion[]
  /** Pending questions held while an answer is read, in the order auto-answer takes them; the answer key takes the last one. */
  waiting: string[]
  answers: Partial<Record<AnswerKind, AnswerEvent>>
  recentQuestions: { questionId: string; text: string }[]
  partial: Partial<Record<Source, string>>
  segments: TranscriptSegment[]
  status: Record<'mic' | 'system' | 'asr' | 'llm' | 'vision' | 'overlay' | 'protection' | 'network', ComponentStatus>
  cost: SessionCost
  budgetBlocked: string | null
  levels: Record<Source, number>
  /** Answer-now was pressed and waits for the phrase being spoken. */
  answerPending: boolean
  notice: string | null
  /** The active course and the size of its study context. */
  course: { id: string; name: string }
  context: ContextStats
  /** Questions answered in this session (the last ones, answers shortened); the full recap comes from km:session:recap. */
  log: LogEntry[]
}

export interface LogEntry {
  questionId: string
  at: number
  mode: DefenseMode
  question: string
  answer: string
}

/** One answered question of a session with everything that was answered to it; the recap is built from these. */
export interface RecapItem {
  questionId: string
  at: number
  mode: DefenseMode
  question: string
  answers: Partial<Record<Exclude<AnswerKind, 'refine'>, string>>
  refinements: { action: RefineAction; text: string }[]
}

export interface DiagCheck {
  id: string
  label: string
  ok: boolean | null
  detail: string
}
export interface DiagReport {
  at: number
  checks: DiagCheck[]
}

export interface SessionSummary {
  id: string
  startedAt: number
  endedAt: number | null
  status: 'active' | 'ended' | 'interrupted'
  title: string
  questions: number
}

export interface ResumableSession {
  id: string
  title: string
  startedAt: number
  endedAt: number | null
  mode: 'practice' | 'live' | 'meeting'
  interrupted: boolean
  segments: number
}

export interface AsrStatus {
  binary: boolean
  model: string
  modelPresent: boolean
  running: boolean
  lastLatencyMs: number | null
  download: { name: string; received: number; total: number } | null
  error: string | null
}

export interface AsrPreflightIssue {
  id: 'vcredist' | 'avx' | 'port' | 'server'
  fatal: boolean
  message: string
}

/** blocked: a check failed before the large model download, nothing more was downloaded; `force` skips the checks. */
export type AsrInstallResult = { ok: true; running: boolean; warnings: AsrPreflightIssue[] } | { ok: false; blocked: AsrPreflightIssue[] }

/** How much silence ends a phrase: reliable — 700 ms (the original behaviour), fast — 400 ms. */
export type EndOfSpeech = 'reliable' | 'fast'

export interface SessionStartOptions {
  mode: 'practice' | 'live' | 'meeting'
}

export interface OutgoingPreview {
  recipients: { label: string; baseUrl: string; local: boolean }[]
  items: string[]
}
