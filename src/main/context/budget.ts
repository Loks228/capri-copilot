import { DEFAULT_BUDGET } from '@shared/modes'
import type { ContextStats, DefenseMode, MaterialKind } from '@shared/types'
import type { MaterialsPlan } from './prompt'
import type { Bm25Index, Chunk } from './retrieval'

/**
 * A rough token count that errs on the high side: about 3.5 Latin characters (code, English) or 2.2 other characters
 * (Cyrillic, CJK) per token. Overcounting only leaves some room unused; undercounting is what overflows a model.
 */
export function estimateTokens(text: string): number {
  let ascii = 0
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) < 128) ascii++
  return Math.ceil(ascii / 3.5 + (text.length - ascii) / 2.2)
}

const MIN_BUDGET = 2000
const MAX_BUDGET = 200_000

export function clampBudget(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.round(Math.min(MAX_BUDGET, Math.max(MIN_BUDGET, n))) : DEFAULT_BUDGET
}

export interface BudgetMaterial {
  id: string
  name: string
  kind: MaterialKind
  lang: string
  body: string
  lines: number
  tokens: number
}

/** What a material costs in the prompt: its text, the line-number gutter of code (~2 tokens a line) and the file tag. */
export function materialCost(m: { kind: MaterialKind; lines: number; tokens: number }): number {
  return m.tokens + (m.kind === 'code' ? m.lines * 2 : 0) + 20
}

function chunkCost(c: Chunk): number {
  return estimateTokens(c.text) + (c.kind === 'code' ? c.text.split('\n').length * 2 : 0) + 20
}

// Which kind of material a mode needs first: the student's code at a lab defense, lecture notes at a theory exam.
const PRIORITY: Record<DefenseMode, Record<MaterialKind, number>> = {
  lab: { code: 0, doc: 1 },
  homework: { code: 0, doc: 0 },
  module: { code: 1, doc: 0 }
}
const WEIGHT: Record<DefenseMode, Record<MaterialKind, number>> = {
  lab: { code: 1.5, doc: 1 },
  homework: { code: 1.2, doc: 1.2 },
  module: { code: 1, doc: 1.5 }
}

export interface PlanInput {
  materials: BudgetMaterial[]
  index: Bm25Index | null
  question: string
  mode: DefenseMode
  budgetTokens: number
  /** Tokens already taken by the assignment and notes, which always go in. */
  reserved: number
}

/** Share of the budget for whole files when not everything fits; the rest is for excerpts that match the question. */
const WHOLE_SHARE = 0.6

/**
 * I put whole files in while everything fits. When it does not, the smallest files of the kind the mode needs most go
 * in whole — chosen without looking at the question, so the system prompt stays the same and the provider cache keeps
 * working — and the rest of the budget goes to the excerpts that best match the question. The model is told which
 * files it saw only in part.
 */
export function planContext(p: PlanInput): MaterialsPlan & { tokens: number } {
  const avail = Math.max(0, p.budgetTokens - p.reserved)
  const prio = PRIORITY[p.mode]
  const order = [...p.materials].sort((a, b) => prio[a.kind] - prio[b.kind] || materialCost(a) - materialCost(b) || (a.name < b.name ? -1 : 1))
  const total = order.reduce((n, m) => n + materialCost(m), 0)
  const file = (m: BudgetMaterial) => ({ name: m.name, kind: m.kind, lang: m.lang, body: m.body })
  if (total <= avail) return { whole: order.map(file), excerpts: [], partial: [], tokens: total }

  const whole: BudgetMaterial[] = []
  let used = 0
  const share = Math.floor(avail * WHOLE_SHARE)
  for (const m of order) {
    const c = materialCost(m)
    if (used + c > share) continue
    whole.push(m)
    used += c
  }
  const wholeIds = new Set(whole.map((m) => m.id))
  const rest = order.filter((m) => !wholeIds.has(m.id))
  const restIds = new Set(rest.map((m) => m.id))

  const excerpts: Chunk[] = []
  const taken = new Set<string>()
  const take = (c: Chunk) => {
    if (taken.has(c.id)) return
    const cost = chunkCost(c)
    if (used + cost > avail) return
    taken.add(c.id)
    excerpts.push(c)
    used += cost
  }
  const weight = WEIGHT[p.mode]
  const ranked = (p.index?.search(p.question, 80) ?? [])
    .filter((r) => restIds.has(r.chunk.documentId))
    .map((r) => ({ chunk: r.chunk, score: r.score * weight[r.chunk.kind] }))
    .sort((a, b) => b.score - a.score)
  for (const r of ranked) take(r.chunk)
  // A question with no words in common with the materials («tell us about your lab») still gets the beginning of
  // each file, in the order the mode prefers, instead of an empty budget.
  if (p.index) {
    const byDoc = new Map<string, Chunk[]>()
    for (const c of p.index.chunks) if (restIds.has(c.documentId)) byDoc.set(c.documentId, [...(byDoc.get(c.documentId) ?? []), c])
    for (let round = 0; round < 4; round++)
      for (const m of rest) {
        const c = byDoc.get(m.id)?.[round]
        if (c) take(c)
      }
  }
  // Excerpts read better in file order than in score order.
  const pos = new Map(order.map((m, i) => [m.id, i]))
  excerpts.sort((a, b) => (pos.get(a.documentId) ?? 0) - (pos.get(b.documentId) ?? 0) || (a.startLine ?? 0) - (b.startLine ?? 0))
  return { whole: whole.map(file), excerpts, partial: rest.map((m) => m.name), tokens: used }
}

/** The numbers the study page and the live view show next to the materials. */
export function contextStats(materials: { kind: MaterialKind; lines: number; tokens: number }[], extraTokens: number, budgetTokens: number): ContextStats {
  const tokens = materials.reduce((n, m) => n + materialCost(m), 0) + extraTokens
  return {
    files: materials.length,
    codeFiles: materials.filter((m) => m.kind === 'code').length,
    docFiles: materials.filter((m) => m.kind === 'doc').length,
    tokens,
    budgetTokens,
    fits: tokens <= budgetTokens
  }
}
