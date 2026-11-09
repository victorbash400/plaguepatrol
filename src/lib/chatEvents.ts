import { readChatReply } from './chatHistory'

export const chatStreamType = 'application/x-ndjson'

export const chatTools = {
  open_report: 'Opening report',
  search_reports: 'Searching reports',
  search_organizations: 'Searching organizations',
} as const

export type ChatTool = keyof typeof chatTools

export function isChatTool(name: unknown): name is ChatTool {
  return typeof name === 'string' && Object.hasOwn(chatTools, name)
}

export async function readChatStream(response: Response, onTool: (tool: ChatTool) => void) {
  if (!response.body) throw new Error('Chat response is empty')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += value
      let boundary = buffer.indexOf('\n')
      while (boundary !== -1) {
        const event: unknown = JSON.parse(buffer.slice(0, boundary))
        buffer = buffer.slice(boundary + 1)
        if (!event || typeof event !== 'object' || !('type' in event)) {
          throw new Error('Invalid chat event')
        }
        if (event.type === 'reply') return readChatReply('message' in event ? event.message : undefined)
        if (event.type === 'error') {
          throw new Error('message' in event && typeof event.message === 'string' ? event.message : 'Chat request failed')
        }
        if (event.type === 'tool' && 'name' in event && isChatTool(event.name)) onTool(event.name)
        boundary = buffer.indexOf('\n')
      }
    }
    throw new Error('Chat response ended early. Try again.')
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
