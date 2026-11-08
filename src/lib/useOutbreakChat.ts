import { useEffect, useRef, useState } from 'react'
import type { ChatMessage } from './outbreaks'

type Thread = {
  id: number
  title: string
  messages: ChatMessage[]
  reportId?: string | null
}

function newThread(id: number): Thread {
  return { id, title: '', messages: [] }
}

export function useOutbreakChat(selectedId?: string) {
  const [thread, setThread] = useState(() => newThread(0))
  const [history, setHistory] = useState<Thread[]>([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const nextId = useRef(1)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  const reportId = thread.reportId === undefined ? selectedId : thread.reportId ?? undefined

  function switchThread(id?: number) {
    if (active.current || id === thread.id) return
    const next = history.find(item => item.id === id)
    setHistory([...history.filter(item => item.id !== id), ...(thread.messages.length ? [thread] : [])])
    setThread(next ?? newThread(nextId.current++))
    setError('')
  }

  function deleteThread() {
    if (active.current) return
    setThread(newThread(nextId.current++))
    setError('')
  }

  async function send(content: string) {
    if (active.current) return false
    const controller = new AbortController()
    active.current = controller
    const messages: ChatMessage[] = [...thread.messages, { role: 'user', content }]
    const title = thread.title || content.trim().slice(0, 80)
    setThread({ ...thread, title, messages, reportId: reportId ?? null })
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messages.slice(-13).map(({ role, content }) => ({ role, content })), selectedId: reportId }),
        signal: controller.signal,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Chat request failed')
      setThread(current => ({ ...current, messages: [...messages, result] }))
      return true
    } catch (error) {
      setThread(thread)
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Chat request failed')
      return false
    } finally {
      active.current = null
      setPending(false)
    }
  }

  return {
    thread, history, error, pending, reportId, send, switchThread, deleteThread,
    setReportId: (id?: string) => setThread(current => ({ ...current, reportId: id ?? null })),
    rename: (title: string) => setThread(current => ({ ...current, title })),
    cancel: () => active.current?.abort(),
  }
}
