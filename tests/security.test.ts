import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { readMaterial, SkipError } from '../src/main/context/study'
import { ArgError, flag, num, oneOf, str } from '../src/main/ipcArgs'

const root = mkdtempSync(join(tmpdir(), 'capri-sec-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))
const noExtract = async () => ({ ok: false as const, reason: 'crashed' as const })

describe('IPC arguments from the renderer', () => {
  it('text: only a string within its limit', () => {
    expect(str('ok', 10)).toBe('ok')
    for (const bad of [null, undefined, 42, { toString: () => 'x' }, ['a'], 'x'.repeat(11)]) expect(() => str(bad, 10)).toThrow(ArgError)
  })

  it('enums: only a listed value', () => {
    expect(oneOf('md', ['md', 'json'] as const)).toBe('md')
    for (const bad of ['html', '', 'MD', 1, null, '__proto__']) expect(() => oneOf(bad, ['md', 'json'] as const)).toThrow(ArgError)
  })

  it('numbers: finite and in range', () => {
    expect(num(300, 0, 10_000)).toBe(300)
    for (const bad of [Number.NaN, Infinity, -1, 10_001, '300', null]) expect(() => num(bad, 0, 10_000)).toThrow(ArgError)
  })

  it('flags: only a real true', () => {
    expect([flag(true), flag('true'), flag(1), flag({}), flag(undefined)]).toEqual([true, false, false, false, false])
  })

  it('the error names the argument, never echoes its value', () => {
    expect(() => str('sk-ant-secret-value'.repeat(10), 5, 'question')).toThrow('invalid argument: question')
  })
})

describe('imports never follow links', () => {
  const real = join(root, 'real.md')
  writeFileSync(real, '# Notes\ntext\n')
  const realCode = join(root, 'real.py')
  writeFileSync(realCode, 'x = 1\n')
  let linked = true
  try {
    symlinkSync(real, join(root, 'link.md'))
    symlinkSync(realCode, join(root, 'link.py'))
  } catch {
    linked = false
  }

  it.runIf(linked)('a linked document or code file is skipped, the real one is read', async () => {
    await expect(readMaterial(join(root, 'link.md'), 'link.md', noExtract)).rejects.toBeInstanceOf(SkipError)
    await expect(readMaterial(join(root, 'link.py'), 'link.py', noExtract)).rejects.toBeInstanceOf(SkipError)
    await expect(readMaterial(real, 'real.md', noExtract)).resolves.toMatchObject({ kind: 'doc' })
  })

  it('a missing file is a skip with a reason, not a crash', async () => {
    await expect(readMaterial(join(root, 'gone.md'), 'gone.md', noExtract)).rejects.toBeInstanceOf(SkipError)
  })
})

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? sources(p) : /\.(ts|tsx)$/.test(n) ? [p] : []
  })
}

describe('renderer code', () => {
  const files = sources(join(__dirname, '..', 'src', 'renderer'))

  it('has no path that turns text into HTML', () => {
    const bad = files.filter((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })

  it('never handles API keys: they stay in the main process', () => {
    const bad = files.filter((f) => /sk-(ant|proj)-[A-Za-z0-9]{8,}|AIza[0-9A-Za-z_-]{30,}|safeStorage|secrets\.bin/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })
})
