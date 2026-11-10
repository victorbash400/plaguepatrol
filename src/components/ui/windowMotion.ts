export function windowMotion(element: HTMLElement, anchor?: HTMLElement | null) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      element.closest('[data-workspace-paused="true"]')) return

  const box = element.getBoundingClientRect()
  if (!box.width || !box.height) return
  const target = anchor?.getBoundingClientRect()
  const x = target?.width ? target.left + target.width / 2 - box.left : box.width / 2
  const y = target?.height ? target.top + target.height / 2 - box.top : 0
  const edge = y < box.height / 2 ? -1 : 1
  const frames = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12
    const travel = 1 - t
    const scale = .07 + .93 * t
    const taper = Math.sin(Math.PI * t) * .48 * edge
    // Perspective changes the scale of each row, pulling the near edge in first.
    const perspective = -taper / box.height
    const dx = (x - box.width * .035) * travel
    const dy = (y - box.height * .035) * travel
    const shear = taper * (x - box.width / 2) / box.height
    return {
      transformOrigin: '0 0',
      transform: `matrix3d(${scale},0,0,0,${shear},${scale},0,${perspective},0,0,1,0,${dx},${dy},0,1)`,
      opacity: Math.min(1, t * 5),
    }
  })
  return element.animate(frames, { duration: 260, easing: 'cubic-bezier(.25,.7,.25,1)', fill: 'both' })
}
