import { useId, useRef, useState } from 'react'
import { reportDate, reportPublisher, type Outbreak } from '../../lib/outbreaks'
import { ChevronDown } from '../icons'
import { Check } from 'lucide-react'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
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
  const repeatedTitle = reports.every(report => report.title === reports[0]?.title)

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <section className={styles.country} aria-label={`Reports in ${country}`}>
      <button ref={trigger} type="button" className={styles.trigger}
        aria-controls={open ? listId : undefined} aria-expanded={open} onClick={() => setOpen(!open)}>
        {reports.length} reports<ChevronDown size={15} aria-hidden="true" />
      </button>
      <PatrolPresence target={trigger} id={listId} className={`${skin.scroll} ${styles.reports}`} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}>
        {open && <ul className={styles.list}>
          {reports.map(report => (
            <li key={report.id}>
              <button type="button" className={styles.report} aria-pressed={report.id === selectedId} onClick={() => {
                onSelect(report.id)
                close()
              }}>
                <span>
                  {!repeatedTitle && <span className={styles.title}>{report.title}</span>}
                  <span className={styles.date}><time dateTime={report.publishedAt}>{reportDate(report.publishedAt)}</time> · {reportPublisher(report.id)}</span>
                </span>
                {report.id === selectedId && <Check size={16} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>}
      </PatrolPresence>
    </section>
  )
}
