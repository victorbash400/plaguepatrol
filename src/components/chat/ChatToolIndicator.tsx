import { SquareTerminal } from 'lucide-react'
import { chatTools, type ChatPart } from '../../lib/chatParts'
import styles from './ChatToolIndicator.module.css'

export function ChatToolIndicator({ part }: { part: Extract<ChatPart, { type: 'tool' }> }) {
  const label = chatTools[part.name]
  return (
    <span className={styles.tool} data-status={part.status} role={part.status === 'running' ? 'status' : undefined}>
      <SquareTerminal size={14} aria-hidden="true" />
      <strong>{part.status === 'error' ? label + ' failed' : label}</strong>
    </span>
  )
}
