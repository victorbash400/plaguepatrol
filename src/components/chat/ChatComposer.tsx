import { ArrowUp, MapPin, Square } from 'lucide-react'
import { useState } from 'react'
import styles from './ChatComposer.module.css'

export function ChatComposer({ onSend, onCancel, pending, reportTitle }: {
  onSend: (value: string) => void
  onCancel: () => void
  pending: boolean
  reportTitle?: string
}) {
  const [draft, setDraft] = useState('')
  function send() {
    if (pending || !draft.trim()) return
    onSend(draft.trim())
    setDraft('')
  }
  return (
    <form className={styles.form} onSubmit={event => { event.preventDefault(); send() }}>
      <textarea rows={1} value={draft} onChange={event => setDraft(event.target.value)} maxLength={1200} placeholder="Message" aria-label="Message" onKeyDown={event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault()
          send()
        }
      }} />
      <div className={styles.row}>
        <span className={styles.context} title={reportTitle}><MapPin size={15} />{reportTitle ?? 'Worldwide'}</span>
        {pending
          ? <button type="button" onClick={onCancel} aria-label="Stop response"><Square size={14} /></button>
          : <button type="submit" disabled={!draft.trim()} aria-label="Send message"><ArrowUp size={16} /></button>}
      </div>
    </form>
  )
}
