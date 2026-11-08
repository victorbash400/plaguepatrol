import { Bookmark, ExternalLink, X } from 'lucide-react'
import { reportDate, type Outbreak } from '../../lib/outbreaks'
import { ResponseLinks } from './ResponseLinks'
import styles from './OutbreakDetails.module.css'

export function OutbreakDetails({ report, followed, onFollow, onClose, error }: {
  report: Outbreak
  followed: boolean
  onFollow: () => void
  onClose: () => void
  error?: string
}) {
  return (
    <article className={styles.detail}>
      <header className={styles.heading}><h1>{report.title}</h1><button onClick={onClose} aria-label="Close report"><X size={16} /></button></header>
      <p><time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time> · {report.countries.length ? 'Country-level' : 'Unmapped'}</p>
      {report.countries.length > 0 && <p>{report.countries.map(country => country.name).join(', ')}</p>}
      <a href={report.url} target="_blank" rel="noreferrer">WHO · {report.id}<ExternalLink size={13} /></a>
      <ResponseLinks reportId={report.id} />
      <div className={styles.actions}>
        <button aria-pressed={followed} onClick={onFollow}><Bookmark size={15} />{followed ? 'Unfollow' : 'Follow on device'}</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </article>
  )
}
