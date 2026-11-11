import { useLayoutEffect, useRef, type RefObject } from 'react'
import { windowMotion, type WindowAnchor } from './windowMotion'

export function useWindowMotion<T extends HTMLElement>(open: boolean, mounted: boolean, target?: RefObject<WindowAnchor>, onExit?: () => void) {
  const element = useRef<T | null>(null)
  const motion = useRef<ReturnType<typeof windowMotion>>()
  const revealAfterExit = useRef<() => void>()
  const latestTarget = useRef(target)
  latestTarget.current = target
  const finish = useRef(onExit)
  finish.current = onExit
  const isOpen = useRef(open)
  isOpen.current = open

  useLayoutEffect(() => () => {
    motion.current?.cancel()
    motion.current = undefined
    revealAfterExit.current?.()
    revealAfterExit.current = undefined
  }, [])

  useLayoutEffect(() => {
    if (open || !mounted) {
      revealAfterExit.current?.()
      revealAfterExit.current = undefined
    }
    if (!mounted || !element.current) {
      motion.current?.cancel()
      motion.current = undefined
      return
    }
    if (motion.current) {
      motion.current.setOpen(open)
      return
    }

    motion.current = windowMotion(element.current, latestTarget.current?.current ?? null, open, reveal => {
      motion.current = undefined
      if (isOpen.current) {
        reveal()
      } else {
        // The overlay can finish before React commits the hidden or unmounted state.
        revealAfterExit.current = reveal
        finish.current?.()
      }
    })
    if (!motion.current && !open) finish.current?.()
  }, [open, mounted])

  return element
}
