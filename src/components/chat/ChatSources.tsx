import { SquareTerminal } from 'lucide-react'
import type { ChatMessage } from '../../lib/outbreaks'
import styles from './ChatSources.module.css'

export function ChatSources({ sources }: { sources: NonNullable<ChatMessage['sources']> }) {
  return (
    <>
      <p className={styles.activity}><SquareTerminal size={14} aria-hidden="true" /> WHO reports</p>
      <ul className={styles.results} aria-label="WHO sources">
        {sources.map(source => (
          <li key={source.id}>
            <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>
            <span>{source.id}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
