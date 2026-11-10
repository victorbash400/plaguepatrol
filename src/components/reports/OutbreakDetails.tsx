import { Bookmark, ExternalLink, X } from '../icons'
import { DiseaseIcon } from '../icons/DiseaseIcon'
import { reportDate, type Outbreak } from '../../lib/outbreaks'
import skin from '../ui/patrol.module.css'
import { ReportObservations } from './ReportObservations'
import { ResponseLinks } from './ResponseLinks'
import styles from './OutbreakDetails.module.css'

export function OutbreakDetails({ report, fetchedAt, diseaseName, followed, onFollow, onClose }: {
  report: Outbreak
  fetchedAt?: string
  followed: boolean
  onFollow: () => void
  onClose: () => void
  diseaseName?: string
}) {
  const target = diseaseName ?? 'report'

  return (
    <article className={styles.detail}>
      <header className={styles.heading}><DiseaseIcon reportId={report.id} /><h1>{report.title}</h1><button className={skin.iconButton} onClick={onClose} aria-label="Close report"><X size={17} /></button></header>
      <p><time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time> · {report.point ? 'Point' : report.countries.length ? 'Country-level' : 'Unmapped'}</p>
      {report.point ? <p>{report.point.name}</p> : report.countries.length > 0 && <p>{report.countries.map(country => country.name).join(', ')}</p>}
      <a href={report.url} target="_blank" rel="noreferrer">WHO · {report.id}<ExternalLink size={13} /></a>
      {fetchedAt && <p>Retrieved <time dateTime={fetchedAt}>{reportDate(fetchedAt)}</time></p>}
      <ReportObservations report={report} />
      <ResponseLinks reportId={report.id} />
      <div className={styles.actions}>
        <button className={skin.rail} aria-pressed={followed} onClick={onFollow}>
          <Bookmark size={15} />{followed ? `Unfollow ${target}` : `Follow ${target} on device`}
        </button>
      </div>
    </article>
  )
}
