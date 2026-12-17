/** The Capri Academy account behind the session: the Telegram chat, its @username and the end of the paid Pro period. */
export interface Account {
  chatId: string
  username: string
  /** ISO time. */
  paidUntil: string
  /** Free: 5 CoPilot prompts a week; Start and Pro: the weekly hybrid pool (owner decisions 2026-12-16). */
  tier: 'pro' | 'start' | 'free'
}

/** Why the student is signed out: the renderer turns it into a message in the UI language. */
export type SignOutReason = 'denied' | 'not_pro' | 'expired' | 'revoked' | 'tampered' | 'signed_out'

/** Whether the bot could send the confirmation card to the account the student named. */
export type PushResult = 'none' | 'sent' | 'not_found' | 'failed'

/**
 * What the renderer knows about the sign-in. Never the session secret or the envelope: those stay in the main process.
 * 'expired' keeps the session, so «Refresh subscription» works once the student renews Pro or goes back online.
 */
export type LicenseView =
  | { state: 'signed_out'; reason: SignOutReason | null }
  | { state: 'pending'; via: 'link' | 'push'; push: PushResult; botUsername: string; checkCode: string; expiresAt: number }
  | { state: 'active'; account: Account; validUntil: string }
  | { state: 'expired'; account: Account; why: 'stale' | 'not_pro' }

export type AcademyKind = 'lecture' | 'skill' | 'cheatsheet' | 'test'

/** One file of the student's Capri Academy library, synced into the local database (without its text). */
export interface AcademyItem {
  id: string
  kind: AcademyKind
  folder: string
  title: string
  chars: number
  syncedAt: number
}

export interface AcademyLibrary {
  items: AcademyItem[]
  syncedAt: number | null
}

export interface AcademySyncResult {
  lectures: number
  skills: number
  works: number
}
