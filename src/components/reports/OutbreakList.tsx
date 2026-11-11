import { reportDate, type Outbreak, type OutbreakFeed } from '../../lib/outbreaks'
import { DiseaseIcon } from '../icons/DiseaseIcon'
import styles from './OutbreakList.module.css'

export function OutbreakList({ feed, reports, selectedId, onSelect, loading }: {
  feed?: OutbreakFeed
  reports: Outbreak[]
  selectedId?: string
  onSelect: (id: string, trigger: HTMLButtonElement) => void
  loading: boolean
}) {
  return (
    <>
      {loading && !feed && <p role="status" className={styles.status}>Loading WHO reports</p>}
      {feed && <p className={styles.status}>WHO · {reportDate(feed.fetchedAt)}{feed.stale ? ' · Cached' : ''}</p>}
      <ul className={styles.list}>
        {reports.map(report => (
          <li key={report.id}>
            <button className={styles.report} aria-pressed={selectedId === report.id} onClick={event => onSelect(report.id, event.currentTarget)}>
              <DiseaseIcon reportId={report.id} />
              <span>{report.title}<time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
