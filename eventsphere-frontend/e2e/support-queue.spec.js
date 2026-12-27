import { expect, test } from '@playwright/test'

test('admin can read an inquiry on the support screen', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('eventsphere-ui', JSON.stringify({ state: { currentUser: { id: 'admin-test', fullName: 'Test Admin', role: 'admin' }, theme: 'light' }, version: 0 }))
  })
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    const data = path === '/api/v1/auth/me'
      ? { id: 'admin-test', fullName: 'Test Admin', role: 'admin' }
      : path === '/api/v1/contact'
        ? [{ id: 'test-inquiry', fullName: 'Test Visitor', email: 'visitor@example.test', subject: 'Technical inquiry', description: 'Please help with the registration form.', status: 'open' }]
        : []
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:4173', 'Access-Control-Allow-Credentials': 'true', 'Content-Type': 'application/json' }, body: JSON.stringify({ success: true, data, pagination: { pages: 1, total: 0 } }) })
  })
  await page.goto('/admin/support')
  await expect(page.getByText('Please help with the registration form.')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
})
