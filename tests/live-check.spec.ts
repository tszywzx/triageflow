import { test, expect } from 'deepspace/testing'

test('a nurse can still register after client writes were closed', async ({ users }) => {
  const [user] = await users(['Nora Nurse'])
  await user.page.goto('/home')
  await expect(user.page.getByTestId('app-navigation')).toBeVisible({ timeout: 25_000 })
  await user.page.getByRole('button', { name: 'New patient' }).first().click()
  const intake = user.page.getByRole('dialog', { name: 'Register a patient' })
  await expect(intake).toBeVisible()
  await intake.locator('#patient-name').fill('Schema Check')
  await intake.locator('#patient-age').fill('30')
  await intake.locator('#patient-complaint').fill('Action write check; delete me.')
  await intake.getByRole('button', { name: 'Register patient' }).click()
  await expect(user.page.getByRole('dialog', { name: 'Schema Check' })).toBeVisible({
    timeout: 15_000,
  })
})
