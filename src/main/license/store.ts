import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import type { Cipher } from '../storage/secrets'

/** What stays between launches: the signed envelope (verified again at every start) and the session secret. */
export interface StoredLicense {
  envelope: unknown
  sessionSecret: string
  savedAt: number
}

export type Kept = 'encrypted' | 'plain' | 'memory'

function valid(v: unknown): v is StoredLicense {
  if (!v || typeof v !== 'object') return false
  const s = v as Record<string, unknown>
  return (
    typeof s.sessionSecret === 'string' &&
    /^[a-f0-9]{64}$/.test(s.sessionSecret) &&
    !!s.envelope &&
    typeof s.envelope === 'object' &&
    typeof s.savedAt === 'number'
  )
}

/**
 * The session lives in license.bin as an Electron safeStorage blob (DPAPI on Windows, a Keychain-held key on macOS),
 * like the API keys. Without system encryption a release keeps it in memory only: the student signs in again at the next
 * start, and the session secret never lies on disk in plain text. Only a test build may fall back to a plain file.
 */
export class LicenseStore {
  private memory: StoredLicense | null = null

  constructor(
    private path: string,
    private cipher: Cipher,
    private opts: { plainFallback?: boolean } = {}
  ) {}

  load(): StoredLicense | null {
    if (this.memory) return this.memory
    if (!existsSync(this.path)) return null
    try {
      const file = JSON.parse(readFileSync(this.path, 'utf8')) as { enc?: string; data?: unknown }
      let data: unknown = null
      if (file.enc === 'safe' && typeof file.data === 'string' && this.cipher.available())
        data = JSON.parse(this.cipher.decrypt(Buffer.from(file.data, 'base64')))
      else if (file.enc === 'plain' && this.opts.plainFallback) data = file.data
      return valid(data) ? data : null
    } catch {
      return null
    }
  }

  save(v: StoredLicense): Kept {
    if (this.cipher.available()) {
      this.write({ enc: 'safe', data: this.cipher.encrypt(JSON.stringify(v)).toString('base64') })
      this.memory = null
      return 'encrypted'
    }
    if (this.opts.plainFallback) {
      this.write({ enc: 'plain', data: v })
      this.memory = null
      return 'plain'
    }
    rmSync(this.path, { force: true })
    this.memory = v
    return 'memory'
  }

  clear(): void {
    this.memory = null
    rmSync(this.path, { force: true })
  }

  private write(file: unknown): void {
    const tmp = this.path + '.tmp'
    writeFileSync(tmp, JSON.stringify(file), { mode: 0o600 })
    renameSync(tmp, this.path)
  }
}
