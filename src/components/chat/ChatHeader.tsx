import { PanelLeft, PanelLeftClose, SquarePen, X } from '../icons'
import { PatrolIcon } from '../icons/PatrolIcon'
import skin from '../ui/patrol.module.css'
import { ChatActions } from './ChatActions'
import styles from './ChatHeader.module.css'

export function ChatHeader({ historyOpen, onHistory, onNew, onClose, actions, pending, title, onRename, onDelete }: {
  historyOpen: boolean
  onHistory: () => void
  onNew: () => void
  onClose: () => void
  actions: boolean
  pending: boolean
  title: string
  onRename: (title: string) => void
  onDelete: () => void
}) {
  const HistoryIcon = historyOpen ? PanelLeftClose : PanelLeft
  return (
    <header className={styles.header}>
      <div className={`${skin.rail} ${styles.title}`}>
        <PatrolIcon name="radio" className={styles.radio} />
        <h2>Field Chat</h2>
        <button className={skin.iconButton} aria-label="Close chat" title="Close chat" onClick={onClose}><X /></button>
      </div>
      <div className={styles.tools}>
        <button aria-label={historyOpen ? 'Close chats' : 'Chats'} aria-expanded={historyOpen} onClick={onHistory}><HistoryIcon /></button>
        <button aria-label="New chat" title="New chat" disabled={pending} onClick={onNew}><SquarePen /></button>
        <ChatActions disabled={!actions || pending} title={title} onRename={onRename} onDelete={onDelete} />
      </div>
    </header>
  )
}
