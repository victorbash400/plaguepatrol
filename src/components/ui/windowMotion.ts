import { genieGeometry, type MotionPoint } from './genieGeometry'
import { snapshotWindow } from './windowSnapshot'

export type WindowAnchor = HTMLElement | DOMRectReadOnly | MotionPoint | null

export function windowMotion(element: HTMLElement, anchor: WindowAnchor, open: boolean, onFinish: (reveal: () => void) => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const workspace = element.closest<HTMLElement>('[data-workspace-paused]')
  const paused = () => media.matches || workspace?.dataset.workspacePaused === 'true'
  if (document.hidden || paused()) return

  const box = element.getBoundingClientRect()
  if (!box.width || !box.height) return
  const target = anchor instanceof HTMLElement
    ? anchor.getBoundingClientRect()
    : anchor && ('width' in anchor ? anchor : new DOMRect(anchor.x - 6, anchor.y - 6, 12, 12))
  if (!target?.width || !target.height) return

  const width = Math.min(52, target.width)
  const height = Math.min(52, target.height)
  const slot = new DOMRect(target.x + (target.width - width) / 2, target.y + (target.height - height) / 2, width, height)
  const geometry = genieGeometry(box, slot)
  const { horizontal, reverse, length, breadth } = geometry
  const duration = 340
  const overlay = document.createElement('div')
  overlay.dataset.genie = element.getAttribute('aria-label') ?? ''
  overlay.setAttribute('aria-hidden', 'true')
  overlay.inert = true
  Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '9', pointerEvents: 'none', overflow: 'hidden' })
  const modal = element instanceof HTMLDialogElement
  const parent = modal ? element : element.closest('[data-window-motion-root]') ?? workspace ?? document.body
  if (modal) {
    if (!overlay.showPopover) return
    overlay.setAttribute('popover', 'manual')
    Object.assign(overlay.style, { width: 'auto', height: 'auto', margin: '0', padding: '0', border: '0', background: 'transparent' })
  }
  const template = modal ? document.createElement('div') : element.cloneNode(false) as HTMLElement
  if (modal) {
    template.className = element.className
    template.setAttribute('open', '')
  }
  const display = getComputedStyle(element).display
  const { scroll, nodeCount } = snapshotWindow(element, template, box)
  const count = Math.min(Math.max(10, Math.ceil(length / 34)), 18, Math.max(8, Math.floor(3400 / nodeCount)))
  Object.assign(template.style, {
    display, position: 'absolute', inset: 'auto', width: box.width + 'px', height: box.height + 'px',
    minWidth: '0', minHeight: '0', maxWidth: 'none', maxHeight: 'none', margin: '0', opacity: '1',
    visibility: 'visible', transform: 'none', filter: 'none', animation: 'none', transition: 'none',
  })

  const strips = Array.from({ length: count }, (_, index) => {
    const from = length * index / count
    const size = length / count
    const extent = Math.min(size + .35, length - from)
    const strip = document.createElement('div')
    Object.assign(strip.style, {
      position: 'absolute', left: '0', top: '0', overflow: 'hidden',
      width: (horizontal ? extent : breadth) + 'px', height: (horizontal ? breadth : extent) + 'px',
      transformOrigin: '0 0', contain: 'layout paint',
    })
    const copy = template.cloneNode(true) as HTMLElement
    const offset = reverse ? length - from : -from
    Object.assign(copy.style, {
      left: (horizontal ? offset : 0) + 'px', top: (horizontal ? 0 : offset) + 'px',
      transformOrigin: '0 0',
      transform: reverse ? horizontal ? 'scaleX(-1)' : 'scaleY(-1)' : 'none',
    })
    strip.append(copy)
    overlay.append(strip)
    return { strip, copy, from, size }
  })
  parent.append(overlay)
  if (modal) overlay.showPopover()

  const animations = strips.map(({ strip, copy, from, size }) => {
    if (scroll.length) {
      const scrollers = [...copy.querySelectorAll<HTMLElement>('[data-warp-scroll]')]
      if (copy.hasAttribute('data-warp-scroll')) scrollers.push(copy)
      for (const node of scrollers) {
        const saved = scroll[Number(node.dataset.warpScroll)]
        node.scrollTo({ ...saved, behavior: 'instant' })
      }
    }
    // Interpolating projective matrices independently can separate neighboring strips.
    const frames = Array.from({ length: 43 }, (_, frame) => ({
      transform: geometry.transform(from, size, frame / 42),
      easing: 'steps(1, end)',
    }))
    return strip.animate(frames, { duration, fill: 'both' })
  })

  const opacity = element.style.opacity
  // A modal needs its backdrop and top-layer wrapper to stay live.
  if (modal) element.dataset.genieSource = ''
  else element.style.opacity = '0'

  function clearOverlay() {
    observer?.disconnect()
    media.removeEventListener('change', preferenceChanged)
    window.removeEventListener('resize', finish)
    document.removeEventListener('visibilitychange', visibilityChanged)
    animations[0].onfinish = null
    overlay.remove()
    for (const animation of animations) animation.cancel()
  }

  function reveal() {
    delete element.dataset.genieSource
    element.style.opacity = opacity
  }

  function finish() {
    clearOverlay()
    onFinish(reveal)
  }

  function preferenceChanged() {
    if (paused()) finish()
  }

  function visibilityChanged() {
    if (document.hidden) finish()
  }

  function setOpen(next: boolean) {
    for (const animation of animations) animation.updatePlaybackRate(next ? -1 : 1)
  }

  const observer = workspace && new MutationObserver(preferenceChanged)
  if (workspace) observer?.observe(workspace, { attributes: true, attributeFilter: ['data-workspace-paused'] })
  media.addEventListener('change', preferenceChanged)
  window.addEventListener('resize', finish)
  document.addEventListener('visibilitychange', visibilityChanged)
  for (const animation of animations) {
    animation.playbackRate = open ? -1 : 1
    animation.currentTime = open ? duration : 0
  }
  animations[0].onfinish = finish
  return { cancel: () => { clearOverlay(); reveal() }, setOpen }
}
