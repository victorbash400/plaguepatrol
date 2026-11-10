const stripCount = 18
const duration = 380

export function genieCollapse(source: HTMLElement, target: HTMLElement, topInset = 0) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const root = source.closest<HTMLElement>('[data-workspace-paused]')
  if (!root || root.dataset.workspacePaused === 'true') return

  const from = source.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  if (!from.width || !from.height || !to.width) return

  const overlay = document.createElement('div')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.inert = true
  overlay.dataset.genie = ''
  Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '8', pointerEvents: 'none', overflow: 'hidden' })
  root.append(overlay)
  const visualHeight = from.height + topInset
  const stripHeight = visualHeight / stripCount
  const originals = source.querySelectorAll('*')
  const towardTop = to.top + to.height / 2 < from.top + from.height / 2

  const strips = Array.from({ length: stripCount }, (_, index) => {
    const strip = document.createElement('div')
    Object.assign(strip.style, {
      position: 'absolute', overflow: 'hidden', left: '0', top: '0', width: from.width + 'px',
      height: Math.min(stripHeight + .8, visualHeight - index * stripHeight) + 'px', transformOrigin: 'top left',
    })
    const copy = source.cloneNode(true) as HTMLElement
    copy.removeAttribute('id')
    copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'))
    Object.assign(copy.style, {
      position: 'absolute', inset: 'auto', left: '0', top: topInset - index * stripHeight + 'px',
      width: from.width + 'px', height: from.height + 'px', margin: '0', opacity: '1', visibility: 'visible',
      transform: 'none', translate: 'none', scale: 'none', animation: 'none', transition: 'none',
    })
    strip.append(copy)
    overlay.append(strip)
    copy.querySelectorAll('*').forEach((node, childIndex) => {
      const original = originals[childIndex]
      if (!original) return
      if (original instanceof HTMLTextAreaElement && node instanceof HTMLTextAreaElement) node.value = original.value
      node.scrollTop = original.scrollTop
      node.scrollLeft = original.scrollLeft
    })
    return strip
  })

  const mix = (a: number, b: number, weight: number) => a + (b - a) * weight
  const start = performance.now()
  let frame = 0

  function draw(now: number) {
    const progress = Math.max(0, Math.min(1, (now - start) / duration))
    if (progress === 1) { overlay.remove(); return }
    const travel = progress * progress * (3 - 2 * progress)
    const scaleY = mix(1, Math.min(.06, to.height / visualHeight), travel)
    const y = mix(from.top - topInset, to.top + to.height * .35, travel)
    overlay.style.opacity = String(1 - Math.max(0, (progress - .78) / .22))
    strips.forEach((strip, index) => {
      const row = (index + .5) / stripCount
      const proximity = towardTop ? 1 - row : row
      const bend = travel + Math.sin(Math.PI * travel) * (proximity - .5) * .62
      const scaleX = mix(1, Math.min(.13, to.width / from.width), bend)
      const center = mix(from.left + from.width / 2, to.left + to.width / 2, bend)
      strip.style.transform = `translate(${center - from.width * scaleX / 2}px, ${y + index * stripHeight * scaleY}px) scale(${scaleX}, ${scaleY})`
    })
    frame = requestAnimationFrame(draw)
  }

  draw(start)
  return () => { cancelAnimationFrame(frame); overlay.remove() }
}
