import { expect, test } from './harness'

// The Capri Academy sign-in: Telegram push approval against MockAcademy, which signs envelopes with a test key. The QA
// build trusts that key instead of the real one; everything else is the release code path.

const PAID = /Pro active until \d{4}-\d{2}-\d{2}/

test.describe('signed out', () => {
  test.use({ signedIn: false })

  test('signs in with the Telegram button, keeps the session after a restart and signs out', async ({ capri }) => {
    const { page } = capri
    await expect(page.getByRole('heading', { name: 'Sign in with Telegram' })).toBeVisible()
    await expect(page.locator('.privacy-note')).toContainText('Capri servers are not used')
    // the dual entry (owner decision 2026-12-17): Capri Cloud or a local start without any sign-in
    await expect(page.getByRole('button', { name: '💻 Run locally (Offline / BYOK)' })).toBeVisible()
    await expect(page.getByRole('complementary')).toHaveCount(0)

    await capri.stubOpenExternal()
    capri.academy.waitPolls = 1
    await page.getByRole('button', { name: 'Sign in with Telegram' }).click()
    await expect(page.getByText('Confirm the sign-in in the Telegram bot...')).toBeVisible()
    await expect(page.locator('.gate-code')).toContainText('0420')
    await page.screenshot({ path: test.info().outputPath('login-waiting.png') })
    await expect(page.locator('.gate')).toHaveCount(0, { timeout: 15_000 })
    expect(await capri.opened()).toEqual([expect.stringMatching(/^https:\/\/t\.me\/Capri_Academy_AI_bot\?start=copilot_[a-f0-9]{32}$/)])

    const account = page.getByRole('complementary').locator('.account-chip')
    await expect(account).toContainText('@pro_student')
    await expect(account).toContainText(PAID)

    await capri.restart()
    await expect(capri.page.locator('.gate')).toHaveCount(0)
    await expect(capri.page.getByRole('complementary').locator('.account-chip')).toContainText('@pro_student')

    await capri.go('Settings')
    await capri.page.getByRole('main').getByRole('navigation').getByRole('button', { name: 'Account', exact: true }).click()
    await expect(capri.page.getByRole('main')).toContainText(PAID)
    await capri.page.getByRole('button', { name: 'Refresh Subscription' }).click()
    await expect(capri.page.getByText('Subscription refreshed')).toBeVisible()
    await capri.page.getByRole('button', { name: 'Log Out' }).click()
    await capri.page.getByRole('main').getByRole('button', { name: 'Log Out' }).click()
    await expect(capri.page.getByText('You have signed out.')).toBeVisible()
    expect(capri.academy.requests.map((r) => r.action)).toContain('logout')
    expect(capri.errors).toEqual([])
  })

  test('a declined request and an account without Pro leave the app locked', async ({ capri }) => {
    const { page } = capri
    const who = page.getByRole('textbox', { name: 'Telegram: @username, phone number or ID' })
    capri.academy.next = 'deny'
    await who.fill('@pro_student')
    await page.getByRole('button', { name: 'Send a request to Telegram' }).click()
    await expect(page.getByText('The sign-in was declined in Telegram.')).toBeVisible({ timeout: 15_000 })
    expect(capri.academy.requests.find((r) => r.action === 'login_start')).toEqual({ action: 'login_start', identifier: '@pro_student' })

    capri.academy.next = 'not_pro'
    await who.fill('+380501112233')
    await page.getByRole('button', { name: 'Send a request to Telegram' }).click()
    await expect(page.getByText(/The plan in the bot has ended\. Get Start or Pro/)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('complementary')).toHaveCount(0)
    expect(capri.errors).toEqual([])
  })

  test('local mode starts without a sign-in, locks the cloud tabs and never calls Capri', async ({ capri }) => {
    const { page } = capri
    await page.getByRole('button', { name: '💻 Run locally (Offline / BYOK)' }).click()
    await expect(page.locator('.gate')).toHaveCount(0)
    await expect(page.locator('.local-notice')).toContainText('Local mode')
    const studio = page.getByRole('tab', { name: '🔒 💬 Capri Studio' })
    await studio.click()
    const modal = page.getByRole('dialog')
    await expect(modal).toContainText('Free — free test-drive: 5 prompter prompts a week')
    await page.screenshot({ path: test.info().outputPath('local-cloud-modal.png') })
    await modal.getByRole('button', { name: 'Stay in local mode' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // the choice survives a restart
    await capri.restart()
    await expect(capri.page.locator('.gate')).toHaveCount(0)
    await expect(capri.page.locator('.local-notice')).toBeVisible()
    expect(capri.academy.requests).toEqual([])
    expect(capri.errors).toEqual([])
  })

  test('an envelope with a broken signature is refused', async ({ capri }) => {
    const { page } = capri
    capri.academy.next = 'tamper'
    await page.getByRole('textbox', { name: 'Telegram: @username, phone number or ID' }).fill('pro_student')
    await page.getByRole('button', { name: 'Send a request to Telegram' }).click()
    await expect(page.getByText('The server answer failed the signature check — you are not signed in.')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('complementary')).toHaveCount(0)

    // A restart does not let a forged envelope in either: nothing was saved.
    await capri.restart()
    await expect(capri.page.locator('.gate')).toBeVisible()
    expect(capri.errors).toEqual([])
  })
})

test('syncs the Capri Academy library, adds a lecture to the workspace and answers straight from the provider', async ({ capri }) => {
  const { page } = capri
  await capri.go('Study context')
  const card = page.locator('section.academy')
  await expect(card.getByText('The library has not been synced yet.')).toBeVisible()
  await card.getByRole('button', { name: 'Sync', exact: true }).click()
  await expect(card.getByText('Synced: lectures — 2, skills — 1, cheat sheets and tests — 1')).toBeVisible()
  await expect(card.locator('summary', { hasText: 'Lectures · 2' })).toBeVisible()

  await card.getByRole('button', { name: 'Add “lecture1.md” to the workspace' }).click()
  await expect(card.getByText('“lecture1.md” was added to the materials')).toBeVisible()
  await expect(page.locator('section.dropzone .doc-name', { hasText: 'lecture1.md' })).toBeVisible()
  await expect(card.getByRole('button', { name: 'Add “lecture1.md” to the workspace' })).toHaveText('Update')

  await capri.go('Session')
  await page.getByPlaceholder('Type a question').fill('Що робить опорний елемент?')
  await page.keyboard.press('Enter')
  await expect(page.locator('.ans-say')).toContainText('⟦say·lab·uk⟧')

  // The answer went to the provider (MockModel) with the lecture in its context; Capri Academy saw only the sign-in and the library.
  const asked = capri.model.asked()
  expect(asked.length).toBeGreaterThan(0)
  expect(JSON.stringify(asked[0].messages)).toContain('⟦lecture-1⟧')
  // app_token: the desktop token for the weekly pool status (App API); live answers still go straight to the provider
  expect(new Set(capri.academy.requests.map((r) => r.action))).toEqual(new Set(['login_start', 'login_poll', 'library_list', 'app_token']))
  expect(JSON.stringify(capri.academy.requests)).not.toContain('опорний')
  expect(capri.errors).toEqual([])
})
