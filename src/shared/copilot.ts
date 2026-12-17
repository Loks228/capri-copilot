/**
 * Capri CoPilot desk as the Capri Academy server decides it (owner decisions 2026-12-16): every account signs in; Free has
 * 5 prompts a week, Start and Pro the weekly hybrid pool; a working own Azure key answers instead of the server model.
 * The server texts (Ukrainian) come as data and are shown as they are; the app adds its own labels through t().
 */
export type DeskReason = '' | 'free' | 'key_invalid'

export interface DeskAccess {
  tier: 'free' | 'start' | 'pro'
  workspace: boolean
  ai: boolean
  azure: 'ok' | 'invalid' | 'none'
  reason: DeskReason
  message: string
}

export interface PoolBucket {
  limit: number
  used: number
  left: number
}

/** The weekly hybrid pool: the shared bank (chat + CoPilot) is spent first, then the reserve of the mode that asks. */
export interface DeskPool {
  shared: PoolBucket
  chat_reserve: PoolBucket
  copilot_reserve: PoolBucket
  chat_left: number
  copilot_left: number
  bonus_left: number
  /** ×2 (Start) or ×1.5 (Pro) while the own Azure key works */
  mult: number
  resets_at: string
}

export interface DeskFeatures {
  import: 'ok' | 'locked'
  pdf: 'ok' | 'locked'
  questions: 'ok' | 'locked'
  cue: 'ok' | 'locked'
}

export interface DeskState {
  access: DeskAccess
  pool: DeskPool | null
  features: DeskFeatures | null
  unlimited: boolean
}

/** The App API copilot block (copilot_status, every live answer) -> the desk state. */
export function deskOf(c: unknown): DeskState | null {
  if (!c || typeof c !== 'object') return null
  const o = c as Record<string, unknown>
  const tier = o.tier === 'start' || o.tier === 'pro' ? o.tier : 'free'
  const reason = o.reason === 'free' || o.reason === 'key_invalid' ? o.reason : ''
  const azure = o.azure === 'ok' || o.azure === 'invalid' ? o.azure : 'none'
  return {
    access: { tier, workspace: true, ai: true, azure, reason, message: typeof o.message === 'string' ? o.message.slice(0, 400) : '' },
    pool: o.pool && typeof o.pool === 'object' ? (o.pool as DeskPool) : null,
    features: o.features && typeof o.features === 'object' ? (o.features as DeskFeatures) : null,
    unlimited: o.unlimited === true
  }
}

/** Short filler ("ну так", "окей") is not a question: the server refuses it too, so I do not spend a request on it. */
export const isFiller = (q: string): boolean => {
  const s = q.replace(/\s+/g, ' ').trim()
  return s.split(' ').filter(Boolean).length < 3 && s.length < 12
}

export interface WorkItem {
  id: string
  subject: string
  title: string
  created_at: string
  tasks: number
}

export interface WorkFull extends Omit<WorkItem, 'tasks'> {
  steps: string[]
  content: string
}

export interface DefenseQuestion {
  q: string
  thesis: string
  justify: string
}

export type DeskStatus =
  | 'approved'
  | 'ok'
  | 'locked'
  | 'key_invalid'
  | 'ai_error'
  | 'not_found'
  | 'not_pro'
  | 'unavailable'
  | 'cancelled'
  | 'limit'
  | 'too_short'
  | 'busy'
  | 'rate_limited'
  | 'expired'
  | 'empty'
  | 'server'

/** One answer of a desk action; fields beyond status are present when the action gives them. */
export interface DeskReply {
  access?: DeskAccess
  /** the App API copilot block (pool, features) */
  copilot?: unknown
  status: DeskStatus
  message?: string
  /** the "+250 stars" upgrade text when a Start limit is hit */
  upgrade?: string
  feature?: 'import' | 'questions' | 'cue' | 'pdf'
  works?: WorkItem[]
  import?: 'pro' | 'locked'
  /** live defense session (copilot_session_start) */
  session_id?: string
  file_name?: string
  chars?: number
  truncated?: boolean
  subject?: string
  expires_at?: string
  retry_after?: number
  sources?: string[]
  charged?: string
  mode?: string
  work?: WorkFull
  answer?: string
  questions?: DefenseQuestion[]
  /** defense_pdf: where the file was saved, null when the student cancelled the dialog */
  saved?: string | null
}

export type StudioScreen = 'chat' | 'subjects' | 'bank' | 'profile'
export interface StudioRect {
  x: number
  y: number
  width: number
  height: number
}

/** Why Pro always wins on raw capacity: Start with both own keys vs Pro without keys vs Pro with both keys. */
export const TIER_COMPARE: { key: 'labs' | 'quick' | 'uploads' | 'files'; start: number; pro: number; proKeys: number }[] = [
  { key: 'labs', start: 30, pro: 35, proKeys: 53 },
  { key: 'quick', start: 160, pro: 180, proKeys: 270 },
  { key: 'uploads', start: 120, pro: 150, proKeys: 225 },
  { key: 'files', start: 200, pro: 300, proKeys: 450 }
]

/** The bot where Stars payments happen (Telegram only). */
export const BOT_URL = 'https://t.me/Capri_Academy_AI_bot'
