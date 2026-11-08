import { ArrowLeft, Map, MessageCircle, PanelLeft, Pin, RefreshCw, Table2 } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './WorkspaceHeader.module.css'

export function WorkspaceHeader({ organizations, listMode, chatOpen, loading, canPin, pinned, feedStatus, followError, onPin, onHome, onMenu, onMode, onChat, onReload }: {
  organizations: boolean
  listMode: boolean
  chatOpen: boolean
  loading: boolean
  canPin: boolean
  pinned: boolean
  feedStatus: ReactNode
  followError?: string
  onPin: () => void
  onHome: () => void
  onMenu: () => void
  onMode: (listMode: boolean) => void
  onChat: () => void
  onReload: () => void
}) {
  return (
    <header className={styles.header}>
      <nav className={styles.path} aria-label="Workspace">
        <button className={styles.mobile} onClick={onMenu} aria-label="Open navigation"><PanelLeft size={17} /></button>
        <button className={styles.back} onClick={onHome} aria-label="Home"><ArrowLeft size={16} /></button>
        <span>Home</span>
        <span className={styles.separator}>/</span>
        <span>{organizations ? 'Organizations' : listMode ? 'Table' : 'Map'}</span>
      </nav>
      {feedStatus}
      {followError && <p className={styles.followError} role="alert">{followError}</p>}
      <div className={styles.actions}>
        <div className={styles.group}>
          <button aria-label="Chat" title="Chat" aria-pressed={chatOpen} onClick={onChat}><MessageCircle size={18} /></button>
        </div>
        <div className={styles.group} role="group" aria-label="View">
          <button aria-label="Map view" title="Map view" aria-pressed={!listMode} onClick={() => onMode(false)}><Map size={17} /></button>
          <button aria-pressed={listMode} onClick={() => onMode(true)}><Table2 size={16} /> Table</button>
        </div>
        <div className={styles.group}>
          <button aria-label={pinned ? 'Unpin report' : 'Pin report'} title={pinned ? 'Unpin report' : 'Pin report'} aria-pressed={pinned} disabled={!canPin} onClick={onPin}><Pin size={17} /></button>
          <button aria-label="Refresh data" title="Refresh data" disabled={loading} onClick={onReload}><RefreshCw size={17} /></button>
        </div>
      </div>
    </header>
  )
}
