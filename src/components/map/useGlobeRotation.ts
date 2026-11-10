import { useCallback, useEffect, useRef, useState } from 'react'
import type { Map, MapMovementEvent } from 'maplibre-gl'

const orbitEvent = { patrolOrbit: true }

export function useGlobeRotation(map: Map | undefined, available: boolean) {
  const [rotating, setRotating] = useState(true)
  const stop = useRef<() => void>()

  const pause = useCallback(() => {
    stop.current?.()
    setRotating(false)
  }, [])

  useEffect(() => {
    if (!map || !available || !rotating) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const canvas = map.getCanvasContainer()
    let running = false
    let nextFrame = 0

    function suspend() {
      cancelAnimationFrame(nextFrame)
      if (!running) return
      running = false
      map?.stop()
    }

    function advance() {
      if (!map || running || document.hidden || motion.matches) return
      const { lng, lat } = map.getCenter()
      running = true
      map.easeTo({ center: [lng - 20, lat], duration: 16000, easing: progress => progress }, orbitEvent)
    }

    function continueOrbit(event: MapMovementEvent & { patrolOrbit?: boolean }) {
      if (!running || !event.patrolOrbit) return
      running = false
      nextFrame = requestAnimationFrame(advance)
    }

    function sync() {
      if (document.hidden || motion.matches) suspend()
      else advance()
    }

    stop.current = suspend
    map.on('moveend', continueOrbit)
    canvas.addEventListener('pointerdown', pause, true)
    canvas.addEventListener('wheel', pause, { capture: true, passive: true })
    canvas.addEventListener('keydown', pause, true)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)
    sync()

    return () => {
      map.off('moveend', continueOrbit)
      canvas.removeEventListener('pointerdown', pause, true)
      canvas.removeEventListener('wheel', pause, true)
      canvas.removeEventListener('keydown', pause, true)
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', sync)
      suspend()
      stop.current = undefined
    }
  }, [available, map, pause, rotating])

  return { rotating, pause, toggle: () => rotating ? pause() : setRotating(true) }
}
