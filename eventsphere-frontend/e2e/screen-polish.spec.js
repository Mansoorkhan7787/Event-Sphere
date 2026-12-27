import { test, expect } from '@playwright/test'

test.skip(
  process.env.SCREEN_POLISH_LIVE_MODE !== '1',
  'Requires a live-mode build with intercepted API responses',
)

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const role = location.pathname.startsWith('/attendee') ? 'attendee' : 'exhibitor'
    localStorage.setItem(
      'eventsphere-ui',
      JSON.stringify({
        state: {
          currentUser: {
            id: 'test-user',
            fullName: 'Test User',
            name: 'Test User',
            email: 'test@example.test',
            role,
          },
          theme: 'light',
        },
        version: 0,
      }),
    )
  })
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    const single = path === '/api/v1/auth/me'
    const expo = path === '/api/v1/events/test-expo'
    const data = single
      ? { id: 'test-user', fullName: 'Test User', email: 'test@example.test', role: 'exhibitor' }
      : expo
        ? {
            id: 'test-expo',
            title: 'Sample Expo',
            description: 'Explore the expo programme.',
            category: 'Technology',
            status: 'published',
            venue: 'Expo Centre',
            city: 'Karachi',
            maxAttendees: 100,
          }
        : path === '/api/v1/history/events'
          ? [
              {
                id: 'old-event',
                title: 'Past Expo',
                category: 'Technology',
                startDate: '2026-01-01T00:00:00Z',
                endDate: '2026-01-02T00:00:00Z',
                venue: 'Expo Centre',
                city: 'Karachi',
                registrationNumber: 'ES-123',
              },
            ]
          : []
    await route.fulfill({
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': 'http://127.0.0.1:4173',
        'Access-Control-Allow-Credentials': 'true',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        success: true,
        data,
        pagination: { total: 0, pages: 0, unreadCount: 0 },
      }),
    })
  })
})

test('attendee history displays past event cards without horizontal overflow', async ({ page }) => {
  await page.goto('/attendee/history')
  await expect(page.getByRole('heading', { name: 'Past Expo' })).toBeVisible()
  await expect(page.getByText('Registration: ES-123')).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)
})

test('event detail shows helpful empty programme and exhibitor states', async ({ page }) => {
  await page.goto('/events/test-expo')
  await expect(page.getByRole('heading', { name: 'Sample Expo' })).toBeVisible()
  await expect(page.getByText('Programme coming soon')).toBeVisible()
  await expect(page.getByText('Exhibitors coming soon')).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)
})

test('messages controls and product and staff dialogs fit the viewport', async ({ page }) => {
  await page.goto('/exhibitor/messages')
  await expect(page.getByRole('heading', { name: 'Start a conversation' })).toBeVisible()
  await expect(page.getByLabel('Start a conversation')).toBeVisible()
  if (page.viewportSize().width > 700)
    await page.screenshot({ path: 'test-results/messages-layout.png' })
  for (const [route, action] of [
    ['products', /add product or service/i],
    ['staff', /add staff member/i],
  ]) {
    await page.goto(`/exhibitor/${route}`)
    await page.getByRole('button', { name: action }).click()
    const dialog = page.getByRole('dialog')
    const box = await dialog.boundingBox()
    const close = await dialog.getByRole('button', { name: 'Close dialog' }).boundingBox()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width)
    expect(close.x).toBeGreaterThan(box.x + box.width / 2)
    await expect(dialog.getByRole('button', { name: 'Save record' })).toBeVisible()
    if (route === 'products' && page.viewportSize().width > 700)
      await page.screenshot({ path: 'test-results/product-dialog-layout.png' })
    await page.keyboard.press('Escape')
  }
})

test('discovery filters and about content stay inside the viewport', async ({ page }) => {
  for (const path of ['/exhibitor/events', '/exhibitors', '/about']) {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  }
  await expect(page.getByRole('heading', { name: 'A connected experience' })).toBeVisible()
})
