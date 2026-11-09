import { SquareTerminal } from 'lucide-react'
import styles from './ChatSources.module.css'

export function ChatSources({ label, sources }: { label: string; sources: { id?: string; title: string; url: string }[] }) {
  return (
    <>
      <p className={styles.activity}><SquareTerminal size={14} aria-hidden="true" /> {label}</p>
      <ul className={styles.results} aria-label={label}>
        {sources.map(source => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>
            {source.id && <span>{source.id}</span>}
          </li>
        ))}
      </ul>
    </>
  )
}
