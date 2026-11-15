import type { ReactNode, RefObject } from 'react'
import { MapPin, X } from '../icons'
import skin from '../ui/patrol.module.css'
import type { WindowAnchor } from '../ui/windowMotion'
import { PatrolPresence } from '../ui/PatrolPresence'
import { FieldChatTray } from './FieldChatTray'
import { WorkspaceAtmosphere } from './WorkspaceAtmosphere'
import { WorkspaceEffects } from './WorkspaceEffects'
import styles from './WorkspaceShell.module.css'

export function WorkspaceShell({ sidebar, header, missionOpen, profileSurface, battleSurface, mapSurface, mapDrawer, reportSurface, detailSurface, detailCountry, onCloseDetail, chatSurface, chatButton, tableTarget, followingTarget, reportTarget, onCloseTable, following, organizations, listMode, chatOpen, animationPaused, onToggleAnimation }: {
  sidebar: ReactNode
  missionOpen?: boolean
  header: ReactNode
  profileSurface?: ReactNode
  battleSurface?: ReactNode
  mapSurface: ReactNode
  mapDrawer?: ReactNode
  reportSurface: ReactNode
  detailSurface: ReactNode
  detailCountry?: string
  onCloseDetail: () => void
  chatSurface: ReactNode
  chatButton: RefObject<HTMLButtonElement>
  tableTarget: RefObject<WindowAnchor>
  followingTarget: RefObject<WindowAnchor>
  reportTarget: RefObject<WindowAnchor>
  onCloseTable: () => void
  following: boolean
  organizations: boolean
  listMode: boolean
  chatOpen: boolean
  animationPaused: boolean
  onToggleAnimation: () => void
}) {
  return (
    <main className={`${skin.theme} ${styles.shell}`} data-workspace-paused={animationPaused}>
      {!battleSurface && <WorkspaceAtmosphere paused={animationPaused} />}
      {!battleSurface && !missionOpen && sidebar}
      <div className={styles.main} data-window-motion-root>
        {profileSurface || battleSurface || header}
        <div className={styles.workspace} hidden={Boolean(profileSurface || battleSurface)}>
          <div className={styles.surface}>
            <section className={styles.mapSurface} hidden={listMode} aria-label="Outbreak map">{mapSurface}{mapDrawer}</section>
            <PatrolPresence target={tableTarget} id={listMode && !following ? 'workspace-report-view' : undefined}
              className={`${skin.frame} ${skin.scroll} ${styles.reports}`} tabIndex={0} aria-label="Report view"
              onKeyDown={event => { if (event.key === 'Escape') onCloseTable() }}>
              {listMode && !following && <>
                {organizations && <div className={styles.tableActions}>
                  <button type="button" className={skin.iconButton} aria-label="Close table" title="Close table" onClick={onCloseTable}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>}
                {reportSurface}
              </>}
            </PatrolPresence>
            <PatrolPresence target={followingTarget} id={listMode && following ? 'workspace-report-view' : undefined}
              className={`${skin.frame} ${skin.scroll} ${styles.reports}`} tabIndex={0} aria-label="Report view">
              {listMode && following && reportSurface}
            </PatrolPresence>
            <PatrolPresence target={reportTarget} className={`${skin.frame} ${styles.detail}`} aria-label="Report detail"
              onKeyDown={event => { if (event.key === 'Escape' && !event.defaultPrevented) onCloseDetail() }}>{detailSurface && <>
              <header className={styles.detailActions}>
                <span>{detailCountry && <MapPin size={16} aria-hidden="true" />}{detailCountry ?? 'Report'}</span>
                <button type="button" className={skin.iconButton} aria-label="Close report" title="Close report" onClick={onCloseDetail}><X size={17} aria-hidden="true" /></button>
              </header>
              <div className={`${skin.scroll} ${styles.detailBody}`} role="region" aria-label="Report content" tabIndex={0}>
                {detailSurface}
              </div>
            </>}</PatrolPresence>
          </div>
          <FieldChatTray open={chatOpen} target={chatButton}>{chatSurface}</FieldChatTray>
        </div>
        {!battleSurface && <WorkspaceEffects mission={missionOpen} paused={animationPaused} onToggle={onToggleAnimation} />}
      </div>
    </main>
  )
}
