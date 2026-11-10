import { useState, type RefObject, type ReactNode } from 'react'
import { useWindowMotion } from '../ui/useWindowMotion'
import skin from '../ui/patrol.module.css'
import styles from './FieldChatTray.module.css'

export function FieldChatTray({ open, target, children }: { open: boolean; target: RefObject<HTMLButtonElement>; children: ReactNode }) {
  const [retained, setRetained] = useState(open)
  if (open && !retained) setRetained(true)
  const panel = useWindowMotion<HTMLElement>(open, open || retained, target, () => setRetained(false))

  return (
    <div className={styles.slot} data-chat-open={open}>
      <aside className={`${skin.frame} ${styles.chat}`} hidden={!open && !retained}
        aria-label="Field Chat" aria-hidden={!open || undefined}
        ref={element => { panel.current = element; if (element) element.inert = !open }}>
        {children}
      </aside>
    </div>
  )
}
