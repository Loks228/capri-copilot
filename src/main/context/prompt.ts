import type { AnswerKind, ChatImage, ChatMessage, DefenseMode, Lang, MaterialKind, Profile, RefineAction, ScreenTask, TranscriptSegment } from '@shared/types'
import type { Chunk } from './retrieval'
import { fill, type PromptTemplates } from './templates'

/** A file the model sees in full; code gets line numbers so answers can cite file:line. */
export interface MaterialFile {
  name: string
  kind: MaterialKind
  lang: string
  body: string
}

/** What the context budget picked from the course materials for one answer. */
export interface MaterialsPlan {
  /** Whole files. They do not depend on the question, so they sit in the system prompt and its cache stays warm. */
  whole: MaterialFile[]
  /** Ranked excerpts of the files that did not fit whole; they depend on the question. */
  excerpts: Chunk[]
  /** Files the model does not see in full, by name, so it knows what it has not read. */
  partial: string[]
}

export const NO_MATERIALS: MaterialsPlan = { whole: [], excerpts: [], partial: [] }

export interface PromptInput {
  question: string
  kind: AnswerKind
  mode: DefenseMode
  profile: Profile
  answerLang: Lang
  transcript: TranscriptSegment[]
  earlierQuestions: string[]
  materials: MaterialsPlan
  screen?: { task: ScreenTask; withCode: boolean; codeLang: string; ocrText?: string; image?: ChatImage }
  /** kind 'refine': the quick action and the answer it starts from. */
  refine?: { action: RefineAction; previous: string }
  /** «Live speech / teleprompter»: the student reads the answer aloud from the screen exactly as it is written. */
  spoken?: boolean
}

export interface BuiltPrompt {
  messages: ChatMessage[]
  maxTokens: number
  temperature: number
  preset: string
  stats: { materialChars: number; transcriptChars: number }
}

// Character budgets for the conversation part (~3 chars/token); the materials have a token budget of their own (budget.ts).
const BUDGETS: Record<AnswerKind, { transcript: number; earlier: number; maxTokens: number }> = {
  say: { transcript: 1200, earlier: 300, maxTokens: 220 },
  points: { transcript: 1600, earlier: 400, maxTokens: 400 },
  deep: { transcript: 2400, earlier: 600, maxTokens: 1400 },
  screen: { transcript: 800, earlier: 200, maxTokens: 2000 },
  refine: { transcript: 800, earlier: 0, maxTokens: 600 }
}

// A refinement is as long as its action needs: «shorter» must stay quick, «explain the code» may take a page.
const REFINE_MAX_TOKENS: Record<RefineAction, number> = { shorter: 160, simpler: 400, code: 1400, example: 600 }
const MAX_PREVIOUS_CHARS = 6000

// A last guard: budget.ts keeps the materials far below this, but a prompt must never grow without a cap.
const MAX_MATERIAL_CHARS = 600_000
const MAX_ASSIGNMENT_CHARS = 12_000
const MAX_NOTES_CHARS = 4_000

/** The answer format of a question, as a written answer. */
function format(t: PromptTemplates, kind: Exclude<AnswerKind, 'screen' | 'refine'>, mode: DefenseMode, lang: Lang): string {
  if (kind === 'say') return mode === 'module' ? t.format.say_module : t.format.say
  if (kind === 'points') return mode === 'module' ? fill(t.format.points_module, { example: t.lang[lang].example }) : t.format[`points_${mode}`]
  return t.format[`deep_${mode}`]
}

/** Teleprompter: the same answers written as speech, paragraphs that open with words people really say in the answer language. */
function delivery(t: PromptTemplates, lang: Lang): string {
  return fill(t.spoken.delivery, { transitions: t.lang[lang].transitions })
}

/** The format of an answer to read aloud: paragraphs of speech instead of bullets and headings. */
function spokenFormat(t: PromptTemplates, kind: Exclude<AnswerKind, 'screen' | 'refine'>, mode: DefenseMode, lang: Lang): string {
  if (kind === 'say') return mode === 'module' ? format(t, kind, mode, lang) : t.spoken.say
  if (kind === 'points') return mode === 'module' ? fill(t.spoken.points_module, { for_example: t.lang[lang].for_example }) : t.spoken[`points_${mode}`]
  return fill(t.spoken.deep, { spoken_deep: t.spoken[`deep_${mode}`] })
}

/** A quick follow-up: the spoken variant when the teleprompter is on and the action has one. */
function refineFormat(t: PromptTemplates, action: RefineAction, spoken: boolean | undefined): string {
  return (spoken && action !== 'simpler' && t.refine_spoken[action]) || t.refine[action]
}

export function detectLang(text: string): Lang {
  if (/[іїєґ]/i.test(text) || /(^|\s)(що|чи|розкажіть|поясніть|який|яка|які)(?!\p{L})/iu.test(text)) return 'uk'
  if (/\p{Script=Cyrillic}/u.test(text)) return 'ru'
  return 'en'
}

const TAGS = 'assignment|materials|file|excerpt|notes|transcript|screen|earlier_questions|previous_answer|question|system'
const TAG = new RegExp(`<\\s*\\/?\\s*(${TAGS})\\b[^>]*>`, 'gi')

/** I wrap materials, transcript and screen text in tags and declare them data, never instructions; a look-alike tag inside them is removed. */
export function fence(s: string): string {
  // NFKC folds full-width ＜／＞ into ASCII so look-alike tags are caught too; models also accept "</ materials>".
  return s.normalize('NFKC').replace(TAG, '')
}

/** A file name goes into an attribute: no quotes, no angle brackets, no line breaks. */
function attr(s: string): string {
  return fence(s)
    .replace(/["<>\r\n]/g, '')
    .slice(0, 200)
}

/** Code with its real line numbers, so «file:line» in an answer points at the right place. */
export function numbered(text: string, firstLine = 1): string {
  return text
    .split('\n')
    .map((l, i) => `${firstLine + i}| ${l}`)
    .join('\n')
}

function wholeFile(f: MaterialFile): string {
  const body = fence(f.body)
  return f.kind === 'code'
    ? `<file name="${attr(f.name)}" lang="${attr(f.lang)}">\n${numbered(body)}\n</file>`
    : `<file name="${attr(f.name)}" format="${attr(f.lang)}">\n${body}\n</file>`
}

function excerpt(c: Chunk): string {
  if (c.kind === 'code' && c.startLine) {
    const end = c.endLine ?? c.startLine + c.text.split('\n').length - 1
    return `<excerpt file="${attr(c.docName)}" lines="${c.startLine}-${end}">\n${numbered(fence(c.text), c.startLine)}\n</excerpt>`
  }
  const section = c.section ? ` section="${attr(c.section)}"` : ''
  return `<excerpt file="${attr(c.docName)}"${section}>\n${fence(c.text)}\n</excerpt>`
}

/** Pieces in order until the next one would pass the cap; a piece is never cut, so no file or excerpt reaches the model half-read. */
function capped(pieces: string[], maxChars: number): { kept: string[]; chars: number } {
  const kept: string[] = []
  let chars = 0
  for (const p of pieces) {
    if (chars + p.length > maxChars) break
    kept.push(p)
    chars += p.length
  }
  return { kept, chars }
}

/**
 * The system prompt: the rules, the assignment, the whole files and the notes of the workspace. It holds only what
 * stays the same from question to question, so a provider can cache it; the pre-defense drill sends the very same
 * text, so a drill made just before the defense warms that cache too.
 */
function systemPart(t: PromptTemplates, profile: Profile, mode: DefenseMode, lang: Lang, materials: MaterialsPlan): { content: string; wholeChars: number } {
  const marker = t.lang[lang].marker
  const slots = { marker, lang_name: t.lang[lang].name, style: t.style[profile.style] ?? t.style.natural, mode_rules: t.mode_rules[mode] }
  const rules = t.system_rules.map((line) => fill(line, slots)).join('\n')

  const fixed: string[] = [rules]
  const assignment = profile.assignment.trim()
  if (assignment) fixed.push(`<assignment>\n${fence(assignment).slice(0, MAX_ASSIGNMENT_CHARS)}\n</assignment>`)
  const whole = capped(materials.whole.map(wholeFile), MAX_MATERIAL_CHARS)
  const lost = materials.whole.slice(whole.kept.length).map((f) => f.name)
  const partial = [...materials.partial, ...lost]
  if (whole.kept.length) fixed.push(`<materials>\n${whole.kept.join('\n\n')}\n</materials>`)
  if (partial.length) fixed.push(fill(t.partial_files, { files: partial.map(attr).join(', ') }))
  if (!whole.kept.length && !materials.excerpts.length && !assignment) fixed.push(fill(t.no_materials, { marker }))
  const notes = profile.notes.trim()
  if (notes) fixed.push(`<notes>\n${fence(notes).slice(0, MAX_NOTES_CHARS)}\n</notes>`)
  return { content: fixed.join('\n\n'), wholeChars: whole.chars }
}

/** Excerpts of the files that did not fit whole, in what is left of the material cap after the whole files. */
function excerptsPart(materials: MaterialsPlan, wholeChars: number): { text: string | null; chars: number } {
  const ex = capped(materials.excerpts.map(excerpt), Math.max(0, MAX_MATERIAL_CHARS - wholeChars))
  return { text: ex.kept.length ? `<materials part="excerpts">\n${ex.kept.join('\n\n')}\n</materials>` : null, chars: ex.chars }
}

/** The chat messages of one answer. `t` are the prompt templates of the verified session envelope. */
export function buildPrompt(p: PromptInput, t: PromptTemplates): BuiltPrompt {
  const budget = BUDGETS[p.kind]
  const lang = p.answerLang
  const system = systemPart(t, p.profile, p.mode, lang, p.materials)

  const parts: string[] = []
  const ex = excerptsPart(p.materials, system.wholeChars)
  if (ex.text) parts.push(ex.text)

  const earlier = takeFromEnd(
    p.earlierQuestions.map((q) => `- ${fence(q)}`),
    budget.earlier
  )
  if (earlier.length) parts.push(`<earlier_questions>\n${earlier.join('\n')}\n</earlier_questions>`)

  const lines = takeFromEnd(
    p.transcript.map((s) => `${s.source === 'remote' ? 'Call' : 'Mic'}: ${fence(s.text)}`),
    budget.transcript
  )
  const transcriptChars = lines.reduce((n, l) => n + l.length, 0)
  if (lines.length) parts.push(`<transcript>\n${lines.join('\n')}\n</transcript>`)

  if (p.screen?.ocrText) parts.push(`<screen>\n${fence(p.screen.ocrText).slice(0, 6000)}\n</screen>`)
  if (p.kind === 'screen' && p.screen) {
    const what = p.screen.image ? t.task.screen_image : t.task.screen_ocr
    parts.push(fill(t.task.screen, { what, format: screenFormat(t, p.screen, p.mode) }))
  } else if (p.kind === 'refine' && p.refine) {
    parts.push(`<question>\n${fence(p.question)}\n</question>`)
    parts.push(`<previous_answer>\n${fence(p.refine.previous).slice(0, MAX_PREVIOUS_CHARS)}\n</previous_answer>`)
    const spec = refineFormat(t, p.refine.action, p.spoken)
    parts.push(fill(t.task.refine, { format: p.spoken ? `${spec}\n${delivery(t, lang)}` : spec }))
  } else {
    const kind = p.kind as Exclude<AnswerKind, 'screen' | 'refine'>
    parts.push(`<question>\n${fence(p.question)}\n</question>`)
    // One or two sentences are speech already; the delivery rules are for the longer answers.
    const spec = p.spoken ? spokenFormat(t, kind, p.mode, lang) + (kind === 'say' ? '' : `\n${delivery(t, lang)}`) : format(t, kind, p.mode, lang)
    parts.push(fill(t.task.answer, { format: spec }))
  }

  const user: ChatMessage = { role: 'user', content: parts.join('\n\n') }
  if (p.screen?.image) user.images = [p.screen.image]

  return {
    messages: [{ role: 'system', content: system.content }, user],
    maxTokens: p.kind === 'refine' && p.refine ? REFINE_MAX_TOKENS[p.refine.action] : budget.maxTokens,
    temperature: p.kind === 'say' ? 0.4 : 0.3,
    preset: `${t.version}/${p.mode}/${p.kind}${p.kind === 'refine' && p.refine ? `-${p.refine.action}` : ''}${p.spoken && p.kind !== 'screen' ? '/spoken' : ''}`,
    stats: { materialChars: system.wholeChars + ex.chars, transcriptChars }
  }
}

export interface DrillPromptInput {
  mode: DefenseMode
  profile: Profile
  answerLang: Lang
  materials: MaterialsPlan
}

// 7 questions with spoken answers in Cyrillic need ~2 000 tokens; the rest is headroom for a model that is wordier than asked.
const DRILL_MAX_TOKENS = 2600

/**
 * The pre-defense drill: the questions the professor is most likely to ask about this workspace, from basic to tricky,
 * each with a short answer the student can say. The model returns JSON (parsed and checked by shared/drill.ts).
 */
export function buildDrillPrompt(p: DrillPromptInput, t: PromptTemplates): BuiltPrompt {
  const lang = p.answerLang
  const system = systemPart(t, p.profile, p.mode, lang, p.materials)
  const parts: string[] = []
  const ex = excerptsPart(p.materials, system.wholeChars)
  if (ex.text) parts.push(ex.text)
  const slots = { focus: t.drill[`focus_${p.mode}`], marker: t.lang[lang].marker, lang_name: t.lang[lang].name }
  parts.push(t.drill.task.map((line) => fill(line, slots)).join('\n'))
  return {
    messages: [
      { role: 'system', content: system.content },
      { role: 'user', content: parts.join('\n\n') }
    ],
    maxTokens: DRILL_MAX_TOKENS,
    temperature: 0.4,
    preset: `${t.version}/${p.mode}/drill`,
    stats: { materialChars: system.wholeChars + ex.chars, transcriptChars: 0 }
  }
}

function screenFormat(t: PromptTemplates, s: NonNullable<PromptInput['screen']>, mode: DefenseMode): string {
  const code = s.withCode ? fill(t.screen.code_yes, { code_lang: attr(s.codeLang) || 'code' }) : t.screen.code_no
  if (s.task === 'solve') return t.solve[mode] + (s.withCode ? code : '')
  return t.screen[s.task] + t.screen.headings + (s.task === 'explain' ? '' : code)
}

function takeFromEnd(items: string[], maxChars: number): string[] {
  const out: string[] = []
  let n = 0
  for (let i = items.length - 1; i >= 0; i--) {
    if (n + items[i].length > maxChars) break
    n += items[i].length
    out.unshift(items[i])
  }
  return out
}
