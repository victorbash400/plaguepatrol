import { useState, type RefObject } from 'react'
import type { ThreadSummary } from '../../lib/chatHistory'
import { Plus } from '../icons'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import styles from './ChatHistory.module.css'

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function ChatHistory({ target, open, threads, currentId, pending, loading, error, onSelect, onNew, onRetry }: {
  target: RefObject<HTMLButtonElement>
  open: boolean
  threads: ThreadSummary[]
  currentId: string
  pending: boolean
  loading: boolean
  error: string
  onSelect: (id: string) => void
  onNew: () => void
  onRetry: () => void
}) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const matches = threads.filter(thread => (thread.title + ' ' + thread.preview).toLowerCase().includes(query))
  return (
    <PatrolPresence target={target} className={`${skin.frame} ${styles.history}`} aria-label="Chat history">{open && <>
      <h3>Chat history</h3>
      <button className={`${skin.rail} ${styles.create}`} disabled={pending || loading} onClick={onNew}><Plus size={16} /> New chat</button>
      <input type="search" aria-label="Search chats" placeholder="Search chats" value={search} onChange={event => setSearch(event.target.value)} />
      {loading && <p role="status">Loading chats…</p>}
      {error && <p role="alert">{error} <button type="button" onClick={onRetry} disabled={loading}>Retry</button></p>}
      <ul className={styles.items}>
        {matches.map(thread => (
          <li key={thread.id}>
            <button type="button" disabled={pending || loading} aria-current={thread.id === currentId ? 'true' : undefined}
              title={thread.title} onClick={() => onSelect(thread.id)}>
              <span>{thread.title}</span>
              <time dateTime={thread.updatedAt}>{date.format(new Date(thread.updatedAt))}</time>
            </button>
            {thread.preview && thread.preview !== thread.title && <p>{thread.preview}</p>}
          </li>
        ))}
      </ul>
      {!loading && !error && !matches.length && <p>{query ? 'No matching chats.' : 'No saved chats yet.'}</p>}
    </>}</PatrolPresence>
  )
}
