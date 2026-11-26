import { test, expect } from 'deepspace/testing'

test('seed the live demo board', async ({ users }) => {
  test.setTimeout(90_000)
  const [user] = await users(['Nora Nurse'])
  await user.page.setViewportSize({ width: 1440, height: 900 })
  await user.page.goto('/home')
  await expect(user.page.getByTestId('app-navigation')).toBeVisible({ timeout: 25_000 })

  const loadDemo = user.page.getByRole('button', { name: 'Load demo board' })
  await expect(loadDemo).toBeVisible({ timeout: 20_000 })
  await loadDemo.click()

  await expect(user.page.locator('[data-testid^="patient-card-"]').first()).toBeVisible({
    timeout: 30_000,
  })
  await user.page.waitForTimeout(1000)
  await user.page.screenshot({ path: '.deepspace/live-board-seeded.png', fullPage: false })
})
