import { test, expect } from '@playwright/test'

for (const language of ['en', 'ar']) {
  test('numbered calendar drawings take precedence · ' + language, async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-language-value="' + language + '"]').click()
    await expect(page.locator('html')).toHaveAttribute('lang', language)
    await page.locator('#tab-calendars').click()
    for (const [id, number] of [['roman-republican', '39'], ['hebrew', '10']]) {
      const card = page.locator('article.calendar-result-card').filter({
        has: page.locator('[data-system="' + id + '"]'),
      })
      const icon = card.locator('.calendar-symbol-svg')
      await expect(icon).toBeVisible()
      await expect(icon).toHaveCSS('mask-image', new RegExp('calendars-' + number + '-[^/]+\\.svg'))
      await expect(card.locator('.roman-eagle-symbol, .menorah-symbol')).toHaveCount(0)
    }
  })
}
