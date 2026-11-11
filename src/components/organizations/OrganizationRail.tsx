import { X } from '../icons'
import { searchOrganizations } from '../../lib/organizations'
import { PatrolSearch } from '../ui/PatrolSearch'
import type { RefObject } from 'react'
import type { WindowAnchor } from '../ui/windowMotion'
import { PatrolPresence } from '../ui/PatrolPresence'
import skin from '../ui/patrol.module.css'
import { OrganizationDirectory } from './OrganizationDirectory'
import styles from './OrganizationRail.module.css'

export function OrganizationRail({ target, open, query, onQuery, onClose }: {
  target: RefObject<WindowAnchor>
  open: boolean
  query: string
  onQuery: (query: string) => void
  onClose: () => void
}) {
  return (
    <PatrolPresence target={target} id="map-organizations-drawer" className={`${skin.frame} ${styles.rail}`} aria-label="Map organizations">{open && <>
      <header className={styles.heading}>
        <h2>Organizations</h2>
        <small>{searchOrganizations(query).length}</small>
        <button className={skin.iconButton} onClick={onClose} aria-label="Close organizations"><X size={16} /></button>
      </header>
      <PatrolSearch query={query} onQuery={onQuery} label="Search organizations" />
      <div className={`${skin.scroll} ${styles.results}`} tabIndex={0} role="region" aria-label="Organization results"><OrganizationDirectory query={query} /></div>
    </>}</PatrolPresence>
  )
}
