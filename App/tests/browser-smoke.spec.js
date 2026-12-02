import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const viewports = [
  ['phone-320', 320, 700],
  ['phone-375', 375, 812],
  ['phone-390', 390, 844],
  ['phone-landscape', 844, 390],
  ['zoom-200-equivalent', 640, 720],
  ['zoom-400-equivalent', 320, 700],
  ['tablet-768', 768, 1024],
  ['short-desktop', 1024, 600],
  ['desktop-1024', 1024, 768],
  ['desktop-1440', 1440, 900],
]

for (const [name, width, height] of viewports) {
  test(`${name} reflows without page-level clipping`, async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.locator('#hero-date').waitFor({ state: 'visible' })

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
    await expectDateFormToFit(page)
    if (width <= 600) {
      const tabsFit = await page.locator('.atlas-tabs').evaluate((tabs) => tabs.scrollWidth <= tabs.clientWidth + 1)
      expect(tabsFit, 'all six tabs should be visible without horizontal scrolling on a phone').toBe(true)
    }
    for (const selector of ['#hero-date', '#hero-bahrain-hijri']) {
      const fits = await page.locator(selector).evaluate((element) => element.scrollWidth <= element.clientWidth + 1)
      expect(fits, `${selector} should not be clipped`).toBe(true)
    }

    for (const tab of ['calendars', 'chronology', 'sky', 'traditions', 'fiction', 'overview']) {
      await page.locator(`#tab-${tab}`).click()
      const panelId = await page.locator(`#tab-${tab}`).getAttribute('aria-controls')
      await expect(page.locator(`#${panelId}`)).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
    }
    expect(errors).toEqual([])
  })
}

async function expectDateFormToFit(page) {
  const clipping = await page.locator('.date-controls').evaluate((controls) => {
    const row = controls.getBoundingClientRect()
    return [...controls.querySelectorAll('fieldset, button, select, input:not([type="radio"])')].filter((control) => {
      const { left, right, width } = control.getBoundingClientRect()
      return width === 0 || left < row.left - 1 || right > row.right + 1
    }).map((control) => control.id || control.textContent.trim())
  })
  expect(clipping, 'all date controls must fit inside the form, even when the page itself cannot overflow').toEqual([])
}

test('wide overview does not change width or crop calendars as the window gets shorter', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1100 })
  await page.goto('/#date=2026-12-02')
  await expect(page.locator('#hero-date')).toHaveText('2 December 2026 AD')

  const widths = []
  for (const height of [1100, 880, 715]) {
    await page.setViewportSize({ width: 1920, height })
    await expectDateFormToFit(page)
    const layout = await page.evaluate(() => {
      const site = document.querySelector('.site').getBoundingClientRect()
      const calendars = [...document.querySelectorAll('#overview .month-card')].map((card) => card.getBoundingClientRect())
      const footer = document.querySelector('.atlas-footer').getBoundingClientRect()
      return {
        width: site.width,
        lastCalendarGap: site.bottom - Math.max(...calendars.map(({ bottom }) => bottom)),
        calendarTopDifference: Math.abs(calendars[0].top - calendars[1].top),
        footerGap: footer.top - site.bottom,
      }
    })
    widths.push(layout.width)
    expect(layout.lastCalendarGap).toBeGreaterThanOrEqual(8)
    expect(layout.lastCalendarGap).toBeLessThanOrEqual(36)
    expect(layout.calendarTopDifference).toBeLessThanOrEqual(1)
    expect(layout.footerGap).toBeGreaterThanOrEqual(0)
  }
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1)
  await page.locator('#date-form button[type="submit"]').click()
  await page.locator('#gregorian-month-grid .month-day').last().scrollIntoViewIfNeeded()
  await expect(page.locator('#gregorian-month-grid .month-day').last()).toBeInViewport()
})

test('Arabic date controls and calendar headings fit at desktop, tablet and phone widths', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 715 })
  await page.goto('/#date=9999-09-30')
  await page.locator('[data-language-value="ar"]').click()
  await page.locator('[data-theme-value="light"]').click()
  await expect(page.locator('#location-input')).toHaveAttribute('placeholder', '\u206626.22, 50.58\u2069')
  await expect(page.locator('#location-help')).toContainText('26.22, 50.58')
  for (const width of [1440, 980, 820, 601, 320]) {
    await page.setViewportSize({ width, height: 715 })
    await expectDateFormToFit(page)
    await expect(page.locator('.date-field--location')).toBeVisible()
    const headingsFit = await page.locator('.date-profile-copy h2').evaluateAll((headings) => headings.every((heading) =>
      heading.scrollWidth <= heading.clientWidth + 1 && Number.parseFloat(getComputedStyle(heading).fontSize) >= 24))
    expect(headingsFit, `Arabic date headings should wrap at ${width}px without shrinking or clipping`).toBe(true)
  }
  await page.locator('#date-form button[type="submit"]').click()
  await expect(page.locator('#hero-date')).toContainText('٩٩٩٩')
})

test('historical input, coordinate validation and RTL tabs work from the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  await page.locator('#year-input').fill('1')
  await page.locator('#month-input').selectOption('1')
  await page.locator('#day-input').selectOption('1')
  await page.locator('#date-form button[type="submit"]').click()
  await expect(page.locator('#hero-date')).toContainText('1')
  await expect(page.locator('#hero-weekday')).toHaveText('Monday')

  await page.locator('#location-input').fill('Manama')
  await page.locator('#date-form button[type="submit"]').click()
  await expect(page.locator('#location-input')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#location-error')).toContainText('latitude, longitude')

  await page.locator('[data-language-value="ar"]').click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.locator('#tab-overview').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#tab-calendars')).toHaveAttribute('aria-selected', 'true')
})

test('date links restore time and history without including observer coordinates', async ({ page }) => {
  await page.goto('/#date=2000-02-29&time=05%3A07')
  await expect(page.locator('#hero-date')).toHaveText('29 February 2000 AD')
  await page.locator('#tab-sky').click()
  const astronomy = page.locator('#astronomy-note')
  await expect(astronomy).toContainText('05:07 UTC')

  await page.locator('#location-input').fill('٢٦٫٢٢، ٥٠٫٥٨')
  await page.locator('#hour-input').fill('18')
  await page.locator('[data-theme-value="light"]').click()
  await expect(page.locator('#atlas-theme-color')).toHaveAttribute('content', '#f7f4ed')
  await page.locator('[data-language-value="ar"]').click()
  await expect(astronomy).toContainText('٠٥:٠٧')
  await page.locator('[data-language-value="en"]').click()
  await expect(page).toHaveTitle(/Calendar & Date Converter/)
  await expect(astronomy).not.toContainText('Observer coordinates')

  await page.locator('#date-form button[type="submit"]').click()
  await expect(astronomy).toContainText('18:07 UTC')
  await expect(astronomy).toContainText('Observer coordinates: 26.2200°, 50.5800°')
  const shared = new URL(page.url())
  expect(shared.search).toBe('')
  expect([...new URLSearchParams(shared.hash.slice(1))]).toEqual([['date', '2000-02-29'], ['time', '18:07']])

  await page.locator('#tab-calendars').click()
  const groupLink = page.locator('#calendar-grid .calendar-family-index a').first()
  const group = page.locator(await groupLink.getAttribute('href'))
  await groupLink.focus()
  await page.keyboard.press('Enter')
  await expect(group).toBeFocused()
  await expect(page).toHaveURL(shared.href)
  await page.locator('#tab-sky').click()

  await page.goBack()
  await expect(astronomy).toContainText('05:07 UTC')
  await expect(page.locator('#location-input')).toHaveValue('')
  await page.goForward()
  await expect(astronomy).toContainText('18:07 UTC')
  await expect(page.locator('#location-input')).toHaveValue('')
})

test('CE and AH date pickers respect their own year boundaries', async ({ page }) => {
  await page.goto('/#date=0001-01-01')
  const hijri = page.locator('input[name="date-system"][value="hijri"]')
  const gregorian = page.locator('input[name="date-system"][value="gregorian"]')
  await expect(page.locator('#hijri-month-grid .month-day--selected')).toBeVisible()
  await page.locator('.calendar-choice').getByText('AH', { exact: true }).click()
  await expect(gregorian).toBeChecked()
  await expect(page.locator('#form-error')).toContainText('outside the 1–9999 AH input range')

  await page.goto('/#date=2026-12-02')
  await page.locator('.calendar-choice').getByText('AH', { exact: true }).click()
  await expect(hijri).toBeChecked()
  await page.locator('#year-input').fill('9999')
  await page.locator('#month-input').selectOption('1')
  await page.locator('#day-input').selectOption('1')
  await page.locator('#date-form button[type="submit"]').click()
  await expect(page.locator('#hero-date')).toHaveText('3 November 10322 AD')
  await expect(page.locator('#hero-bahrain-hijri')).toHaveText('1 Muharram 9999 AH')
  await expect(page.locator('#hijri-month-grid .month-day--selected')).toHaveText('1')
  await expect(page).toHaveURL(/#date=%2B010322-11-03/)
  await page.reload()
  await expect(hijri).toBeChecked()
  await page.locator('.calendar-choice').getByText('CE', { exact: true }).click()
  await expect(hijri).toBeChecked()
  await expect(page.locator('#form-error')).toContainText('outside the 1–9999 CE input range')
})

test('the production page includes metadata and author credit without JavaScript', async ({ browser, request, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await page.goto('/#date=2026-12-02')
  await expect(page.getByRole('heading', { name: 'Universal Chronology Atlas', level: 1 })).toBeVisible()
  await expect(page).toHaveTitle('Universal Chronology Atlas — Calendar & Date Converter')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://uca.kooheji.dev/')
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
  expect(schema['@type']).toBe('WebApplication')
  expect(schema.author.name).toBe('Ahmed Alkooheji')
  expect(schema.inLanguage).toEqual(['en', 'ar'])
  const image = await request.get(new URL(schema.image).pathname)
  expect(image.ok()).toBe(true)
  expect(image.headers()['content-type']).toContain('image/png')
  const png = await image.body()
  expect(png.readUInt32BE(16)).toBe(1200)
  expect(png.readUInt32BE(20)).toBe(630)
  const manifestResponse = await request.get('/site.webmanifest')
  expect(manifestResponse.ok()).toBe(true)
  expect((await manifestResponse.json()).description).toBe(schema.description)
  await page.close()
})

for (const [theme, language] of [['dark', 'en'], ['light', 'en'], ['dark', 'ar']]) {
  test(`axe WCAG audit: ${theme} ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    if (theme === 'light') await page.locator('[data-theme-value="light"]').click()
    if (language === 'ar') await page.locator('[data-language-value="ar"]').click()

    for (const tab of ['overview', 'calendars', 'chronology', 'sky', 'traditions', 'fiction']) {
      await page.locator(`#tab-${tab}`).click()
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(results.violations, `${tab}: ${results.violations.map(({ id }) => id).join(', ')}`).toEqual([])
    }
  })
}
