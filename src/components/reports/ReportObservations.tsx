import { reportDate, type Outbreak } from '../../lib/outbreaks'
import { reportObservations } from '../../lib/reportObservations'
import styles from './ReportObservations.module.css'

const format = new Intl.NumberFormat('en')

export function ReportObservations({ report }: { report: Outbreak }) {
  const group = reportObservations(report)
  if (!group) return null

  return (
    <section className={styles.observations} aria-label="Reported figures">
      <h2 className={styles.heading}>Reported figures</h2>
      <p>{group.scope} · As of <time dateTime={group.asOf}>{reportDate(group.asOf)}</time></p>
      <dl>
        {group.metrics.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt><dd>{format.format(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
