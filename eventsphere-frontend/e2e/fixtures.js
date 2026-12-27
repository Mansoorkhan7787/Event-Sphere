import { expect, test as base } from '@playwright/test'

export const test = base.extend({
  clientErrors: [
    async ({ page }, use) => {
      const errors = []
      page.on('console', (message) => {
        const text = message.text()
        const isFirefoxNavigationAbort =
          text.includes('downloadable font: download failed') && text.includes('status=2152398850')
        if (message.type() === 'error' && !isFirefoxNavigationAbort) errors.push(`console: ${text}`)
      })
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

      await use(errors)

      expect(errors, 'The browser should not emit console or page errors').toEqual([])
    },
    { auto: true },
  ],
})

export { expect } from '@playwright/test'

export async function signInAs(page, role) {
  await page.goto('/login')
  const displayRole = role === 'admin' ? 'Organizer' : role
  const roleGroup = page.getByRole('group', { name: 'Development role' })
  await roleGroup.getByText(displayRole, { exact: true }).click()
  await expect(roleGroup.getByRole('radio', { name: displayRole })).toBeChecked()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/${role === 'admin' ? 'admin' : role}/dashboard$`))
  await expect(page.locator('.dashboard-page')).toBeVisible()
}
