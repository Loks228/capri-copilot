import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { defaultResponder, expect, FILES, kindOf, langOf, modeOf, systemOf, test, userOf, type Capri } from './harness'

// The pre-defense drill («🎯 Прогнати по питаннях викладача»): the questions the professor will most likely ask about the
// open workspace, from basic to tricky, with answers folded until the student opens them.

const TASK = 'Лабораторна 4: швидке сортування, аналіз складності.'
const RUN = '🎯 Drill me on the professor’s questions'
const STALE = 'changed after this drill'

const items = (page: Page) => page.locator('.drill-item')
const runButton = (page: Page) => page.getByRole('button', { name: RUN })

async function attachLab(capri: Capri): Promise<void> {
  await capri.go('Study context')
  await capri.stubOpenDialog([join(FILES, 'quicksort.py')])
  await capri.page.getByRole('button', { name: 'Add files' }).click()
  await expect(capri.page.locator('.doc-name')).toHaveCount(1)
  await capri.page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' }).fill(TASK)
  await expect(capri.page.getByText('Saved', { exact: true })).toBeVisible()
}

test('drill: questions from the workspace, folded answers, copy, staleness, restart', async ({ capri }) => {
  const { page, model } = capri

  // Nothing to make questions from yet.
  await capri.go('Pre-defense drill')
  await expect(runButton(page)).toBeDisabled()
  await expect(page.getByText('Add your code, report or assignment text first')).toBeVisible()

  await attachLab(capri)
  await capri.go('Pre-defense drill')
  await runButton(page).click()
  await expect(items(page)).toHaveCount(6)

  // One request, in the workspace's mode and language, with its file and assignment.
  const asked = model.asked().filter((r) => kindOf(r) === 'drill')
  expect(asked).toHaveLength(1)
  expect([modeOf(asked[0]), langOf(asked[0])]).toEqual(['lab', 'uk'])
  expect(systemOf(asked[0])).toContain('quicksort.py')
  expect(systemOf(asked[0])).toContain(TASK)
  expect(userOf(asked[0])).toContain('Output ONLY a JSON array')

  // From basic to tricky; an answer stays folded until the student opens it.
  await expect(page.locator('.drill-level')).toHaveText(['Basic', 'Basic', 'Deeper', 'Deeper', 'Tricky', 'Tricky'])
  const first = items(page).first()
  await expect(first.locator('.drill-q')).toHaveText('Що робить функція partition?')
  await expect(first.locator('.drill-answer')).toBeHidden()
  await first.locator('summary').click()
  await expect(first.locator('.drill-answer')).toBeVisible()
  await expect(first.locator('.drill-answer strong')).toHaveText('опорного елемента')
  await expect(first.locator('.drill-answer')).not.toContainText('**')
  await expect(first.locator('.drill-source')).toHaveText('📄 quicksort.py:3-9')
  await expect(items(page).nth(1).locator('.drill-answer')).toBeHidden()

  await page.getByRole('button', { name: 'Expand all' }).click()
  for (let i = 0; i < 6; i++) await expect(items(page).nth(i).locator('.drill-answer')).toBeVisible()
  await page.screenshot({ path: test.info().outputPath('drill.png'), fullPage: true })
  await page.getByRole('button', { name: 'Collapse all' }).click()
  await expect(first.locator('.drill-answer')).toBeHidden()

  // Markdown for the student's notes.
  await page.getByRole('button', { name: 'Copy as Markdown' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const md = await capri.app.evaluate(({ clipboard }) => clipboard.readText())
  expect(md).toMatch(/^# Pre-defense drill — Main\n/)
  expect(md).toContain('## 1. Що робить функція partition?')
  expect(md).toContain('*Basic · quicksort.py:3-9*')

  // Another answer language: the page says the drill no longer matches.
  await expect(page.getByText(STALE)).toHaveCount(0)
  await capri.go('Session')
  await page.getByRole('group', { name: 'Answer language' }).getByRole('button', { name: 'English' }).click()
  await capri.go('Pre-defense drill')
  await expect(page.getByText(STALE)).toBeVisible()

  // The drill is kept with the workspace.
  await capri.restart()
  await capri.go('Pre-defense drill')
  await expect(items(capri.page)).toHaveCount(6)
  await expect(capri.page.getByText(STALE)).toBeVisible()

  // A new drill in English replaces it and matches again.
  await runButton(capri.page).click()
  await expect(items(capri.page).first().locator('.drill-q')).toHaveText('What does the partition function do?')
  await expect(capri.page.getByText(STALE)).toHaveCount(0)
  expect(capri.errors).toEqual([])
})

test('drill: cancel, a reply in the wrong format, other workspaces, no drill during a session', async ({ capri }) => {
  const { page, model } = capri
  await attachLab(capri)
  await capri.go('Pre-defense drill')
  await runButton(page).click()
  await expect(items(page)).toHaveCount(6)

  // A slow model: the page shows the progress and can cancel; the drill that was there stays.
  model.pace = (r) => (kindOf(r) === 'drill' ? 300 : 5)
  await runButton(page).click()
  await expect(page.getByRole('status')).toContainText('Preparing questions…')
  await expect(runButton(page)).toBeDisabled()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(runButton(page)).toBeEnabled()
  await expect(items(page)).toHaveCount(6)
  await expect(page.locator('.banner.error')).toHaveCount(0)

  // Prose instead of JSON: an error that says what to do, and the last good drill stays.
  model.pace = () => 5
  model.respond = (r) => (kindOf(r) === 'drill' ? 'Sorry, I can only answer questions about your lab.' : defaultResponder(r))
  await runButton(page).click()
  await expect(page.locator('.banner.error')).toContainText('The model answered in the wrong format')
  await expect(items(page)).toHaveCount(6)
  model.respond = defaultResponder

  // A new workspace has nothing to drill yet; the first one keeps its drill.
  await capri.go('Study context')
  await page.getByRole('button', { name: '+ New workspace' }).click()
  await page.getByRole('textbox', { name: 'Name of the new workspace' }).fill('БД Курсач')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page.locator('.ws-current')).toHaveText('· БД Курсач')
  await capri.go('Pre-defense drill')
  await expect(items(page)).toHaveCount(0)
  await expect(runButton(page)).toBeDisabled()
  await capri.go('Study context')
  await page.getByRole('button', { name: 'Open «Main»' }).click()
  await capri.go('Pre-defense drill')
  await expect(items(page)).toHaveCount(6)

  // During a session the drill waits: it is for before the defense.
  await capri.go('Session')
  await page.getByPlaceholder('Type a question').fill('Як працює partition?')
  await page.keyboard.press('Enter')
  await expect(page.locator('.ans-say')).toContainText('⟦say·')
  await capri.go('Pre-defense drill')
  await expect(runButton(page)).toBeDisabled()
  await expect(page.getByText('Stop the session to run the drill.')).toBeVisible()
  expect(capri.errors).toEqual([])
})
