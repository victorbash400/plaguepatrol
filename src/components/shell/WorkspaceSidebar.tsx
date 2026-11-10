import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { PatrolIcon } from '../icons/PatrolIcon'
import { useWindowMotion } from '../ui/useWindowMotion'
import skin from '../ui/patrol.module.css'
import { SidebarSearch } from './SidebarSearch'
import { WorkspaceAccount } from './WorkspaceAccount'
import { WorkspaceBrand } from './WorkspaceBrand'
import styles from './WorkspaceSidebar.module.css'

const narrowViewport = '(max-width: 760px)'

function subscribeToViewport(onChange: () => void) {
  const media = window.matchMedia(narrowViewport)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function WorkspaceSidebar({ open, navigationButton, onClose, onHome, onFollowing, followingButton, following, organizations, organizationDrawerOpen, reports, selected, onOrganizations, onReports, query, onQuery, onSignOut, accountName, followingPreview, children }: {
  open: boolean
  navigationButton: RefObject<HTMLButtonElement>
  onClose: () => void
  onHome: () => void
  onFollowing: () => void
  followingButton: RefObject<HTMLButtonElement>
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
  followingPreview: ReactNode
  children: ReactNode
}) {
  const close = useRef<HTMLButtonElement>(null)
  const narrow = useSyncExternalStore(subscribeToViewport, () => window.matchMedia(narrowViewport).matches, () => false)
  const [retained, setRetained] = useState(open)
  if (open && !retained) setRetained(true)
  const sidebar = useWindowMotion<HTMLElement>(open, narrow && (open || retained), navigationButton, () => setRetained(false))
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
      <button className={styles.scrim} data-open={open} disabled={!open} onClick={onClose} tabIndex={-1} aria-label="Close navigation" />
      <aside ref={sidebar} className={styles.sidebar} data-visible={open || retained} aria-label="Navigation" aria-hidden={(narrow && !open) || undefined} onKeyDown={event => {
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
            <button className={`${skin.rail} ${styles.navigation}`} ref={followingButton} aria-pressed={following} title="Following on this device" onClick={onFollowing}><PatrolIcon name="flag" /> Following</button>
            {followingPreview}
          </nav>
          <WorkspaceAccount name={accountName} onSignOut={onSignOut} />
        </div>
      </aside>
    </>
  )
}
