import { expect, test } from '@playwright/test'

const date = '#date=2000-02-29&time=05%3A07'

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1'
    ? route.continue() : route.abort())
})

for (const lang of ['en', 'ar']) {
  test('Group links and Back to top preserve the shared date and focus · ' + lang, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/' + date)
    if (lang === 'ar') await page.locator('[data-language-value="ar"]').click()
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    const prior = await page.evaluate(() => [location.href, history.length])
    const up = page.locator('#back-to-top')
    await expect(up).toBeHidden()
    for (const tab of ['calendars', 'chronology', 'traditions', 'fiction']) {
      await page.locator('#tab-' + tab).click()
      const directory = page.locator('.atlas-panel:visible .group-directory')
      await directory.locator('summary').click()
      const links = directory.locator('nav a')
      if (tab === 'fiction') {
        await expect(links).toHaveCount(14)
        await expect(directory.locator('a .fiction-symbol-svg')).toHaveCount(14)
        const orbit = await links.first().locator('.fiction-symbol-svg').evaluate(n => n.style.getPropertyValue('--fiction-symbol'))
        expect(orbit).toContain('UCA-01-Orbit')
        expect(await page.locator('#fiction-family-star-trek .fiction-symbol-svg').first().evaluate(n => n.style.getPropertyValue('--fiction-symbol'))).toBe(orbit)
      }
      const link = links.last()
      const target = page.locator(await link.getAttribute('href'))
      await link.press('Enter')
      await expect(target).toBeFocused()
      await expect(target).toBeInViewport()
      await expect(up).toBeVisible()
      await expect(up).toHaveAccessibleName(lang === 'ar' ? 'العودة إلى أعلى الصفحة' : 'Back to top')
      await up.click()
      await expect(page.locator('main')).toBeFocused()
      await expect(page.locator('#tab-' + tab)).toHaveAttribute('aria-selected', 'true')
      await expect(up).toBeHidden()
      expect(await page.evaluate(() => [scrollY, location.href, history.length])).toEqual([0, ...prior])
    }
  })
}

test('A newer group and reduced motion take precedence over a pending scroll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/' + date)
  await page.locator('#tab-fiction').click()
  const links = page.locator('.fiction-family-index a')
  await expect(links).toHaveCount(14)
  const sample = await links.evaluateAll(nodes => {
    nodes.at(-1).click()
    nodes[1].click()
    return { id: document.activeElement.id, target: nodes[1].hash.slice(1) }
  })
  expect(sample.id).toBe(sample.target)
  const target = page.locator('#' + sample.target)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(target).toBeFocused()
  await expect.poll(() => target.evaluate(n => Math.abs(n.getBoundingClientRect().top - parseFloat(getComputedStyle(n).scrollMarginTop)))).toBeLessThan(2)
  expect(await page.evaluate(() => location.hash)).toBe(date)
})
