import { Bookmark, Bug, Building2, CircleUserRound, House, Layers, LogOut, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SidebarSearch } from './SidebarSearch'
import styles from './WorkspaceSidebar.module.css'

export function WorkspaceSidebar({ open, onClose, onHome, onFollowing, following, organizations, reports, onOrganizations, onReports, query, onQuery, onSignOut, accountName, pinnedItems, children }: {
  open: boolean
  onClose: () => void
  onHome: () => void
  onFollowing: () => void
  following: boolean
  organizations: boolean
  reports: boolean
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

  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 760px)').matches) return
    const trigger = document.activeElement
    close.current?.focus()
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [open])
  return (
    <>
      {open && <button className={styles.scrim} onClick={onClose} tabIndex={-1} aria-label="Close navigation" />}
      <aside ref={sidebar} className={styles.sidebar} data-open={open} aria-label="Navigation" onKeyDown={event => {
        if (event.key === 'Escape') {
          setAccountOpen(false)
          onClose()
        }
        if (open && event.key === 'Tab' && window.matchMedia('(max-width: 760px)').matches) {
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
          <button className={styles.home} aria-pressed={!following && !organizations && !reports} onClick={() => { onHome(); onClose() }}><House size={24} strokeWidth={1.8} /> Home</button>
          <SidebarSearch query={query} onQuery={onQuery} />
          <nav className={styles.list} aria-label="Workspace">
            <div className={styles.section}>Workspace</div>
            <button className={styles.navigation} aria-expanded={organizations} onClick={() => { onOrganizations(); onClose() }}>
              <Building2 size={24} strokeWidth={1.8} /><span>Organizations</span>
              {organizations ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </button>
            <button className={styles.navigation} aria-expanded={reports && !organizations && !following} onClick={() => { onReports(); onClose() }}>
              <Layers size={24} strokeWidth={1.8} /><span>Outbreaks</span>
              {reports && !organizations && !following ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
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
            <button aria-label="Account menu" aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}><CircleUserRound size={24} strokeWidth={1.8} /></button>
            {error && <span role="alert">{error}</span>}
          </footer>
        </div>
      </aside>
    </>
  )
}
