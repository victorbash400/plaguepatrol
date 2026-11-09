import { memo } from 'react'
import type { ChatPart } from '../../lib/chatParts'
import { ChatMessageText } from './ChatMessageText'
import { ChatToolIndicator } from './ChatToolIndicator'

export const ChatMessageParts = memo(function ChatMessageParts({ parts }: { parts: ChatPart[] }) {
  return parts.map((part, index) => part.type === 'text'
    ? <ChatMessageText key={index} text={part.text} />
    : <ChatToolIndicator key={index} part={part} />)
})
