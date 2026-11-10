import { useId, useRef, useState } from 'react'
import type { Outbreak } from '../../lib/outbreaks'
import { ChevronDown, MapPin } from '../icons'
import { PatrolPresence } from '../ui/PatrolPresence'
import { OutbreakList } from './OutbreakList'
import styles from './CountryReports.module.css'

export function CountryReports({ country, reports, selectedId, onSelect }: {
  country: string
  reports: Outbreak[]
  selectedId: string
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  const trigger = useRef<HTMLButtonElement>(null)

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <section className={styles.country} aria-label={`Reports in ${country}`}>
      <div className={styles.scope}>
        <MapPin size={16} aria-hidden="true" />
        <span>{country}</span>
        {reports.length > 1 && <button ref={trigger} type="button" aria-label={`Browse ${reports.length} reports in ${country}`}
          aria-controls={listId} aria-expanded={open} onClick={() => setOpen(!open)}>
          {reports.length}<ChevronDown size={15} aria-hidden="true" />
        </button>}
      </div>
      <PatrolPresence target={trigger} id={listId} className={styles.reports} onKeyDown={event => {
        if (event.key === 'Escape') close()
      }}>
        {open && <OutbreakList reports={reports} selectedId={selectedId} loading={false} onSelect={id => {
          onSelect(id)
          close()
        }} />}
      </PatrolPresence>
    </section>
  )
}
