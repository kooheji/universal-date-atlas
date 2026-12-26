import { test, expect } from '@playwright/test'

for (const [lang, status, name] of [
  ['en', 'unofficial fan project', 'About & Credits'],
  ['ar', 'مشروع غير رسمي من إعداد المعجبين', 'عن الأطلس والشكر والتقدير'],
]) {
  for (const [width, height, theme] of [[320, 640, 'dark'], [1440, 900, 'light']]) {
    test('Fiction publisher notices · ' + lang + ' · ' + width, async ({ page }) => {
      await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1'
        ? route.continue() : route.abort())
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/#date=2000-02-29&time=05%3A07')
      await page.locator('[data-theme-value=' + theme + ']').click()
      await page.locator('#tab-fiction').click()
      for (const value of [lang === 'en' ? 'ar' : 'en', lang]) {
        await page.locator('[data-language-value=' + value + ']').click()
      }
      const section = page.locator('#fiction-section')
      const message = section.locator('#fiction-status')
      await expect(message).toBeVisible()
      await expect(message).toContainText(status)
      const button = section.getByRole('button', { name, exact: true })
      await expect(button).toHaveAttribute('aria-controls', 'atlas-credits')
      await button.scrollIntoViewIfNeeded()
      const url = page.url()
      const top = await page.evaluate(() => scrollY)
      await button.click()
      const dialog = page.getByRole('dialog', { name, exact: true })
      const summary = dialog.locator('#fiction-notices summary')
      await expect(summary).toBeFocused()
      await expect(summary).toBeInViewport()
      await expect(dialog.locator('details[open]')).toHaveCount(1)
      for (const text of ['CD PROJEKT RED', '© SQUARE ENIX', 'EA or its licensors', 'Blizzard Entertainment']) {
        await expect(dialog.locator('#fiction-notices')).toContainText(text)
      }
      await page.keyboard.press('Escape')
      await expect(button).toBeFocused()
      await expect(page).toHaveURL(url)
      expect(Math.abs((await page.evaluate(() => scrollY)) - top)).toBeLessThanOrEqual(1)
      await page.keyboard.press('Enter')
      await expect(summary).toBeFocused()
      await dialog.locator('button').click()
      await expect(button).toBeFocused()
      const footer = page.locator('#credits-open')
      await footer.click()
      await expect(dialog.locator('details[open]')).toHaveCount(0)
      await expect(dialog.locator('button')).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(footer).toBeFocused()
      await expect(page).toHaveURL(url)
    })
  }
}
