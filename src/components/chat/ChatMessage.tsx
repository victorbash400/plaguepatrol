import type { ChatPart, MissionDestination } from '../../lib/chatParts'
import type { ChatMessage as Dispatch } from '../../lib/outbreaks'
import { reviewedChatResources } from '../../lib/organizations'
import { PatrolIcon } from '../icons/PatrolIcon'
import { ChatMessageParts } from './ChatMessageParts'
import { ChatMessageText } from './ChatMessageText'
import { ChatSources } from './ChatSources'
import styles from './ChatMessage.module.css'

export function ChatMessage({ accountId, message, pending, reportIds, onOpenReport, onOpenMission }: {
  message: Dispatch
  accountId: string
  pending: boolean
  reportIds: ReadonlySet<string>
  onOpenMission: (mission: MissionDestination) => void
  onOpenReport: (id: string, trigger: HTMLButtonElement) => void
}) {
  const user = message.role === 'user'
  const resources = message.resources?.length ? reviewedChatResources(message) : []

  const parts = message.parts
  const widgets = parts?.filter(part => part.type !== 'text' && part.type !== 'tool')
  const readings = widgets?.flatMap(part => part.type === 'report-readings' ? part.metrics : []) ?? []
  const narrative = parts?.flatMap<ChatPart>(part => {
    if (part.type === 'tool') return [part]
    if (part.type !== 'text') return []
    if (!readings.length) return [part]
    const text = part.text.split('\n').filter(line => !readings.some(({ label, value }) => {
      const digits = String(value)
      const formatted = new Intl.NumberFormat('en-US').format(value)
      return line.toLowerCase().includes(label.toLowerCase()) &&
        line.split(/[^\d,]+/).some(token => token === digits || token === formatted)
    })).join('\n').trim()
    return text ? [{ ...part, text }] : []
  })

  return (
    <article className={styles.message}>
      <div className={styles.avatar}>
        <PatrolIcon name={user ? 'responder' : 'radio'} />
      </div>
      <div className={styles.content}>
        <div className={styles.sender}>{user ? 'You' : 'Wisp'}</div>
        {parts ? <ChatMessageParts accountId={accountId} parts={pending ? parts : narrative ?? []} reportIds={reportIds} onOpenMission={onOpenMission} />
          : user ? <p>{message.content}</p> : <ChatMessageText text={message.content} />}
        {message.sources?.length ? <ChatSources label="Reports" sources={message.sources.map(source => ({
          ...source,
          onOpen: !pending && reportIds.has(source.id) ? (trigger: HTMLButtonElement) => onOpenReport(source.id, trigger) : undefined,
        }))} /> : null}
        {resources.length ? <ChatSources label="Organizations and resources" sources={resources} /> : null}
        {!pending && !!widgets?.length && <ChatMessageParts accountId={accountId} parts={widgets} reportIds={reportIds} onOpenMission={onOpenMission} />}
      </div>
    </article>
  )
}
