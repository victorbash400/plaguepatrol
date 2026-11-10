import { X } from '../icons'
import { PatrolIcon } from '../icons/PatrolIcon'
import styles from './SidebarSearch.module.css'

export function SidebarSearch({ query, onQuery, label = 'Search workspace' }: { query: string; onQuery: (query: string) => void; label?: string }) {
  return (
    <div className={styles.search}>
      <PatrolIcon name="spyglass" />
      <input type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder="Search" aria-label={label} />
      {query && <button type="button" aria-label="Clear search" onClick={() => onQuery('')}><X size={14} /></button>}
    </div>
  )
}
