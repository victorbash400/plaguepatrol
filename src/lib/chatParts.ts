export const chatTools = {
  open_report: 'Opening report',
  search_reports: 'Searching reports',
  search_organizations: 'Searching organizations',
} as const

export type ChatTool = keyof typeof chatTools
export type ChatToolResult = 'success' | 'error'
export type ChatPart =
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
  if (value.type === 'text') return 'text' in value && typeof value.text === 'string'
  return value.type === 'tool' && 'id' in value && typeof value.id === 'string' &&
    'name' in value && isChatTool(value.name) && 'status' in value && isChatToolResult(value.status)
}
