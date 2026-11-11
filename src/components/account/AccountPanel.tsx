import { Bug } from '../icons'
import { useEffect, useRef, type ReactNode } from 'react'
import skin from '../ui/patrol.module.css'
import styles from './AccountPanel.module.css'

export function AccountPanel({ title, focusTitle = false, className, children }: {
  title: string
  focusTitle?: boolean
  className?: string
  children: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusTitle) heading.current?.focus()
  }, [focusTitle])

  return (
    <section className={`${skin.frame} ${styles.panel}${className ? ` ${className}` : ''}`} aria-labelledby="account-title">
      <header className={styles.header}>
        <div className={styles.brand}><Bug size={18} aria-hidden="true" /> Plague Patrol</div>
        <h1 id="account-title" ref={heading} tabIndex={focusTitle ? -1 : undefined}>{title}</h1>
      </header>
      {children}
    </section>
  )
}
