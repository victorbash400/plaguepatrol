import { useEffect, useRef } from 'react'
import type { ChatPart } from '../../lib/chatParts'
import type { ChatMessage } from '../../lib/outbreaks'
import { ChatLoadingIndicator } from './ChatLoadingIndicator'
import { ChatMessage as Dispatch } from './ChatMessage'
import styles from './ChatMessages.module.css'

export function ChatMessages({ messages, pending, parts, reportIds, onOpenReport }: {
  messages: ChatMessage[]
  pending: boolean
  parts: ChatPart[]
  reportIds: ReadonlySet<string>
  onOpenReport: (id: string, trigger: HTMLButtonElement) => void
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
      {visibleMessages.map((message, index) => <Dispatch key={index} message={message}
        pending={pending} reportIds={reportIds} onOpenReport={onOpenReport} />)}
      {pending && parts.length === 0 ? <ChatLoadingIndicator /> : null}
    </div>
  )
}
