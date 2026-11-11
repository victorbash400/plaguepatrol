import { useLayoutEffect, useRef, type RefObject } from 'react'

export function useGlobeSpring(host: RefObject<HTMLDivElement>, chatOpen: boolean, enabled: boolean, resize: () => number) {
  const previous = useRef<{ open: boolean; center: number }>()
  const motion = useRef<Animation>()

  useLayoutEffect(() => {
    const viewport = host.current?.parentElement
    if (!viewport) return

    const observer = new ResizeObserver(() => {
      if (previous.current && viewport.clientWidth) {
        const box = viewport.getBoundingClientRect()
        previous.current.center = box.left + box.width / 2
      }
    })
    observer.observe(viewport)
    return () => {
      observer.disconnect()
      motion.current?.cancel()
    }
  }, [host])

  useLayoutEffect(() => {
    const globe = host.current
    const viewport = globe?.parentElement
    if (!globe || !viewport) return

    function stop() {
      motion.current?.cancel()
      motion.current = undefined
      if (globe) delete globe.dataset.globeSpring
    }

    const box = viewport.getBoundingClientRect()
    const before = previous.current
    const center = box.left + box.width / 2
    previous.current = box.width ? { open: chatOpen, center } : undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    if (!enabled || reduced.matches || !box.width) stop()
    if (!enabled || reduced.matches || !box.width || !before || before.open === chatOpen) return

    const current = motion.current ? new DOMMatrix(getComputedStyle(globe).transform) : new DOMMatrix()
    stop()
    const zoomRatio = resize()
    const distance = before.center + current.m41 - center
    if (Math.abs(distance) < 2) return

    const amount = Math.min(1, Math.abs(distance) / 150)
    const frame = (offset: number, travel: number, stretch: number, squash: number, easing: string) => ({
      offset, easing,
      transform: `translateX(${distance * travel}px) scale(${1 + stretch * amount}, ${1 + squash * amount})`,
    })

    globe.dataset.globeSpring = ''
    const animation = globe.animate([
      { offset: 0, transform: `translateX(${distance}px) scale(${current.m11 / zoomRatio}, ${current.m22 / zoomRatio})`, easing: 'cubic-bezier(.42, 0, .62, 1)' },
      frame(.22, .70, .14, -.08, 'cubic-bezier(.35, .1, .52, 1)'),
      frame(.46, -.035, .19, -.11, 'ease-out'),
      frame(.61, -.14, -.09, .06, 'ease-in-out'),
      frame(.79, .038, .045, -.03, 'ease-in-out'),
      frame(.91, -.013, -.015, .01, 'ease-out'),
      frame(1, 0, 0, 0, 'linear'),
    ], { duration: 640, fill: 'both' })
    motion.current = animation
    const onPreference = () => { if (reduced.matches && motion.current === animation) stop() }
    reduced.addEventListener('change', onPreference)
    animation.onfinish = () => { if (motion.current === animation) stop() }
    animation.oncancel = () => reduced.removeEventListener('change', onPreference)
  }, [host, chatOpen, enabled, resize])
}
