import { ArrowLeft, Map, PanelLeft, Pin, RefreshCw, Table2 } from '../icons'
import { useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { trainingFields } from '../operations/geography'
import type { Battlefield } from '../battle/battlefield'
import { PatrolIcon } from '../icons/PatrolIcon'
import skin from '../ui/patrol.module.css'
import styles from './WorkspaceHeader.module.css'

export function WorkspaceHeader({ navigationButton, mapButton, chatButton, tableButton, organizations, following, listMode, chatOpen, loading, canPin, pinned, feedStatus, followError, onPin, onHome, onMenu, onMode, onChat, onReload, onTraining }: {
  navigationButton: RefObject<HTMLButtonElement>
  mapButton: RefObject<HTMLButtonElement>
  chatButton: RefObject<HTMLButtonElement>
  tableButton: RefObject<HTMLButtonElement>
  organizations: boolean
  following: boolean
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
  onTraining: (field: Battlefield) => void
}) {
  const [trainingOpen, setTrainingOpen] = useState(false)
  const trainingButton = useRef<HTMLButtonElement>(null)
  const trainingId = useId()
  return (
    <header className={styles.header}>
      <div className={`${skin.rail} ${styles.navigation}`}>
        <nav className={styles.path} aria-label="Workspace">
          <button ref={navigationButton} className={styles.mobile} onClick={onMenu} aria-label="Open navigation"><PanelLeft size={20} /></button>
          <button className={styles.back} onClick={onHome} aria-label="Home"><ArrowLeft size={27} /></button>
          <span>Home</span>
          <span className={styles.separator}>/</span>
          <span>{organizations ? 'Organizations' : following ? 'Following' : listMode ? 'Table' : 'Map'}</span>
        </nav>
        <div className={styles.views} role="group" aria-label="View">
          <button ref={mapButton} className={skin.rail} aria-label="Map view" title="Map view" aria-pressed={!listMode} onClick={() => onMode(false)}><Map /><span>Map</span></button>
          <button ref={tableButton} className={skin.rail} aria-label="Table" aria-pressed={listMode} onClick={() => onMode(true)}><Table2 /><span>Table</span></button>
        </div>
      </div>
      <div className={styles.actions}>
        <button ref={chatButton} className={`${skin.iconButton} ${styles.chatToggle}`} aria-label="Ask Wisp" title="Ask Wisp" aria-pressed={chatOpen} onClick={onChat}><PatrolIcon name="radio" /></button>
        <button className={skin.iconButton} aria-label={pinned ? 'Unpin report' : 'Pin report'} title={pinned ? 'Unpin report' : 'Pin report'} aria-pressed={pinned} disabled={!canPin} onClick={onPin}><Pin /></button>
        <button className={skin.iconButton} aria-label="Refresh data" title="Refresh data" disabled={loading} onClick={onReload}><RefreshCw /></button>
        <div className={styles.training} onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setTrainingOpen(false)
        }} onKeyDown={event => {
          if (event.key !== 'Escape' || !trainingOpen) return
          event.stopPropagation()
          setTrainingOpen(false)
          trainingButton.current?.focus()
        }}>
          <button ref={trainingButton} type="button" className={skin.iconButton} aria-label="Field exercises" title="Field exercises"
            aria-expanded={trainingOpen} aria-controls={trainingOpen ? trainingId : undefined}
            onClick={() => setTrainingOpen(open => !open)}><PatrolIcon name="flag" /></button>
          {trainingOpen && <div id={trainingId} className={`${skin.frame} ${styles.trainingChoices}`} role="group" aria-label="Training scenarios">
            <span>Field exercises</span>
            {trainingFields.map(field => <button key={field.id} type="button" onClick={() => {
              setTrainingOpen(false)
              trainingButton.current?.focus()
              onTraining(field)
            }}>{field.title}</button>)}
          </div>}
        </div>
      </div>
      {(feedStatus || followError) && <div className={styles.status}>
        {feedStatus}
        {followError && <p className={styles.followError} role="alert">{followError}</p>}
      </div>}
    </header>
  )
}
