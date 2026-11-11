import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { PatrolIcon } from '../icons/PatrolIcon'
import { PatrolPresence } from '../ui/PatrolPresence'
import { useWindowMotion } from '../ui/useWindowMotion'
import skin from '../ui/patrol.module.css'
import { PatrolSearch } from '../ui/PatrolSearch'
import type { PatrolProfile } from '../../lib/patrolProfile'
import { WorkspaceAccount } from './WorkspaceAccount'
import { WorkspaceBrand } from './WorkspaceBrand'
import styles from './WorkspaceSidebar.module.css'

const narrowViewport = '(max-width: 760px)'

function subscribeToViewport(onChange: () => void) {
  const media = window.matchMedia(narrowViewport)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function WorkspaceSidebar({ open, navigationButton, onClose, onHome, onFollowing, following, organizations, organizationDrawerOpen, reports, selected, onOrganizations, onReports, query, onQuery, onSignOut, profileOpen, profile, level, levelProgress, onProfile, accountName, followingPreview, children }: {
  open: boolean
  navigationButton: RefObject<HTMLButtonElement>
  onClose: () => void
  onHome: () => void
  onFollowing: (trigger: HTMLButtonElement) => void
  following: boolean
  organizations: boolean
  organizationDrawerOpen: boolean
  reports: boolean
  selected: boolean
  onOrganizations: (trigger: HTMLButtonElement) => void
  onReports: (trigger: HTMLButtonElement) => void
  query: string
  onQuery: (query: string) => void
  onSignOut: () => Promise<void>
  profileOpen: boolean
  profile: PatrolProfile
  level: number
  levelProgress: number
  onProfile: () => void
  accountName: string
  followingPreview: ReactNode
  children: ReactNode
}) {
  const search = useRef<HTMLInputElement>(null)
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
          <button className={`${skin.rail} ${styles.navigation} ${styles.home}`} aria-pressed={!profileOpen && !following && !organizations && !reports && !selected}
            onClick={() => { onHome(); onClose() }}><PatrolIcon name="outpost" /> Home</button>
          <PatrolSearch inputRef={search} query={query} onQuery={onQuery} label={organizations ? 'Search organizations' : 'Search outbreaks'} />
          <PatrolPresence target={search} className={`${skin.scroll} ${styles.results}`} aria-label="Matching outbreak reports">{children}</PatrolPresence>
          <nav className={styles.list} aria-label="Workspace">
            <div className={styles.section}>Workspace</div>
            <button className={`${skin.rail} ${styles.navigation}`} aria-expanded={organizationDrawerOpen} aria-label={organizationDrawerOpen ? 'Close organizations' : 'Open organizations'}
              aria-controls={organizationDrawerOpen ? 'map-organizations-drawer' : undefined} onClick={event => { onOrganizations(event.currentTarget); onClose() }}>
              <PatrolIcon name="watchtower" /><span>Organizations</span>
            </button>
            <button className={`${skin.rail} ${styles.navigation}`} aria-expanded={reportsOpen} aria-label={reportsOpen ? 'Close outbreaks table' : 'Open outbreaks table'}
              aria-controls={reportsOpen ? 'workspace-report-view' : undefined} onClick={event => { onReports(event.currentTarget); onClose() }}>
              <PatrolIcon name="pathogen" /><span>Outbreaks</span>
            </button>
            <div className={styles.section}>Pinned</div>
            <button className={`${skin.rail} ${styles.navigation}`} aria-pressed={following} title="Following on this device" onClick={event => onFollowing(event.currentTarget)}><PatrolIcon name="flag" /> Following</button>
            {followingPreview}
          </nav>
          <WorkspaceAccount profileOpen={profileOpen} profile={profile} level={level} levelProgress={levelProgress} onProfile={onProfile} name={accountName} onSignOut={onSignOut} />
        </div>
      </aside>
    </>
  )
}
