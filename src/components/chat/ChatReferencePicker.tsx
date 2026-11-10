import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { FileText, Globe2, Search, X } from '../icons'
import type { Outbreak } from '../../lib/outbreaks'
import { useWindowMotion } from '../ui/useWindowMotion'
import skin from '../ui/patrol.module.css'
import styles from './ChatReferencePicker.module.css'

export function ChatReferencePicker({ reports, target, onSelect, onClose }: {
  reports: Outbreak[]
  target: RefObject<HTMLButtonElement>
  onSelect: (report?: Outbreak) => void
  onClose: () => void
}) {
  const [shown, setShown] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [closing, setClosing] = useState(false)
  const finish = useRef<() => void>()
  const dialog = useWindowMotion<HTMLDialogElement>(!closing, shown, target, () => {
    dialog.current?.close()
    finish.current?.()
  })
  useLayoutEffect(() => {
    dialog.current?.showModal()
    input.current?.focus()
    setShown(true)
  }, [dialog])
  const search = query.trim().toLowerCase()

  function dismiss(action: () => void) {
    if (finish.current) return
    finish.current = action
    setClosing(true)
  }

  return (
    <dialog ref={dialog} aria-label="Select report" data-closing={closing} className={`${skin.frame} ${styles.picker}`} onCancel={event => {
      event.preventDefault()
      dismiss(onClose)
    }}>
      <header className={styles.header}>
        <span>Select</span>
        <button className={skin.iconButton} aria-label="Close report picker" onClick={() => dismiss(onClose)}><X size={18} /></button>
      </header>
      <label className={styles.search}><Search size={16} />
        <input ref={input} type="text" aria-label="Search reports" placeholder="Search" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className={styles.items}>
        <button onClick={() => dismiss(() => onSelect())}><Globe2 size={16} /> Worldwide</button>
        {reports.filter(report => report.title.toLowerCase().includes(search) || report.id.toLowerCase().includes(search) ||
          report.countries.some(country => country.name.toLowerCase().includes(search))).map(report => (
          <button key={report.id} onClick={() => dismiss(() => onSelect(report))}>
            <FileText size={18} />
            <span>{report.title}<small>{report.id}</small></span>
          </button>
        ))}
      </div>
    </dialog>
  )
}
