import { useEffect, useRef, useState } from 'react'
import type { ChatMessage, Outbreak } from '../../lib/outbreaks'
import { ChatComposer } from './ChatComposer'
import { ChatHeader } from './ChatHeader'
import { ChatMessages } from './ChatMessages'
import styles from './OutbreakChat.module.css'

export function OutbreakChat({ report, onClose }: { report?: Outbreak; onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  async function send(content: string) {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    const history: ChatMessage[] = [...messages.slice(-12), { role: 'user', content }]
    setMessages(history)
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), selectedId: report?.id }),
        signal: controller.signal,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Chat request failed')
      if (active.current === controller) setMessages([...history, result])
    } catch (error) {
      if (active.current === controller) setMessages(history.slice(0, -1))
      if (active.current === controller && !controller.signal.aborted) setError(error instanceof Error ? error.message : 'Chat request failed')
    } finally {
      if (active.current === controller) {
        active.current = null
        setPending(false)
      }
    }
  }

  return (
    <section className={styles.chat} aria-label="Outbreak chat">
      <ChatHeader onClose={onClose} onNew={() => {
        active.current?.abort()
        active.current = null
        setMessages([])
        setPending(false)
        setError('')
      }} />
      <ChatMessages messages={messages} pending={pending} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <ChatComposer pending={pending} onSend={send} onCancel={() => active.current?.abort()} reportTitle={report?.title} />
    </section>
  )
}
