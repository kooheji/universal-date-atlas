import { getSymbol } from './symbols'

const stages = [
  ['[data-sigil="gregorian-armillary"]', 'gregorian-armillary', 'gregory'],
  ['[data-sigil="hijri-medina"]', 'hijri-medina', 'islamic-bahrain'],
  ['[data-sky-moon]', 'moon-globe', '☾'],
  ['[data-sky-sun]', 'sun-surface', '☉'],
  ['[data-sky-earth]', 'earth-globe', '⊕'],
  ['[data-sky-seasons]', 'storm-cloud', '☁︎'],
]

export function setupArtwork(toggle) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let animate = !motion.matches
  let active = null
  let pausedByUser = false
  const scenes = new Map()
  let observers = []
  let revision = 0

  function dispose(keepScenes = false) {
    ++revision
    observers.forEach(observer => observer.disconnect())
    observers = []
    if (!keepScenes) {
      for (const scene of scenes.values()) scene.dispose()
      scenes.clear()
    }
  }

  function refresh(panel = active, keepScenes = false) {
    dispose(keepScenes)
    active = panel
    toggle.setAttribute('aria-pressed', String(animate))
    if (!panel) return
    const ticket = revision
    for (const [selector, kind, image] of stages) {
      const stage = panel.querySelector(selector)
      if (!stage) continue
      const fallback = () => {
        stage.classList.add('sigil-stage--fallback')
        stage.innerHTML = stage.dataset.sigil ? getSymbol('calendar', image) : image
      }
      // Park a live scene only for a preference change on this panel.
      // Panel changes, manual pause and page exit still release resources.
      const saved = scenes.get(stage)
      if (saved && animate) {
        stage.classList.remove('sigil-stage--fallback')
        saved.resume()
        continue
      }
      saved?.suspend()
      fallback()
      if (!animate || !window.WebGL2RenderingContext) continue

      // Only load Three when the illustration approaches the viewport.
      const observer = new IntersectionObserver(async ([entry]) => {
        if (!entry.isIntersecting || ticket !== revision) return
        observer.disconnect()
        try {
          const { mountRotatingSigil } = await import('./rotating-sigil')
          if (ticket !== revision || !stage.isConnected) return
          stage.replaceChildren()
          stage.classList.remove('sigil-stage--fallback')
          const scene = mountRotatingSigil(stage, kind, () => {
            scenes.delete(stage)
            if (stage.isConnected) fallback()
          })
          if (scene) scenes.set(stage, scene)
        } catch {
          if (ticket === revision) fallback()
        }
      }, { rootMargin: '100px' })
      observer.observe(stage)
      observers.push(observer)
    }
  }

  toggle.addEventListener('click', () => {
    animate = !animate
    pausedByUser = !animate
    refresh(active, animate)
  })
  motion.addEventListener('change', event => {
    const next = !event.matches && !pausedByUser
    if (next === animate) return
    animate = next
    refresh(active, true)
  })
  window.addEventListener('pagehide', () => dispose())
  window.addEventListener('pageshow', event => { if (event.persisted) refresh() })
  return refresh
}
