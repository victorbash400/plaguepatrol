import { useEffect, type MutableRefObject } from 'react'
import type { Map } from 'maplibre-gl'
import styles from './OutbreakMap.module.css'

const sweepDuration = 2800
const cycleDuration = 3200
const gridRows = [-.84, -.67, -.48, -.25, 0, .25, .48, .67, .84]

function drawParallel(context: CanvasRenderingContext2D, position: number) {
  const width = Math.sqrt(1 - position ** 2)
  const bow = .16 * width ** 2
  context.beginPath()
  context.moveTo(-width, position)
  context.quadraticCurveTo(0, position + 2 * bow, width, position)
  context.stroke()
}

export function useGlobeScan(instance: MutableRefObject<Map | undefined>, active: boolean, paused: boolean) {
  useEffect(() => {
    const map = instance.current
    if (!map || !active) return

    const host = map.getContainer()
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return
    canvas.className = styles.scanGrid
    canvas.setAttribute('aria-hidden', 'true')
    host.append(canvas)

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let start = performance.now()
    let elapsed = 0

    function draw(time: number, still: boolean) {
      if (!context) return
      const diameter = Number.parseFloat(host.style.getPropertyValue('--globe-diameter'))
      if (!diameter) return
      const size = Math.round(diameter * Math.min(window.devicePixelRatio, 2))
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size
        canvas.height = size
      }
      const radius = size / 2
      const pixel = 2 / diameter
      const progress = Math.min(1, time / sweepDuration)
      const position = still ? 0 : 2 * progress - 1
      const fade = still ? 1 : 1 - Math.max(0, time - sweepDuration) / (cycleDuration - sweepDuration)

      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, size, size)
      context.setTransform(radius, 0, 0, radius, radius, radius)
      context.strokeStyle = '#ffd2e5'
      context.lineWidth = pixel

      context.globalAlpha = .26 * fade
      context.beginPath()
      for (const longitude of [-72, -48, -24, 0, 24, 48, 72]) {
        const bulge = Math.sin(longitude * Math.PI / 180)
        context.moveTo(0, -1)
        context.bezierCurveTo(4 * bulge / 3, -1, 4 * bulge / 3, 1, 0, 1)
      }
      context.stroke()

      for (const row of gridRows) {
        if (!still && row > position) break
        context.globalAlpha = fade * (.34 + .4 * Math.max(0, 1 - (position - row) / .28))
        if (still) context.globalAlpha = .34
        drawParallel(context, row)
      }

      context.globalAlpha = .24 * fade
      context.strokeStyle = '#ef69ac'
      context.lineWidth = 7 * pixel
      drawParallel(context, position)
      context.globalAlpha = fade
      context.strokeStyle = '#ffe6f1'
      context.lineWidth = 1.6 * pixel
      drawParallel(context, position)
    }

    function animate(now: number) {
      elapsed = (now - start) % cycleDuration
      draw(elapsed, false)
      frame = requestAnimationFrame(animate)
    }

    function redraw() {
      draw(elapsed, paused || motion.matches)
    }

    function refresh() {
      cancelAnimationFrame(frame)
      redraw()
      if (paused || motion.matches) return
      start = performance.now() - elapsed
      frame = requestAnimationFrame(animate)
    }

    refresh()
    map.on('render', redraw)
    motion.addEventListener('change', refresh)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', refresh)
      map.off('render', redraw)
      canvas.remove()
    }
  }, [instance, active, paused])
}
