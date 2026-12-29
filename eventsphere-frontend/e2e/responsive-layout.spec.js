import { expect, test } from '@playwright/test'

if (process.env.RESPONSIVE_USE_CHROME === '1') test.use({ channel: 'chrome', video: 'off' })

const pages = {
  public: ['/', '/events', '/exhibitors', '/contact', '/login', '/register'],
  admin: ['/admin/dashboard', '/admin/events', '/admin/events/create', '/admin/applications', '/admin/analytics', '/admin/messages', '/admin/settings'],
  exhibitor: ['/exhibitor/dashboard', '/exhibitor/events', '/exhibitor/applications', '/exhibitor/company-profile', '/exhibitor/products', '/exhibitor/staff', '/exhibitor/messages'],
  attendee: ['/attendee/dashboard', '/attendee/events', '/attendee/registrations', '/attendee/bookmarks', '/attendee/messages'],
}

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`main pages fit a ${width}px viewport`, async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width, height: 800 })
    if (process.env.RESPONSIVE_LIVE === '1') {
      await page.route('**/api/v1/**', async (route) => {
        const path = new URL(route.request().url()).pathname
        const role = new URL(page.url()).pathname.split('/')[1] || 'exhibitor'
        const data = path === '/api/v1/auth/me'
          ? { id: `u-${role}`, role, fullName: 'Example User', email: 'example@example.test' }
          : path === '/api/v1/profile/me'
            ? { id: 'profile-1', companyName: 'Example Company', industry: 'Technology', description: 'Company description' }
            : []
        await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:4173', 'Access-Control-Allow-Credentials': 'true', 'Content-Type': 'application/json' }, body: JSON.stringify({ success: true, data, pagination: { total: 0, pages: 0, unreadCount: 0 } }) })
      })
    }
    await page.addInitScript(() => {
        const currentRole = location.pathname.split('/')[1]
        const users = {
          admin: { id: 'u-admin', role: 'admin', name: 'Areeba Shah' },
          exhibitor: { id: 'u-exhibitor', role: 'exhibitor', name: 'Hassan Malik' },
          attendee: { id: 'u-attendee', role: 'attendee', name: 'Sara Khan' },
        }
        if (users[currentRole]) localStorage.setItem('eventsphere-ui', JSON.stringify({ state: { currentUser: users[currentRole], theme: 'light' }, version: 0 }))
      })
    for (const [role, routes] of Object.entries(pages)) {
      for (const route of routes) {
        await page.goto(route)
        await expect(page.locator('#root')).toBeVisible()
        await expect(page.locator('h1:visible').first()).toBeVisible()
        await expect(page).toHaveURL(new RegExp(`${route === '/' ? '/$' : `${route}$`}`))
        await page.waitForTimeout(300)
        const overflow = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          elements: [...document.querySelectorAll('body *')].filter((element) => {
            const rect = element.getBoundingClientRect()
            return rect.width && rect.left >= 0 && rect.right > innerWidth + 1 && getComputedStyle(element).position !== 'fixed'
          }).slice(0, 6).map((element) => `${element.tagName}.${element.className}`),
        }))
        expect(overflow.width, `${role} ${route}: ${overflow.elements.join(', ')}`).toBeLessThanOrEqual(1)
      }
    }
  })
}
