import type { ReactNode, RefObject } from 'react'
import { X } from '../icons'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import { FieldChatTray } from './FieldChatTray'
import { WorkspaceAtmosphere } from './WorkspaceAtmosphere'
import { WorkspaceEffects } from './WorkspaceEffects'
import styles from './WorkspaceShell.module.css'

export function WorkspaceShell({ sidebar, header, mapSurface, mapDrawer, reportSurface, detailSurface, onCloseDetail, chatSurface, chatButton, tableButton, followingButton, mapButton, onCloseTable, following, listMode, chatOpen, animationPaused, onToggleAnimation }: {
  sidebar: ReactNode
  header: ReactNode
  mapSurface: ReactNode
  mapDrawer?: ReactNode
  reportSurface: ReactNode
  detailSurface: ReactNode
  onCloseDetail: () => void
  chatSurface: ReactNode
  chatButton: RefObject<HTMLButtonElement>
  tableButton: RefObject<HTMLButtonElement>
  followingButton: RefObject<HTMLButtonElement>
  mapButton: RefObject<HTMLButtonElement>
  onCloseTable: () => void
  following: boolean
  listMode: boolean
  chatOpen: boolean
  animationPaused: boolean
  onToggleAnimation: () => void
}) {
  return (
    <main className={`${skin.theme} ${styles.shell}`} data-workspace-paused={animationPaused}>
      <WorkspaceAtmosphere paused={animationPaused} />
      {sidebar}
      <div className={styles.main}>
        {header}
        <div className={styles.workspace}>
          <div className={styles.surface}>
            <section className={styles.mapSurface} hidden={listMode} aria-label="Outbreak map">{mapSurface}{mapDrawer}</section>
            <PatrolPresence target={tableButton} id={listMode && !following ? 'workspace-report-view' : undefined}
              className={`${skin.frame} ${skin.scroll} ${styles.reports}`} tabIndex={0} aria-label="Report view"
              onKeyDown={event => { if (event.key === 'Escape') onCloseTable() }}>
              {listMode && !following && <>
                <div className={styles.tableActions}>
                  <button type="button" className={skin.iconButton} aria-label="Close table" title="Close table" onClick={onCloseTable}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                {reportSurface}
              </>}
            </PatrolPresence>
            <PatrolPresence target={followingButton} id={listMode && following ? 'workspace-report-view' : undefined}
              className={`${skin.frame} ${skin.scroll} ${styles.reports}`} tabIndex={0} aria-label="Report view">
              {listMode && following && reportSurface}
            </PatrolPresence>
            <PatrolPresence target={mapButton} className={`${skin.frame} ${skin.scroll} ${styles.detail}`} tabIndex={0} aria-label="Report detail">{detailSurface && <>
              <div className={styles.detailActions}>
                <button type="button" className={skin.iconButton} aria-label="Close report" title="Close report" onClick={onCloseDetail}><X size={17} aria-hidden="true" /></button>
              </div>
              {detailSurface}
            </>}</PatrolPresence>
          </div>
          <FieldChatTray open={chatOpen} target={chatButton}>{chatSurface}</FieldChatTray>
        </div>
        <WorkspaceEffects paused={animationPaused} onToggle={onToggleAnimation} />
      </div>
    </main>
  )
}
