import { createHash, createPublicKey, verify, type KeyObject } from 'node:crypto'
import { parseTemplates, type PromptTemplates } from '../context/templates'

export interface AcademyKey {
  /** The first 16 hex digits of SHA-256 over the SPKI bytes; the envelope names the key it was signed with. */
  kid: string
  /** The Ed25519 public key, SPKI DER in base64. */
  spki: string
}

/**
 * The Capri Academy signing key. Only its public half is in the app: the server derives the private half and never
 * sends it, so a changed envelope (another tier, a later date, other prompt texts) fails the check.
 */
export const ACADEMY_KEY: AcademyKey = { kid: '3c9f57b415296aa4', spki: 'MCowBQYDK2VwAyEABSRs93c16mrWZNHqhyV4/DDsuh7nEsq7JTjWamnN3n4=' }

/** A verified session envelope. */
export interface License {
  sessionId: string
  chatId: string
  username: string
  tier: 'pro' | 'start' | 'free'
  paidUntil: string
  issuedAt: string
  validUntil: string
  templates: PromptTemplates
}

export type Verdict = { ok: true; license: License } | { ok: false; reason: 'malformed' | 'unknown_key' | 'bad_signature' | 'templates' }

export function kidOf(spki: string): string {
  return createHash('sha256').update(Buffer.from(spki, 'base64')).digest('hex').slice(0, 16)
}

/** The bytes the server signs: keys sorted at every level, no spaces (the same function runs in the n8n workflow). */
export function canonical(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`
  const o = v as Record<string, unknown>
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
    .join(',')}}`
}

const keys = new Map<string, KeyObject>()
function publicKey(spki: string): KeyObject {
  let k = keys.get(spki)
  if (!k) {
    k = createPublicKey({ key: Buffer.from(spki, 'base64'), format: 'der', type: 'spki' })
    if (k.asymmetricKeyType !== 'ed25519') throw new Error('not an Ed25519 key')
    keys.set(spki, k)
  }
  return k
}

const isTime = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v))

/**
 * I check the shape first, then the signature over everything but the signature, and only then read the templates.
 * Dates are checked by freshness(): a valid envelope may still be out of date.
 */
export function verifyEnvelope(raw: unknown, key: AcademyKey = ACADEMY_KEY): Verdict {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'malformed' }
  const env = raw as Record<string, unknown>
  const { signature, ...body } = env
  if (
    env.v !== 1 ||
    typeof env.kid !== 'string' ||
    typeof env.session_id !== 'string' ||
    !/^[a-f0-9]{16}$/.test(env.session_id) ||
    typeof env.chat_id !== 'string' ||
    !/^\d{1,20}$/.test(env.chat_id) ||
    typeof env.username !== 'string' ||
    !/^[A-Za-z0-9_]{0,64}$/.test(env.username) ||
    (env.tier !== 'pro' && env.tier !== 'start' && env.tier !== 'free') ||
    !isTime(env.paid_until) ||
    !isTime(env.issued_at) ||
    !isTime(env.valid_until) ||
    typeof signature !== 'string' ||
    !/^[A-Za-z0-9_-]{86}$/.test(signature)
  )
    return { ok: false, reason: 'malformed' }
  if (env.kid !== key.kid) return { ok: false, reason: 'unknown_key' }
  let good: boolean
  try {
    good = verify(null, Buffer.from(canonical(body), 'utf8'), publicKey(key.spki), Buffer.from(signature, 'base64url'))
  } catch {
    good = false
  }
  if (!good) return { ok: false, reason: 'bad_signature' }
  const templates = parseTemplates(env.prompt_templates)
  if (!templates) return { ok: false, reason: 'templates' }
  return {
    ok: true,
    license: {
      sessionId: env.session_id,
      chatId: env.chat_id,
      username: env.username,
      tier: env.tier === 'start' || env.tier === 'free' ? env.tier : 'pro',
      paidUntil: env.paid_until,
      issuedAt: env.issued_at,
      validUntil: env.valid_until,
      templates
    }
  }
}

/** 'stale': the 7 days of the envelope are over, a refresh gets a new one; 'lapsed': the paid Pro period has ended. */
export function freshness(l: License, now: number): 'valid' | 'stale' | 'lapsed' {
  if (!(Date.parse(l.paidUntil) > now)) return 'lapsed'
  if (!(Date.parse(l.validUntil) > now)) return 'stale'
  return 'valid'
}
