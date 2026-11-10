import { useEffect, useRef, useState } from 'react'
import { FileText, Globe2, Search, X } from '../icons'
import type { Outbreak } from '../../lib/outbreaks'
import skin from '../ui/patrol.module.css'
import styles from './ChatReferencePicker.module.css'

export function ChatReferencePicker({ reports, onSelect, onClose }: {
  reports: Outbreak[]
  onSelect: (report?: Outbreak) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  useEffect(() => {
    dialog.current?.showModal()
    input.current?.focus()
  }, [])
  const search = query.trim().toLowerCase()

  return (
    <dialog ref={dialog} aria-label="Select report" className={`${skin.frame} ${styles.picker}`} onCancel={event => {
      event.preventDefault()
      onClose()
    }}>
      <header className={styles.header}>
        <span>Select</span>
        <button className={skin.iconButton} aria-label="Close report picker" onClick={onClose}><X size={18} /></button>
      </header>
      <label className={styles.search}><Search size={16} />
        <input ref={input} type="text" aria-label="Search reports" placeholder="Search" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className={styles.items}>
        <button onClick={() => onSelect()}><Globe2 size={16} /> Worldwide</button>
        {reports.filter(report => report.title.toLowerCase().includes(search) || report.id.toLowerCase().includes(search) ||
          report.countries.some(country => country.name.toLowerCase().includes(search))).map(report => (
          <button key={report.id} onClick={() => onSelect(report)}>
            <FileText size={18} />
            <span>{report.title}<small>{report.id}</small></span>
          </button>
        ))}
      </div>
    </dialog>
  )
}
