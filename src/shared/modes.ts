import { tk } from './i18n'
import type { DefenseMode, Lang, RefineAction, RefineSource, ScreenTask } from './types'

export const DEFENSE_MODES: readonly DefenseMode[] = ['lab', 'homework', 'module']
export const ANSWER_LANGS: readonly Lang[] = ['uk', 'ru', 'en']

/** Tokens of course materials one answer may carry: small for local models, large for cloud models with big contexts. */
export const BUDGET_CHOICES = [4000, 8000, 16000, 32000, 64000, 128000] as const
export const DEFAULT_BUDGET = 16000

export const MODE_ICON: Record<DefenseMode, string> = { lab: '🔬', homework: '📝', module: '🎓' }

// Translated on render with t(): the language is not known yet while this module is imported.
export const MODE_LABEL: Record<DefenseMode, string> = {
  lab: tk('Защита лабораторной'),
  homework: tk('Домашняя / курсовая'),
  module: tk('Модуль / экзамен')
}

export const MODE_HINT: Record<DefenseMode, string> = {
  lab: tk('Ответы по вашему коду и отчёту: как работает, почему так, сложность, граничные случаи'),
  homework: tk('Пошаговое решение, которое можно проговорить вслух'),
  module: tk('Определение, три главных тезиса и короткий пример')
}

export function isDefenseMode(v: unknown): v is DefenseMode {
  return typeof v === 'string' && (DEFENSE_MODES as readonly string[]).includes(v)
}

export function isAnswerLang(v: unknown): v is Lang {
  return typeof v === 'string' && (ANSWER_LANGS as readonly string[]).includes(v)
}

/** Keys 1 / 2 / 3 in the app window (global: Ctrl+Alt+1 / 2 / 3). */
export const MODE_KEY: Record<DefenseMode, string> = { lab: '1', homework: '2', module: '3' }

export function modeForKey(key: string): DefenseMode | null {
  return DEFENSE_MODES.find((m) => MODE_KEY[m] === key) ?? null
}

export const REFINE_ACTIONS: readonly RefineAction[] = ['shorter', 'simpler', 'code', 'example']
export const REFINE_SOURCES: readonly RefineSource[] = ['say', 'deep', 'screen', 'refine']

// The pills under every answer. With the Ukrainian interface they read «⚡ Коротше (1–2 речення)», «🌱 Простішими
// словами», «🔍 Поясни код детально», «💡 Наведи приклад».
export const REFINE_LABEL: Record<RefineAction, string> = {
  shorter: tk('⚡ Короче (1–2 предложения)'),
  simpler: tk('🌱 Проще, своими словами'),
  code: tk('🔍 Объясни код подробно'),
  example: tk('💡 Приведи пример')
}

export function isRefineAction(v: unknown): v is RefineAction {
  return typeof v === 'string' && (REFINE_ACTIONS as readonly string[]).includes(v)
}

export function isRefineSource(v: unknown): v is RefineSource {
  return typeof v === 'string' && (REFINE_SOURCES as readonly string[]).includes(v)
}

export const SCREEN_TASKS: readonly ScreenTask[] = ['solve', 'explain', 'approach', 'review']
