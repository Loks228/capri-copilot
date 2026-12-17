import { join } from 'node:path'
import { expect, FILES, FIXTURES, test } from './harness'

const ASSIGNMENT = 'Лабораторна 4, варіант 7: реалізувати швидке сортування та пояснити складність.'

test('attach code and a document, edit the assignment, keep both after a restart, remove a file', async ({ capri }) => {
  await capri.go('Study context')
  await expect(capri.page.getByRole('heading', { name: 'Study context' })).toBeVisible()

  await capri.stubOpenDialog([join(FILES, 'quicksort.py'), join(FIXTURES, 'lab-report.docx')])
  await capri.page.getByRole('button', { name: 'Add files' }).click()
  await expect(capri.page.locator('.doc-name', { hasText: 'quicksort.py' })).toBeVisible()
  await expect(capri.page.locator('.doc-name', { hasText: 'lab-report.docx' })).toBeVisible()
  await expect(capri.page.getByRole('meter').first()).toHaveAccessibleName(/^Files: 2 /)

  const box = capri.page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' })
  await box.fill(ASSIGNMENT)
  await expect(capri.page.getByText('Saved', { exact: true })).toBeVisible()
  await capri.page.screenshot({ path: test.info().outputPath('study-context.png'), fullPage: true })

  await capri.restart()
  await capri.go('Study context')
  await expect(capri.page.getByRole('textbox', { name: 'Task / Lab assignment / Module questions' })).toHaveValue(ASSIGNMENT)
  await expect(capri.page.locator('.doc-name', { hasText: 'quicksort.py' })).toBeVisible()

  await capri.page.getByRole('button', { name: 'Remove lab-report.docx' }).click()
  await expect(capri.page.locator('.doc-name', { hasText: 'lab-report.docx' })).toHaveCount(0)
  await expect(capri.page.getByRole('meter').first()).toHaveAccessibleName(/^Files: 1 /)

  expect(capri.errors).toEqual([])
})
