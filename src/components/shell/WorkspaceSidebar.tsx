import { Bookmark, Bug, Building2, CircleUserRound, House, Layers, LogOut, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { SidebarSearch } from './SidebarSearch'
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
  const [accountOpen, setAccountOpen] = useState(false)
  const [error, setError] = useState('')
  const sidebar = useRef<HTMLElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const avatar = useRef<HTMLButtonElement>(null)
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
        if (event.key === 'Escape') {
          if (accountOpen) {
            setAccountOpen(false)
            avatar.current?.focus()
          } else if (narrow && open) {
            onClose()
          }
        }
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
        <div className={styles.brand}>
          <Bug size={21} /> <span>Plague Patrol</span>
          <button ref={close} className={styles.close} onClick={onClose} aria-label="Close navigation"><PanelLeftClose size={18} /></button>
        </div>
        <div className={styles.panel}>
          <button className={styles.home} aria-pressed={!following && !organizations && !reports && !selected} onClick={() => { onHome(); onClose() }}><House size={24} strokeWidth={1.8} /> Home</button>
          <SidebarSearch query={query} onQuery={onQuery} label={organizations ? 'Search organizations' : 'Search outbreaks'} />
          <nav className={styles.list} aria-label="Workspace">
            <div className={styles.section}>Workspace</div>
            <button className={styles.navigation} aria-expanded={organizationDrawerOpen} aria-label={organizationDrawerOpen ? 'Close organizations' : 'Open organizations'}
              aria-controls={organizationDrawerOpen ? 'map-organizations-drawer' : undefined} onClick={() => { onOrganizations(); onClose() }}>
              <Building2 size={24} strokeWidth={1.8} /><span>Organizations</span>
              {organizationDrawerOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </button>
            <button className={styles.navigation} aria-expanded={reportsOpen} aria-label={reportsOpen ? 'Close outbreaks table' : 'Open outbreaks table'}
              aria-controls={reportsOpen ? 'workspace-report-view' : undefined} onClick={() => { onReports(); onClose() }}>
              <Layers size={24} strokeWidth={1.8} /><span>Outbreaks</span>
              {reportsOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </button>
            <div className={styles.section}>Pinned</div>
            <button className={styles.navigation} aria-pressed={following} title="Following on this device" onClick={onFollowing}><Bookmark size={20} /> Following</button>
            {pinnedItems}
            {children}
          </nav>
          <footer className={styles.footer}>
            {accountOpen && (
              <div className={styles.account}>
                <span>{accountName}</span>
                <button onClick={() => {
                  setError('')
                  void onSignOut().catch(error => setError(error instanceof Error ? error.message : 'Sign out failed'))
                }}><LogOut size={15} /> Sign out</button>
              </div>
            )}
            <button ref={avatar} className={styles.avatar} aria-label="Account menu" aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}><CircleUserRound size={24} strokeWidth={1.8} /></button>
            {error && <span role="alert">{error}</span>}
          </footer>
        </div>
      </aside>
    </>
  )
}
