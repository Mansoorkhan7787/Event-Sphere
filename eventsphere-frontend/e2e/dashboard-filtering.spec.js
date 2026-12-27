import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const role = location.pathname.startsWith('/admin')
      ? 'admin'
      : location.pathname.startsWith('/attendee')
        ? 'attendee'
        : 'exhibitor'
    localStorage.setItem(
      'eventsphere-ui',
      JSON.stringify({
        state: {
          currentUser: { id: 'test-user', fullName: 'Test User', email: 'test@example.test', role },
          theme: 'light',
        },
        version: 0,
      }),
    )
  })
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname
    const search = url.searchParams.get('search') || ''
    const matches = search.toLowerCase().includes('needle')
    const currentRole = new URL(page.url()).pathname.startsWith('/admin')
      ? 'admin'
      : new URL(page.url()).pathname.startsWith('/attendee')
        ? 'attendee'
        : 'exhibitor'
    let data = []
    let total = 0
    if (path === '/api/v1/auth/me')
      data = {
        id: 'test-user',
        fullName: 'Test User',
        email: 'test@example.test',
        role: currentRole,
      }
    if (path === '/api/v1/events' && matches)
      data = [
        { id: 'event-1', title: 'Needle Expo', city: 'Lahore', venue: 'Hall', status: 'published' },
      ]
    if (path === '/api/v1/products' && matches)
      data = [
        { id: 'product-1', name: 'Needle Product', category: 'Technology', isPublished: false },
      ]
    if (path === '/api/v1/registrations/events' && matches)
      data = [
        {
          id: 'reg-1',
          registrationNumber: 'Needle Registration',
          status: 'confirmed',
          expoId: 'event-1',
        },
      ]
    if (path === '/api/v1/booths/mine' && matches)
      data = [
        {
          id: 'booth-1',
          boothNumber: 'Needle Booth',
          category: 'Technology',
          reservationStatus: 'confirmed',
          expoId: 'event-1',
        },
      ]
    if (path === '/api/v1/booths' && matches)
      data = [
        {
          id: 'booth-1',
          boothNumber: 'Needle Booth',
          category: 'Technology',
          status: 'allocated',
          expoId: 'test-expo',
        },
      ]
    if (path === '/api/v1/applications' && matches)
      data = [
        {
          id: 'app-1',
          companyDetails: { companyName: 'Needle Company' },
          productsDescription: 'Products',
          status: 'approved',
          expoId: 'event-1',
        },
      ]
    if (path === '/api/v1/staff' && matches)
      data = [{ id: 'staff-1', fullName: 'Needle Staff', designation: 'Manager', isActive: true }]
    if (path === '/api/v1/users' && matches)
      data = [
        { id: 'user-1', fullName: 'Needle User', email: 'needle@example.test', isActive: true },
      ]
    if (path === '/api/v1/catalogue/events' && matches)
      data = [
        {
          id: 'test-expo',
          title: 'Needle Expo',
          city: 'Lahore',
          venue: 'Hall',
          category: 'Technology',
          status: 'published',
          startDate: '2027-01-01T00:00:00Z',
        },
      ]
    if (path === '/api/v1/events/test-expo')
      data = {
        id: 'test-expo',
        title: 'Needle Expo',
        description: 'A sample event',
        city: 'Lahore',
        venue: 'Hall',
        category: 'Technology',
        status: 'published',
      }
    if (path === '/api/v1/events/test-expo/exhibitors')
      data = [
        {
          id: 'company-1',
          companyName: 'Approved Company',
          industry: 'Technology',
          boothNumber: 'A1',
          products: ['Event Product'],
        },
      ]
    if (path === '/api/v1/exhibitors/company-1')
      data = { id: 'company-1', companyName: 'Approved Company', industry: 'Technology' }
    if (path === '/api/v1/events/test-expo/exhibitors/company-1/products')
      data = [{ id: 'product-1', name: 'Event Product' }]
    if (path === '/api/v1/events' && search === 'paged')
      data = [
        {
          id: 'event-2',
          title: url.searchParams.get('page') === '2' ? 'Second page expo' : 'First page expo',
          city: 'Lahore',
          venue: 'Hall',
          status: 'published',
        },
      ]
    if (Array.isArray(data)) total = data.length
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
        pagination: {
          page: Number(url.searchParams.get('page')) || 1,
          total: search === 'paged' ? 101 : total,
          pages: search === 'paged' ? 2 : total ? 1 : 0,
          unreadCount: 0,
        },
      }),
    })
  })
})

for (const scenario of [
  {
    url: '/admin/events',
    label: 'Search expos',
    endpoint: '/events',
    status: 'published',
    expected: 'Needle Expo',
  },
  {
    url: '/admin/applications',
    label: 'Search applications',
    endpoint: '/applications',
    status: 'approved',
    expected: 'Needle Company',
  },
  {
    url: '/admin/events/test-expo/booths',
    label: 'Search booths',
    endpoint: '/booths',
    status: 'allocated',
    expected: 'Booth Needle Booth',
  },
  {
    url: '/admin/attendees',
    label: 'Search attendees',
    endpoint: '/users',
    status: 'active',
    expected: 'Needle User',
  },
  {
    url: '/admin/exhibitors',
    label: 'Search exhibitors',
    endpoint: '/users',
    status: 'active',
    expected: 'Needle User',
  },
  {
    url: '/exhibitor/applications',
    label: 'Search my applications',
    endpoint: '/applications',
    status: 'approved',
    expected: 'Needle Company',
  },
  {
    url: '/exhibitor/products',
    label: 'Search products and services',
    endpoint: '/products',
    status: 'draft',
    statusParam: 'isPublished',
    statusValue: 'false',
    expected: 'Needle Product',
  },
  {
    url: '/exhibitor/staff',
    label: 'Search booth staff',
    endpoint: '/staff',
    status: 'active',
    statusParam: 'isActive',
    statusValue: 'true',
    expected: 'Needle Staff',
  },
  {
    url: '/exhibitor/booths',
    label: 'Search my booths',
    endpoint: '/booths/mine',
    status: 'confirmed',
    expected: 'Booth Needle Booth',
  },
  {
    url: '/attendee/registrations',
    label: 'Search my registrations',
    endpoint: '/registrations/events',
    status: 'confirmed',
    expected: 'Needle Registration',
  },
]) {
  test(`${scenario.url} sends search and status to the server`, async ({ page }) => {
    await page.goto(scenario.url)
    const field = page.getByPlaceholder(scenario.label)
    await field.fill('needle')
    await expect(page.getByText(scenario.expected, { exact: true })).toBeVisible()
    const response = page.waitForResponse((res) => {
      const url = new URL(res.url())
      return (
        url.pathname === `/api/v1${scenario.endpoint}` &&
        url.searchParams.get('search') === 'needle' &&
        url.searchParams.get(scenario.statusParam || 'status') ===
          (scenario.statusValue || scenario.status)
      )
    })
    await page.getByLabel('Filter by status').selectOption(scenario.status)
    await response
    await expect(page.getByText(scenario.expected, { exact: true })).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1)
  })
}

test('public event directory and company profile keep the event context', async ({ page }) => {
  await page.goto('/events/test-expo')
  await expect(page.getByRole('heading', { name: 'Approved Company' })).toBeVisible()
  await page.getByRole('link', { name: 'Browse directory' }).click()
  await expect(page).toHaveURL(/eventId=test-expo/)
  await expect(page.getByRole('heading', { name: 'Approved Company' })).toBeVisible()
  await page.getByRole('link', { name: 'View company profile' }).click()
  await expect(page).toHaveURL(/eventId=test-expo/)
  await expect(page.getByRole('heading', { name: 'Event Product' })).toBeVisible()
})

test('public expo search sends its query to the catalogue', async ({ page }) => {
  await page.goto('/events')
  await page.getByPlaceholder('Search by event, category, or city').fill('needle')
  await expect(page.getByRole('heading', { name: 'Needle Expo' })).toBeVisible()
})

test('dashboard pagination keeps the active search', async ({ page }) => {
  await page.goto('/admin/events')
  await page.getByPlaceholder('Search expos').fill('paged')
  await expect(page.getByText('First page expo', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Second page expo', { exact: true })).toBeVisible()
  await expect(page.getByText('Page 2 of 2')).toBeVisible()
})
