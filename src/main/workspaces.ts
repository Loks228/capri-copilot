import type { DefenseMode, Lang, Settings, Workspace } from '@shared/types'

// Saved subject workspaces («ООП Лаба 4», «Вишмат Модуль», «БД Курсач»). The storage is the profiles table; this module
// holds the rules that do not need Electron: what a valid name is, and how the active workspace and the settings agree
// on the defense mode and answer language.

export const MAX_WORKSPACE_NAME = 80

// Control and format characters: line breaks, NUL, zero-width characters, and the bidirectional overrides and isolates
// that can make a name read differently from what it is (a "Trojan Source" style name in a list or a file title).
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu

const graphemes = (text: string): string[] => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment)

function cut(text: string, max: number): string {
  const g = graphemes(text)
  return g.length > max ? g.slice(0, max).join('').trim() : text
}

/**
 * A workspace name from the renderer: one line of printable text, at most MAX_WORKSPACE_NAME characters, and different
 * (ignoring case) from the names in `taken`, so the switcher never shows two equal entries: a repeat gets « (2)», « (3)».
 */
export function workspaceName(raw: unknown, taken: readonly string[], fallback: string): string {
  const clean = (typeof raw === 'string' ? raw : '').normalize('NFC').replace(UNSAFE, ' ').replace(/\s+/g, ' ').trim()
  const base = cut(clean, MAX_WORKSPACE_NAME) || cut(fallback, MAX_WORKSPACE_NAME)
  const used = new Set(taken.map((n) => n.toLocaleLowerCase()))
  if (!used.has(base.toLocaleLowerCase())) return base
  for (let i = 2; ; i++) {
    const suffix = ` (${i})`
    const name = cut(base, MAX_WORKSPACE_NAME - suffix.length) + suffix
    if (!used.has(name.toLocaleLowerCase())) return name
  }
}

type DefenseState = Pick<Settings, 'activeProfileId' | 'defenseMode' | 'answerLang'>

export type DefenseSync =
  | { kind: 'none' }
  /** The settings take the workspace's mode and language: the student switched to it, or the app has just started. */
  | { kind: 'apply'; defenseMode: DefenseMode; answerLang: Lang }
  /** The workspace takes the settings' mode and language: the student changed them while it was active. */
  | { kind: 'save'; id: string; defenseMode: DefenseMode; answerLang: Lang }

/**
 * The settings hold the mode and language in use (prompts, the overlay and the hotkeys read them there); each workspace
 * remembers its own. After every settings change I decide which side follows the other. `prev` is null on start, when
 * the stored workspace wins.
 */
export function defenseSync(prev: DefenseState | null, next: DefenseState, workspaces: readonly Workspace[]): DefenseSync {
  const active = workspaces.find((w) => w.id === next.activeProfileId)
  if (!active || (active.defenseMode === next.defenseMode && active.answerLang === next.answerLang)) return { kind: 'none' }
  if (!prev || prev.activeProfileId !== next.activeProfileId) return { kind: 'apply', defenseMode: active.defenseMode, answerLang: active.answerLang }
  return { kind: 'save', id: active.id, defenseMode: next.defenseMode, answerLang: next.answerLang }
}
