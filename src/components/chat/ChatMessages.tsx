import type { MissionDestination } from '../../lib/chatParts'
import { useEffect, useRef } from 'react'
import type { ChatPart } from '../../lib/chatParts'
import type { ChatMessage } from '../../lib/outbreaks'
import { ChatLoadingIndicator } from './ChatLoadingIndicator'
import { ChatMessage as Dispatch } from './ChatMessage'
import styles from './ChatMessages.module.css'

export function ChatMessages({ accountId, messages, pending, parts, reportIds, onOpenReport, onOpenMission }: {
  messages: ChatMessage[]
  accountId: string
  pending: boolean
  parts: ChatPart[]
  reportIds: ReadonlySet<string>
  onOpenMission: (mission: MissionDestination) => void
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
      {visibleMessages.map((message, index) => <Dispatch accountId={accountId} key={index} message={message}
        pending={pending && index === messages.length} reportIds={reportIds} onOpenReport={onOpenReport} onOpenMission={onOpenMission} />)}
      {pending && parts.length === 0 ? <ChatLoadingIndicator /> : null}
    </div>
  )
}
