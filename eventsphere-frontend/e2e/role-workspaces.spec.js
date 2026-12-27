import { expect, signInAs, test } from './fixtures.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
})

const roles = [
  ['attendee', /Plan a day worth showing up for/],
  ['exhibitor', /Welcome back, Hassan/],
  ['admin', /Good morning, Areeba/],
]

for (const [role, heading] of roles) {
  test(`${role} reaches the correct protected workspace`, async ({ page }) => {
    await signInAs(page, role)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await expect(page.getByText('Mock mode is active.')).toBeVisible()
  })
}

test('attendee can inspect and filter the accessible floor plan', async ({ page }) => {
  await signInAs(page, 'attendee')
  await page.goto('/attendee/events/global-tech-2027/floor-plan')

  await expect(page.getByRole('heading', { name: 'Find booths and exhibitors' })).toBeVisible()
  await page.getByRole('button', { name: 'Accessible list view' }).click()
  const table = page.getByRole('table')
  await expect(table).toBeVisible()
  await expect(table.getByRole('row')).toHaveCount(10)

  await page.getByPlaceholder('Booth or exhibitor').fill('Nexora')
  await expect(table.getByRole('row')).toHaveCount(2)
  await table.getByRole('row', { name: /A-01 Premium allocated Nexora Systems/ }).click()
  await expect(page.getByRole('heading', { name: 'A-01' })).toBeVisible()
  await expect(
    page.locator('.floorplan__panel dd').filter({ hasText: 'Nexora Systems' }),
  ).toBeVisible()
})

test('dashboard modal enters accessibly and closes with Escape', async ({ page }) => {
  await signInAs(page, 'admin')
  await page.goto('/admin/exhibitors')

  await page.getByRole('button', { name: /add exhibitor/i }).click()
  const dialog = page.getByRole('dialog', { name: /add exhibitor/i })
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close dialog' })).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
