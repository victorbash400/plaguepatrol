import { SquarePen, X } from 'lucide-react'
import styles from './ChatHeader.module.css'

export function ChatHeader({ onNew, onClose }: { onNew: () => void; onClose: () => void }) {
  return (
    <header className={styles.header}>
      <span>Chat</span>
      <button aria-label="New chat" title="New chat" onClick={onNew}><SquarePen size={17} /></button>
      <button aria-label="Close chat" onClick={onClose}><X size={18} /></button>
    </header>
  )
}
