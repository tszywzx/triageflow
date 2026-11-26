import { test, expect } from '@playwright/test'

test.describe('API tests', () => {
  test('auth proxy forwards to auth worker', async ({ request }) => {
    const res = await request.get('/api/auth/ok')
    expect(res.ok()).toBeTruthy()
  })

  test('gated app entry renders without a session', async ({ page }) => {
    // /home is a dynamic page under src/pages/(app)/; signed-out visitors get
    // the access screen instead of a half-mounted record socket.
    await page.goto('/home')
    await page.waitForSelector('[data-testid="access-screen"]', { timeout: 15000 })
  })
})
