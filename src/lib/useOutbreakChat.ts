import type { PatrolContext } from './chatPatrol'
import { useEffect, useRef, useState } from 'react'
import { accountScopeHeader } from './account'
import type { ChatMessage } from './outbreaks'

import { chatStreamType, readChatStream } from './chatEvents'
import type { ChatPart } from './chatParts'
import { readChatHistory, type Thread } from './chatHistory'

function newThread(id: number): Thread {
  return { id, title: '', messages: [] }
}

export function useOutbreakChat(accountId: string, selectedId?: string, getPatrol?: () => PatrolContext) {
  const key = 'plaguepatrol:chat:v1:' + accountId
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return { ...readChatHistory(raw), raw, error: '' }
    } catch {
      return { ...readChatHistory(null), raw: null, error: 'Could not load chat history' }
    }
  })
  const [thread, setThread] = useState(initial.thread)
  const [history, setHistory] = useState(initial.history)
  const [error, setError] = useState('')
  const [storageError, setStorageError] = useState(initial.error)
  const [parts, setParts] = useState<ChatPart[]>([])
  const [pending, setPending] = useState(false)
  const saved = useRef(initial.raw)
  const nextId = useRef(Math.max(initial.thread.id, ...initial.history.map(item => item.id)) + 1)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    if (pending || initial.error || (thread === initial.thread && history === initial.history && saved.current === initial.raw)) return
    try {
      const raw = JSON.stringify({ thread, history })
      if (localStorage.getItem(key) !== saved.current) {
        setStorageError('Chat history changed in another tab. Reload to sync.')
        return
      }
      localStorage.setItem(key, raw)
      saved.current = raw
      setStorageError('')
    } catch {
      setStorageError('Could not save chat history')
    }
  }, [key, pending, thread, history, initial])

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
        headers: { 'Content-Type': 'application/json', Accept: chatStreamType, [accountScopeHeader]: accountId },
        body: JSON.stringify({ messages: messages.slice(-13).map(({ role, content }) => ({ role, content })), selectedId: reportId, patrol: getPatrol?.(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
        signal: controller.signal,
      })
      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error || 'Chat request failed')
      }
      const reply = await readChatStream(response, setParts)
      controller.signal.throwIfAborted()
      setThread(current => ({ ...current, messages: [...messages, reply] }))
      return true
    } catch (error) {
      setThread(thread)
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Chat request failed')
      return false
    } finally {
      active.current = null
      setParts([])
      setPending(false)
    }
  }

  return {
    thread, history, error, storageError, pending, parts, reportId, send, switchThread, deleteThread,
    setReportId: (id?: string) => setThread(current => ({ ...current, reportId: id ?? null })),
    rename: (title: string) => setThread(current => ({ ...current, title })),
    cancel: () => active.current?.abort(),
  }
}
