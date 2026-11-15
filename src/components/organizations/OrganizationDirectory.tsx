import { ExternalLink } from '../icons'
import { PatrolIcon, type PatrolGlyph } from '../icons/PatrolIcon'
import { searchOrganizations } from '../../lib/organizations'
import styles from './OrganizationDirectory.module.css'

const emblems: Record<string, PatrolGlyph> = {
  WHO: 'watchtower',
  IFRC: 'pathogen',
  'Africa CDC': 'outpost',
  PAHO: 'flag',
  ECDC: 'spyglass',
  'U.S. CDC': 'radio',
}

export function OrganizationDirectory({ query }: { query: string }) {
  const results = searchOrganizations(query)
  if (!results.length) return <p className={styles.empty} role="status">No organizations match your search.</p>

  return (
    <ul className={styles.directory} aria-label="Organizations">
      {results.map(item => (
        <li key={item.name}>
          <a href={item.url} target="_blank" rel="noreferrer" className={styles.entry}>
            <PatrolIcon name={emblems[item.acronym] ?? 'outpost'} className={styles.emblem} />
            <span className={styles.region}>{item.area}</span>
            <span className={styles.acronym}>{item.acronym}</span>
            <span className={styles.name}>{item.name}</span>
            <span className={styles.link}>Official site <ExternalLink size={13} aria-hidden="true" /></span>
          </a>
        </li>
      ))}
    </ul>
  )
}
