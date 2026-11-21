import type { PatrolContext } from './chatPatrol'
import { useCallback, useEffect, useRef, useState } from 'react'
import { accountScopeHeader } from './account'
import type { ChatMessage } from './outbreaks'
import { chatStreamType, readChatStream } from './chatEvents'
import type { ChatPart } from './chatParts'
import { readChatHistory, readStoredThread, type SavedThread, type Thread, type ThreadSummary } from './chatHistory'

const historyPath = '/api/chat/history'

function newThread(): SavedThread {
  return { id: crypto.randomUUID(), title: '', messages: [], revision: 0, updatedAt: '' }
}

async function historyRequest(accountId: string, path = '', body?: object, signal?: AbortSignal) {
  const response = await fetch(historyPath + path, {
    headers: { [accountScopeHeader]: accountId, ...(body && { 'Content-Type': 'application/json' }) },
    method: body ? 'POST' : 'GET',
    body: body && JSON.stringify(body),
    signal,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'Could not sync chat history.')
  return result
}

async function importThread(accountId: string, thread: Thread, signal: AbortSignal) {
  const { id, ...content } = thread
  const bytes = new TextEncoder().encode(JSON.stringify([id, content]))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  await historyRequest(accountId, '/import-' + hex, { action: 'import', thread: content }, signal)
}

async function getThread(accountId: string, id: string, signal?: AbortSignal) {
  const result = await historyRequest(accountId, '/' + id, undefined, signal)
  const thread = readStoredThread(result.thread)
  if (!thread) throw new Error('Could not read this conversation.')
  return thread
}

export function useOutbreakChat(accountId: string, selectedId?: string, getPatrol?: () => PatrolContext) {
  const [thread, setThread] = useState(newThread)
  const [history, setHistory] = useState<ThreadSummary[]>([])
  const [error, setError] = useState('')
  const [storageError, setStorageError] = useState('')
  const [parts, setParts] = useState<ChatPart[]>([])
  const [pending, setPending] = useState(false)
  const [loading, setLoading] = useState(true)
  const active = useRef<AbortController | null>(null)

  const sync = useCallback(async (restore: boolean, signal: AbortSignal) => {
    setLoading(true)
    setStorageError('')
    try {
      if (restore) {
        const key = 'plaguepatrol:chat:v1:' + accountId
        let raw: string | null = null
        try { raw = localStorage.getItem(key) } catch { /* Account history works without browser storage. */ }
        if (raw) {
          try {
            const { thread: previous, history: archived } = readChatHistory(raw)
            let incomplete = false
            for (const item of [...archived, previous]) {
              signal.throwIfAborted()
              if (!item.messages.length || !item.title.trim()) continue
              try { await importThread(accountId, item, signal) }
              catch { incomplete = true }
            }
            signal.throwIfAborted()
            if (incomplete) setStorageError('Some chats on this device could not be imported.')
            else if (localStorage.getItem(key) === raw) localStorage.removeItem(key)
          } catch {
            if (!signal.aborted) setStorageError('Some chats on this device could not be imported.')
          }
        }
      }
      const { threads } = await historyRequest(accountId, '', undefined, signal) as { threads: ThreadSummary[] }
      signal.throwIfAborted()
      setHistory(threads)
      if (restore && threads.length) {
        const latest = await getThread(accountId, threads[0].id, signal)
        signal.throwIfAborted()
        setThread(latest)
      }
    } catch (cause) {
      if (!signal.aborted) setStorageError(cause instanceof Error ? cause.message : 'Could not load chat history.')
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [accountId])

  useEffect(() => {
    const controller = new AbortController()
    active.current = controller
    void sync(true, controller.signal).finally(() => {
      if (active.current === controller) active.current = null
    })
    return () => {
      controller.abort()
      active.current?.abort()
      active.current = null
    }
  }, [sync])

  const reportId = thread.reportId === undefined ? selectedId : thread.reportId ?? undefined

  function updateHistory(next: SavedThread) {
    const { messages, ...summary } = next
    const preview = (messages.at(-2)?.content ?? '').trim().slice(0, 100)
    setHistory(current => [{ ...summary, preview }, ...current.filter(item => item.id !== next.id)])
  }

  async function manage(task: (signal: AbortSignal) => Promise<void>) {
    if (active.current) return false
    const controller = new AbortController()
    active.current = controller
    setLoading(true)
    setStorageError('')
    try {
      await task(controller.signal)
      return true
    } catch (cause) {
      if (!controller.signal.aborted) setStorageError(cause instanceof Error ? cause.message : 'Could not sync chat history.')
      return false
    } finally {
      if (active.current === controller) active.current = null
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  function switchThread(id?: string) {
    if (active.current) return Promise.resolve(false)
    if (!id || (id === thread.id && !thread.revision)) {
      if (!id) setThread(newThread())
      setError('')
      return Promise.resolve(true)
    }
    return manage(async signal => {
      const next = await getThread(accountId, id, signal)
      signal.throwIfAborted()
      setThread(next)
      setError('')
    })
  }

  async function changeThread(action: 'rename' | 'delete', title?: string) {
    await manage(async signal => {
      await historyRequest(accountId, '/' + thread.id, { action, title, revision: thread.revision }, signal)
      signal.throwIfAborted()
      if (action === 'delete') {
        setThread(newThread())
        setHistory(current => current.filter(item => item.id !== thread.id))
      } else if (title) {
        const next = { ...thread, title, revision: thread.revision + 1, updatedAt: new Date().toISOString() }
        setThread(next)
        updateHistory(next)
      }
      setError('')
    })
  }

  async function send(content: string) {
    if (active.current) return false
    const controller = new AbortController()
    active.current = controller
    const user: ChatMessage = { role: 'user', content }
    const messages = [...thread.messages, user]
    const title = thread.title || content.trim().slice(0, 80)
    const next = { ...thread, title, messages, reportId: reportId ?? null }
    setThread(next)
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: chatStreamType, [accountScopeHeader]: accountId },
        body: JSON.stringify({
          messages: [user], conversation: { id: thread.id, revision: thread.revision },
          selectedId: reportId, patrol: getPatrol?.(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
        signal: controller.signal,
      })
      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error || 'Chat request failed')
      }
      const reply = await readChatStream(response, setParts)
      controller.signal.throwIfAborted()
      const completed = { ...next, messages: [...messages, reply], revision: thread.revision + 1, updatedAt: new Date().toISOString() }
      setThread(completed)
      updateHistory(completed)
      return true
    } catch (cause) {
      setThread(thread)
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Chat request failed')
      return false
    } finally {
      active.current = null
      setParts([])
      setPending(false)
    }
  }

  return {
    thread, history, error, storageError, pending, loading, parts, reportId, send, switchThread,
    refreshHistory: () => manage(async signal => {
      const { threads } = await historyRequest(accountId, '', undefined, signal) as { threads: ThreadSummary[] }
      signal.throwIfAborted()
      setHistory(threads)
    }),
    setReportId: (id?: string) => setThread(current => ({ ...current, reportId: id ?? null })),
    rename: (title: string) => changeThread('rename', title),
    deleteThread: () => changeThread('delete'),
    cancel: () => { if (pending) active.current?.abort() },
  }
}
