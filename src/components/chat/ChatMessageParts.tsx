import { FieldReadings } from './FieldReadings'
import { ReminderDispatch } from './ReminderDispatch'
import { memo } from 'react'
import type { ChatPart, MissionDestination } from '../../lib/chatParts'
import { ChatMessageText } from './ChatMessageText'
import { ChatToolIndicator } from './ChatToolIndicator'
import { PatrolStatus } from './PatrolStatus'
import { MissionRecommendation } from './MissionRecommendation'

export const ChatMessageParts = memo(function ChatMessageParts({ accountId, parts, reportIds, onOpenMission }: {
  accountId: string
  parts: ChatPart[]
  reportIds: ReadonlySet<string>
  onOpenMission: (mission: MissionDestination) => void
}) {
  return parts.map((part, index) => {
    if (part.type === 'text') return <ChatMessageText key={index} text={part.text} />
    if (part.type === 'tool') return <ChatToolIndicator key={index} part={part} />
    if (part.type === 'report-readings') return <FieldReadings key={index} report={part} />
    if (part.type === 'reminder-proposal') return <ReminderDispatch key={part.reminder.id} proposal={part.reminder} accountId={accountId} />
    if (part.type === 'patrol-status') {
      const active = part.patrol.active
      return <PatrolStatus key={index} status={part}
        onResume={active && reportIds.has(active.reportId) ? () => onOpenMission(active) : undefined} />
    }
    return <MissionRecommendation key={index} mission={part}
      onOpen={reportIds.has(part.reportId) ? () => onOpenMission(part) : undefined} />
  })
})
