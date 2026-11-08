import { X } from 'lucide-react'
import { reportDate, type Outbreak, type OutbreakFeed } from '../../lib/outbreaks'
import styles from './OutbreakList.module.css'

export function OutbreakList({ feed, reports, selectedId, country, onClearCountry, onSelect, loading }: {
  feed?: OutbreakFeed
  reports: Outbreak[]
  selectedId?: string
  country?: string
  onClearCountry: () => void
  onSelect: (id: string) => void
  loading: boolean
}) {
  return (
    <>
      {country && <button className={styles.country} aria-label={`Clear ${country} filter`} onClick={onClearCountry}>{country}<X size={13} /></button>}
      {loading && !feed && <p role="status" className={styles.status}>Loading WHO reports</p>}
      {feed && <p className={styles.status}>WHO · {reportDate(feed.fetchedAt)}{feed.stale ? ' · Cached' : ''}</p>}
      <ul className={styles.list}>
        {reports.map(report => (
          <li key={report.id}>
            <button className={styles.report} aria-pressed={selectedId === report.id} onClick={() => onSelect(report.id)}>
              <span>{report.title}</span>
              <time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
