import { useRef, useState, type ComponentProps } from 'react'
import { X } from '../icons'
import { diseaseForReport } from '../../lib/diseases'
import { reportPublisher } from '../../lib/outbreaks'
import { PatrolSearch } from '../ui/PatrolSearch'
import skin from '../ui/patrol.module.css'
import { OutbreakTable } from './OutbreakTable'
import { ReportFilter } from './ReportFilter'
import styles from './OutbreakTableView.module.css'

const labels = ['Disease', 'Source', 'Year'] as const
type Filter = typeof labels[number]
const defaults: Record<Filter, string> = { Disease: '', Source: '', Year: '' }

export function OutbreakTableView({ reports, selectedId, onSelect, onClose, initialQuery }: ComponentProps<typeof OutbreakTable> & {
  onClose: () => void
  initialQuery: string
}) {
  const [query, setQuery] = useState(initialQuery)
  const [filters, setFilters] = useState(defaults)
  const [open, setOpen] = useState<Filter>()
  const search = useRef<HTMLInputElement>(null)
  const rows = useRef<HTMLDivElement>(null)
  const term = query.trim().toLowerCase()
  const options = { Disease: new Map<string, string>(), Source: new Map<string, string>(), Year: new Map<string, string>() }

  const matches = reports.filter(report => {
    const disease = diseaseForReport(report.id)
    const source = reportPublisher(report.id)
    const year = report.publishedAt.slice(0, 4)
    if (disease) options.Disease.set(disease.id, disease.name)
    options.Source.set(source, source)
    if (year) options.Year.set(year, year)

    return (!filters.Disease || filters.Disease === disease?.id) &&
      (!filters.Source || filters.Source === source) &&
      (!filters.Year || filters.Year === year) &&
      (!term || [report.title, report.id, source, disease?.name, report.point?.name, ...report.countries.map(country => country.name)]
        .some(value => value?.toLowerCase().includes(term)))
  })

  function updateQuery(value: string) {
    setQuery(value)
    if (rows.current) rows.current.scrollTop = 0
  }

  return (
    <div className={styles.view}>
      <div className={styles.toolbar}>
        <PatrolSearch className={styles.search} inputRef={search} query={query} onQuery={updateQuery}
          label="Search outbreak reports" placeholder="Search reports" clearLabel="Clear report search" />
        <button type="button" className={`${skin.iconButton} ${styles.close}`} aria-label="Close table" title="Close table" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
        <div className={styles.filters}>
          {labels.map(label => (
            <ReportFilter key={label} label={label} value={filters[label]} open={open === label}
              options={Array.from(options[label], ([value, label]) => ({ value, label })).sort((a, b) => label === 'Year'
                ? b.label.localeCompare(a.label)
                : a.label.localeCompare(b.label))}
              onOpen={next => setOpen(current => next ? label : current === label ? undefined : current)}
              onChange={value => {
                setFilters(current => ({ ...current, [label]: value }))
                if (rows.current) rows.current.scrollTop = 0
              }} />
          ))}
        </div>
        <div className={styles.results}>
          <output aria-live="polite">{matches.length} {matches.length === 1 ? 'report' : 'reports'}</output>
          {labels.some(label => filters[label]) && <button type="button" onClick={() => {
            setFilters(defaults)
            search.current?.focus()
            if (rows.current) rows.current.scrollTop = 0
          }}>Reset filters</button>}
        </div>
      </div>
      <div ref={rows} className={`${skin.scroll} ${styles.rows}`} role="region" aria-label="Outbreak table rows" tabIndex={0}>
        <OutbreakTable reports={matches} selectedId={selectedId} onSelect={onSelect} />
      </div>
    </div>
  )
}
