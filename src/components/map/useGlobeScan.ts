import { useEffect, useRef, type MutableRefObject } from 'react'
import type { Map } from 'maplibre-gl'
import { drawGhostGlobe } from './ghostGlobe'
import styles from './OutbreakMap.module.css'

export function useGlobeScan(instance: MutableRefObject<Map | undefined>, active: boolean, paused: boolean) {
  const updatePause = useRef<(paused: boolean) => void>()

  useEffect(() => {
    const map = instance.current
    if (!map || !active) return

    const host = map.getContainer()
    const canvas = document.createElement('canvas')
    const canvasContext = canvas.getContext('2d')
    if (!canvasContext) return
    const context = canvasContext

    canvas.className = styles.scanGlobe
    canvas.setAttribute('aria-hidden', 'true')
    host.append(canvas)

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let lastFrame: number | undefined
    let elapsed = 0
    let drawnAt: number | undefined
    let manuallyPaused = true

    function draw() {
      const diameter = Number.parseFloat(host.style.getPropertyValue('--globe-diameter'))
      if (!diameter || host.style.getPropertyValue('--globe-finish-opacity') === '0') return
      const scale = Math.min(window.devicePixelRatio, 2)
      const size = Math.round(diameter * 1.15 * scale)
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size
        canvas.height = size
        drawnAt = undefined
      }
      if (drawnAt === elapsed) return
      drawnAt = elapsed
      drawGhostGlobe(context, size, scale, elapsed)
    }

    function animate(now: number) {
      if (lastFrame !== undefined) elapsed += Math.min(now - lastFrame, 50) / 1000
      lastFrame = now
      draw()
      frame = requestAnimationFrame(animate)
    }

    function refresh() {
      cancelAnimationFrame(frame)
      lastFrame = undefined
      draw()
      if (!manuallyPaused && !motion.matches) frame = requestAnimationFrame(animate)
    }

    function redrawStillFrame() {
      if (manuallyPaused || motion.matches) draw()
    }

    updatePause.current = (next) => {
      manuallyPaused = next
      refresh()
    }
    map.on('render', redrawStillFrame)
    motion.addEventListener('change', refresh)
    return () => {
      updatePause.current = undefined
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', refresh)
      map.off('render', redrawStillFrame)
      canvas.remove()
    }
  }, [instance, active])

  useEffect(() => {
    updatePause.current?.(paused)
  }, [instance, active, paused])
}
