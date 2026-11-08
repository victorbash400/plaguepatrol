import { useEffect, useRef } from 'react'
import type { ChatMessage } from '../../lib/outbreaks'
import styles from './ChatMessages.module.css'

export function ChatMessages({ messages, pending }: { messages: ChatMessage[]; pending: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (host.current) host.current.scrollTop = host.current.scrollHeight
  }, [messages, pending])
  return (
    <div className={styles.messages} role="log" aria-label="Chat messages" ref={host}>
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
      {pending && <p role="status">Waiting for Bedrock</p>}
    </div>
  )
}
