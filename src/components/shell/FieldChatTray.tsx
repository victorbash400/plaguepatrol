import { useLayoutEffect, useRef, type RefObject, type ReactNode } from 'react'
import { genieCollapse } from '../ui/genieCollapse'
import skin from '../ui/patrol.module.css'
import styles from './FieldChatTray.module.css'

export function FieldChatTray({ open, target, children }: { open: boolean; target: RefObject<HTMLButtonElement>; children: ReactNode }) {
  const panel = useRef<HTMLElement | null>(null)
  const wasOpen = useRef(open)
  useLayoutEffect(() => {
    const closing = wasOpen.current && !open
    wasOpen.current = open
    if (closing && panel.current && target.current) return genieCollapse(panel.current, target.current, 38)
  }, [open, target])

  return (
    <div className={styles.slot} data-chat-open={open}>
      <aside className={`${skin.frame} ${styles.chat}`} aria-label="Field Chat" aria-hidden={!open || undefined}
        ref={element => { panel.current = element; if (element) element.inert = !open }}>
        {children}
      </aside>
    </div>
  )
}
