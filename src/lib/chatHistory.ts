import { matchesReportUrl, normalizeReportSource, type ChatMessage } from './outbreaks'
import { isFinishedChatPart } from './chatParts'

export type Thread = {
  id: number
  title: string
  messages: ChatMessage[]
  reportId?: string | null
}

export type ChatHistory = { thread: Thread; history: Thread[] }

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object'
}

function message(value: unknown, role: ChatMessage['role']): value is ChatMessage {
  return record(value) && value.role === role && typeof value.content === 'string' &&
    (value.parts === undefined || (role === 'assistant' && Array.isArray(value.parts) && value.parts.every(isFinishedChatPart))) &&
    (value.sources === undefined || (Array.isArray(value.sources) && value.sources.every(source =>
      record(source) && typeof source.id === 'string' && typeof source.title === 'string' &&
      matchesReportUrl(source.id, source.url),
    ))) &&
    (value.resources === undefined || (Array.isArray(value.resources) && value.resources.every(resource =>
      record(resource) && typeof resource.title === 'string' && typeof resource.url === 'string' &&
      URL.parse(resource.url)?.protocol === 'https:',
    )))
}

function thread(value: unknown): value is Thread {
  return record(value) && typeof value.id === 'number' && Number.isSafeInteger(value.id) && value.id >= 0 &&
    typeof value.title === 'string' &&
    (value.reportId == null || typeof value.reportId === 'string') &&
    Array.isArray(value.messages) && value.messages.length % 2 === 0 &&
    value.messages.every((item, index) => message(item, index % 2 ? 'assistant' : 'user'))
}

function normalizeSources(message: ChatMessage): ChatMessage {
  return message.sources ? { ...message, sources: message.sources.map(normalizeReportSource) } : message
}

function normalizeThread(thread: Thread): Thread {
  return { ...thread, messages: thread.messages.map(normalizeSources) }
}

export function readChatHistory(raw: string | null): ChatHistory {
  if (raw === null) return { thread: { id: 0, title: '', messages: [] }, history: [] }
  const value: unknown = JSON.parse(raw)
  if (!record(value) || !thread(value.thread) || !Array.isArray(value.history) || !value.history.every(thread)) {
    throw new Error('Invalid chat history')
  }
  const ids = [value.thread.id, ...value.history.map(item => item.id)]
  if (new Set(ids).size !== ids.length) throw new Error('Invalid chat history')
  return { thread: normalizeThread(value.thread), history: value.history.map(normalizeThread) }
}

export function readChatReply(value: unknown) {
  if (!message(value, 'assistant') || !value.content.trim()) throw new Error('Invalid chat reply')
  return normalizeSources(value)
}
