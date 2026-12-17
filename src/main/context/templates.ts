import type { AnswerStyle, DefenseMode, Lang, RefineAction } from '@shared/types'

/**
 * The prompt texts: rules, answer formats, the drill task. They are not part of the app. The Capri Academy server signs
 * them into the session envelope (license/verifier.ts checks the signature), and buildPrompt() fills their {{slots}}.
 */
export interface PromptTemplates {
  version: string
  system_rules: string[]
  partial_files: string
  no_materials: string
  style: Record<AnswerStyle, string>
  mode_rules: Record<DefenseMode, string>
  format: Record<'say' | 'say_module' | 'points_lab' | 'points_homework' | 'points_module' | 'deep_lab' | 'deep_homework' | 'deep_module', string>
  spoken: Record<'delivery' | 'say' | 'points_lab' | 'points_homework' | 'points_module' | 'deep' | 'deep_lab' | 'deep_homework' | 'deep_module', string>
  refine: Record<RefineAction, string>
  refine_spoken: Record<'shorter' | 'code' | 'example', string>
  solve: Record<DefenseMode, string>
  screen: Record<'explain' | 'approach' | 'review' | 'headings' | 'code_yes' | 'code_no', string>
  task: Record<'screen' | 'screen_image' | 'screen_ocr' | 'refine' | 'answer', string>
  drill: { task: string[]; focus_lab: string; focus_homework: string; focus_module: string }
  lang: Record<Lang, Record<'name' | 'marker' | 'example' | 'for_example' | 'transitions', string>>
}

type Shape = 'text' | 'lines' | { [key: string]: Shape }

const texts = (...keys: string[]): Shape => Object.fromEntries(keys.map((k) => [k, 'text' as const]))
const MODES = ['lab', 'homework', 'module']
const LANG = texts('name', 'marker', 'example', 'for_example', 'transitions')

const SHAPE: Shape = {
  version: 'text',
  system_rules: 'lines',
  partial_files: 'text',
  no_materials: 'text',
  style: texts('short', 'natural', 'academic', 'simple'),
  mode_rules: texts(...MODES),
  format: texts('say', 'say_module', 'points_lab', 'points_homework', 'points_module', 'deep_lab', 'deep_homework', 'deep_module'),
  spoken: texts('delivery', 'say', 'points_lab', 'points_homework', 'points_module', 'deep', 'deep_lab', 'deep_homework', 'deep_module'),
  refine: texts('shorter', 'simpler', 'code', 'example'),
  refine_spoken: texts('shorter', 'code', 'example'),
  solve: texts(...MODES),
  screen: texts('explain', 'approach', 'review', 'headings', 'code_yes', 'code_no'),
  task: texts('screen', 'screen_image', 'screen_ocr', 'refine', 'answer'),
  drill: { task: 'lines', focus_lab: 'text', focus_homework: 'text', focus_module: 'text' },
  lang: { uk: LANG, ru: LANG, en: LANG }
}

// A signed envelope is trusted, but I still bound what it can make a prompt grow to.
const MAX_TEXT = 4000
const MAX_LINES = 40
const MAX_TOTAL = 200_000

function pick(raw: unknown, shape: Shape): unknown {
  if (shape === 'text') {
    if (typeof raw !== 'string' || !raw.length || raw.length > MAX_TEXT) throw new Error('text')
    return raw
  }
  if (shape === 'lines') {
    if (!Array.isArray(raw) || !raw.length || raw.length > MAX_LINES) throw new Error('lines')
    return raw.map((line) => pick(line, 'text'))
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('object')
  const src = raw as Record<string, unknown>
  // Only the keys I know are copied: whatever else the envelope carries never reaches a prompt.
  return Object.fromEntries(
    Object.entries(shape).map(([key, sub]) => {
      if (!Object.hasOwn(src, key)) throw new Error(key)
      return [key, pick(src[key], sub)]
    })
  )
}

/** The templates of a verified envelope, checked key by key; null when one is missing or out of bounds. */
export function parseTemplates(raw: unknown): PromptTemplates | null {
  try {
    if (JSON.stringify(raw).length > MAX_TOTAL) return null
    const t = pick(raw, SHAPE) as PromptTemplates
    return /^[\w.-]{1,64}$/.test(t.version) ? t : null
  } catch {
    return null
  }
}

/** A template with its {{slots}} filled in one pass: an inserted value is never scanned for slots again. */
export function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{([a-z_]+)\}\}/g, (slot, name: string) => (Object.hasOwn(vars, name) ? vars[name] : slot))
}
