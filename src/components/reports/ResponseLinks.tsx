import { ExternalLink } from 'lucide-react'
import { responseLinks } from '../../lib/organizations'
import styles from './ResponseLinks.module.css'

export function ResponseLinks({ reportId }: { reportId: string }) {
  const links = responseLinks(reportId)
  if (!links.length) return null

  return (
    <ul className={styles.links} aria-label="Official response resources">
      {links.map(link => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noreferrer">
            {link.label} <ExternalLink size={13} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  )
}
