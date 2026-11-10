import { Ellipsis, Pencil, Trash2 } from '../icons'
import { useRef, useState } from 'react'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import { ChatRename } from './ChatRename'
import styles from './ChatActions.module.css'

export function ChatActions({ disabled, title, onRename, onDelete }: {
  disabled: boolean
  title: string
  onRename: (title: string) => void
  onDelete: () => void
}) {
  const [mode, setMode] = useState<'menu' | 'rename'>()
  const trigger = useRef<HTMLButtonElement>(null)

  function close() {
    setMode(undefined)
    trigger.current?.focus()
  }

  return (
    <div className={styles.actions} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMode(undefined)
    }} onKeyDown={event => {
      if (mode && event.key === 'Escape') {
        event.stopPropagation()
        close()
      }
    }}>
      <button ref={trigger} className={styles.trigger} aria-label="Chat actions" title="Chat actions"
        aria-expanded={!!mode && !disabled} disabled={disabled} onClick={() => setMode(mode ? undefined : 'menu')}>
        <Ellipsis size={18} strokeWidth={1.8} />
      </button>
      <PatrolPresence target={trigger} className={`${skin.frame} ${styles.menu}`}>{!disabled && mode === 'menu' && <>
        <button onClick={() => setMode('rename')}><Pencil size={15} /> Rename</button>
        <button onClick={() => { close(); onDelete() }}><Trash2 size={15} /> Delete</button>
      </>}</PatrolPresence>
      <PatrolPresence target={trigger} className={styles.rename}>
        {!disabled && mode === 'rename' && <ChatRename title={title} onSave={name => { close(); onRename(name) }} />}
      </PatrolPresence>
    </div>
  )
}
