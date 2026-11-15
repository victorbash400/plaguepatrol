import { z } from 'zod'
import { reminderSchema, type Reminder } from './patrolReminders'
import { patrolContextSchema, type PatrolContext } from './chatPatrol'

export const chatTools = {
  show_report_readings: 'Reading field observations',
  propose_reminder: 'Preparing reminder',
  get_patrol_status: 'Checking patrol log',
  recommend_mission: 'Preparing mission recommendation',
  open_report: 'Opening report',
  search_reports: 'Searching reports',
  search_organizations: 'Searching organizations',
} as const

export type ChatTool = keyof typeof chatTools
export type ChatToolResult = 'success' | 'error'
export type MissionRecommendation = {
  type: 'mission-recommendation'
  reportId: string
  title: string
  country: string
  reason: string
}

export type PatrolStatus = { type: 'patrol-status'; patrol: PatrolContext }
export const reportReadingsSchema = z.object({
  type: z.literal('report-readings'),
  reportId: z.string(),
  asOf: z.iso.date(),
  scope: z.string(),
  metrics: z.array(z.object({ label: z.string(), value: z.number() })).min(1),
})
export type ReportReadings = z.infer<typeof reportReadingsSchema>
export type ChatWidget = ReportReadings | MissionRecommendation | PatrolStatus | { type: 'reminder-proposal'; reminder: Reminder }
export type MissionDestination = { reportId: string; country?: string }

export type ChatPart =
  | ChatWidget
  | { type: 'text'; text: string }
  | { type: 'tool'; id: string; name: ChatTool; status: 'running' | ChatToolResult }

export function isChatTool(name: unknown): name is ChatTool {
  return typeof name === 'string' && Object.hasOwn(chatTools, name)
}

export function isChatToolResult(status: unknown): status is ChatToolResult {
  return status === 'success' || status === 'error'
}

export function isFinishedChatPart(value: unknown): value is ChatPart {
  if (!value || typeof value !== 'object' || !('type' in value)) return false
  if (value.type === 'report-readings') return reportReadingsSchema.safeParse(value).success
  if (value.type === 'reminder-proposal') return 'reminder' in value && reminderSchema.safeParse(value.reminder).success
  if (value.type === 'patrol-status') return 'patrol' in value && patrolContextSchema.safeParse(value.patrol).success
  if (value.type === 'mission-recommendation') return 'reportId' in value && typeof value.reportId === 'string' &&
    'title' in value && typeof value.title === 'string' && 'country' in value && typeof value.country === 'string' &&
    'reason' in value && typeof value.reason === 'string'
  if (value.type === 'text') return 'text' in value && typeof value.text === 'string'
  return value.type === 'tool' && 'id' in value && typeof value.id === 'string' &&
    'name' in value && isChatTool(value.name) && 'status' in value && isChatToolResult(value.status)
}
