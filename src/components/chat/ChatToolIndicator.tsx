import { SquareTerminal } from 'lucide-react'
import { chatTools, type ChatTool } from '../../lib/chatEvents'
import styles from './ChatToolIndicator.module.css'

export function ChatToolIndicator({ tool }: { tool: ChatTool }) {
  return (
    <span className={styles.tool} role="status">
      <SquareTerminal size={14} aria-hidden="true" />
      <strong>{chatTools[tool]}</strong>
    </span>
  )
}
