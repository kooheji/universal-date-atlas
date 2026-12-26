import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const sections = ['overview', 'calendars', 'chronology', 'sky', 'traditions', 'fiction']
const select = (page, id) => page.locator('#tab-' + id).click()
const submit = page => page.locator('#date-form button[type=submit]').click()
async function language(page, lang) {
  await page.locator('[data-language-value=' + lang + ']').click()
  await expect(page.locator('html')).toHaveAttribute('lang', lang)
}

test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1'
    ? route.continue() : route.abort())
})

// Includes the four phone combinations and the previously untested Arabic light desktop.
for (const width of [320, 1440]) {
  for (const lang of ['en', 'ar']) {
    for (const theme of ['dark', 'light']) {
      test(`all six sections meet automated WCAG checks at ${width} · ${lang} · ${theme}`, async ({ page }) => {
        test.setTimeout(90000)
        await page.setViewportSize({ width, height: width === 320 ? 740 : 900 })
        await page.goto('/#date=2000-02-29&time=05%3A07')
        await language(page, lang)
        await page.locator('[data-theme-value=' + theme + ']').click()
        for (const section of sections) {
          await select(page, section)
          const panel = page.locator('.atlas-panel:visible')
          await panel.locator('details').evaluateAll(nodes => nodes.forEach(d => { d.open = true }))
          // Gradient-backed text can be returned as incomplete by axe.
          // Include the worst possible animation frame under the Sky caption surface.
          const contrasts = await page.locator('.footer-group a, .atlas-panel:visible .fiction-provenance small, .atlas-panel:visible .sky-group--wide > header p').evaluateAll(nodes => {
            const luminance = channels => channels.map(n => n / 255).map(n =>
              n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4
            ).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0)
            const light = document.documentElement.dataset.theme === 'light'
            return nodes.map(node => {
              const text = luminance(getComputedStyle(node).color.match(/\d+/g).slice(0, 3).map(Number))
              let surface = light ? [215, 209, 198] : [22, 25, 31]
              if (node.matches('.sky-group--wide > header p')) {
                const paint = document.createElement('canvas').getContext('2d')
                paint.fillStyle = light ? '#000' : '#fff'
                paint.fillRect(0, 0, 1, 1)
                paint.fillStyle = getComputedStyle(node.parentElement).backgroundColor
                paint.fillRect(0, 0, 1, 1)
                surface = Array.from(paint.getImageData(0, 0, 1, 1).data.slice(0, 3))
              }
              const bg = luminance(surface)
              return (Math.max(text, bg) + .05) / (Math.min(text, bg) + .05)
            })
          })
          expect(Math.min(...contrasts)).toBeGreaterThanOrEqual(4.5)
          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze()
          expect.soft(results.violations.map(({ id, nodes }) => [id, nodes.map(n => n.target)]), section).toEqual([])
        }
      })
    }
  }
}

for (const lang of ['en', 'ar']) {
  test(`${lang} measurements, controls, headings and results stay inside their own boxes`, async ({ page }) => {
    test.setTimeout(60000)
    await page.goto('/#date=%2B010323-10-23&time=05%3A07')
    await language(page, lang)
    for (const name of sections) {
      await select(page, name)
      if (name === 'sky') await expect(page.locator('[data-sky-group="planets"] .sky-metric')).toHaveCount(7)
      for (const width of [320, 360, 375, 390, 430, 568, 601, 640, 761, 768, 980, 1024, 1050, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: width === 320 ? 200 : 390 })
        // Wait for layout at the new breakpoint. The resize notification can
        // precede the container-query and scrollbar-gutter layout pass.
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
        const bad = await page.evaluate(() => {
          const selectors = ['.sky-metrics', '.sky-metric', '.sky-metric *', '.calendar-card-content *',
            '.month-row > div', 'h2', 'h3', 'h4', '.atlas-tab', '.date-controls label', '.section-heading']
          return [...document.querySelectorAll(selectors.join(','))].flatMap(element => {
            if (!element.clientWidth || element.closest('[aria-hidden="true"]')) return []
            const rect = element.getBoundingClientRect()
            const clipped = element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 2
            return clipped || rect.left < -1 || rect.right > innerWidth + 1 || getComputedStyle(element).webkitLineClamp !== 'none'
              ? [element.textContent.trim().slice(0, 60)] : []
          })
        })
        expect(bad, name + ' at ' + width).toEqual([])
      }
    }
  })
}

test('Arabic switch preserves input, view, observer and calculation, with localized values and units', async ({ page }) => {
  await page.goto('/#date=2000-02-29&time=05%3A07')
  await page.locator('#location-input').fill('26.22, 50.58')
  await submit(page)
  await select(page, 'sky')
  const sky = page.locator('#astronomy-section')
  const text = await sky.innerText()
  const url = page.url()
  await language(page, 'ar')
  await expect(sky).toBeVisible()
  await expect(sky).toContainText('٢٬٤٥١٬٦٠٣٫٧١٣١٩')
  await expect(sky).toContainText('٢٦٫٢٢٠٠')
  await expect(sky).toContainText('وحدة فلكية')
  await expect(page.locator('#results-status')).toContainText('حُدّثت')
  await expect(page.locator('#year-input')).toHaveValue('2000')
  await expect(page.locator('#hour-input')).toHaveValue('05')
  await expect(page.locator('#minute-input')).toHaveValue('07')
  await expect(page.locator('#location-input')).toHaveValue('26.22, 50.58')
  await expect(page).toHaveURL(url)
  await language(page, 'en')
  await expect(sky).toHaveText(text, { useInnerText: true })
  await language(page, 'ar')
  await select(page, 'fiction')
  await expect(page.locator('#fiction-section')).toContainText('يوم كبيس')
  await expect(page.locator('#fiction-section')).not.toContainText(/FICTIONAL|Intercalary|Standard Day|Umbral Moon/)
  await select(page, 'calendars')
  await expect(page.locator('#calendar-section')).not.toContainText(/ERA[01]|Amshir/)
  await expect(page.locator('.calendar-choice legend')).toHaveText('نوع التاريخ')
  await select(page, 'overview')
  await expect(page.locator('#gregorian-month-grid [role=columnheader]').first()).toHaveAccessibleName('الأحد')
  await expect(page.locator('#gregorian-month-grid [aria-current=date]')).toHaveText('٢٩')
})

test('Bengali lower bound and Arabic recovery stay readable across history', async ({ page }) => {
  await page.goto('/#date=1995-04-13')
  await select(page, 'calendars')
  const card = page.locator('.calendar-card').filter({ has: page.locator('[data-system=bengali]') })
  await expect(card).toContainText('from 14 April 1995')
  await language(page, 'ar')
  await expect(card).toContainText('١٤ أبريل ١٩٩٥')
  await page.locator('#day-input').selectOption('14')
  await submit(page)
  await expect(card).toContainText('١ بويشاخ ١٤٠٢')
  await page.goBack()
  await expect(card).toContainText('خارج نطاق')
  await page.locator('#hour-input').fill('24')
  await submit(page)
  await expect(page.locator('#hour-input')).toBeFocused()
  await expect(page.locator('#form-error')).toContainText('٢٣')
  await language(page, 'en')
  await expect(page.locator('#form-error')).toContainText('23')
  await page.locator('#hour-input').fill('0')
  await submit(page)
  await expect(page.locator('#form-error')).toBeHidden()
  await expect(page).toHaveURL(/time=00%3A00/)
})

// Measure native link traversal in this context before entering the Atlas.
// Some browsers reserve ordinary Tab for form controls. The probe must
// traverse the plain link in both directions and activate it with Enter.
async function nativeLinkKey(page, lang) {
  await page.setContent('<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') +
    '"><body><input id="before"><a href="#target" id="plain">Link</a><input id="after"><h2 id="target">Target</h2></body></html>')
  await page.keyboard.press('Tab')
  await expect(page.locator('#before')).toBeFocused()
  await page.keyboard.press('Tab')
  const includesLinks = await page.locator('#plain').evaluate(el => el === document.activeElement)
  if (!includesLinks) await expect(page.locator('#after')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator('#before')).toBeFocused()
  const key = includesLinks ? 'Tab' : 'Alt+Tab'
  await page.keyboard.press(key)
  await expect(page.locator('#plain')).toBeFocused()
  await page.keyboard.press('Shift+' + key)
  await expect(page.locator('#before')).toBeFocused()
  await page.keyboard.press(key)
  await expect(page.locator('#plain')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#target$/)
  return key
}

async function visibleFocus(locator) {
  await expect(locator).toBeFocused()
  await expect(locator).toBeInViewport()
  await expect(locator).toHaveCSS('outline-style', 'solid')
  await expect(locator).toHaveCSS('outline-width', '3px')
  expect(await locator.evaluate(el => el.matches(':focus-visible'))).toBe(true)
}

for (const lang of ['en', 'ar']) {
  test('Keyboard and focus through the ' + (lang === 'ar' ? 'RTL' : 'LTR') + ' tab list and group index', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const key = await nativeLinkKey(page, lang)
    await page.goto('/#date=2024-03-11')
    await language(page, lang)
    const overview = page.locator('#tab-overview')
    for (let n = 0; n < 28 && !await overview.evaluate(el => el === document.activeElement); n++) {
      await page.keyboard.press(key)
    }
    await visibleFocus(overview)
    const forward = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight'
    const back = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'
    for (const [arrow, id] of [[back, 'fiction'], ['Home', 'overview'], ['End', 'fiction'], [forward, 'overview'], [forward, 'calendars']]) {
      await page.keyboard.press(arrow)
      await visibleFocus(page.locator('#tab-' + id))
    }
    await page.keyboard.press('Tab')
    await visibleFocus(page.locator('#calendar-section'))
    await page.keyboard.press('Tab')
    const summary = page.locator('#calendar-section summary')
    await visibleFocus(summary)
    await page.keyboard.press('Enter')
    const link = page.locator('#calendar-section nav a').first()
    await expect(link).toBeVisible()
    // Check plain Tab even on systems where it skips native links.
    await page.keyboard.press('Tab')
    if (key === 'Tab') await visibleFocus(link)
    else await expect(link).not.toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await visibleFocus(summary)
    await page.keyboard.press(key)
    await visibleFocus(link)
    await expect(link).toHaveAccessibleName(lang === 'ar' ? /الميلادي/ : /Gregorian/)
    await page.keyboard.press('Shift+' + key)
    await visibleFocus(summary)
    await page.keyboard.press(key)
    await visibleFocus(link)
    const destination = page.locator(await link.getAttribute('href'))
    await page.keyboard.press('Enter')
    await visibleFocus(destination)
    await expect(page).toHaveURL(/#date=2024-03-11$/)
  })
}

test('Denied storage, unavailable WebGL and geolocation denial keep the form usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError') } })
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (_, reject) => reject({ code: 1 }) } })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#date=2000-02-29')
  await expect(page.locator('#overview .sigil-stage--fallback')).toHaveCount(2)
  await language(page, 'ar')
  await page.locator('[data-theme-value=light]').click()
  await page.locator('#use-location').click()
  await expect(page.locator('#location-status')).toContainText('رُفض')
  await expect(page.locator('#use-location')).toBeEnabled()
  await select(page, 'sky')
  await expect(page.locator('#astronomy-grid .sigil-stage--fallback')).toHaveCount(4)
  await expect(page.locator('.sky-metric')).toHaveCount(33)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('#hero-weekday')).toHaveText('Tuesday')
})

test('Motion preference and artwork pause release canvases without disturbing the date', async ({ page }) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/#date=2000-02-29')
  await expect(page.locator('#overview .sigil-stage--fallback')).toHaveCount(2)
  await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed', 'false')
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(e => e.name.includes('rotating-sigil')))).toBe(false)
  const available = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))
  if (available) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const canvases = page.locator('#overview canvas')
    await expect(canvases).toHaveCount(2)
    await canvases.first().evaluate(c => c.dispatchEvent(new Event('webglcontextlost', { cancelable: true })))
    await expect(page.locator('#overview .sigil-stage--fallback')).toHaveCount(1)
    await page.locator('#motion-toggle').click()
    await expect(canvases).toHaveCount(0)
    await page.locator('#motion-toggle').click()
    await expect(canvases).toHaveCount(2)
    await select(page, 'sky')
    await expect(canvases).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('canvas')).toHaveCount(0)
  }
  await expect(page.locator('#hero-date')).toHaveText('29 February 2000 AD')
  expect(errors).toEqual([])
})

test('Late location replies do not repopulate the observer after navigating back', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: success => { window.resolveLocation = success } },
    })
  })
  await page.goto('/#date=2000-02-29')
  await page.locator('#hour-input').fill('0')
  await submit(page)
  await page.locator('#use-location').click()
  await page.goBack()
  await page.evaluate(() => window.resolveLocation({ coords: { latitude: 26.22, longitude: 50.58 } }))
  await expect(page.locator('#location-input')).toHaveValue('')
  await expect(page.locator('#use-location')).toBeEnabled()
  await expect(page).toHaveURL(/#date=2000-02-29$/)
  await language(page, 'ar')
  await page.locator('[data-theme-value=light]').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('#hero-weekday')).toHaveText('الثلاثاء')
})

test('An unavailable Arabic bundle leaves the selected date and English interface usable', async ({ page }) => {
  await page.route('**/assets/i18n-*.js', route => route.abort())
  await page.goto('/#date=2000-02-29')
  await page.locator('[data-language-value=ar]').click()
  await expect(page.locator('#form-error')).toContainText('Arabic could not load')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.locator('#hero-date')).toHaveText('29 February 2000 AD')
})
