import type { Lang } from './types'

// A language picker names each language in that language, so these names are data and never translated.
export const ENDONYM: Record<Lang, string> = { uk: 'Українська', ru: 'Русский', en: 'English' }
export const ENDONYM_SHORT: Record<Lang, string> = { uk: 'УКР', ru: 'РУС', en: 'ENG' }
