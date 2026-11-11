import { useRef, type RefObject } from 'react'
import { X } from '../icons'
import { PatrolIcon } from '../icons/PatrolIcon'
import styles from './PatrolSearch.module.css'

export function PatrolSearch({ inputRef, query, onQuery, label, placeholder = 'Search', clearLabel = 'Clear search', className }: {
  inputRef?: RefObject<HTMLInputElement>
  query: string
  onQuery: (query: string) => void
  label: string
  placeholder?: string
  clearLabel?: string
  className?: string
}) {
  const localInput = useRef<HTMLInputElement>(null)
  const input = inputRef ?? localInput

  return (
    <div className={className ? `${styles.search} ${className}` : styles.search}>
      <PatrolIcon name="spyglass" />
      <input ref={input} type="search" value={query} onChange={event => onQuery(event.currentTarget.value)} placeholder={placeholder} aria-label={label} />
      {query && <button type="button" aria-label={clearLabel} onClick={() => {
        onQuery('')
        input.current?.focus()
      }}><X size={14} aria-hidden="true" /></button>}
    </div>
  )
}
