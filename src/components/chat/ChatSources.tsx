import { ExternalLink, SquareTerminal } from '../icons'
import { reportPublisher } from '../../lib/outbreaks'
import styles from './ChatSources.module.css'

export function ChatSources({ label, sources }: { label: string; sources: { id?: string; title: string; url: string; onOpen?: (trigger: HTMLButtonElement) => void }[] }) {
  return (
    <>
      <p className={styles.activity}><SquareTerminal size={14} aria-hidden="true" /> {label}</p>
      <ul className={styles.results} aria-label={label}>
        {sources.map(source => (
          <li key={source.url}>
            {source.onOpen
              ? <button type="button" onClick={event => source.onOpen?.(event.currentTarget)}>{source.title}</button>
              : <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>}
            {source.id && <a className={styles.citation} href={source.url} target="_blank" rel="noreferrer"
              aria-label={`Open ${reportPublisher(source.id)} source ${source.id}`}>{source.id}<ExternalLink size={12} aria-hidden="true" /></a>}
          </li>
        ))}
      </ul>
    </>
  )
}
