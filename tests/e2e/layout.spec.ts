import { join } from 'node:path'
import { expect, FILES, layoutProblems, test, type Capri } from './harness'

// A visual tour: every page in its busiest state, at the smallest window the app allows (half a laptop screen, next to
// the call) and at its default size. Each stop saves a screenshot and must have no covered or unreachable control.

const SIZES = [
  { name: 'minimum', width: 880, height: 600 },
  { name: 'default', width: 1180, height: 780 }
] as const

const SETTINGS_TABS = ['Account', 'Providers', 'Answers', 'Speech & audio', 'Overlay', 'Shortcuts', 'Privacy', 'Spending', 'Diagnostics']

async function tour(capri: Capri, size: string): Promise<string[]> {
  const { page } = capri
  const problems: string[] = []
  const stop = async (where: string, p = page) => {
    for (const problem of await layoutProblems(p)) problems.push(`${where}: ${problem}`)
    await p.screenshot({ path: test.info().outputPath(`${size}-${where}.png`) })
  }

  await stop('home')
  await capri.go('Session')
  await stop('session-idle')

  await capri.go('Study context')
  await capri.stubOpenDialog([join(FILES, 'quicksort.py')])
  await page.getByRole('button', { name: 'Add files' }).click()
  await expect(page.locator('.doc-name', { hasText: 'quicksort.py' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' }).fill('Лабораторна 4: швидке сортування')
  // The Capri Academy library, synced: its card is part of the busiest state of the page.
  await page.locator('section.academy').getByRole('button', { name: 'Sync', exact: true }).click()
  await expect(page.locator('section.academy summary', { hasText: 'Lectures · 2' })).toBeVisible()
  await stop('study')

  await capri.go('Session')
  await page.getByPlaceholder('Type a question').fill('Як працює функція partition?')
  await page.keyboard.press('Enter')
  await expect(page.locator('.ans-say')).toContainText('⟦say·lab·uk⟧')
  await page.locator('.answer').getByRole('button', { name: '⚡ Shorter (1–2 sentences)' }).click()
  await expect(page.locator('.refine-card')).toContainText('⟦refine-shorter·lab·uk⟧')
  await stop('session-answer')
  await stop('overlay', await capri.overlay())

  // The spoken teleprompter: the largest type the answer panel and the overlay show.
  await page.getByRole('button', { name: '🗣 Live speech / Teleprompter' }).click()
  await page.getByPlaceholder('Type a question').fill('Яка складність quicksort?')
  await page.keyboard.press('Enter')
  await expect(page.locator('.answer .md', { hasText: 'Далі,' })).toContainText('⟦points·lab·uk⟧')
  await stop('session-teleprompter')
  await stop('overlay-teleprompter', await capri.overlay())
  await page.getByRole('button', { name: '🗣 Live speech / Teleprompter' }).click()

  // The drill cannot run during a session; with every answer open it is the longest page.
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await capri.go('Pre-defense drill')
  await page.getByRole('button', { name: '🎯 Drill me on the professor’s questions' }).click()
  await expect(page.locator('.drill-item')).toHaveCount(6)
  await page.getByRole('button', { name: 'Expand all' }).click()
  await stop('drill')

  await capri.go('History')
  await stop('history')
  await capri.go('Settings')
  for (const tab of SETTINGS_TABS) {
    await page.getByRole('main').getByRole('navigation').getByRole('button', { name: tab, exact: true }).click()
    await stop(`settings-${tab.toLowerCase().replace(/\W+/g, '-')}`)
  }
  return problems
}

for (const size of SIZES) {
  test(`every page works at the ${size.name} window size (${size.width}×${size.height})`, async ({ capri }) => {
    await capri.resize(size.width, size.height)
    expect(await tour(capri, size.name)).toEqual([])
    expect(capri.errors).toEqual([])
  })
}

test.describe('login screen', () => {
  test.use({ signedIn: false })

  test('fits the minimum window, also while it waits for the bot', async ({ capri }) => {
    await capri.resize(880, 600)
    await expect(capri.page.locator('.gate')).toBeVisible()
    expect(await layoutProblems(capri.page)).toEqual([])
    await capri.page.screenshot({ path: test.info().outputPath('login.png') })
    await capri.stubOpenExternal()
    capri.academy.waitPolls = 1000
    await capri.page.getByRole('button', { name: 'Sign in with Telegram' }).click()
    await expect(capri.page.locator('.gate-code')).toBeVisible()
    expect(await layoutProblems(capri.page)).toEqual([])
    await capri.page.screenshot({ path: test.info().outputPath('login-waiting.png') })
    expect(capri.errors).toEqual([])
  })
})

test.describe('first start', () => {
  test.use({ settings: { onboarded: false } })

  test('onboarding fits the minimum window', async ({ capri }) => {
    await capri.resize(880, 600)
    await expect(capri.page.locator('.onb-card')).toBeVisible()
    expect(await layoutProblems(capri.page)).toEqual([])
    await capri.page.screenshot({ path: test.info().outputPath('onboarding.png') })
    expect(capri.errors).toEqual([])
  })
})

test('Latin text and its curly apostrophes are drawn by the UI font, not by a CJK fallback', async ({ capri }) => {
  // Chromium reports which installed fonts actually drew a node's glyphs. A CJK font first in the stack drew whole
  // English labels on machines without Segoe UI, with full-width quotes ("Professor’ s").
  const label = capri.page.getByText('Professor’s audio (call)', { exact: true })
  await label.evaluate((el) => el.setAttribute('data-font-probe', ''))
  const cdp = await capri.page.context().newCDPSession(capri.page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const { root } = await cdp.send('DOM.getDocument')
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-font-probe]' })
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
  expect(fonts.length).toBeGreaterThan(0)
  expect(fonts.map((f) => f.familyName)).not.toContainEqual(expect.stringMatching(/CJK|YaHei|PingFang|Noto Sans SC/))
})
