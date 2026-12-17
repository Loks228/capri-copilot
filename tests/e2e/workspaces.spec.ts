import { join } from 'node:path'
import type { Locator, Page } from '@playwright/test'
import { expect, FIXTURES, FILES, kindOf, langOf, modeOf, systemOf, test, type Capri } from './harness'

// Saved subject workspaces: each keeps its own files, assignment, defense mode and answer language, and brings them
// back when the student switches to it.

const OOP = 'ООП Лаба 4'
const MATH = 'Вишмат Модуль'
const OOP_TASK = 'Лабораторна 4, варіант 7: швидке сортування.'
const MATH_TASK = 'Питання до модуля: границі, похідні, ряди Тейлора.'

const list = (page: Page) => page.getByRole('list', { name: 'Subject workspaces' })
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)
const row = (page: Page, name: string) =>
  list(page)
    .getByRole('listitem')
    .filter({ has: page.locator('.ws-name', { hasText: exactly(name) }) })
const modeButton = (page: Page, name: RegExp) => page.getByRole('group', { name: 'Defense mode' }).getByRole('button', { name })
const langButton = (page: Page, name: string) => page.getByRole('group', { name: 'Answer language' }).getByRole('button', { name })
const switcher = (page: Page) => page.getByRole('combobox', { name: 'Subject workspace' })

async function create(capri: Capri, name: string): Promise<void> {
  await capri.go('Study context')
  await capri.page.getByRole('button', { name: '+ New workspace' }).click()
  await capri.page.getByRole('textbox', { name: 'Name of the new workspace' }).fill(name)
  await capri.page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(row(capri.page, name)).toHaveAttribute('aria-current', 'true')
  await expect(capri.page.locator('.ws-current')).toHaveText(`· ${name}`)
}

async function fillAssignment(page: Page, text: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' }).fill(text)
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
}

async function ask(capri: Capri, question: string): Promise<void> {
  await capri.go('Session')
  await capri.page.getByPlaceholder('Type a question').fill(question)
  await capri.page.keyboard.press('Enter')
  await expect(capri.page.locator('.ans-say')).toContainText('⟦say·')
}

const pressed = (l: Locator) => expect(l).toHaveAttribute('aria-pressed', 'true')

test('workspaces keep their own files, assignment, mode and language; rename, restart and delete', async ({ capri }) => {
  const { model } = capri

  // ООП: a code file, the lab assignment, lab defense in Ukrainian.
  await create(capri, OOP)
  await capri.stubOpenDialog([join(FILES, 'quicksort.py'), join(FIXTURES, 'lab-report.docx')])
  await capri.page.getByRole('button', { name: 'Add files' }).click()
  await expect(capri.page.locator('.doc-name')).toHaveCount(2)
  await fillAssignment(capri.page, OOP_TASK)
  await capri.go('Session')
  await modeButton(capri.page, /Lab defense/).click()
  await langButton(capri.page, 'Українська').click()

  // Вишмат: no files, its own assignment, module mode in Russian.
  await create(capri, MATH)
  await expect(capri.page.locator('.doc-name')).toHaveCount(0)
  await expect(capri.page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' })).toHaveValue('')
  await fillAssignment(capri.page, MATH_TASK)
  await capri.go('Session')
  await capri.page.keyboard.press('3')
  await langButton(capri.page, 'Русский').click()
  await pressed(modeButton(capri.page, /Module \/ exam/))

  // The list shows what each workspace holds.
  await capri.go('Study context')
  await expect(row(capri.page, OOP)).toContainText('Lab defense')
  await expect(row(capri.page, OOP)).toContainText('files: 2')
  await expect(row(capri.page, MATH)).toContainText('Module / exam')
  await expect(row(capri.page, MATH)).toContainText('files: 0')
  await capri.page.screenshot({ path: test.info().outputPath('workspaces.png'), fullPage: true })

  // Switching back from the defense bar brings ООП's mode, language, files and assignment back.
  await capri.go('Session')
  await switcher(capri.page).selectOption({ label: OOP })
  await pressed(modeButton(capri.page, /Lab defense/))
  await pressed(langButton(capri.page, 'Українська'))
  await expect(capri.page.locator('.course-chip')).toContainText('Files: 2')
  await ask(capri, 'Як працює partition?')
  const oopAsk = model.asked().find((r) => kindOf(r) === 'say')!
  expect([modeOf(oopAsk), langOf(oopAsk)]).toEqual(['lab', 'uk'])
  expect(systemOf(oopAsk)).toContain('quicksort.py')
  expect(systemOf(oopAsk)).toContain(OOP_TASK)

  // During a session the workspace cannot change: the defense must not lose its materials halfway.
  await expect(switcher(capri.page)).toBeDisabled()
  await capri.page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(switcher(capri.page)).toBeEnabled()

  // Вишмат from the Study page: module mode, Russian, its own assignment and none of ООП's files.
  await capri.go('Study context')
  await row(capri.page, MATH)
    .getByRole('button', { name: `Open «${MATH}»` })
    .click()
  await expect(row(capri.page, MATH)).toHaveAttribute('aria-current', 'true')
  await expect(capri.page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' })).toHaveValue(MATH_TASK)
  const before = model.asked().length
  await ask(capri, 'Что такое производная?')
  await pressed(modeButton(capri.page, /Module \/ exam/))
  const mathAsk = model
    .asked()
    .slice(before)
    .find((r) => kindOf(r) === 'say')!
  expect([modeOf(mathAsk), langOf(mathAsk)]).toEqual(['module', 'ru'])
  expect(systemOf(mathAsk)).toContain(MATH_TASK)
  expect(systemOf(mathAsk)).not.toContain('quicksort.py')
  await capri.page.getByRole('button', { name: 'Stop', exact: true }).click()

  // Rename; a name that is taken gets a number instead of a twin in the switcher.
  await capri.go('Study context')
  await row(capri.page, MATH)
    .getByRole('button', { name: `Rename «${MATH}»` })
    .click()
  await capri.page.getByRole('textbox', { name: `New name for «${MATH}»` }).fill('  Вишмат   Модуль 2 ')
  await list(capri.page).locator('form').getByRole('button', { name: 'Save', exact: true }).click()
  await expect(row(capri.page, 'Вишмат Модуль 2')).toBeVisible()
  await row(capri.page, 'Вишмат Модуль 2').getByRole('button', { name: 'Rename «Вишмат Модуль 2»' }).click()
  await capri.page.getByRole('textbox', { name: 'New name for «Вишмат Модуль 2»' }).fill(OOP.toUpperCase())
  await capri.page.keyboard.press('Enter')
  await expect(row(capri.page, `${OOP.toUpperCase()} (2)`)).toBeVisible()
  await expect(capri.page.locator('.ws-current')).toHaveText(`· ${OOP.toUpperCase()} (2)`)

  // Everything survives a restart: the open workspace, its mode and language, the names.
  await capri.restart()
  await capri.go('Session')
  await expect(switcher(capri.page).locator('option:checked')).toHaveText(`${OOP.toUpperCase()} (2)`)
  await pressed(modeButton(capri.page, /Module \/ exam/))
  await pressed(langButton(capri.page, 'Русский'))

  // Deleting asks first and says what goes with it; the workspace and its files are gone, the others stay.
  await capri.go('Study context')
  await row(capri.page, OOP)
    .getByRole('button', { name: `Delete workspace «${OOP}»` })
    .click()
  await expect(row(capri.page, OOP)).toContainText(`Delete «${OOP}» with its files (2), assignment and notes? This cannot be undone.`)
  await row(capri.page, OOP).getByRole('button', { name: 'Cancel' }).click()
  await expect(row(capri.page, OOP)).toBeVisible()
  await row(capri.page, OOP)
    .getByRole('button', { name: `Delete workspace «${OOP}»` })
    .click()
  await row(capri.page, OOP).getByRole('button', { name: 'Yes, delete' }).click()
  await expect(row(capri.page, OOP)).toHaveCount(0)
  await expect(list(capri.page).getByRole('listitem')).toHaveCount(2)

  expect(capri.errors).toEqual([])
})

test('the open workspace is deleted: the next one opens with its own mode and language', async ({ capri }) => {
  await create(capri, OOP)
  await capri.go('Session')
  await capri.page.keyboard.press('2')
  await langButton(capri.page, 'English').click()
  await capri.go('Study context')
  // The default workspace (Main) kept lab defense in Ukrainian.
  await row(capri.page, OOP)
    .getByRole('button', { name: `Delete workspace «${OOP}»` })
    .click()
  await row(capri.page, OOP).getByRole('button', { name: 'Yes, delete' }).click()
  await expect(row(capri.page, 'Main')).toHaveAttribute('aria-current', 'true')
  // The last workspace cannot be deleted.
  await expect(row(capri.page, 'Main').getByRole('button', { name: 'Delete workspace «Main»' })).toBeDisabled()
  await capri.go('Session')
  await pressed(modeButton(capri.page, /Lab defense/))
  await pressed(langButton(capri.page, 'Українська'))
  expect(capri.errors).toEqual([])
})
