import { useEffect, useRef } from 'react'
import type { ChatPart } from '../../lib/chatParts'
import type { ChatMessage } from '../../lib/outbreaks'
import { reviewedChatResources } from '../../lib/organizations'
import { ChatLoadingIndicator } from './ChatLoadingIndicator'
import { ChatMessageParts } from './ChatMessageParts'
import { ChatMessageText } from './ChatMessageText'
import { ChatSources } from './ChatSources'
import styles from './ChatMessages.module.css'

export function ChatMessages({ messages, pending, parts, reportIds, onOpenReport }: {
  messages: ChatMessage[]
  pending: boolean
  parts: ChatPart[]
  reportIds: ReadonlySet<string>
  onOpenReport: (id: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const visibleMessages: ChatMessage[] = pending && parts.length
    ? [...messages, { role: 'assistant', content: '', parts }]
    : messages
  useEffect(() => {
    if (following.current && host.current) host.current.scrollTop = host.current.scrollHeight
  }, [messages, pending, parts])
  return (
    <div className={styles.messages} role="log" aria-label="Conversation" ref={host} onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
      following.current = scrollHeight - scrollTop - clientHeight < 80
    }}>
      {visibleMessages.map((message, index) => {
        const resources = message.resources?.length ? reviewedChatResources(message) : []
        return <article key={index} className={message.role === 'user' ? styles.user : styles.assistant}>
          {message.parts ? <ChatMessageParts parts={message.parts} /> : null}
          {message.sources?.length ? <ChatSources label="WHO reports" sources={message.sources.map(source => ({
            ...source,
            onOpen: !pending && reportIds.has(source.id) ? () => onOpenReport(source.id) : undefined,
          }))} /> : null}
          {resources.length ? <ChatSources label="Organizations and resources" sources={resources} /> : null}
          {message.role === 'user' ? <p>{message.content}</p>
            : message.parts ? null : <ChatMessageText text={message.content} />}
        </article>
      })}
      {pending && parts.length === 0 ? <ChatLoadingIndicator /> : null}
    </div>
  )
}
