import { useLayoutEffect, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import styles from './PatrolPresence.module.css'

export function PatrolPresence({ children, className, ...props }: ComponentPropsWithoutRef<'section'> & { children?: ReactNode }) {
  const [previous, setPrevious] = useState(children)
  const present = Boolean(children)

  useLayoutEffect(() => {
    if (present) setPrevious(children)
  }, [children, present])

  if (!present && !previous) return null

  return (
    <section {...props} className={`${styles.surface} ${className ?? ''}`} data-presence={present ? 'open' : 'closing'}
      ref={element => {
        if (!element) return
        element.inert = !present
        if (present) delete element.dataset.genieClosing
      }}
      aria-hidden={!present || undefined}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget && !present) setPrevious(undefined)
      }}>
      {present ? children : previous}
    </section>
  )
}
