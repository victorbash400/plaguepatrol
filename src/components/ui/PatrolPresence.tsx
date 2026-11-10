import { useLayoutEffect, useState, type ComponentPropsWithoutRef, type RefObject } from 'react'
import { useWindowMotion } from './useWindowMotion'

export function PatrolPresence({ children, target, ...props }: ComponentPropsWithoutRef<'section'> & { target?: RefObject<HTMLElement> }) {
  const [previous, setPrevious] = useState(children)
  const present = Boolean(children)
  const mounted = present || Boolean(previous)
  const panel = useWindowMotion<HTMLElement>(present, mounted, target, () => setPrevious(undefined))

  useLayoutEffect(() => {
    if (present) setPrevious(children)
  }, [children, present])

  if (!mounted) return null
  return (
    <section {...props} data-presence={present ? 'open' : 'closing'}
      ref={element => { panel.current = element; if (element) element.inert = !present }}
      aria-hidden={!present || undefined}>
      {present ? children : previous}
    </section>
  )
}
