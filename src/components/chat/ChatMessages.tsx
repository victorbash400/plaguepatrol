import { useEffect, useRef } from 'react'
import type { ChatTool } from '../../lib/chatEvents'
import type { ChatMessage } from '../../lib/outbreaks'
import { ChatLoadingIndicator } from './ChatLoadingIndicator'
import { ChatMessageText } from './ChatMessageText'
import { ChatSources } from './ChatSources'
import { ChatToolIndicator } from './ChatToolIndicator'
import styles from './ChatMessages.module.css'

export function ChatMessages({ messages, pending, tool, reportIds, onOpenReport }: {
  messages: ChatMessage[]
  pending: boolean
  tool?: ChatTool
  reportIds: ReadonlySet<string>
  onOpenReport: (id: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  useEffect(() => {
    if (following.current && host.current) host.current.scrollTop = host.current.scrollHeight
  }, [messages, pending, tool])
  return (
    <div className={styles.messages} role="log" aria-label="Conversation" ref={host} onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
      following.current = scrollHeight - scrollTop - clientHeight < 80
    }}>
      {messages.map((message, index) => (
        <article key={index} className={message.role === 'user' ? styles.user : styles.assistant}>
          {message.sources?.length ? <ChatSources label="WHO reports" sources={message.sources.map(source => ({
            ...source,
            onOpen: !pending && reportIds.has(source.id) ? () => onOpenReport(source.id) : undefined,
          }))} /> : null}
          {message.resources?.length ? <ChatSources label="Organizations and resources" sources={message.resources} /> : null}
          {message.role === 'assistant' ? <ChatMessageText text={message.content} /> : <p>{message.content}</p>}
        </article>
      ))}
      {pending && (tool
        ? <ChatToolIndicator tool={tool} />
        : <ChatLoadingIndicator />)}
    </div>
  )
}
