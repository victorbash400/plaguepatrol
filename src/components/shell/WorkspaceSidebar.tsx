import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { PatrolIcon } from '../icons/PatrolIcon'
import skin from '../ui/patrol.module.css'
import { SidebarSearch } from './SidebarSearch'
import { WorkspaceAccount } from './WorkspaceAccount'
import { WorkspaceAmbience } from './WorkspaceAmbience'
import { WorkspaceBrand } from './WorkspaceBrand'
import styles from './WorkspaceSidebar.module.css'

const narrowViewport = '(max-width: 760px)'

function subscribeToViewport(onChange: () => void) {
  const media = window.matchMedia(narrowViewport)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function WorkspaceSidebar({ open, onClose, onHome, onFollowing, following, organizations, organizationDrawerOpen, reports, selected, onOrganizations, onReports, query, onQuery, onSignOut, accountName, pinnedItems, children }: {
  open: boolean
  onClose: () => void
  onHome: () => void
  onFollowing: () => void
  following: boolean
  organizations: boolean
  organizationDrawerOpen: boolean
  reports: boolean
  selected: boolean
  onOrganizations: () => void
  onReports: () => void
  query: string
  onQuery: (query: string) => void
  onSignOut: () => Promise<void>
  accountName: string
  pinnedItems: ReactNode
  children: ReactNode
}) {
  const sidebar = useRef<HTMLElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const narrow = useSyncExternalStore(subscribeToViewport, () => window.matchMedia(narrowViewport).matches, () => false)
  const reportsOpen = reports && !organizations && !following

  useEffect(() => {
    if (sidebar.current) sidebar.current.inert = narrow && !open
    if (!narrow || !open) return
    const trigger = document.activeElement
    close.current?.focus()
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [narrow, open])
  return (
    <>
      {open && <button className={styles.scrim} onClick={onClose} tabIndex={-1} aria-label="Close navigation" />}
      <aside ref={sidebar} className={styles.sidebar} data-open={open} aria-label="Navigation" onKeyDown={event => {
        if (event.key === 'Escape' && narrow && open) onClose()
        if (narrow && open && event.key === 'Tab') {
          const controls = Array.from(sidebar.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)') ?? [])
            .filter(element => element.getClientRects().length > 0)
          const first = controls[0]
          const last = controls.at(-1)
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }
      }}>
        <WorkspaceBrand close={close} onClose={onClose} />
        <div className={styles.panel}>
          <button className={`${skin.rail} ${styles.navigation} ${styles.home}`} aria-pressed={!following && !organizations && !reports && !selected}
            onClick={() => { onHome(); onClose() }}><PatrolIcon name="outpost" /> Home</button>
          <SidebarSearch query={query} onQuery={onQuery} label={organizations ? 'Search organizations' : 'Search outbreaks'} />
          {children && <section className={styles.results} aria-label="Matching outbreak reports">{children}</section>}
          <nav className={styles.list} aria-label="Workspace">
            <div className={styles.section}>Workspace</div>
            <button className={`${skin.rail} ${styles.navigation}`} aria-expanded={organizationDrawerOpen} aria-label={organizationDrawerOpen ? 'Close organizations' : 'Open organizations'}
              aria-controls={organizationDrawerOpen ? 'map-organizations-drawer' : undefined} onClick={() => { onOrganizations(); onClose() }}>
              <PatrolIcon name="watchtower" /><span>Organizations</span>
            </button>
            <button className={`${skin.rail} ${styles.navigation}`} aria-expanded={reportsOpen} aria-label={reportsOpen ? 'Close outbreaks table' : 'Open outbreaks table'}
              aria-controls={reportsOpen ? 'workspace-report-view' : undefined} onClick={() => { onReports(); onClose() }}>
              <PatrolIcon name="pathogen" /><span>Outbreaks</span>
            </button>
            <div className={styles.section}>Pinned</div>
            <button className={`${skin.rail} ${styles.navigation}`} aria-pressed={following} title="Following on this device" onClick={onFollowing}><PatrolIcon name="flag" /> Following</button>
            {pinnedItems}
          </nav>
          <WorkspaceAmbience />
          <WorkspaceAccount name={accountName} onSignOut={onSignOut} />
        </div>
      </aside>
    </>
  )
}
