import { expect, test } from '@playwright/test'

test('contact form fits the viewport and confirms a saved inquiry', async ({ page }) => {
  let submitted
  await page.route('**/api/v1/contact', async (route) => {
    if (route.request().method() === 'POST') submitted = route.request().postDataJSON()
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      headers: {
        'Access-Control-Allow-Origin': 'http://127.0.0.1:4173',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Headers': 'content-type',
        'Access-Control-Allow-Methods': 'POST,OPTIONS',
      },
      body: JSON.stringify({ success: true, data: null }),
    })
  })
  await page.goto('/contact')
  await page.getByLabel('Full name').fill('Test Visitor')
  await page.getByLabel('Work email').fill('visitor@example.test')
  await page.getByLabel('Subject').selectOption({ label: 'Technical inquiry' })
  await page.getByLabel('Message').fill('Please help with my account.')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: /Send inquiry/i }).click()
  await expect(page.getByText('Your inquiry has been received by the support team.')).toBeVisible()
  expect(submitted).toMatchObject({
    fullName: 'Test Visitor',
    email: 'visitor@example.test',
    subject: 'Technical inquiry',
    description: 'Please help with my account.',
  })
})
