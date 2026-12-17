import { createHash, generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { TEMPLATES_JSON } from './templates'

/** A signing key of a test Capri Academy server: the app is given its public half instead of the real one. */
export interface TestKey {
  kid: string
  spki: string
  privateKey: KeyObject
}

export function testKey(): TestKey {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const spki = publicKey.export({ format: 'der', type: 'spki' }).toString('base64')
  return { kid: createHash('sha256').update(Buffer.from(spki, 'base64')).digest('hex').slice(0, 16), spki, privateKey }
}

/** The server's canonical JSON, written again here on purpose: the app's copy must agree with an independent one. */
export function canonicalJson(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  const o = v as Record<string, unknown>
  return (
    '{' +
    Object.keys(o)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + canonicalJson(o[k]))
      .join(',') +
    '}'
  )
}

const DAY = 24 * 3600_000

/** A session envelope as the n8n workflow builds it: 7 days valid, Pro paid for 30, signed over everything but the signature. */
export function signEnvelope(k: TestKey, over: Record<string, unknown> = {}, now = Date.now()): Record<string, unknown> {
  const body: Record<string, unknown> = {
    v: 1,
    kid: k.kid,
    session_id: 'a1b2c3d4e5f60718',
    chat_id: '555',
    username: 'pro_student',
    tier: 'pro',
    paid_until: new Date(now + 30 * DAY).toISOString(),
    issued_at: new Date(now).toISOString(),
    valid_until: new Date(now + 7 * DAY).toISOString(),
    prompt_templates: TEMPLATES_JSON,
    ...over
  }
  return { ...body, signature: sign(null, Buffer.from(canonicalJson(body), 'utf8'), k.privateKey).toString('base64url') }
}
