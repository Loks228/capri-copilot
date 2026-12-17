/**
 * The renderer is sandboxed and runs only my own pages, yet a compromised page must not be able to pass the main
 * process a 1 GB string, an enum value nobody handles or an object where text is expected. Every IPC argument that
 * reaches storage, the clipboard, a file or a prompt goes through one of these first.
 */
export class ArgError extends Error {
  constructor(name: string) {
    super(`invalid argument: ${name}`)
  }
}

export function str(v: unknown, max: number, name = 'text'): string {
  if (typeof v !== 'string' || v.length > max) throw new ArgError(name)
  return v
}

export function oneOf<T extends string>(v: unknown, values: readonly T[], name = 'value'): T {
  if (typeof v !== 'string' || !(values as readonly string[]).includes(v)) throw new ArgError(name)
  return v as T
}

export function num(v: unknown, min: number, max: number, name = 'number'): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new ArgError(name)
  return v
}

/** Only a real `true` is true: «"false"», 1 or an object are not. */
export function flag(v: unknown): boolean {
  return v === true
}
