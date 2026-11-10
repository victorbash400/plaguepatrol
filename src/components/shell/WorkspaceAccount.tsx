import { useRef, useState } from 'react'
import { LogOut } from '../icons'
import { PatrolIcon } from '../icons/PatrolIcon'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import styles from './WorkspaceAccount.module.css'

export function WorkspaceAccount({ name, onSignOut }: { name: string; onSignOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <footer className={styles.footer} onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }}>
      <button ref={trigger} className={styles.avatar} aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <PatrolIcon name="responder" />
      </button>
      <PatrolPresence target={trigger} className={`${skin.frame} ${styles.account}`}>{open && <>
        <span>{name}</span>
        <button className={skin.rail} onClick={() => {
          setError('')
          void onSignOut().catch(error => setError(error instanceof Error ? error.message : 'Sign out failed'))
        }}><LogOut size={15} /> Sign out</button>
        {error && <span role="alert">{error}</span>}
      </>}</PatrolPresence>
    </footer>
  )
}
