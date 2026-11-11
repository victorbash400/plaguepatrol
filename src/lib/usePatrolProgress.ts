import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadPatrolProgress, progressPrefix, saveProgressEntry, summarizePatrolProgress, type ProgressEntry } from './patrolProgress'

export function usePatrolProgress(accountId: string) {
  const [entries, setEntries] = useState<ProgressEntry[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const prefix = progressPrefix(accountId)
    function restore() {
      try {
        setEntries(loadPatrolProgress(localStorage, accountId))
        setError('')
      } catch {
        setError('Could not load patrol progress.')
      }
    }
    function sync(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === null || event.key.startsWith(prefix))) restore()
    }
    restore()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [accountId])

  const record = useCallback((entry: ProgressEntry) => {
    try {
      const saved = saveProgressEntry(localStorage, accountId, entry)
      setEntries(current => current.some(item => item.kind === saved.kind && item.id === saved.id)
        ? current : [...current, saved])
    } catch {
      setError('Could not save patrol progress on this device.')
    }
  }, [accountId])

  const progress = useMemo(() => summarizePatrolProgress(entries), [entries])
  return { progress, progressError: error, record }
}
