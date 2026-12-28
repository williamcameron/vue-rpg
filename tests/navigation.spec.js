const { test, expect } = require('@playwright/test')

test('production app loads and navigation works in both directions', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Welcome to Your Vue.js App' })).toBeVisible()
  await page.getByRole('link', { name: 'About' }).click()
  await expect(page.getByRole('heading', { name: 'This is an about page' })).toBeVisible()
  await expect(page).toHaveURL(/#\/about$/)
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Your Vue.js App' })).toBeVisible()
  expect(errors).toEqual([])
})
