import type { ChatMessage as Dispatch } from '../../lib/outbreaks'
import { reviewedChatResources } from '../../lib/organizations'
import { PatrolIcon } from '../icons/PatrolIcon'
import { ChatMessageParts } from './ChatMessageParts'
import { ChatMessageText } from './ChatMessageText'
import { ChatSources } from './ChatSources'
import styles from './ChatMessage.module.css'

export function ChatMessage({ message, pending, reportIds, onOpenReport }: {
  message: Dispatch
  pending: boolean
  reportIds: ReadonlySet<string>
  onOpenReport: (id: string) => void
}) {
  const user = message.role === 'user'
  const resources = message.resources?.length ? reviewedChatResources(message) : []

  return (
    <article className={styles.message}>
      <div className={styles.avatar}>
        <PatrolIcon name={user ? 'responder' : 'radio'} />
      </div>
      <div className={styles.content}>
        <div className={styles.sender}>{user ? 'You' : 'Dispatch'}</div>
        {message.parts ? <ChatMessageParts parts={message.parts} /> : null}
        {message.sources?.length ? <ChatSources label="WHO reports" sources={message.sources.map(source => ({
          ...source,
          onOpen: !pending && reportIds.has(source.id) ? () => onOpenReport(source.id) : undefined,
        }))} /> : null}
        {resources.length ? <ChatSources label="Organizations and resources" sources={resources} /> : null}
        {user ? <p>{message.content}</p> : message.parts ? null : <ChatMessageText text={message.content} />}
      </div>
    </article>
  )
}
