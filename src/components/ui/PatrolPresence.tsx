import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type RefObject } from 'react'
import type { WindowAnchor } from './windowMotion'
import { useWindowMotion } from './useWindowMotion'

export function PatrolPresence({ children, target, ...props }: ComponentPropsWithoutRef<'section'> & { target?: RefObject<WindowAnchor> }) {
  const previous = useRef(children)
  const present = Boolean(children)
  const [retained, setRetained] = useState(present)
  const mounted = present || retained
  const panel = useWindowMotion<HTMLElement>(present, mounted, target, () => setRetained(false))

  useLayoutEffect(() => {
    if (present) {
      previous.current = children
      if (!retained) setRetained(true)
    } else if (!retained) previous.current = null
  }, [children, present, retained])

  if (!mounted) return null
  return (
    <section {...props} data-presence={present ? 'open' : 'closing'}
      ref={element => { panel.current = element; if (element) element.inert = !present }}
      aria-hidden={!present || undefined}>
      {present ? children : previous.current}
    </section>
  )
}
