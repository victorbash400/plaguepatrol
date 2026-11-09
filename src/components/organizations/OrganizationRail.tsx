import { X } from 'lucide-react'
import { searchOrganizations } from '../../lib/organizations'
import { SidebarSearch } from '../shell/SidebarSearch'
import { OrganizationDirectory } from './OrganizationDirectory'
import styles from './OrganizationRail.module.css'

export function OrganizationRail({ query, onQuery, onClose }: {
  query: string
  onQuery: (query: string) => void
  onClose: () => void
}) {
  return (
    <aside id="map-organizations-drawer" className={styles.rail} aria-label="Map organizations">
      <header className={styles.heading}>
        <span>Organizations</span>
        <small>{searchOrganizations(query).length}</small>
        <button onClick={onClose} aria-label="Close organizations"><X size={16} /></button>
      </header>
      <SidebarSearch query={query} onQuery={onQuery} label="Search organizations" />
      <div className={styles.results}><OrganizationDirectory query={query} /></div>
    </aside>
  )
}
