import { reportPublisher } from '../../lib/outbreaks'
import styles from './WispWidgets.module.css'

export function ChatSources({ label, sources }: { label: string; sources: { id?: string; title: string; url: string; onOpen?: (trigger: HTMLButtonElement) => void }[] }) {
  const reports = sources.some(source => source.id)
  return (
    <details className={styles.sourceRegister}>
      <summary>{label} <span>{sources.length}</span></summary>
      <table className={styles.resultTable} aria-label={label}>
        <thead><tr><th scope="col">{reports ? 'Report title' : 'Resource'}</th><th scope="col">{reports ? 'Source ID' : 'Link'}</th></tr></thead>
        <tbody>{sources.map(source => (
          <tr key={source.url}>
            <th scope="row">{source.onOpen
              ? <button type="button" onClick={event => source.onOpen?.(event.currentTarget)}>{source.title}</button>
              : source.title}</th>
            <td><a href={source.url} target="_blank" rel="noreferrer"
              aria-label={source.id ? `Open ${reportPublisher(source.id)} source ${source.id}` : `Open ${source.title}`}>
              {source.id ?? 'Open'} <span aria-hidden="true">↗</span>
            </a></td>
          </tr>
        ))}</tbody>
      </table>
    </details>
  )
}
