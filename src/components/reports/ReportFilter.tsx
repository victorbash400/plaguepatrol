import { useEffect, useId, useRef } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { PatrolPresence } from '../ui/PatrolPresence'
import skin from '../ui/patrol.module.css'
import styles from './ReportFilter.module.css'

export function ReportFilter({ label, value, options, open, onOpen, onChange }: {
  label: string
  value: string
  options: { value: string; label: string }[]
  open: boolean
  onOpen: (open: boolean) => void
  onChange: (value: string) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) onOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, onOpen])

  function close() {
    onOpen(false)
    trigger.current?.focus()
  }

  return (
    <div ref={root} className={styles.filter} onBlur={event => {
      if (open && !event.currentTarget.contains(event.relatedTarget)) onOpen(false)
    }} onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.stopPropagation()
        close()
      }
    }}>
      <button ref={trigger} type="button" className={`${skin.rail} ${styles.trigger}`} aria-expanded={open}
        aria-controls={open ? id : undefined} aria-label={`Filter by ${label.toLowerCase()}${value ? `: ${options.find(option => option.value === value)?.label ?? value}` : ''}`}
        data-filter-active={Boolean(value)} onClick={() => onOpen(!open)}>
        <span>{options.find(option => option.value === value)?.label ?? label}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <PatrolPresence id={id} target={trigger} aria-label={`${label} options`} className={`${skin.frame} ${styles.menu}`}>
        {open && <div className={`${skin.scroll} ${styles.options}`}>
          {[{ value: '', label: `All ${label.toLowerCase()}s` }, ...options].map(option => (
            <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => {
              onChange(option.value)
              close()
            }}>
              {option.label}{value === option.value && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>}
      </PatrolPresence>
    </div>
  )
}
