import type { ReportReadings } from '../../lib/chatParts'
import styles from './WispWidgets.module.css'

export function FieldReadings({ report }: { report: ReportReadings }) {
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
  const number = new Intl.NumberFormat()
  return (
    <section className={styles.observations} aria-label="Field readings">
      <header>
        <div>
          <p className={styles.location}>Field readings</p>
          <h3>{report.scope}</h3>
          <p><time dateTime={report.asOf}>{date.format(new Date(report.asOf))}</time> · {report.reportId}</p>
        </div>
      </header>
      <table className={styles.resultTable}>
        <thead><tr><th scope="col">Observation</th><th scope="col" className={styles.numeric}>Reported</th></tr></thead>
        <tbody>{report.metrics.map(({ label, value }) => <tr key={label}>
          <th scope="row">{label}</th>
          <td className={styles.numeric}>{number.format(value)}</td>
        </tr>)}</tbody>
      </table>
    </section>
  )
}
