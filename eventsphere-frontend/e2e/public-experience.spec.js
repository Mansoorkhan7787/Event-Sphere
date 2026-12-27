import { expect, test } from './fixtures.js'

async function resetClientState(page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
}

test('visitor can discover an expo from the public experience', async ({ page }) => {
  await resetClientState(page)

  await expect(page.getByRole('heading', { name: /Where industries connect/ })).toBeVisible()
  const hero = page.getByRole('img', { name: /Professionals networking/ })
  await expect(hero).toBeVisible()
  await expect
    .poll(() => hero.evaluate((image) => image.complete && image.naturalWidth > 0))
    .toBe(true)

  await page.getByRole('link', { name: 'Explore upcoming expos' }).click()
  await expect(page).toHaveURL(/\/events$/)
  await expect(
    page.getByRole('heading', { name: /Find the expo that moves your work forward/ }),
  ).toBeVisible()

  await page
    .getByRole('article')
    .filter({ hasText: 'Global Tech Nexus 2027' })
    .getByRole('link', { name: 'View expo details' })
    .click()
  await expect(page).toHaveURL(/\/events\/global-tech-2027$/)
  await expect(page.getByRole('heading', { name: 'Global Tech Nexus 2027' })).toBeVisible()
})

test('theme preference persists after navigation and reload', async ({ page }) => {
  await resetClientState(page)
  await page.getByRole('button', { name: /Theme: system/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.reload()
  await expect(page.getByRole('button', { name: /Theme: light/ })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('desktop header keeps navigation groups and hero copy clearly separated', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-chromium', 'Desktop header geometry assertion')
  await page.setViewportSize({ width: 1920, height: 840 })
  await resetClientState(page)

  const header = page.locator('.public-nav')
  const kicker = page.locator('.hero-kicker')
  await expect(header).toBeVisible()
  await expect(kicker).toBeVisible()

  const headerBox = await header.boundingBox()
  const kickerBox = await kicker.boundingBox()
  expect(headerBox).not.toBeNull()
  expect(kickerBox).not.toBeNull()
  expect(kickerBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height + 24)

  const linkBoxes = await Promise.all(
    (await page.locator('.public-nav__links a').all()).map((link) => link.boundingBox()),
  )
  for (let index = 1; index < linkBoxes.length; index += 1) {
    expect(
      linkBoxes[index].x - (linkBoxes[index - 1].x + linkBoxes[index - 1].width),
    ).toBeGreaterThanOrEqual(24)
  }
})

test('mobile navigation exposes the public destinations', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile-only navigation assertion')
  await resetClientState(page)

  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  const navigation = page.getByRole('navigation', { name: 'Primary navigation' })
  await expect(navigation.getByRole('link', { name: 'Expos' })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Exhibitors' })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Log in' })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Create account' })).toBeVisible()
})

test('motion system respects reduced-motion preferences and keeps content available', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await resetClientState(page)

  const section = page.locator('.home-section').first()
  await expect(section).toBeVisible()
  await expect(section).toHaveClass(/is-motion-visible/)
  await expect(page.locator('.scroll-progress')).toBeHidden()
})

test('public navigation gains a readable fixed surface after scrolling', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-chromium', 'Desktop scroll-state assertion')
  await resetClientState(page)
  await expect(page.getByRole('heading', { name: /Where industries connect/ })).toBeVisible()
  await page.mouse.wheel(0, 700)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(28)

  const header = page.locator('.public-nav')
  await expect(header).toHaveClass(/public-nav--scrolled/)
  await expect(header).toHaveCSS('position', 'fixed')
})
