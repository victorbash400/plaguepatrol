import type { ReactNode } from 'react'
import skin from '../ui/patrol.module.css'
import { WorkspaceAtmosphere } from './WorkspaceAtmosphere'
import { WorkspaceEffects } from './WorkspaceEffects'
import styles from './WorkspaceShell.module.css'

export function WorkspaceShell({ sidebar, header, mapSurface, mapDrawer, reportSurface, detailSurface, chatSurface, listMode, chatOpen, animationPaused, onToggleAnimation }: {
  sidebar: ReactNode
  header: ReactNode
  mapSurface: ReactNode
  mapDrawer?: ReactNode
  reportSurface: ReactNode
  detailSurface: ReactNode
  chatSurface: ReactNode
  listMode: boolean
  chatOpen: boolean
  animationPaused: boolean
  onToggleAnimation: () => void
}) {
  return (
    <main className={`${skin.theme} ${styles.shell}`}>
      <WorkspaceAtmosphere paused={animationPaused} />
      {sidebar}
      <div className={styles.main}>
        {header}
        <div className={styles.workspace}>
          <div className={styles.surface}>
            <section className={styles.mapSurface} hidden={listMode} aria-label="Outbreak map">{mapSurface}{mapDrawer}</section>
            {listMode && <section id="workspace-report-view" className={`${skin.frame} ${skin.scroll} ${styles.reports}`} tabIndex={0} aria-label="Report view">{reportSurface}</section>}
            {detailSurface && <section className={`${skin.frame} ${skin.scroll} ${styles.detail}`} tabIndex={0} aria-label="Report detail">{detailSurface}</section>}
          </div>
          <aside className={`${skin.frame} ${styles.chat}`} hidden={!chatOpen} aria-label="Field Chat">{chatSurface}</aside>
        </div>
        <WorkspaceEffects paused={animationPaused} onToggle={onToggleAnimation} />
      </div>
    </main>
  )
}
