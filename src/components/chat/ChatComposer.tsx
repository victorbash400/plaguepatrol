import { MapPin, Mic, Plus, Send, Square } from '../icons'
import skin from '../ui/patrol.module.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Outbreak } from '../../lib/outbreaks'
import { useVoiceDraft } from './useVoiceDraft'
import { VoiceRecording } from './VoiceRecording'
import { ChatReferencePicker } from './ChatReferencePicker'
import styles from './ChatComposer.module.css'

export function ChatComposer({ accountId, onSend, onCancel, pending, loading, error, open, report, reports, onSelect, onOpenMap }: {
  accountId: string
  onSend: (value: string) => Promise<boolean>
  onCancel: () => void
  pending: boolean
  loading: boolean
  error: string
  open: boolean
  report?: Outbreak
  reports: Outbreak[]
  onSelect: (report?: Outbreak, trigger?: HTMLElement) => void
  onOpenMap: (report: Outbreak, trigger: HTMLElement) => void
}) {
  const [failedDraft, setFailedDraft] = useState<{ text: string; reportId?: string }>()
  const [draft, setDraft] = useState('')
  const [picking, setPicking] = useState(false)
  const selectButton = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const wasOpen = useRef(open)
  const voice = useVoiceDraft(accountId, text => {
    setDraft(current => (current.trimEnd() + (current.trim() ? ' ' : '') + text).slice(0, 1200))
    input.current?.focus()
  })
  const cancelVoice = useRef(voice.cancel)
  cancelVoice.current = voice.cancel
  useEffect(() => { if (!open) cancelVoice.current() }, [open])
  const dictating = voice.phase !== 'idle'
  const busy = pending || loading
  const location = report?.point?.name || report?.countries.map(country => country.name).join(', ') || report?.title || 'Worldwide'

  useLayoutEffect(() => {
    const field = input.current
    if (!field) return
    field.style.height = 'auto'
    field.style.height = `${Math.min(field.scrollHeight, 140)}px`
  }, [draft])

  useEffect(() => {
    if (open && !wasOpen.current) input.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  async function send() {
    const message = draft.trim()
    if (busy || dictating || !message) return
    setFailedDraft(undefined)
    setDraft('')
    input.current?.focus()
    if (!await onSend(message)) {
      setFailedDraft({ text: message, reportId: report?.id })
      setDraft(current => current || message)
    }
  }

  return (
    <>
      {error && <div className={styles.chatError} role="alert">
        {error}
        {!dictating && !busy && failedDraft?.text === draft.trim() && failedDraft?.reportId === report?.id && <button type="button" onClick={() => void send()}>Retry</button>}
      </div>}
      <form className={styles.form} onSubmit={event => { event.preventDefault(); send() }}>
        {voice.phase !== 'idle' ? <VoiceRecording phase={voice.phase} analyser={voice.analyser} onStop={voice.stop} onCancel={voice.cancel} /> :
        <div className={styles.row}>
          <button type="button" disabled={busy} ref={selectButton} className={styles.select} aria-haspopup="dialog" onClick={() => setPicking(true)}><Plus size={19} /> Select</button>
          <button type="button" disabled={busy} className={styles.location} title={`Location of interest: ${location}`}
            aria-label={`Location of interest: ${location}. ${report ? 'Open map.' : 'Select report.'}`}
            aria-haspopup={report ? undefined : 'dialog'} onClick={event => report ? onOpenMap(report, event.currentTarget) : setPicking(true)}><MapPin size={14} /><span>{location}</span></button>
          {!busy && <button className={styles.mic} type="button" aria-label="Dictate message" title="Dictate message" onClick={voice.start}><Mic size={17} /></button>}
        </div>}
        <div className={styles.dispatch}>
          <textarea readOnly={dictating} ref={input} rows={1} value={draft} onChange={event => {
            const value = event.target.value
            setDraft(value)
            if (!busy && value.endsWith('@') && (value.length === 1 || !value.at(-2)?.trim())) setPicking(true)
          }} maxLength={1200}
            placeholder="Talk to Wisp…" aria-label="Message" onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                send()
              }
            }}
          />
          {pending
            ? <button className={skin.iconButton} type="button" onClick={onCancel} aria-label="Stop response"><Square size={19} /></button>
            : <button className={skin.iconButton} type="submit" disabled={loading || dictating || !draft.trim()} aria-label="Send message"><Send size={21} /></button>}
        </div>
        {voice.error && <div className={styles.voiceError} role="alert">
          {voice.error}
          {voice.retry && <button type="button" disabled={busy} onClick={voice.retry}>Retry</button>}
          <button type="button" onClick={voice.dismissError}>Dismiss</button>
        </div>}
      </form>
      {picking && <ChatReferencePicker target={selectButton} reports={reports} onClose={() => setPicking(false)} onSelect={next => {
        onSelect(next, selectButton.current ?? undefined)
        setDraft(current => current.endsWith('@') ? current.slice(0, -1) : current)
        setPicking(false)
        requestAnimationFrame(() => input.current?.focus())
      }} />}
    </>
  )
}
