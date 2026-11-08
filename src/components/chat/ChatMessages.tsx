import { useEffect, useRef } from 'react'
import type { ChatMessage } from '../../lib/outbreaks'
import { ChatLoadingIndicator } from './ChatLoadingIndicator'
import styles from './ChatMessages.module.css'

export function ChatMessages({ messages, pending }: { messages: ChatMessage[]; pending: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  useEffect(() => {
    if (following.current && host.current) host.current.scrollTop = host.current.scrollHeight
  }, [messages, pending])
  return (
    <div className={styles.messages} role="log" aria-label="Conversation" ref={host} onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
      following.current = scrollHeight - scrollTop - clientHeight < 80
    }}>
      {messages.map((message, index) => (
        <article key={index} className={message.role === 'user' ? styles.user : styles.assistant}>
          <p>{message.content}</p>
          {!!message.sources?.length && (
            <details>
              <summary>WHO reports in context</summary>
              <ul>{message.sources.map(source => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>)}</ul>
            </details>
          )}
        </article>
      ))}
      {pending && <ChatLoadingIndicator />}
    </div>
  )
}
