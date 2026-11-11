import type { RefObject } from 'react'
import { Plus } from '../icons'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import styles from './ChatHistory.module.css'

export function ChatHistory({ target, open, threads, currentId, pending, onSelect, onNew }: {
  target: RefObject<HTMLButtonElement>
  open: boolean
  threads: { id: number; title: string }[]
  currentId: number
  pending: boolean
  onSelect: (id: number) => void
  onNew: () => void
}) {
  return (
    <PatrolPresence target={target} className={`${skin.frame} ${styles.history}`} aria-label="Chats">{open && <>
      <button className={`${skin.rail} ${styles.create}`} disabled={pending} onClick={onNew}><Plus size={16} /> New chat</button>
      <div className={styles.items}>
        {threads.map(thread => (
          <button key={thread.id} disabled={pending} aria-current={thread.id === currentId ? 'true' : undefined}
            title={thread.title} onClick={() => onSelect(thread.id)}>{thread.title}</button>
        ))}
      </div>
    </>}</PatrolPresence>
  )
}
