const known = new Set<string>()

const PATTERNS: RegExp[] = [
  /sk-(ant-|proj-)?[A-Za-z0-9_-]{16,}/g,
  /AIza[0-9A-Za-z_-]{30,}/g,
  /(Bearer|x-api-key[:=]|x-goog-api-key[:=])\s*[A-Za-z0-9._-]{12,}/gi,
  /([?&](key|api_key|token)=)[^&\s]+/gi
]

export function registerSecret(value: string): void {
  if (value.length >= 8) known.add(value)
}

export function unregisterSecret(value: string): void {
  known.delete(value)
}

/** I apply this to everything that leaves the process as text: logs, diagnostics, exports, error details. */
export function redact(text: string): string {
  let out = text
  for (const s of known) out = out.split(s).join('[secret]')
  for (const p of PATTERNS) out = out.replace(p, (_m, pre?: string) => (typeof pre === 'string' && pre.endsWith('=') ? `${pre}[secret]` : '[secret]'))
  return out
}

export function redactDeep<T>(value: T): T {
  return JSON.parse(redact(JSON.stringify(value))) as T
}

// Keys that turn up in student code. Stricter than PATTERNS (word boundaries, longer bodies): a false hit here would
// change the student's code in front of the model, e.g. CSS like .task-list-item-container.
const MATERIAL_PATTERNS: [RegExp, string][] = [
  [/\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}/g, '[secret]'],
  [/\bAIza[0-9A-Za-z_-]{30,}/g, '[secret]'],
  [/\b(Bearer\s+)[A-Za-z0-9._~+/-]{20,}=*/g, '$1[secret]'],
  [/\b(x-api-key|x-goog-api-key)(["']?\s*[:=]\s*["']?)[A-Za-z0-9._-]{16,}/gi, '$1$2[secret]'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '[secret]'],
  [/\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{22,})/g, '[secret]'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/g, '[secret]'],
  [/\b[rs]k_(live|test)_[0-9A-Za-z]{16,}/g, '[secret]'],
  [/\b\d{8,10}:AA[A-Za-z0-9_-]{30,}/g, '[secret]'],
  [/\bya29\.[0-9A-Za-z_-]{20,}/g, '[secret]'],
  // user:password@host in connection strings (postgres://, mongodb+srv://, amqp://…).
  [/(\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:)[^\s@/]+@/gi, '$1[secret]@']
]
const PEM_BEGIN = /-----BEGIN [A-Z ]*PRIVATE KEY( BLOCK)?-----/
const PEM_END = /-----END [A-Z ]*PRIVATE KEY( BLOCK)?-----/

/**
 * Study materials go to a language model, so keys the student left in their code are cut out first. I work line by
 * line and keep every line, because answers cite file:line and the numbers must stay those of the student's editor.
 */
export function redactMaterial(text: string): string {
  let inKey = false
  return text
    .split('\n')
    .map((line) => {
      if (inKey) {
        if (PEM_END.test(line)) inKey = false
        return inKey ? '[secret]' : line
      }
      if (PEM_BEGIN.test(line) && !PEM_END.test(line)) {
        inKey = true
        return line
      }
      let out = line
      for (const s of known) out = out.split(s).join('[secret]')
      for (const [p, to] of MATERIAL_PATTERNS) out = out.replace(p, to)
      return out
    })
    .join('\n')
}
