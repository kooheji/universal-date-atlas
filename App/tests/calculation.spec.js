import { test, expect } from '@playwright/test'

const submit = page => page.locator('#date-form button[type="submit"]').click()
const chooseAH = page => page.locator('.calendar-choice label').filter({has:page.locator('[value=hijri]')}).click()
test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
})

for (const lang of ['en','ar']) {
  test(`${lang} Ramadan and Shawwal share the same grid, picker and link boundaries`,async ({ page }) => {
    const ar = lang === 'ar'
    await page.goto('/#date=0830-11-23&time=05%3A07')
    if (ar) await page.locator('[data-language-value=ar]').click()
    await chooseAH(page)
    await expect(page.locator('#day-input option')).toHaveCount(30)
    await expect(page.locator('#hijri-days-remaining')).toHaveText(ar ? '٠' : '0')
    await expect(page.locator('#hijri-month-grid .month-day--selected')).toHaveText(ar ? '٣٠' : '30')
    await page.locator('#month-input').selectOption('10')
    await page.locator('#day-input').selectOption('1')
    await submit(page)
    await expect(page).toHaveURL(/date=0830-11-24&time=05%3A07/)
    await page.reload()
    const label = ar ? /١ شوّال ٢١٥ هـ/ : /1 Shawwal 215 AH/
    await expect(page.locator('#hero-bahrain-hijri')).toHaveText(label)
    await expect(page.locator('#hijri-month-subtitle')).toContainText(ar ? 'الإعلان الرسمي' : 'official')
    await expect(page.locator('#hijri-month-grid .month-day--selected')).toHaveText(ar ? '١' : '1')
    await expect(page.locator('#hijri-days-remaining')).toHaveText(ar ? '٢٩' : '29')
    await chooseAH(page)
    await expect(page.locator('#day-input')).toHaveValue('1')
    await expect(page.locator('#month-input')).toHaveValue('10')
    await expect(page.locator('#year-input')).toHaveValue('215')
    await page.locator('#tab-calendars').click()
    await expect(page.locator('#calendar-section')).toContainText(label)
    await page.goBack()
    await expect(page.locator('#hero-bahrain-hijri')).toContainText(ar ? '٣٠ رمضان' : '30 Ramadan')
    await page.goForward()
    await expect(page.locator('#hero-bahrain-hijri')).toHaveText(label)
    await page.goto('/#date=0622-07-17')
    await expect(page.locator('#hero-bahrain-hijri')).toContainText(ar ? 'قبل الهجرة' : '1 BH')
  })
}

test('Invalid links, times and lost days do not silently submit an adjusted date',async ({page}) => {
  await page.goto('/#date=1900-02-29')
  await expect(page.locator('#form-error')).toContainText('Invalid date')
  await page.goto('/#date=2000-02-29&time=24%3A00')
  await expect(page.locator('#form-error')).toContainText('Invalid UTC time')
  await expect(page.locator('#hero-date')).toHaveText('29 February 2000 AD')
  await page.locator('#year-input').fill('1900')
  await submit(page)
  await expect(page.locator('#form-error')).toContainText('Choose a valid day')
  await expect(page.locator('#hero-date')).toHaveText('29 February 2000 AD')
  await page.locator('#day-input').selectOption('28')
  await submit(page)
  await expect(page.locator('#hero-date')).toHaveText('28 February 1900 AD')
  await page.goto('/#date=0830-11-23')
  await chooseAH(page)
  await page.locator('#month-input').selectOption('8')
  await submit(page)
  await expect(page.locator('#form-error')).toContainText('Choose a valid day')
  await expect(page.locator('#hero-date')).toHaveText('23 November 830 AD')
})

test('Midnight counts and the selected Sky instant have separate labels', async ({page}) => {
  await page.goto('/#date=2000-02-29&time=05%3A07')
  for (const [id,val] of [['hero-weekday','Tuesday'],['gregorian-day-of-year','60'],['gregorian-leap-year','Yes']]) {
    await expect(page.locator('#'+id)).toHaveText(val)
  }
  await page.locator('#tab-chronology').click()
  await expect(page.locator('#chronology-section')).toContainText('00:00 UTC')
  await expect(page.locator('#chronology-section')).toContainText('951,782,400 seconds')
  await page.locator('#tab-sky').click()
  await expect(page.locator('#astronomy-section')).toContainText('2,451,603.71319')
  await page.goto('/#date=2024-04-08&time=18%3A21')
  await expect(page.locator('#astronomy-section')).toContainText('B1875')
  await expect(page.locator('#astronomy-section')).toContainText('Moon–Sun Longitude Difference')
  await expect(page.locator('#astronomy-section')).not.toContainText('360.00°')
})

test('Polar night is distinguished from missing observer input', async ({page}) => {
  await page.goto('/#date=2024-12-01&time=12%3A00')
  await page.locator('#location-input').fill('90,180')
  await submit(page)
  await page.locator('#tab-traditions').click()
  await expect(page.locator('#culture-section')).toContainText('No local solar interval')
  await page.locator('[data-language-value=ar]').click()
  await expect(page.locator('#culture-section')).toContainText('تعذر تحديد فترة شمسية')
})

for (const zone of ['UTC','Asia/Bahrain','Asia/Dhaka','America/New_York','Pacific/Kiritimati']) {
  test(`civil dates in ${zone}`,async ({browser,baseURL}) => {
    const context = await browser.newContext({baseURL,timezoneId:zone})
    try {
      await context.route('**/*',route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
      const page = await context.newPage()
      await page.goto('/#date=2024-03-11')
      await expect(page.locator('#hero-bahrain-hijri')).toHaveText('1 Ramadan 1445 AH')
      await page.locator('#tab-calendars').click()
      const panel = page.locator('#calendar-section')
      await expect(panel).toContainText('Soma Paing · Wuku Langkir')
      await expect(panel).toContainText('27 Falgun 1430 BS')
      await page.goto('/#date=0100-01-01')
      await expect(panel).not.toContainText('-693697')
      await expect(panel).toContainText('Sukra Umanis · Wuku Menail')
    } finally { await context.close() }
  })
}
