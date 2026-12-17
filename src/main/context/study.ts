import { t } from '@shared/i18n'
import type { MaterialKind } from '@shared/types'
import { lstat, readdir, readFile } from 'node:fs/promises'
import { basename, extname, join, relative, sep } from 'node:path'
import { redactMaterial } from '../storage/redact'
import { estimateTokens } from './budget'
import type { ExtractJob, ExtractResult } from './extract'
import { readDocument } from './importers'
import { chunkText } from './retrieval'

/** Source code the study context accepts, by extension → language name shown to the model. */
export const CODE_LANG: Readonly<Record<string, string>> = {
  '.py': 'python',
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'jsx',
  '.ts': 'typescript',
  '.tsx': 'tsx',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.hpp': 'cpp',
  '.hh': 'cpp',
  '.java': 'java',
  '.kt': 'kotlin',
  '.cs': 'csharp',
  '.go': 'go',
  '.rs': 'rust',
  '.swift': 'swift',
  '.php': 'php',
  '.rb': 'ruby',
  '.pas': 'pascal',
  '.dpr': 'pascal',
  '.asm': 'asm',
  '.m': 'matlab',
  '.r': 'r',
  '.sql': 'sql',
  '.html': 'html',
  '.htm': 'html',
  '.css': 'css',
  '.scss': 'scss',
  '.vue': 'vue',
  '.sh': 'bash',
  '.bash': 'bash',
  '.ps1': 'powershell',
  '.bat': 'batch',
  '.json': 'json',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.toml': 'toml',
  '.xml': 'xml'
}

/** Build files without an extension that are still worth reading. */
const CODE_NAMES: Readonly<Record<string, string>> = { makefile: 'make', dockerfile: 'docker', 'cmakelists.txt': 'cmake' }

export const DOC_FORMAT: Readonly<Record<string, string>> = { '.pdf': 'pdf', '.docx': 'docx', '.txt': 'txt', '.md': 'md', '.markdown': 'md' }

export const STUDY_EXTENSIONS: readonly string[] = [...Object.keys(CODE_LANG), ...Object.keys(DOC_FORMAT)].map((e) => e.slice(1))

/** Code bigger than this is generated or data, not something a student defends line by line. */
export const MAX_CODE_BYTES = 512 * 1024
export const LIMITS = { maxFiles: 300, maxBytes: 60 * 1024 * 1024, maxDepth: 12 }

// Build output, dependencies and tool caches: thousands of files nobody wrote by hand.
const SKIP_DIRS = new Set([
  'node_modules',
  'bower_components',
  'vendor',
  '__pycache__',
  'venv',
  'env',
  'dist',
  'build',
  'out',
  'target',
  'bin',
  'obj',
  'debug',
  'release',
  'x64',
  'x86',
  'coverage',
  'cmake-build-debug',
  'cmake-build-release'
])
const SKIP_FILES = /^(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|cargo\.lock|poetry\.lock)$|\.min\.(js|css)$|\.map$/i
// Materials go to a language model: a file that looks like it holds keys or passwords is never read. I match whole
// config-style names only, so a lab called tokens.py or password_checker.py is still a lab.
const SECRET_FILES =
  /^\.env|^id_(rsa|dsa|ecdsa|ed25519)|\.(pem|key|p12|pfx|keystore|jks)$|^(credentials?|secrets?|client_secret[\w-]*|service[-_]account[\w-]*|api[-_]?keys?)\.(json|ya?ml|toml|xml|txt|ini)$/i

export type FileClass = { kind: MaterialKind; lang: string }

export function classify(fileName: string): FileClass | null {
  const name = basename(fileName).toLowerCase()
  if (CODE_NAMES[name]) return { kind: 'code', lang: CODE_NAMES[name] }
  const ext = extname(name)
  if (CODE_LANG[ext]) return { kind: 'code', lang: CODE_LANG[ext] }
  if (DOC_FORMAT[ext]) return { kind: 'doc', lang: DOC_FORMAT[ext] }
  return null
}

export function isSecretFile(fileName: string): boolean {
  return SECRET_FILES.test(basename(fileName))
}

/** A name the model and the UI may show: no control characters, no path, not empty, at most 120 characters. */
export function safeName(fileName: string): string {
  const clean = basename(fileName.replace(/\\/g, '/'))
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
  return (clean || 'file').slice(-120)
}

/**
 * The path of a file inside the folder the student picked, with forward slashes. Null for anything outside that folder:
 * «..», another drive or an absolute path never become a material name.
 */
export function safeRelPath(root: string, file: string): string | null {
  const rel = relative(root, file)
  if (!rel || rel.startsWith('..') || /^[a-zA-Z]:/.test(rel) || rel.startsWith(sep) || rel.startsWith('/')) return null
  const parts = rel.split(/[\\/]+/).map((p) => p.replace(/[\p{Cc}\p{Cf}]/gu, '').trim())
  if (parts.some((p) => !p || p === '.' || p === '..')) return null
  const out = parts.join('/')
  return out.length > 200 ? '…' + out.slice(-199) : out
}

const UTF8 = new TextDecoder('utf-8', { fatal: true })

/**
 * Text of a source file, or null when it is binary. UTF-8 (with or without BOM) and UTF-16 with BOM are read as such;
 * anything else is taken as Windows-1251, the usual encoding of older Cyrillic code and reports.
 */
export function decodeText(buf: Uint8Array): string | null {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return clean(new TextDecoder('utf-16le').decode(buf.subarray(2)))
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) return clean(new TextDecoder('utf-16be').decode(buf.subarray(2)))
  const head = buf.subarray(0, 8192)
  if (head.includes(0)) return null
  let text: string
  try {
    text = UTF8.decode(buf)
  } catch {
    try {
      text = new TextDecoder('windows-1251').decode(buf)
    } catch {
      text = new TextDecoder('utf-8').decode(buf)
    }
  }
  return clean(text)
}

function clean(text: string): string | null {
  const body = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  // Control characters other than tab, form feed and line breaks mean a binary file that happens to have no zero byte.
  // eslint-disable-next-line no-control-regex -- matching control characters is the point here
  const control = body.match(/[\u0000-\u0008\u000E-\u001F\u007F]/g)?.length ?? 0
  return control > Math.max(4, body.length / 100) ? null : body
}

const DEFINITION =
  /^(export\s+)?(default\s+)?(async\s+)?(def|class|function|func|fn|interface|struct|enum|impl|module|namespace|procedure|program|unit|public|private|protected|static|template|create|select|insert|alter)\b|^(int|void|bool|char|double|float|long|auto|string|std::\w+|[A-Z]\w*)[\s*&]+\w+\s*\(/i

export interface CodeChunk {
  section: string
  text: string
  startLine: number
  endLine: number
}

/**
 * Code in pieces of whole lines that keep their line numbers. A piece ends before a top-level definition once it has
 * half its size, and always at maxLines / maxChars, so a function usually stays in one piece.
 */
export function chunkCode(text: string, maxLines = 80, maxChars = 3200): CodeChunk[] {
  const lines = text.split('\n')
  const out: CodeChunk[] = []
  let start = 0
  let buf: string[] = []
  let size = 0
  const flush = (endExclusive: number) => {
    if (buf.some((l) => l.trim())) {
      const head = buf.find((l) => DEFINITION.test(l.trim()))?.trim() ?? buf.find((l) => l.trim())!.trim()
      out.push({ section: head.slice(0, 80), text: buf.join('\n'), startLine: start + 1, endLine: endExclusive })
    }
    buf = []
    size = 0
    start = endExclusive
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const topLevel = !/^\s/.test(line) && DEFINITION.test(line.trim())
    if (buf.length && ((topLevel && (buf.length >= maxLines / 2 || size >= maxChars / 2)) || buf.length >= maxLines || size + line.length > maxChars)) flush(i)
    if (line.length > maxChars) {
      // A minified line: its pieces share the one line number.
      for (let k = 0; k < line.length; k += maxChars) out.push({ section: '', text: line.slice(k, k + maxChars), startLine: i + 1, endLine: i + 1 })
      start = i + 1
      continue
    }
    buf.push(line)
    size += line.length + 1
  }
  flush(lines.length)
  return out
}

export interface MaterialText {
  name: string
  kind: MaterialKind
  lang: string
  body: string
  lines: number
  tokens: number
  chunks: { section: string; text: string; startLine?: number; endLine?: number }[]
  warning?: string
}

type Extract = (job: ExtractJob) => Promise<ExtractResult>

export class SkipError extends Error {}

/** One file → text, chunks and size. Throws SkipError (with a message for the student) for a file that is not taken. */
export async function readMaterial(absPath: string, name: string, extract: Extract): Promise<MaterialText> {
  if (isSecretFile(absPath)) throw new SkipError(t('Похоже на файл с ключами или паролями — не добавлен'))
  const cls = classify(absPath)
  if (!cls) {
    const ext = extname(absPath).toLowerCase()
    throw new SkipError(ext ? t('Формат {ext} не поддерживается', { ext }) : t('Файлы без расширения не поддерживаются'))
  }
  // A link could point anywhere on the disk, so only a regular file is read, whichever way it was picked.
  let size: number
  try {
    const st = await lstat(absPath)
    if (!st.isFile()) throw new SkipError(t('Это не обычный файл'))
    size = st.size
  } catch (e) {
    if (e instanceof SkipError) throw e
    throw new SkipError(t('Не удалось прочитать файл: его удалили или переместили, он занят другой программой или к нему нет доступа.'))
  }
  if (cls.kind === 'doc') {
    let doc: { text: string; warning?: string }
    try {
      doc = await readDocument(absPath, extract)
    } catch (e) {
      throw new SkipError((e as Error).message)
    }
    const body = redactMaterial(doc.text.replace(/\r\n?/g, '\n').trimEnd())
    return {
      name,
      ...cls,
      body,
      lines: body.split('\n').length,
      tokens: estimateTokens(body),
      chunks: chunkText(body),
      warning: doc.warning
    }
  }
  if (size > MAX_CODE_BYTES) throw new SkipError(t('Файл кода больше {n} КБ — похоже на сгенерированный код или данные', { n: MAX_CODE_BYTES / 1024 }))
  let buf: Buffer
  try {
    buf = await readFile(absPath)
  } catch {
    throw new SkipError(t('Не удалось прочитать файл: его удалили или переместили, он занят другой программой или к нему нет доступа.'))
  }
  const text = decodeText(buf)
  if (text === null) throw new SkipError(t('Двоичный файл, а не текст — не добавлен'))
  // Trailing blank lines are not code: without them the line count matches what the editor shows.
  const body = redactMaterial(text.replace(/\s+$/, ''))
  if (!body) throw new SkipError(t('Файл пустой'))
  return { name, ...cls, body, lines: body.split('\n').length, tokens: estimateTokens(body), chunks: chunkCode(body) }
}

export interface Found {
  abs: string
  /** Relative path inside the picked folder; the name the material gets. */
  rel: string
}

export interface Walk {
  files: Found[]
  skipped: { name: string; reason: string }[]
  /** The folder had more study files than the limits allow; the rest was not looked at. */
  truncated: boolean
}

/**
 * The study files of a folder, without following links, without hidden folders, build output and dependencies,
 * bounded in count, total size and depth.
 */
export async function walkFolder(root: string, limits = LIMITS): Promise<Walk> {
  const out: Walk = { files: [], skipped: [], truncated: false }
  let bytes = 0
  const visit = async (dir: string, depth: number): Promise<void> => {
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : 1))
    for (const e of entries) {
      if (out.truncated) return
      const abs = join(dir, e.name)
      if (e.isSymbolicLink()) continue
      if (e.isDirectory()) {
        if (e.name.startsWith('.') || SKIP_DIRS.has(e.name.toLowerCase()) || depth >= limits.maxDepth) continue
        await visit(abs, depth + 1)
        continue
      }
      if (!e.isFile() || e.name.startsWith('.') || SKIP_FILES.test(e.name) || !classify(e.name)) continue
      const rel = safeRelPath(root, abs)
      if (!rel) continue
      if (isSecretFile(e.name)) {
        out.skipped.push({ name: rel, reason: t('Похоже на файл с ключами или паролями — не добавлен') })
        continue
      }
      let size: number
      try {
        size = (await lstat(abs)).size
      } catch {
        continue
      }
      if (out.files.length >= limits.maxFiles || bytes + size > limits.maxBytes) {
        out.truncated = true
        return
      }
      bytes += size
      out.files.push({ abs, rel })
    }
  }
  await visit(root, 0)
  return out
}
