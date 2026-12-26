import './interactions.css'

const regions = [
  '.site', '.atlas-header', '.atlas-tabs', '.atlas-footer',
  '.section-heading', '.calendar-family-heading', '.group-directory', '.calendar-family-note',
  '.date-profile', '.result-card', '.sky-group',
].join(', ')

export function setupInteractions() {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const fades = new Map()
  let slideAnimation
  let distance = 0

  // Read layout boxes, unaffected by a pressed button's scale. The underline
  // follows the actual tab row, even after wrapping, zoom or a direction change.
  const groups = Object.entries({
    theme: ['[data-theme-value].is-active', '.compact-switch'],
    language: ['[data-language-value].is-active', '.compact-switch'],
    system: ['.calendar-choice input:checked', '.calendar-choice'],
    tabs: ['.atlas-tab[aria-selected="true"]', '.atlas-tabs'],
  }).map(([name, [selector, parent]]) => ({
    name, selector, group: document.querySelector(selector).closest(parent),
  }))

  function sync(changed) {
    for (const { name, selector, group } of groups) {
      if (changed && changed !== 'language' && changed !== name) continue
      const selection = group.querySelector(selector)
      const item = name === 'system' ? selection.parentElement : selection
      const tab = name === 'tabs'
      const inset = tab ? parseFloat(getComputedStyle(item, '::after').left) : 0
      const height = tab ? 2 : item.offsetHeight
      const x = item.offsetLeft + inset
      const y = item.offsetTop + item.offsetHeight - height
      const width = item.offsetWidth - 2 * inset
      const position = 'translate(' + x + 'px,' + y + 'px)'
      const style = group.style
      if (!tab) style.setProperty('--second', item === group.lastElementChild ? '100%' : '0%')
      if (style.getPropertyValue('--position') === position && style.getPropertyValue('--width') === width + 'px'
          && style.getPropertyValue('--height') === height + 'px') continue

      group.dataset.indicator = changed === name ? 'moving' : 'aligned'
      style.setProperty('--position', position)
      style.setProperty('--width', width + 'px')
      style.setProperty('--height', height + 'px')
    }
  }

  // Read all running values before writing. Only the visual layer is delayed.
  // Active reversals start at the displayed shade, without a second stagger.
  function fadeTheme(theme) {
    if (reduced.matches || !CSS.registerProperty || !Element.prototype.animate) return
    const to = theme === 'light' ? 100 : 0
    const visible = []
    for (const node of document.querySelectorAll(regions)) {
      const rect = node.getBoundingClientRect()
      if (rect.bottom <= 0 || rect.top >= innerHeight || !rect.width) continue
      const from = fades.has(node)
        ? parseFloat(getComputedStyle(node).getPropertyValue('--daylight'))
        : 100 - to
      visible.push({ node, from })
    }
    const reversing = fades.size > 0
    stopFades()
    for (const { node, from } of visible) {
      if (from === to) continue
      if (!node.classList.contains('site')) node.dataset.fading = ''
      const animation = node.animate({ '--daylight': [String(from), String(to)] }, {
        fill: 'both', easing: 'cubic-bezier(.35,0,.45,1)',
        duration: 240 * Math.abs(to - from) / 100,
        delay: reversing ? 0 : Math.random() * 60,
      })
      fades.set(node, animation)
      animation.onfinish = () => {
        if (fades.get(node) !== animation) return
        node.removeAttribute('data-fading')
        fades.delete(node)
        animation.cancel()
      }
    }
  }

  function stopFades() {
    for (const [node, animation] of fades) {
      animation.cancel()
      node.removeAttribute('data-fading')
    }
    fades.clear()
  }

  function slide(panel, direction) {
    sync('tabs')
    if (reduced.matches || !panel.animate) return
    // Replace the panel contents immediately. Carry the remaining displacement
    // into the new entrance instead of finishing an obsolete navigation.
    const remaining = 1 - (slideAnimation?.effect.getComputedTiming().progress ?? 1)
    const offset = remaining * distance
    slideAnimation?.cancel()
    distance = Math.max(-12, Math.min(12, 12 * direction + offset))
    slideAnimation = panel.animate([
      { translate: distance + 'px', opacity: .88 },
      { translate: '0px', opacity: 1 },
    ], { duration: 185, easing: 'cubic-bezier(.2,.65,.3,1)' })
  }

  reduced.addEventListener('change', event => {
    if (!event.matches) return
    stopFades()
    slideAnimation?.cancel()
    slideAnimation = undefined
    distance = 0
    for (const { group } of groups) group.dataset.indicator = 'aligned'
    sync()

    // CSS transitions, including pseudo-elements, run independently of the
    // scripted fades. Cancel their timelines so the selected style wins now.
    for (const animation of document.getAnimations?.() ?? []) {
      const target = animation.effect?.target
      if (animation.transitionProperty && (target === document.body || target?.closest?.('#app, #atlas-credits'))) {
        animation.cancel()
      }
    }
  })
  const resize = new ResizeObserver(() => sync())
  for (const { group } of groups) {
    group.addEventListener('transitionend', event => {
      if (event.target === group && event.pseudoElement === '::before' && event.propertyName === 'transform') {
        group.dataset.indicator = 'aligned'
      }
    })
    resize.observe(group)
    for (const child of group.children) resize.observe(child)
  }
  sync()
  root.dataset.interactive = ''
  return { sync, fadeTheme, slide }
}
