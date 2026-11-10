import { useLayoutEffect, useRef, type RefObject } from 'react'
import { windowMotion } from './windowMotion'

export function useWindowMotion<T extends HTMLElement>(open: boolean, mounted: boolean, target?: RefObject<HTMLElement>, onExit?: () => void) {
  const element = useRef<T | null>(null)
  const motion = useRef<Animation>()
  const openingTarget = useRef(target)
  const latestTarget = useRef(target)
  latestTarget.current = target
  const finish = useRef(onExit)
  finish.current = onExit

  useLayoutEffect(() => () => { motion.current?.cancel() }, [])

  useLayoutEffect(() => {
    if (!mounted || !element.current) {
      motion.current?.cancel()
      motion.current = undefined
      return
    }
    const panel = element.current
    const previous = motion.current
    const time = previous?.currentTime
    previous?.cancel()
    if (open) openingTarget.current = latestTarget.current
    const animation = windowMotion(panel, openingTarget.current?.current)
    motion.current = animation
    if (!animation) {
      if (!open) finish.current?.()
      return
    }
    animation.playbackRate = open ? 1 : -1.15
    animation.currentTime = typeof time === 'number' ? time : open ? 0 : animation.effect?.getComputedTiming().endTime ?? 260
    animation.onfinish = () => {
      if (!open) finish.current?.()
      else { motion.current = undefined; animation.cancel() }
    }
  }, [open, mounted])

  return element
}
