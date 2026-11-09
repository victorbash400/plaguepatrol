import type { ReactNode } from 'react'
import styles from './WorkspaceShell.module.css'

export function WorkspaceShell({ sidebar, header, mapSurface, mapDrawer, reportSurface, detailSurface, chatSurface, listMode, chatOpen }: {
  sidebar: ReactNode
  header: ReactNode
  mapSurface: ReactNode
  mapDrawer?: ReactNode
  reportSurface: ReactNode
  detailSurface: ReactNode
  chatSurface: ReactNode
  listMode: boolean
  chatOpen: boolean
}) {
  return (
    <main className={styles.shell}>
      {sidebar}
      <div className={styles.main}>
        {header}
        <div className={styles.workspace}>
          <div className={styles.surface}>
            <section className={styles.mapSurface} hidden={listMode} aria-label="Outbreak map">{mapSurface}{mapDrawer}</section>
            {listMode && <section id="workspace-report-view" className={styles.reports} aria-label="Report view">{reportSurface}</section>}
            {detailSurface && <section className={styles.detail} aria-label="Report detail">{detailSurface}</section>}
          </div>
          <aside className={styles.chat} hidden={!chatOpen} aria-label="Chat">{chatSurface}</aside>
        </div>
      </div>
    </main>
  )
}
