import { ClipboardCheck, Flag } from 'lucide-react'
import { Bookmark, ExternalLink } from '../icons'
import { DiseaseIcon } from '../icons/DiseaseIcon'
import { reportDate, reportPublisher, reportScope, type Outbreak } from '../../lib/outbreaks'
import skin from '../ui/patrol.module.css'
import { ReportObservations } from './ReportObservations'
import { ResponseLinks } from './ResponseLinks'
import styles from './OutbreakDetails.module.css'

export function OutbreakDetails({ report, fetchedAt, diseaseName, followed, onFollow, onBattle, onFieldwork }: {
  report: Outbreak
  fetchedAt?: string
  followed: boolean
  onFollow: () => void
  onFieldwork?: () => void
  onBattle: () => void
  diseaseName?: string
}) {
  const target = diseaseName ?? 'report'
  const scope = reportScope(report.id)
  const locations = report.point?.name ?? report.countries.map(country => country.name).join(', ')

  return (
    <article className={styles.detail}>
      <header className={styles.heading}><DiseaseIcon reportId={report.id} /><h1>{report.title}</h1></header>
      <dl className={styles.context}>
        <div><dt>Published</dt><dd><time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time></dd></div>
        <div><dt>Location</dt><dd>{locations || 'Not mapped'}</dd></div>
        <div><dt>{scope ? 'Report type' : 'Coverage'}</dt><dd>{scope ?? (report.point ? 'Specific location' : report.countries.length ? 'Country-level' : 'Not mapped')}</dd></div>
      </dl>
      <ReportObservations report={report} />
      <div className={styles.sources}>
        <a href={report.url} target="_blank" rel="noreferrer">{reportPublisher(report.id)} report <ExternalLink size={13} aria-hidden="true" /></a>
        <p>{report.id}{fetchedAt && <> · Retrieved <time dateTime={fetchedAt}>{reportDate(fetchedAt)}</time></>}</p>
        <ResponseLinks reportId={report.id} />
      </div>
      <div className={styles.actions}>
        <button className={skin.rail} aria-pressed={followed} aria-label={followed ? `Unfollow ${target}` : `Follow ${target} on device`} onClick={onFollow}>
          <Bookmark size={15} aria-hidden="true" />{followed ? 'Unfollow' : 'Follow'}
        </button>
        <button type="button" className={skin.rail} onClick={onBattle}>
          <Flag size={15} aria-hidden="true" /> Go to battlefield
        </button>
        {onFieldwork && <button type="button" className={skin.rail} id="open-real-world-mission" onClick={onFieldwork}>
          <ClipboardCheck size={15} aria-hidden="true" /> Real-world mission
        </button>}
      </div>
    </article>
  )
}
