import { readChatReply } from './chatHistory'
import { isFinishedChatPart, isChatTool, isChatToolResult, type ChatWidget, type ChatPart, type ChatTool, type ChatToolResult } from './chatParts'
import type { ChatMessage } from './outbreaks'

export const chatStreamType = 'application/x-ndjson'

export type ChatProgress =
  | ChatWidget
  | { type: 'text'; text: string }
  | { type: 'tool'; id: string; name: ChatTool }
  | { type: 'tool-result'; id: string; status: ChatToolResult }

export type ChatEvent = ChatProgress | { type: 'reply'; message: ChatMessage } | { type: 'error'; message: string }

export async function readChatStream(response: Response, onParts: (parts: ChatPart[]) => void) {
  if (!response.body) throw new Error('Chat response is empty')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  const parts: ChatPart[] = []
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
        if (event.type === 'reply') {
          const reply = readChatReply('message' in event ? event.message : undefined)
          if (parts.some(part => part.type === 'tool' && part.status === 'running')) {
            throw new Error('Chat tool did not finish. Try again.')
          }
          if (!parts.length) return reply
          if (parts.at(-1)?.type !== 'text') parts.push({ type: 'text', text: reply.content })
          return { ...reply, parts }
        }
        if (event.type === 'error') {
          throw new Error('message' in event && typeof event.message === 'string' ? event.message : 'Chat request failed')
        }
        if (event.type === 'text' && 'text' in event && typeof event.text === 'string') {
          const last = parts.at(-1)
          const text = last?.type === 'text' ? last.text + event.text : event.text
          if (last?.type === 'text') parts[parts.length - 1] = { type: 'text', text }
          else parts.push({ type: 'text', text })
          onParts([...parts])
        }
        if ((event.type === 'report-readings' || event.type === 'mission-recommendation' || event.type === 'patrol-status' || event.type === 'reminder-proposal') && isFinishedChatPart(event)) {
          parts.push(event)
          onParts([...parts])
        }
        if (event.type === 'tool' && 'id' in event && typeof event.id === 'string' && 'name' in event && isChatTool(event.name)) {
          parts.push({ type: 'tool', id: event.id, name: event.name, status: 'running' })
          onParts([...parts])
        }
        if (event.type === 'tool-result' && 'id' in event && typeof event.id === 'string' &&
          'status' in event && isChatToolResult(event.status)) {
          const id = event.id
          const index = parts.findIndex(part => part.type === 'tool' && part.id === id && part.status === 'running')
          const part = parts[index]
          if (part?.type === 'tool') {
            parts[index] = { ...part, status: event.status }
            onParts([...parts])
          }
        }
        boundary = buffer.indexOf('\n')
      }
    }
    throw new Error('Chat response ended early. Try again.')
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
