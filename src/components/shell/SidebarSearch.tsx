import { Search, X } from 'lucide-react'
import styles from './SidebarSearch.module.css'

export function SidebarSearch({ query, onQuery, label = 'Search workspace' }: { query: string; onQuery: (query: string) => void; label?: string }) {
  return (
    <div className={styles.search}>
      <Search size={18} aria-hidden="true" />
      <input type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder="Search" aria-label={label} />
      {query && <button type="button" aria-label="Clear search" onClick={() => onQuery('')}><X size={14} /></button>}
    </div>
  )
}
