import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterAll, describe, expect, it } from 'vitest'
import { contextStats, estimateTokens, materialCost, planContext, type BudgetMaterial } from '../src/main/context/budget'
import { buildPrompt as buildWith, NO_MATERIALS, numbered, type PromptInput } from '../src/main/context/prompt'
import { TEMPLATES } from './helpers/templates'
import { Bm25Index, chunkText, type Chunk } from '../src/main/context/retrieval'
import {
  chunkCode,
  classify,
  decodeText,
  isSecretFile,
  MAX_CODE_BYTES,
  readMaterial,
  safeName,
  safeRelPath,
  SkipError,
  STUDY_EXTENSIONS,
  walkFolder
} from '../src/main/context/study'
import { Db } from '../src/main/storage/db'
import { redactMaterial } from '../src/main/storage/redact'
import type { Profile } from '../src/shared/types'

// The prompt texts come from the signed session envelope; the tests use the server's set from tests/fixtures.
const buildPrompt = (p: PromptInput) => buildWith(p, TEMPLATES)

const root = mkdtempSync(join(tmpdir(), 'capri-study-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const noExtract = async () => ({ ok: false as const, reason: 'crashed' as const })

describe('file classification', () => {
  it('takes every source code extension of the spec as code, with its language', () => {
    const spec = ['py', 'js', 'ts', 'jsx', 'tsx', 'cpp', 'c', 'h', 'java', 'cs', 'go', 'rs', 'sql', 'html', 'css', 'sh']
    for (const ext of spec) {
      expect(classify(`lab/main.${ext}`)?.kind, ext).toBe('code')
      expect(STUDY_EXTENSIONS).toContain(ext)
    }
    expect(classify('Sort.java')).toEqual({ kind: 'code', lang: 'java' })
    expect(classify('MAIN.CPP')).toEqual({ kind: 'code', lang: 'cpp' })
    expect(classify('Makefile')).toEqual({ kind: 'code', lang: 'make' })
  })

  it('takes PDF, DOCX, TXT and MD as documents and refuses the rest', () => {
    for (const ext of ['pdf', 'docx', 'txt', 'md']) expect(classify(`report.${ext}`)?.kind, ext).toBe('doc')
    for (const name of ['photo.png', 'app.exe', 'archive.zip', 'old.doc', 'noext']) expect(classify(name), name).toBeNull()
  })

  it('never reads files that look like keys or passwords, but keeps code that only has such a word in its name', () => {
    for (const f of ['.env', '.env.local', 'id_rsa', 'server.pem', 'cert.key', 'credentials.json', 'secrets.yaml', 'client_secret_123.json']) expect(isSecretFile(f), f).toBe(true)
    for (const f of ['tokens.py', 'password_checker.py', 'tokenizer.ts', 'keys.cpp', 'secret_santa.java']) expect(isSecretFile(f), f).toBe(false)
  })
})

describe('names and paths', () => {
  it('keeps only the file name, without control characters', () => {
    expect(safeName('C:\\Users\\student\\Desktop\\lab3\\sort.py')).toBe('sort.py')
    expect(safeName('/home/student/lab\u0000\u202e3.py')).toBe('lab3.py')
    expect(safeName('')).toBe('file')
  })

  it('makes a relative path with forward slashes and refuses anything outside the folder', () => {
    const base = join(root, 'proj')
    expect(safeRelPath(base, join(base, 'src', 'algo', 'sort.py'))).toBe('src/algo/sort.py')
    expect(safeRelPath(base, join(root, 'other', 'x.py'))).toBeNull()
    expect(safeRelPath(base, base)).toBeNull()
  })
})

describe('text decoding', () => {
  it('reads UTF-8 with and without BOM, UTF-16 with BOM and Windows-1251', () => {
    expect(decodeText(Buffer.from('\uFEFFprint("привіт")\r\n'))).toBe('print("привіт")\n')
    expect(decodeText(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('int x;', 'utf16le')]))).toBe('int x;')
    // «Привет» in Windows-1251.
    expect(decodeText(Buffer.from([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]))).toBe('Привет')
  })

  it('refuses binary content', () => {
    expect(decodeText(Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x00, 0x01, 0x02]))).toBeNull()
    expect(decodeText(Buffer.from(Array.from({ length: 400 }, (_, i) => (i % 7 === 0 ? 0x01 : 0x41))))).toBeNull()
  })
})

describe('code chunking', () => {
  const lines = ['import sys', '']
  for (let f = 0; f < 6; f++) {
    lines.push(`def func_${f}(items):`)
    for (let i = 0; i < 20; i++) lines.push(`    total_${i} = sum(items) * ${i}`)
    lines.push('')
  }
  const code = lines.join('\n')

  it('keeps every line once, in order, with its real line number', () => {
    const chunks = chunkCode(code, 60, 100_000)
    expect(chunks.map((c) => c.text).join('\n')).toBe(code)
    let next = 1
    for (const c of chunks) {
      expect(c.startLine).toBe(next)
      expect(c.endLine - c.startLine + 1).toBe(c.text.split('\n').length)
      next = c.endLine + 1
    }
    expect(next - 1).toBe(lines.length)
  })

  it('starts pieces at a top-level definition when it can', () => {
    const chunks = chunkCode(code, 60, 100_000)
    expect(chunks.length).toBeGreaterThan(1)
    for (const c of chunks.slice(1)) expect(c.text.split('\n')[0]).toMatch(/^def func_\d\(items\):$/)
    expect(chunks[1].section).toMatch(/^def func_/)
  })

  it('cuts a minified line into pieces that share its line number', () => {
    const chunks = chunkCode(`a = 1\n${'x'.repeat(7000)}\nb = 2`, 80, 3200)
    const long = chunks.filter((c) => c.startLine === 2)
    expect(long.length).toBe(3)
    expect(long.every((c) => c.endLine === 2)).toBe(true)
    expect(chunks.at(-1)).toMatchObject({ startLine: 3, endLine: 3, text: 'b = 2' })
  })
})

describe('folder import', () => {
  const proj = join(root, 'lab3')
  mkdirSync(join(proj, 'src'), { recursive: true })
  mkdirSync(join(proj, 'node_modules', 'left-pad'), { recursive: true })
  mkdirSync(join(proj, '.git'), { recursive: true })
  mkdirSync(join(proj, 'build'), { recursive: true })
  writeFileSync(join(proj, 'src', 'sort.py'), 'def quick_sort(a):\n    return a\n')
  writeFileSync(join(proj, 'src', 'Main.java'), 'class Main {}\n')
  writeFileSync(join(proj, 'report.md'), '# Звіт\nСортування працює.\n')
  writeFileSync(join(proj, 'node_modules', 'left-pad', 'index.js'), 'module.exports = 1\n')
  writeFileSync(join(proj, '.git', 'config.txt'), 'x')
  writeFileSync(join(proj, 'build', 'out.js'), 'x')
  writeFileSync(join(proj, 'photo.png'), 'x')
  writeFileSync(join(proj, 'credentials.json'), '{"key":"x"}')
  writeFileSync(join(proj, 'app.min.js'), 'x')
  let linked = true
  try {
    symlinkSync(join(root), join(proj, 'src', 'loop'), 'dir')
  } catch {
    linked = false
  }

  it('finds study files only, skips dependencies, build output, hidden folders and links, and reports secret files', async () => {
    const w = await walkFolder(proj)
    expect(w.files.map((f) => f.rel).sort()).toEqual(['report.md', 'src/Main.java', 'src/sort.py'])
    expect(w.skipped.map((s) => s.name)).toEqual(['credentials.json'])
    expect(w.truncated).toBe(false)
    if (linked) expect(w.files.some((f) => f.rel.includes('loop'))).toBe(false)
  })

  it('stops at the file limit and says so', async () => {
    const w = await walkFolder(proj, { maxFiles: 2, maxBytes: 1e9, maxDepth: 12 })
    expect(w.files).toHaveLength(2)
    expect(w.truncated).toBe(true)
  })

  it('reads a code file with lines, tokens and numbered chunks', async () => {
    const m = await readMaterial(join(proj, 'src', 'sort.py'), 'lab3/src/sort.py', noExtract)
    expect(m).toMatchObject({ name: 'lab3/src/sort.py', kind: 'code', lang: 'python', lines: 2 })
    expect(m.tokens).toBe(estimateTokens(m.body))
    expect(m.chunks[0]).toMatchObject({ startLine: 1, endLine: 2 })
  })

  it('reads a text document into heading chunks', async () => {
    const m = await readMaterial(join(proj, 'report.md'), 'report.md', noExtract)
    expect(m.kind).toBe('doc')
    expect(m.chunks[0].section).toBe('Звіт')
  })

  it('skips with a reason: secrets, unknown formats, binaries, oversized code, empty files', async () => {
    writeFileSync(join(root, 'blob.c'), Buffer.from([0x00, 0x01, 0x02, 0x03]))
    writeFileSync(join(root, 'huge.py'), 'x = 1\n'.repeat(MAX_CODE_BYTES / 4))
    writeFileSync(join(root, 'empty.ts'), '  \n')
    for (const f of [join(proj, 'credentials.json'), join(proj, 'photo.png'), join(root, 'blob.c'), join(root, 'huge.py'), join(root, 'empty.ts')]) {
      await expect(readMaterial(f, 'x', noExtract), f).rejects.toBeInstanceOf(SkipError)
    }
  })
})

describe('token estimate', () => {
  it('counts Cyrillic denser than Latin and never returns less than the text needs', () => {
    expect(estimateTokens('')).toBe(0)
    expect(estimateTokens('a'.repeat(350))).toBe(100)
    expect(estimateTokens('я'.repeat(220))).toBe(100)
  })
})

function material(id: string, kind: 'code' | 'doc', tokens: number, body = `${id} body`): BudgetMaterial {
  return { id, name: `${id}.${kind === 'code' ? 'py' : 'md'}`, kind, lang: kind === 'code' ? 'python' : 'md', body, lines: 10, tokens }
}

describe('context budget', () => {
  it('puts every file in whole while they fit', () => {
    const plan = planContext({ materials: [material('a', 'doc', 100), material('b', 'code', 200)], index: null, question: 'q', mode: 'lab', budgetTokens: 4000, reserved: 0 })
    expect(plan.whole.map((f) => f.name)).toEqual(['b.py', 'a.md'])
    expect(plan.excerpts).toEqual([])
    expect(plan.partial).toEqual([])
  })

  const big: BudgetMaterial[] = [
    material('small_code', 'code', 300),
    material('small_doc', 'doc', 300),
    material('lecture', 'doc', 5000),
    material('engine', 'code', 5000)
  ]
  const chunks: Chunk[] = [
    { id: 'l1', documentId: 'lecture', docName: 'lecture.md', kind: 'doc', section: 'Графи', text: 'Пошук у ширину використовує чергу. Складність O(V + E).' },
    { id: 'l2', documentId: 'lecture', docName: 'lecture.md', kind: 'doc', section: 'Хеш', text: 'Хеш-таблиця дає доступ за O(1) в середньому.' },
    { id: 'e1', documentId: 'engine', docName: 'engine.py', kind: 'code', section: 'def bfs', text: 'def bfs(graph, start):\n    queue = [start]', startLine: 40, endLine: 41 },
    { id: 'e2', documentId: 'engine', docName: 'engine.py', kind: 'code', section: 'def render', text: 'def render(screen):\n    pass', startLine: 90, endLine: 91 }
  ]
  const index = new Bm25Index(chunks)

  it('keeps the whole part the same for every question, so the system prompt stays cacheable', () => {
    const a = planContext({ materials: big, index, question: 'Як працює bfs і черга?', mode: 'lab', budgetTokens: 2000, reserved: 0 })
    const b = planContext({ materials: big, index, question: 'Що таке хеш-таблиця?', mode: 'lab', budgetTokens: 2000, reserved: 0 })
    expect(a.whole).toEqual(b.whole)
    expect(a.whole.map((f) => f.name)).toEqual(['small_code.py', 'small_doc.md'])
    expect(a.partial.sort()).toEqual(['engine.py', 'lecture.md'])
  })

  it('fills the rest with the excerpts that match the question, within the budget', () => {
    const plan = planContext({ materials: big, index, question: 'Як працює bfs і черга?', mode: 'lab', budgetTokens: 2000, reserved: 0 })
    expect(plan.excerpts.map((c) => c.id)).toContain('e1')
    expect(plan.tokens).toBeLessThanOrEqual(2000)
  })

  it('leaves room for the assignment and notes', () => {
    const plan = planContext({ materials: big, index, question: 'bfs', mode: 'lab', budgetTokens: 2000, reserved: 1500 })
    expect(plan.tokens).toBeLessThanOrEqual(500)
  })

  it('prefers code at a lab defense and lecture notes at a theory exam', () => {
    const tight = [material('code1', 'code', 900), material('doc1', 'doc', 900)]
    expect(planContext({ materials: tight, index: null, question: 'q', mode: 'lab', budgetTokens: 1700, reserved: 0 }).whole.map((f) => f.kind)).toEqual(['code'])
    expect(planContext({ materials: tight, index: null, question: 'q', mode: 'module', budgetTokens: 1700, reserved: 0 }).whole.map((f) => f.kind)).toEqual(['doc'])
  })

  it('still gives the beginning of each file when the question shares no words with the materials', () => {
    const plan = planContext({ materials: big, index, question: 'Розкажіть про свою роботу', mode: 'lab', budgetTokens: 2000, reserved: 0 })
    expect(plan.excerpts.length).toBeGreaterThan(0)
  })

  it('reports files, tokens and whether everything fits', () => {
    const s = contextStats([material('a', 'code', 100), material('b', 'doc', 50)], 10, 1000)
    expect(s).toEqual({ files: 2, codeFiles: 1, docFiles: 1, tokens: materialCost({ kind: 'code', lines: 10, tokens: 100 }) + materialCost({ kind: 'doc', lines: 10, tokens: 50 }) + 10, budgetTokens: 1000, fits: true })
    expect(contextStats([material('a', 'code', 5000)], 0, 1000).fits).toBe(false)
  })
})

describe('materials in the prompt', () => {
  const profile: Profile = { id: 'p', name: 'P', style: 'natural', assignment: 'Варіант 7: реалізувати швидке сортування.', notes: '' }
  const base = { question: 'Як працює partition?', kind: 'say' as const, mode: 'lab' as const, profile, answerLang: 'uk' as const, transcript: [], earlierQuestions: [] }

  it('numbers the lines of whole code files and keeps files and assignment in the system prompt', () => {
    const p = buildPrompt({ ...base, materials: { whole: [{ name: 'lab3/sort.py', kind: 'code', lang: 'python', body: 'def partition(a):\n    return a' }], excerpts: [], partial: [] } })
    const sys = p.messages[0].content
    expect(sys).toContain('<assignment>\nВаріант 7: реалізувати швидке сортування.\n</assignment>')
    expect(sys).toContain('<file name="lab3/sort.py" lang="python">\n1| def partition(a):\n2|     return a\n</file>')
    expect(p.messages[1].content).not.toContain('def partition')
  })

  it('numbers excerpts from their real first line and names files seen only in part', () => {
    const c: Chunk = { id: 'x', documentId: 'd', docName: 'big.cpp', kind: 'code', section: '', text: 'int a;\nint b;', startLine: 120, endLine: 121 }
    const p = buildPrompt({ ...base, materials: { whole: [], excerpts: [c], partial: ['big.cpp'] } })
    expect(p.messages[1].content).toContain('<excerpt file="big.cpp" lines="120-121">\n120| int a;\n121| int b;\n</excerpt>')
    expect(p.messages[0].content).toContain('Files not included in full (only excerpts in the question message, if any): big.cpp')
  })

  it('numbered() starts where it is told', () => {
    expect(numbered('a\nb', 9)).toBe('9| a\n10| b')
  })

  it('an empty plan still produces a valid prompt', () => {
    expect(buildPrompt({ ...base, materials: NO_MATERIALS }).messages).toHaveLength(2)
  })
})

describe('storage of the study domain', () => {
  it('migrates a database of the earlier app version: profiles lose the preset, documents become study materials', () => {
    const path = join(root, 'old.db')
    const old = new DatabaseSync(path)
    old.exec(`CREATE TABLE schema_version(version INTEGER NOT NULL); INSERT INTO schema_version VALUES (1);
      CREATE TABLE sessions(id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, ended_at INTEGER, status TEXT NOT NULL, profile_id TEXT, mode TEXT, title TEXT);
      CREATE TABLE transcript_segments(id TEXT PRIMARY KEY, session_id TEXT NOT NULL, source TEXT NOT NULL, start_ms INTEGER, end_ms INTEGER, text TEXT NOT NULL, lang TEXT);
      CREATE TABLE questions(id TEXT NOT NULL, revision INTEGER NOT NULL, session_id TEXT NOT NULL, source TEXT, text TEXT, kind TEXT, status TEXT, trigger TEXT, start_ms INTEGER, end_ms INTEGER, supersedes TEXT, created_at INTEGER, PRIMARY KEY(id, revision));
      CREATE TABLE answers(id TEXT PRIMARY KEY, session_id TEXT NOT NULL, question_id TEXT, revision INTEGER, kind TEXT, provider TEXT, model TEXT, preset TEXT, text TEXT, status TEXT, first_token_ms INTEGER, latency_ms INTEGER, input_tokens INTEGER, output_tokens INTEGER, cost_usd REAL, created_at INTEGER);
      CREATE TABLE profiles(id TEXT PRIMARY KEY, name TEXT NOT NULL, preset TEXT NOT NULL, style TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '');
      CREATE TABLE knowledge_documents(id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, created_at INTEGER);
      CREATE TABLE knowledge_chunks(id TEXT PRIMARY KEY, document_id TEXT NOT NULL, ord INTEGER, section TEXT, text TEXT NOT NULL, trust TEXT NOT NULL DEFAULT 'user_provided');
      CREATE TABLE usage_events(id TEXT PRIMARY KEY, session_id TEXT, provider TEXT, model TEXT, at INTEGER, input_tokens INTEGER, output_tokens INTEGER, cost_usd REAL);
      CREATE TABLE app_diagnostics(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, kind TEXT, data TEXT);
      INSERT INTO profiles VALUES ('default', 'Main', 'backend', 'english_b2', 'n');
      INSERT INTO knowledge_documents VALUES ('d1', 'default', 'notes.txt', 'notes', 1);
      INSERT INTO knowledge_chunks VALUES ('c1', 'd1', 0, '', 'first', 'user_provided'), ('c2', 'd1', 1, '', 'second', 'user_provided');`)
    old.close()
    const db = new Db(path)
    // Migration 3 leaves the workspace's mode and language empty until the app fills them from the settings.
    expect(db.listProfiles()).toEqual([{ id: 'default', name: 'Main', style: 'simple', assignment: '', notes: 'n', defenseMode: 'lab', answerLang: 'uk', files: 1 }])
    db.adoptDefense('module', 'en')
    expect(db.listProfiles()[0]).toMatchObject({ defenseMode: 'module', answerLang: 'en' })
    const [doc] = db.listDocs('default')
    expect(doc).toMatchObject({ kind: 'doc', lang: 'text', chunks: 2 })
    expect(db.materialsForProfile('default')[0].body).toBe('first\n\nsecond')
    const cols = (db.sql.prepare('PRAGMA table_info(profiles)').all() as { name: string }[]).map((c) => c.name)
    expect(cols).not.toContain('preset')
    db.close()
  })

  it('replaces a material imported again under the same name and clears a course', () => {
    const db = new Db(join(root, 'new.db'))
    db.upsertProfile({ id: 'c', name: 'C', style: 'natural', assignment: 'task', notes: '' })
    const add = (id: string, body: string) =>
      db.addDocument({ id, profileId: 'c', name: 'lab/sort.py', kind: 'code', lang: 'python', body, lines: 1, tokens: 3 }, [{ id: `${id}-1`, section: '', text: body, startLine: 1, endLine: 1 }])
    add('v1', 'old = 1')
    add('v2', 'new = 2')
    expect(db.listDocs('c').map((d) => d.id)).toEqual(['v2'])
    expect(db.chunksForProfile('c')[0]).toMatchObject({ text: 'new = 2', startLine: 1, endLine: 1, kind: 'code', lang: 'python' })
    expect(db.docProfile('v2')).toBe('c')
    expect(db.docProfile('v1')).toBeNull()
    expect(db.clearDocs('c')).toBe(1)
    expect(db.listDocs('c')).toEqual([])
    expect(db.chunksForProfile('c')).toEqual([])
    db.close()
  })

  it('chunkText still splits plain notes by headings', () => {
    expect(chunkText('ВСТУП\nтекст\n\nВИСНОВКИ\nще').map((c) => c.section)).toEqual(['ВСТУП', 'ВИСНОВКИ'])
  })
})

describe('secrets inside materials', () => {
  it('cuts keys out of code but keeps every line, so file:line stays right', () => {
    const code = [
      'import openai',
      'openai.api_key = "sk-proj-abcdefghijklmnopqrstuvwxyz123456"',
      'TOKEN = "1234567890:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsawA"',
      'DB = "postgres://student:hunter2pass@localhost:5432/lab"',
      'aws = "AKIAIOSFODNN7EXAMPLE"',
      'gh = "ghp_abcdefghijklmnopqrstuvwxyz0123456789"',
      '-----BEGIN RSA PRIVATE KEY-----',
      'MIIEowIBAAKCAQEA1234567890abcdef',
      'Zm9vYmFyYmF6cXV4',
      '-----END RSA PRIVATE KEY-----',
      'print("done")'
    ].join('\n')
    const out = redactMaterial(code)
    expect(out.split('\n')).toHaveLength(11)
    for (const secret of ['sk-proj-abc', 'AAHdqTcv', 'hunter2pass', 'AKIAIOSFODNN7EXAMPLE', 'ghp_abc', 'MIIEowIBAAKCAQEA', 'Zm9vYmFy']) expect(out).not.toContain(secret)
    expect(out).toContain('postgres://student:[secret]@localhost:5432/lab')
    expect(out.split('\n')[10]).toBe('print("done")')
  })

  it('leaves ordinary code alone', () => {
    const code = '.task-list-item-container { color: red }\nconst token = getToken()\nfetch(url, { headers: { Authorization: `Bearer ${token}` } })'
    expect(redactMaterial(code)).toBe(code)
  })

  it('a file with a key is imported with the key removed', async () => {
    const f = join(root, 'bot.py')
    writeFileSync(f, 'API_KEY = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz"\nrun()\n\n\n')
    const m = await readMaterial(f, 'bot.py', noExtract)
    expect(m.body).toBe('API_KEY = "[secret]"\nrun()')
    expect(m.chunks.map((c) => c.text).join('\n')).not.toContain('sk-ant')
  })
})
