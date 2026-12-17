import { join } from 'node:path'
import { expect, FILES, kindOf, spokenOf, test, userOf } from './harness'

// The spoken teleprompter («🗣 Жива мова / Суфлер»): answers written as speech to read aloud, in large high-contrast type.

const TOGGLE = '🗣 Live speech / Teleprompter'

test('teleprompter: spoken answers in large type, in the Live view and the overlay, kept after a restart', async ({ capri }) => {
  const { page, model } = capri
  await capri.go('Study context')
  await capri.stubOpenDialog([join(FILES, 'quicksort.py')])
  await page.getByRole('button', { name: 'Add files' }).click()
  await expect(page.locator('.doc-name')).toHaveCount(1)

  // Off: the usual formats, the points as a list, the usual type size.
  await capri.go('Session')
  const toggle = page.getByRole('button', { name: TOGGLE })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await page.getByPlaceholder('Type a question').fill('Як працює partition?')
  await page.keyboard.press('Enter')
  await expect(page.getByText('⟦points·lab·uk⟧')).toBeVisible()
  expect(model.asked().some(spokenOf)).toBe(false)
  await expect(page.locator('.answer .md li')).not.toHaveCount(0)
  await expect(page.locator('.ans-say')).toHaveCSS('font-size', '18px')

  // On: large type at once, and the next answers are written as speech.
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.answer')).toHaveClass(/teleprompter/)
  await expect(page.locator('.ans-say')).toHaveCSS('font-size', '25px')
  const before = model.asked().length
  await page.getByPlaceholder('Type a question').fill('Яка складність quicksort?')
  await page.keyboard.press('Enter')
  const points = page.locator('.answer .md', { hasText: 'Далі,' })
  await expect(points).toBeVisible()
  const asked = model.asked().slice(before)
  const say = asked.find((r) => kindOf(r) === 'say')!
  const spokenPoints = asked.find((r) => kindOf(r) === 'points')!
  expect(userOf(say)).toContain('with the one key term in **bold**')
  expect(spokenOf(spokenPoints)).toBe(true)
  expect(userOf(spokenPoints)).toContain('"По-перше", "Далі", "Тобто"')
  expect(userOf(spokenPoints)).not.toContain('bullet points, each starting')

  // Paragraphs, not a wall of bullets; key terms marked like a highlighter.
  await expect(points.locator('li')).toHaveCount(0)
  await expect(points.locator('p')).toHaveCount(3)
  await expect(points).toHaveCSS('font-size', '19px')
  const term = points.locator('strong').first()
  await expect(term).toHaveText('partition')
  expect(await term.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  await page.screenshot({ path: test.info().outputPath('teleprompter.png') })

  // The overlay follows: large type and the points as spoken paragraphs; its own 🗣 button turns it off everywhere.
  const overlay = await capri.overlay()
  await expect(overlay.locator('.ov')).toHaveClass(/teleprompter/)
  await expect(overlay.locator('.ov-spoken p').first()).toContainText('partition')
  await expect(overlay.locator('.ov-points')).toHaveCount(0)
  await overlay.screenshot({ path: test.info().outputPath('teleprompter-overlay.png') })
  const overlayToggle = overlay.getByTitle(TOGGLE)
  await expect(overlayToggle).toHaveAttribute('aria-pressed', 'true')
  await overlayToggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.answer')).not.toHaveClass(/teleprompter/)
  await expect(overlay.locator('.ov-points li').first()).toContainText('partition')

  // A quick follow-up asked with the teleprompter on is spoken too.
  await toggle.click()
  await page.locator('.answer').getByRole('group', { name: 'Refine the answer' }).first().getByRole('button', { name: '🔍 Explain the code in detail' }).click()
  await expect(page.locator('.refine-card')).toContainText('⟦refine-code·lab·uk⟧')
  const code = model.asked().find((r) => kindOf(r) === 'refine-code')!
  expect(spokenOf(code)).toBe(true)
  expect(userOf(code)).toContain('as speech')

  // The choice is kept.
  await capri.restart()
  await capri.go('Session')
  await expect(capri.page.getByRole('button', { name: TOGGLE })).toHaveAttribute('aria-pressed', 'true')
  expect(capri.errors).toEqual([])
})
