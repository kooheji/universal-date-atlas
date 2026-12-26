import './page-navigation.css'

// Move within the current result without changing the shared date URL or history.
export function setupPageNavigation(app) {
  const top = app.querySelector('#back-to-top')
  const main = app.querySelector('.site')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let destination

  // Keep the floating control out of the shortcut list. The first group
  // lands with 78px of breathing room, so it should already offer a way up.
  const tabs = app.querySelector('.atlas-tabs')
  let boundary = tabs
  function updateVisibility() {
    top.toggleAttribute('data-visible', boundary.getBoundingClientRect().bottom <= 78)
  }
  window.addEventListener('scroll', updateVisibility, { passive: true })
  new ResizeObserver(updateVisibility).observe(main)

  function cancel() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    destination = null
  }

  function finish() {
    const target = destination
    cancel()
    if (target === main) window.scrollTo({ top: 0, behavior: 'instant' })
    else target?.scrollIntoView({ block: 'start', behavior: 'instant' })
    // Keyboard users can move on immediately, before the next scroll event.
    updateVisibility()
  }

  function travel(target) {
    cancel()
    target.focus({ preventScroll: true })
    destination = target
    if (reduced.matches) return finish()

    const start = window.scrollY
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
    const end = target === main ? 0 : start + target.getBoundingClientRect().top - margin
    const limit = document.documentElement.scrollHeight - window.innerHeight
    const delta = Math.max(0, Math.min(limit, end)) - start
    if (Math.abs(delta) < 2) return finish()

    // Cap the duration even for a jump to the last family on a long phone page.
    const duration = Math.min(330, 165 + Math.sqrt(Math.abs(delta)) * 1.8)
    const started = performance.now()
    function step(now) {
      if (!target.isConnected || target.closest('[hidden]')) return cancel()
      const t = Math.max(0, (now - started) / duration)
      if (t >= 1) return finish()
      window.scrollTo({ top: start + delta * t * t * (3 - 2 * t), behavior: 'instant' })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }

  app.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target.closest('.calendar-family-index a[href^="#"]')
    if (!link) return
    const section = document.getElementById(link.hash.slice(1))
    if (!section) return
    event.preventDefault()
    section.tabIndex = -1
    travel(section)
  })
  top.addEventListener('click', () => travel(main))

  // Manual input always takes priority. A new shortcut starts at the visible position.
  for (const type of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'focusin', 'pagehide', 'popstate']) {
    window.addEventListener(type, cancel, { passive: true, capture: true })
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches && destination) finish()
  })

  return panel => {
    cancel()
    boundary = panel.querySelector('.group-directory') || tabs
    updateVisibility()
  }
}
