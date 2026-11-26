import { test, expect } from 'deepspace/testing'

test('live app accepts a test-account session', async ({ users }) => {
  const [user] = await users(['Nora Nurse'])
  await user.page.goto('/home')
  await expect(user.page.getByTestId('app-navigation')).toBeVisible({ timeout: 25_000 })
  await user.page.screenshot({ path: '.deepspace/live-board.png', fullPage: false })
})
