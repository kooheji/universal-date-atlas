import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1'
    ? route.continue() : route.abort())
  await page.emulateMedia({ reducedMotion: 'no-preference' })
})

test('Overview rows stay shared across live canvas, fallback and resize', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1100 })
  await page.goto('/#date=2026-12-02')
  await expect(page.locator('#hero-date')).toHaveText('2 December 2026 AD')
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  if (webgl) await expect(page.locator('#overview canvas')).toHaveCount(2)
  for (const width of [1920, 1140, 980, 761, 760, 601, 1920]) {
    if (width === 760) {
      await page.locator('[data-language-value=ar]').click()
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    }
    await page.setViewportSize({ width, height: 880 })
    for (const paused of [false, true, false]) {
      const button = page.locator('#motion-toggle')
      if (await button.getAttribute('aria-pressed') !== String(!paused)) await button.click()
      if (webgl) await expect(page.locator('#overview canvas')).toHaveCount(paused ? 0 : 2)
      const metrics = await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        return ['.date-profile-main', '.profile-facts', '.month-card'].map(selector => {
          const [left, right] = [...document.querySelectorAll('#overview ' + selector)].map(x => x.getBoundingClientRect())
          return [selector, Math.abs(left.top - right.top)]
        })
      })
      for (const [name, delta] of metrics) expect(delta, name + ' at ' + width).toBeLessThanOrEqual(1)
    }
  }
})

test('Enabling reduced motion settles pending UI effects in the change event', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#date=2000-02-29')
  await expect(page.locator('html')).toHaveAttribute('data-interactive', '')
  await page.keyboard.press('Tab')
  const started = await page.evaluate(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const current = document.activeElement
    const y = scrollY
    const click = s => document.querySelector(s).click()
    const sample = () => ({
      active: document.getAnimations().map(a => a.transitionProperty || 'animation'),
      fading: document.querySelectorAll('[data-fading]').length,
      focused: current === document.activeElement, scroll: scrollY - y,
      theme: document.documentElement.dataset.theme,
      selected: document.querySelector('[data-theme-value].is-active').dataset.themeValue,
      date: location.hash,
    })
    window.reducedSamples = []
    media.addEventListener('change', () => {
      window.reducedSamples.push(sample())
      requestAnimationFrame(() => {
        window.reducedSamples.push(sample())
        requestAnimationFrame(() => window.reducedSamples.push(sample()))
      })
    }, { once: true })
    click('[data-theme-value=light]')
    return document.getAnimations().length
  })
  expect(started).toBeGreaterThan(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => window.reducedSamples.length === 3)
  const samples = await page.evaluate(() => window.reducedSamples)
  for (const state of samples) {
    expect(state).toEqual({
      active: [], fading: 0, focused: true, scroll: 0,
      theme: 'light', selected: 'light', date: '#date=2000-02-29',
    })
  }
  await page.locator('[data-theme-value=dark]').click()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('Motion preference suspends and resumes the same live WebGL scenes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/#date=2000-02-29')
  const stages = page.locator('#overview .sigil-stage')
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  if (!webgl) {
    await expect(page.locator('#overview .sigil-stage--fallback')).toHaveCount(2)
    return
  }
  await expect(stages.locator('canvas')).toHaveCount(2)
  await stages.evaluateAll(list => {
    window.originalScenes = list.map(stage => {
      const canvas = stage.querySelector('canvas')
      return { stage, canvas, gl: canvas.getContext('webgl2') }
    })
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(stages.locator('canvas')).toHaveCount(0)
  await expect(page.locator('#overview .sigil-stage--fallback')).toHaveCount(2)
  expect(await page.evaluate(() => window.originalScenes.every(({ gl }) => !gl.isContextLost()))).toBe(true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(stages.locator('canvas')).toHaveCount(2)
  expect(await page.evaluate(() => window.originalScenes.every(({ stage, canvas, gl }) =>
    stage.querySelector('canvas') === canvas && canvas.getContext('webgl2') === gl && !gl.isContextLost()
  ))).toBe(true)
})
