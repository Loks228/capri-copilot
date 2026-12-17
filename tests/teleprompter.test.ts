import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { setLang, t } from '@shared/i18n'
import type { AnswerKind, DefenseMode, Lang, Profile, RefineAction } from '@shared/types'
import { buildPrompt as buildWith, NO_MATERIALS, type PromptInput } from '../src/main/context/prompt'
import { TEMPLATES } from './helpers/templates'
import { DEFAULT_SETTINGS, sanitizeSettings, SettingsStore } from '../src/main/storage/settings'

// The prompt texts come from the signed session envelope; the tests use the server's set from tests/fixtures.
const buildPrompt = (p: PromptInput) => buildWith(p, TEMPLATES)

// «🗣 Жива мова / Суфлер»: with the teleprompter on, answers are written as speech the student reads aloud from the screen.

const root = mkdtempSync(join(tmpdir(), 'capri-tp-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const profile: Profile = { id: 'p', name: 'ООП', style: 'natural', assignment: 'Лабораторна 4: quicksort', notes: '' }
const input = (over: Partial<PromptInput> = {}): PromptInput => ({
  question: 'Як працює partition?',
  kind: 'points',
  mode: 'lab',
  profile,
  answerLang: 'uk',
  transcript: [],
  earlierQuestions: [],
  materials: NO_MATERIALS,
  ...over
})
const user = (over: Partial<PromptInput>) => String(buildPrompt(input(over)).messages[1].content)
const MODES: DefenseMode[] = ['lab', 'homework', 'module']

describe('teleprompter prompts', () => {
  it('off: every format stays as it was', () => {
    for (const mode of MODES)
      for (const kind of ['say', 'points', 'deep'] as AnswerKind[]) {
        const p = buildPrompt(input({ kind, mode }))
        expect(String(p.messages[1].content)).not.toContain('Delivery: teleprompter')
        expect(p.preset.endsWith('/spoken')).toBe(false)
      }
    expect(user({ mode: 'lab' })).toContain('bullet points, each starting with "• "')
  })

  it('the longer answers become speech: paragraphs, transitions in the answer language, key terms in bold, no bullets', () => {
    const transitions: [Lang, string][] = [
      ['uk', '"По-перше", "Далі", "Тобто", "Наприклад", "Отже"'],
      ['ru', '"Во-первых", "Дальше", "То есть", "Например", "Итак"'],
      ['en', '"First", "Then", "In other words", "For example", "So"']
    ]
    for (const [answerLang, words] of transitions)
      for (const mode of MODES) {
        const u = user({ answerLang, mode, spoken: true })
        expect(u).toContain('Format: Write the second part of the answer')
        expect(u).toContain('Delivery: teleprompter')
        expect(u).toContain(words)
        expect(u).toContain('key terms in **bold**')
        expect(u).toContain('no bullet points, numbered lists, headings or tables')
        expect(u).not.toMatch(/starting with "• "|numbered steps/)
      }
  })

  it('each mode keeps its shape when spoken', () => {
    expect(user({ mode: 'homework', spoken: true })).toContain('the way the student narrates it at the board')
    expect(user({ mode: 'module', spoken: true })).toContain('starts with "Наприклад,"')
    expect(user({ mode: 'module', answerLang: 'en', spoken: true })).toContain('starts with "For example,"')
    expect(user({ kind: 'deep', mode: 'lab', spoken: true })).toContain('Write a detailed spoken answer of 4–6 short paragraphs')
    expect(user({ kind: 'deep', mode: 'lab', spoken: true })).toContain('part by part')
    expect(user({ kind: 'deep', mode: 'module', spoken: true })).toContain('the core definition in **bold**')
  })

  it('one or two sentences are speech already: no delivery rules, and the module definition stays bold', () => {
    const say = user({ kind: 'say', spoken: true })
    expect(say).toContain('Format: Write ONE or TWO natural spoken sentences')
    expect(say).toContain('with the one key term in **bold**')
    expect(say).not.toContain('Delivery:')
    expect(user({ kind: 'say', mode: 'module', spoken: true })).toBe(user({ kind: 'say', mode: 'module' }))
  })

  it('quick follow-ups are spoken too, without headings or code blocks', () => {
    const refine = (action: RefineAction) => user({ kind: 'refine', refine: { action, previous: 'Я ділю масив навколо опорного елемента.' }, spoken: true })
    expect(refine('code')).toContain("Explain in detail the student's code")
    expect(refine('code')).toContain('as speech')
    expect(refine('code')).toContain('no headings and no code blocks')
    expect(refine('example')).toContain('ONE concrete, short example')
    expect(refine('example')).toContain('no code blocks')
    expect(refine('shorter')).toContain('with the key term in **bold**')
    expect(refine('simpler')).toContain('much simpler words')
    for (const action of ['shorter', 'simpler', 'code', 'example'] as RefineAction[]) expect(refine(action)).toContain('Delivery: teleprompter')
  })

  it('an image task keeps its own format', () => {
    const p = buildPrompt(input({ kind: 'screen', spoken: true, screen: { task: 'review', withCode: false, codeLang: '', ocrText: 'def f(): pass' } }))
    expect(String(p.messages[1].content)).not.toContain('Delivery:')
    expect(p.preset.endsWith('/spoken')).toBe(false)
  })

  it('the system prompt is the same either way, so the provider cache keeps working', () => {
    for (const kind of ['say', 'points', 'deep'] as AnswerKind[])
      expect(buildPrompt(input({ kind, spoken: true })).messages[0]).toEqual(buildPrompt(input({ kind })).messages[0])
  })

  it('the preset says that an answer was spoken', () => {
    expect(buildPrompt(input({ spoken: true })).preset.endsWith('/lab/points/spoken')).toBe(true)
    expect(buildPrompt(input({ kind: 'refine', refine: { action: 'code', previous: 'x' }, spoken: true })).preset.endsWith('/lab/refine-code/spoken')).toBe(
      true
    )
  })
})

describe('the teleprompter setting', () => {
  it('is off by default, and only a real true turns it on', () => {
    expect(DEFAULT_SETTINGS.teleprompter).toBe(false)
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, teleprompter: 'true' as unknown as boolean }).teleprompter).toBe(false)
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, teleprompter: true }).teleprompter).toBe(true)
  })

  it('a settings file from an older version has it off; a choice is kept', () => {
    const file = join(root, 'settings.json')
    writeFileSync(file, JSON.stringify({ onboarded: true, answerLang: 'ru' }))
    const store = new SettingsStore(file, join(root, 'providers.json'))
    expect(store.get().teleprompter).toBe(false)
    store.patch({ teleprompter: true })
    expect(new SettingsStore(file, join(root, 'providers.json')).get().teleprompter).toBe(true)
  })
})

it('the Ukrainian labels read exactly as the student asked', () => {
  setLang('uk')
  expect(t('🗣 Живая речь / Суфлёр')).toBe('🗣 Жива мова / Суфлер')
  expect(t('🎯 Прогнать по вопросам преподавателя')).toBe('🎯 Прогнати по питаннях викладача')
  setLang('en')
})
