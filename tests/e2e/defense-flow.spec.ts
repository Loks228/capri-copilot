import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, FILES, kindOf, langOf, modeOf, questionOf, test } from './harness'

test('modes and answer language switch, a typed question is answered, a follow-up refines it, the recap is exported', async ({ capri }) => {
  const { page, model } = capri
  // Materials first, so the lab answer has code to stand on.
  await capri.go('Study context')
  await capri.stubOpenDialog([join(FILES, 'quicksort.py')])
  await page.getByRole('button', { name: 'Add files' }).click()
  await expect(page.locator('.doc-name', { hasText: 'quicksort.py' })).toBeVisible()

  await capri.go('Session')
  const modes = page.getByRole('group', { name: 'Defense mode' })
  const langs = page.getByRole('group', { name: 'Answer language' })
  const mode = (name: RegExp) => modes.getByRole('button', { name })
  await expect(mode(/Lab defense/)).toHaveAttribute('aria-pressed', 'true')
  await expect(langs.getByRole('button', { name: 'Українська' })).toHaveAttribute('aria-pressed', 'true')

  // Keys 1 / 2 / 3 and clicks both switch the mode.
  await page.keyboard.press('3')
  await expect(mode(/Module \/ exam/)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('1')
  await expect(mode(/Lab defense/)).toHaveAttribute('aria-pressed', 'true')
  await mode(/Homework \/ coursework/).click()
  await expect(mode(/Homework \/ coursework/)).toHaveAttribute('aria-pressed', 'true')
  await expect(mode(/Lab defense/)).toHaveAttribute('aria-pressed', 'false')

  for (const name of ['Русский', 'English', 'Українська']) {
    await langs.getByRole('button', { name }).click()
    await expect(langs.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
  }

  // A typed question in Ukrainian, homework mode → the answer streams in and the request says so.
  await page.getByPlaceholder('Type a question').fill('Як працює функція partition?')
  await page.keyboard.press('Enter')
  await expect(page.locator('.ans-say')).toContainText('опорного елемента')
  await expect(page.locator('.ans-say')).toContainText('⟦say·homework·uk⟧')
  const say = model.asked().find((r) => kindOf(r) === 'say')!
  expect([questionOf(say), modeOf(say), langOf(say)]).toEqual(['Як працює функція partition?', 'homework', 'uk'])
  await expect(page.getByText('⟦points·homework·uk⟧')).toBeVisible()

  // Switch to English and module mode, ask again.
  await langs.getByRole('button', { name: 'English' }).click()
  await page.keyboard.press('3')
  await expect(mode(/Module \/ exam/)).toHaveAttribute('aria-pressed', 'true')
  await page.getByPlaceholder('Type a question').fill('What is a pivot?')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.locator('.ans-say')).toContainText('⟦say·module·en⟧')

  // A quick follow-up re-asks the last answer with its text.
  const pills = page.locator('.answer').getByRole('group', { name: 'Refine the answer' }).first()
  await pills.getByRole('button', { name: '⚡ Shorter (1–2 sentences)' }).click()
  await expect(page.locator('.refine-card')).toContainText('⟦refine-shorter·module·en⟧')
  const refine = model.asked().find((r) => kindOf(r) === 'refine-shorter')!
  expect(questionOf(refine)).toBe('What is a pivot?')
  expect(JSON.stringify(refine.messages)).toContain('<previous_answer>')
  await pills.getByRole('button', { name: '💡 Give an example' }).click()
  await expect(page.locator('.refine-card')).toContainText('⟦refine-example·module·en⟧')

  // The Q&A log has both questions; the recap is copied and exported as Markdown.
  await expect(page.getByRole('heading', { name: 'Q&A log · 2' })).toBeVisible()
  // The log renders the answer's Markdown (bold) instead of showing the asterisks.
  const firstEntry = page.locator('.qa-log li').last()
  await expect(firstEntry.locator('strong')).toHaveText('опорного елемента')
  await expect(firstEntry).not.toContainText('**')
  // Newest on top, numbered as in the recap: the first question is «1.» at the bottom, the latest «2.» on top.
  await expect(page.locator('.qa-log ol')).toHaveJSProperty('reversed', true)
  await expect(page.locator('.qa-log li').first()).toContainText('What is a pivot?')
  await page.screenshot({ path: test.info().outputPath('live.png'), fullPage: true })
  await page.getByRole('button', { name: 'Copy recap' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = await capri.app.evaluate(({ clipboard }) => clipboard.readText())
  expect(copied).toMatch(/^# Defense recap — Capri CoPilot/)

  const file = join(capri.dataDir, 'recap.md')
  await capri.stubSaveDialog(file)
  await page.getByRole('button', { name: 'Export .md' }).click()
  await expect(page.getByText(`Saved: ${file}`)).toBeVisible()
  const md = readFileSync(file, 'utf8')
  expect(md).toContain('## 1. Як працює функція partition?')
  expect(md).toContain('## 2. What is a pivot?')
  expect(md).toContain('**⚡ Shorter (1–2 sentences):**')
  expect(md).toContain('⟦refine-example·module·en⟧')

  // The overlay shows the same answer with its compact controls.
  const overlay = await capri.overlay()
  await expect(overlay.getByRole('group', { name: 'Defense mode' })).toBeVisible()
  await overlay.screenshot({ path: test.info().outputPath('overlay.png') })

  expect(capri.errors).toEqual([])
})
