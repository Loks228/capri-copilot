import { t, tk } from './i18n'
import { MODE_LABEL } from './modes'
import type { Drill, DrillItem, DrillLevel } from './types'

// The pre-defense drill comes back from the model as JSON text. I never trust its shape: everything is checked and cut
// to size here, both when it arrives and when it is read back from the database, and it is only ever shown as text.

export const DRILL_LEVELS: readonly DrillLevel[] = ['basic', 'deeper', 'tricky']
export const DRILL_LEVEL_LABEL: Record<DrillLevel, string> = { basic: tk('Базовый'), deeper: tk('Глубже'), tricky: tk('С подвохом') }

/** The prompt asks for 5–7; fewer than this many readable questions counts as a failed drill. */
export const DRILL_MIN_ITEMS = 3
export const DRILL_MAX_ITEMS = 7

const MAX_RAW_CHARS = 100_000
const MAX_QUESTION = 400
const MAX_ANSWER = 1500
const MAX_SOURCE = 120
// Control characters except the line break (answers may have paragraphs), zero-width and bidirectional formatting
// characters, which could make a question read differently from what it is.
const UNSAFE = /(?!\n)[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu

function text(v: unknown, max: number, lines: boolean): string {
  if (typeof v !== 'string') return ''
  let s = v.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(UNSAFE, '')
  s = lines ? s.replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ')
  s = s.trim()
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s
}

/** Known fields of the right type only, cut to size; a missing or unknown level follows the position in the list. */
export function sanitizeDrillItems(data: unknown): DrillItem[] {
  if (!Array.isArray(data)) return []
  const items: DrillItem[] = []
  for (const x of data.slice(0, 20)) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) continue
    const r = x as Record<string, unknown>
    const question = text(r.question, MAX_QUESTION, false)
    const answer = text(r.answer, MAX_ANSWER, true)
    if (!question || !answer) continue
    const level = DRILL_LEVELS.includes(r.level as DrillLevel) ? (r.level as DrillLevel) : null
    items.push({ level: level ?? 'basic', question, answer, source: text(r.source, MAX_SOURCE, false) })
    if (items.length === DRILL_MAX_ITEMS) break
  }
  // Without levels from the model: the first third basic, the last third tricky, as the prompt orders them.
  if (items.length && !data.some((x) => x && typeof x === 'object' && DRILL_LEVELS.includes((x as Record<string, unknown>).level as DrillLevel))) {
    for (const [i, it] of items.entries()) it.level = DRILL_LEVELS[Math.min(2, Math.floor((i * 3) / items.length))]
  }
  return items
}

/**
 * Finds the JSON array in a model's answer. Models wrap it in ```json fences, put a sentence before it, return
 * {"questions": [...]}, or leave a trailing comma; a «[not in materials]» marker before it must not be taken for it.
 */
export function parseDrill(raw: string): DrillItem[] {
  const s = raw.slice(0, MAX_RAW_CHARS)
  // A few candidates each way keep the work bounded: at most 5 × 5 × 2 parses of at most 100 000 characters.
  const starts = [...s.matchAll(/\[\s*\{/g)].map((m) => m.index).slice(0, 5)
  const ends: number[] = []
  for (let i = s.lastIndexOf(']'); i >= 0 && ends.length < 5; i = s.lastIndexOf(']', i - 1)) ends.push(i)
  for (const a of starts) {
    for (const b of ends) {
      if (b <= a) break
      const slice = s.slice(a, b + 1)
      for (const candidate of [slice, slice.replace(/,\s*([\]}])/g, '$1')]) {
        try {
          const items = sanitizeDrillItems(JSON.parse(candidate))
          if (items.length) return items
        } catch {
          /* the next candidate */
        }
      }
    }
  }
  return []
}

/** The drill as Markdown for the clipboard: questions as headings, answers under them. */
export function drillMarkdown(drill: Drill, title: string): string {
  const out = [`# ${t('Прогон перед защитой')} — ${title}`, '', `${t(MODE_LABEL[drill.mode])} · ${new Date(drill.createdAt).toLocaleString()}`, '']
  drill.items.forEach((it, i) => {
    out.push(`## ${i + 1}. ${it.question}`, '', `*${t(DRILL_LEVEL_LABEL[it.level])}${it.source ? ` · ${it.source}` : ''}*`, '', it.answer, '')
  })
  return out.join('\n')
}
