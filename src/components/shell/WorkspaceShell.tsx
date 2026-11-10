import type { ReactNode, RefObject } from 'react'
import { X } from '../icons'
import { genieCollapse } from '../ui/genieCollapse'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import { FieldChatTray } from './FieldChatTray'
import { WorkspaceAtmosphere } from './WorkspaceAtmosphere'
import { WorkspaceEffects } from './WorkspaceEffects'
import styles from './WorkspaceShell.module.css'

export function WorkspaceShell({ sidebar, header, mapSurface, mapDrawer, reportSurface, detailSurface, onCloseDetail, chatSurface, chatButton, listMode, chatOpen, animationPaused, onToggleAnimation }: {
  sidebar: ReactNode
  header: ReactNode
  mapSurface: ReactNode
  mapDrawer?: ReactNode
  reportSurface: ReactNode
  detailSurface: ReactNode
  onCloseDetail: () => void
  chatSurface: ReactNode
  chatButton: RefObject<HTMLButtonElement>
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
            <PatrolPresence id="workspace-report-view" className={`${skin.frame} ${skin.scroll} ${styles.reports}`} tabIndex={0} aria-label="Report view">{listMode && reportSurface}</PatrolPresence>
            <PatrolPresence className={`${skin.frame} ${skin.scroll} ${styles.detail}`} tabIndex={0} aria-label="Report detail">{detailSurface && <>
              <div className={styles.detailActions}>
                <button type="button" className={skin.iconButton} aria-label="Close report" title="Close report" onClick={event => {
                  const panel = event.currentTarget.closest('section')
                  if (panel) {
                    const stop = genieCollapse(panel, event.currentTarget)
                    if (stop) panel.dataset.genieClosing = 'true'
                  }
                  onCloseDetail()
                }}><X size={17} aria-hidden="true" /></button>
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
