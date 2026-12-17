import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseTemplates, type PromptTemplates } from '../../src/main/context/templates'

/** The prompt templates as the Capri Academy server signs them into the session envelope (copied from the n8n workflow). */
export const TEMPLATES_JSON: unknown = JSON.parse(readFileSync(join(__dirname, '..', 'fixtures', 'prompt-templates.json'), 'utf8'))

export const TEMPLATES: PromptTemplates = (() => {
  const t = parseTemplates(TEMPLATES_JSON)
  if (!t) throw new Error('tests/fixtures/prompt-templates.json is not a complete template set')
  return t
})()

export const NOT_IN_MATERIALS = { uk: TEMPLATES.lang.uk.marker, ru: TEMPLATES.lang.ru.marker, en: TEMPLATES.lang.en.marker }
