import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { Db } from '../src/main/storage/db'
import { defenseSync, MAX_WORKSPACE_NAME, workspaceName } from '../src/main/workspaces'
import type { Workspace } from '../src/shared/types'

const root = mkdtempSync(join(tmpdir(), 'capri-ws-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length

describe('workspace names', () => {
  it('keeps a normal name as typed, trimmed', () => {
    expect(workspaceName('  ООП Лаба 4 ', [], 'Новий предмет')).toBe('ООП Лаба 4')
    expect(workspaceName('БД Курсач', ['Вишмат Модуль'], 'x')).toBe('БД Курсач')
  })

  it('makes one line of printable text: no line breaks, control or bidirectional characters', () => {
    expect(workspaceName('ООП\nЛаба\t4', [], 'x')).toBe('ООП Лаба 4')
    expect(workspaceName('Lab\u0000 4\u200b', [], 'x')).toBe('Lab 4')
    // A right-to-left override would show «4 абаЛ ПОО» in the list and in file titles.
    expect(workspaceName('\u202eООП Лаба 4\u202c', [], 'x')).toBe('ООП Лаба 4')
    expect(workspaceName('a\u2066b\u2069c\u2028d', [], 'x')).toBe('a b c d')
  })

  it('falls back for an empty or non-text name', () => {
    expect(workspaceName('   ', [], 'Новий предмет')).toBe('Новий предмет')
    expect(workspaceName('\u202e\u0000', [], 'Новий предмет')).toBe('Новий предмет')
    expect(workspaceName(undefined, [], 'Новий предмет')).toBe('Новий предмет')
    expect(workspaceName({ name: 'x' }, [], 'Новий предмет')).toBe('Новий предмет')
  })

  it(`stops at ${MAX_WORKSPACE_NAME} characters without cutting a character in half`, () => {
    expect(workspaceName('я'.repeat(500), [], 'x')).toBe('я'.repeat(MAX_WORKSPACE_NAME))
    const flags = '🇺🇦'.repeat(100)
    const name = workspaceName(flags, [], 'x')
    expect(graphemes(name)).toBe(MAX_WORKSPACE_NAME)
    expect(name).toBe('🇺🇦'.repeat(MAX_WORKSPACE_NAME))
  })

  it('never repeats a name in the switcher (case does not matter)', () => {
    expect(workspaceName('ООП Лаба 4', ['ооп лаба 4'], 'x')).toBe('ООП Лаба 4 (2)')
    expect(workspaceName('ООП Лаба 4', ['ООП Лаба 4', 'ООП Лаба 4 (2)'], 'x')).toBe('ООП Лаба 4 (3)')
    const long = 'я'.repeat(200)
    const taken = ['я'.repeat(MAX_WORKSPACE_NAME)]
    const name = workspaceName(long, taken, 'x')
    expect(name.endsWith(' (2)')).toBe(true)
    expect(graphemes(name)).toBe(MAX_WORKSPACE_NAME)
  })
})

const ws = (id: string, defenseMode: Workspace['defenseMode'], answerLang: Workspace['answerLang']): Workspace => ({
  id,
  name: id,
  style: 'natural',
  assignment: '',
  notes: '',
  defenseMode,
  answerLang,
  files: 0
})

describe('defense mode and answer language follow the workspace', () => {
  const list = [ws('oop', 'lab', 'uk'), ws('math', 'module', 'ru')]

  it('switching to a workspace brings back its mode and language', () => {
    const prev = { activeProfileId: 'oop', defenseMode: 'lab' as const, answerLang: 'uk' as const }
    expect(defenseSync(prev, { ...prev, activeProfileId: 'math' }, list)).toEqual({ kind: 'apply', defenseMode: 'module', answerLang: 'ru' })
  })

  it('changing the mode or the language saves it into the open workspace', () => {
    const prev = { activeProfileId: 'oop', defenseMode: 'lab' as const, answerLang: 'uk' as const }
    expect(defenseSync(prev, { ...prev, defenseMode: 'homework' }, list)).toEqual({ kind: 'save', id: 'oop', defenseMode: 'homework', answerLang: 'uk' })
    expect(defenseSync(prev, { ...prev, answerLang: 'en' }, list)).toEqual({ kind: 'save', id: 'oop', defenseMode: 'lab', answerLang: 'en' })
  })

  it('on start the stored workspace wins over the settings file', () => {
    expect(defenseSync(null, { activeProfileId: 'math', defenseMode: 'lab', answerLang: 'uk' }, list)).toEqual({
      kind: 'apply',
      defenseMode: 'module',
      answerLang: 'ru'
    })
  })

  it('does nothing when they already agree or the workspace is unknown', () => {
    const st = { activeProfileId: 'oop', defenseMode: 'lab' as const, answerLang: 'uk' as const }
    expect(defenseSync(st, st, list)).toEqual({ kind: 'none' })
    expect(defenseSync(null, st, list)).toEqual({ kind: 'none' })
    expect(defenseSync(st, { ...st, activeProfileId: 'gone' }, list)).toEqual({ kind: 'none' })
  })
})

describe('workspace storage', () => {
  it('keeps the files, assignment, notes, mode and language of each workspace apart', () => {
    const db = new Db(join(root, 'apart.db'))
    db.upsertProfile({ id: 'oop', name: 'ООП Лаба 4', style: 'natural', assignment: 'Варіант 7: quicksort', notes: 'Python 3.12' })
    db.upsertProfile({ id: 'math', name: 'Вишмат Модуль', style: 'academic', assignment: 'Питання 1–30', notes: '' })
    db.setDefense('oop', 'lab', 'uk')
    db.setDefense('math', 'module', 'ru')
    db.addDocument({ id: 'd1', profileId: 'oop', name: 'quicksort.py', kind: 'code', lang: 'python', body: 'x = 1', lines: 1, tokens: 2 }, [])
    const [math, oop] = db.listProfiles()
    expect(oop).toMatchObject({ id: 'oop', assignment: 'Варіант 7: quicksort', notes: 'Python 3.12', defenseMode: 'lab', answerLang: 'uk', files: 1 })
    expect(math).toMatchObject({ id: 'math', assignment: 'Питання 1–30', style: 'academic', defenseMode: 'module', answerLang: 'ru', files: 0 })
    db.close()
  })

  it('editing or renaming a workspace keeps its mode and language (no INSERT OR REPLACE)', () => {
    const db = new Db(join(root, 'edit.db'))
    db.upsertProfile({ id: 'db', name: 'БД', style: 'natural', assignment: '', notes: '' })
    db.setDefense('db', 'homework', 'en')
    db.upsertProfile({ id: 'db', name: 'БД', style: 'short', assignment: 'ER-діаграма', notes: 'PostgreSQL 16' })
    db.renameProfile('db', 'БД Курсач')
    expect(db.listProfiles()).toEqual([
      { id: 'db', name: 'БД Курсач', style: 'short', assignment: 'ER-діаграма', notes: 'PostgreSQL 16', defenseMode: 'homework', answerLang: 'en', files: 0 }
    ])
    db.close()
  })

  it('fills an empty mode and language once and never overwrites a chosen one', () => {
    const db = new Db(join(root, 'adopt.db'))
    db.upsertProfile({ id: 'a', name: 'A', style: 'natural', assignment: '', notes: '' })
    db.upsertProfile({ id: 'b', name: 'B', style: 'natural', assignment: '', notes: '' })
    db.setDefense('b', 'module', 'ru')
    db.adoptDefense('homework', 'en')
    db.adoptDefense('lab', 'uk')
    expect(db.listProfiles().map((p) => [p.id, p.defenseMode, p.answerLang])).toEqual([
      ['a', 'homework', 'en'],
      ['b', 'module', 'ru']
    ])
    db.close()
  })

  it('reads an unknown stored mode or language as the default instead of trusting it', () => {
    const db = new Db(join(root, 'bad.db'))
    db.upsertProfile({ id: 'x', name: 'X', style: 'natural', assignment: '', notes: '' })
    db.sql.prepare("UPDATE profiles SET defense_mode='rm -rf', answer_lang='zz' WHERE id='x'").run()
    expect(db.listProfiles()[0]).toMatchObject({ defenseMode: 'lab', answerLang: 'uk' })
    db.close()
  })

  it('deleting a workspace deletes its materials and nothing else', () => {
    const db = new Db(join(root, 'delete.db'))
    db.upsertProfile({ id: 'a', name: 'A', style: 'natural', assignment: '', notes: '' })
    db.upsertProfile({ id: 'b', name: 'B', style: 'natural', assignment: '', notes: '' })
    db.addDocument({ id: 'da', profileId: 'a', name: 'a.py', kind: 'code', lang: 'python', body: 'a = 1', lines: 1, tokens: 2 }, [
      { id: 'ca', section: '', text: 'a = 1' }
    ])
    db.addDocument({ id: 'db', profileId: 'b', name: 'b.py', kind: 'code', lang: 'python', body: 'b = 1', lines: 1, tokens: 2 }, [
      { id: 'cb', section: '', text: 'b = 1' }
    ])
    db.deleteProfile('a')
    expect(db.listProfiles().map((p) => p.id)).toEqual(['b'])
    expect(db.docProfile('da')).toBeNull()
    expect(db.chunksForProfile('b').map((c) => c.text)).toEqual(['b = 1'])
    db.close()
  })
})
