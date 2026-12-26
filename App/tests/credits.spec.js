import { test, expect } from '@playwright/test'

for (const [language, name, close, direction] of [
  ['en', 'About & Credits', 'Close', 'ltr'],
  ['ar', 'عن الأطلس والشكر والتقدير', 'إغلاق', 'rtl'],
]) {
  for (const [theme, width, height] of [['dark', 1280, 800], ['light', 320, 640]]) {
    test(`credits · ${language} · ${theme} · ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/#date=2000-02-29&time=05%3A07')
      await page.locator(`[data-language-value="${language}"]`).click()
      await expect(page.locator('html')).toHaveAttribute('dir', direction)
      await page.locator(`[data-theme-value="${theme}"]`).click()
      const url = page.url()
      const opener = page.getByRole('button', { name, exact: true })
      const modal = page.getByRole('dialog', { name, exact: true })
      await expect(page.locator('#credits-disclaimer')).toContainText(language === 'en' ? 'independent' : 'مستقل')
      await opener.focus()
      await page.keyboard.press('Enter')
      const dismiss = modal.getByRole('button', { name: close, exact: true })
      await expect(dismiss).toBeFocused()
      await expect(modal).toContainText('© SQUARE ENIX')
      await expect(modal).toContainText('This website is not endorsed by or affiliated with EA or its licensors.')
      await expect(modal).toContainText('CD PROJEKT RED')
      await expect(modal.locator('a[href$="/issues"]')).toHaveCount(1)
      for (const section of await modal.locator('summary').all()) {
        await section.focus()
        await page.keyboard.press('Space')
        await expect(section.locator('..')).toHaveAttribute('open', '')
      }
      expect(await modal.evaluate(el => [el, el.querySelector('.credits-body')].every(n => n.scrollWidth <= n.clientWidth + 1))).toBe(true)
      for (const link of await modal.locator('a[href^="/"]').all()) {
        const response = await page.request.get(await link.getAttribute('href'))
        expect(response.ok()).toBe(true)
        expect(await response.text()).not.toContain('<!doctype html>')
      }
      await page.keyboard.press('Escape')
      await expect(opener).toBeFocused()
      await opener.click()
      await dismiss.click()
      await expect(modal).toHaveCount(0)
      await expect(opener).toBeFocused()
      await expect(page).toHaveURL(url)
      await expect(page.locator('#hour-input')).toHaveValue('05')
      await expect(page.locator('#minute-input')).toHaveValue('07')
    })
  }
}
