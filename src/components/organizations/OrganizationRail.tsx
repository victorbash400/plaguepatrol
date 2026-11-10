import { X } from '../icons'
import { searchOrganizations } from '../../lib/organizations'
import { SidebarSearch } from '../shell/SidebarSearch'
import { PatrolPresence } from '../ui/PatrolPresence'
import skin from '../ui/patrol.module.css'
import { OrganizationDirectory } from './OrganizationDirectory'
import styles from './OrganizationRail.module.css'

export function OrganizationRail({ open, query, onQuery, onClose }: {
  open: boolean
  query: string
  onQuery: (query: string) => void
  onClose: () => void
}) {
  return (
    <PatrolPresence id="map-organizations-drawer" className={`${skin.frame} ${styles.rail}`} aria-label="Map organizations">{open && <>
      <header className={styles.heading}>
        <h2>Organizations</h2>
        <small>{searchOrganizations(query).length}</small>
        <button className={skin.iconButton} onClick={onClose} aria-label="Close organizations"><X size={16} /></button>
      </header>
      <SidebarSearch query={query} onQuery={onQuery} label="Search organizations" />
      <div className={`${skin.scroll} ${styles.results}`} tabIndex={0} role="region" aria-label="Organization results"><OrganizationDirectory query={query} /></div>
    </>}</PatrolPresence>
  )
}
