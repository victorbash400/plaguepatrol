import { reportDate, reportPublisher, reportScope, type Outbreak } from '../../lib/outbreaks'
import { DiseaseIcon } from '../icons/DiseaseIcon'
import table from '../ui/WorkspaceTable.module.css'
import styles from './OutbreakTable.module.css'

export function OutbreakTable({ reports, selectedId, onSelect }: {
  reports: Outbreak[]
  selectedId?: string
  onSelect: (id: string, trigger: HTMLButtonElement) => void
}) {
  return (
    <table className={`${table.table} ${styles.table}`} aria-label="Outbreak reports">
      <thead>
        <tr><th scope="col">Report</th><th scope="col">Location</th><th scope="col">Published</th><th scope="col">Source</th></tr>
      </thead>
      <tbody>
        {reports.map(report => (
          <tr key={report.id} data-selected={selectedId === report.id}>
            <th scope="row"><button aria-pressed={selectedId === report.id} onClick={event => onSelect(report.id, event.currentTarget)}>
              <DiseaseIcon reportId={report.id} /><span>{report.title}</span>
            </button></th>
            <td>{report.point?.name || report.countries.map(country => country.name).join(', ') || reportScope(report.id) || 'Location not mapped'}</td>
            <td><time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time></td>
            <td><a href={report.url} target="_blank" rel="noreferrer">{reportPublisher(report.id)}</a></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
