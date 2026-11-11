import { useCallback, useEffect, useRef, useState } from 'react'
import type { Country, Outbreak, OutbreakFeed } from './outbreaks'
import { readOutbreakFeed } from './readOutbreakFeed'
import { useFollows } from './useFollows'

const emptyReports: Outbreak[] = []

export function useOutbreakWorkspace() {
  const [feed, setFeed] = useState<OutbreakFeed>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [selectedId, setSelectedId] = useState<string>()
  const [country, setCountry] = useState<Country>()
  const preferences = useFollows()
  const request = useRef<AbortController | null>(null)

  const reload = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setError(undefined)
    try {
      const response = await fetch('/api/outbreaks', { signal: controller.signal })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Reports unavailable')
      if (request.current === controller && !controller.signal.aborted) setFeed(readOutbreakFeed(result))
    } catch (error) {
      if (request.current === controller && !controller.signal.aborted) {
        setError(error instanceof Error ? error.message : 'Reports unavailable')
      }
    } finally {
      if (request.current === controller) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    return () => request.current?.abort()
  }, [reload])

  const reports = feed?.reports ?? emptyReports
  const selection = reports.find(report => report.id === selectedId)
  const countryReports = country ? reports.filter(report => report.countries.some(place => place.id === country.id)) : []

  function selectCountry(id: string) {
    const match = reports.find(report => !report.point && report.countries.some(place => place.id === id))
    if (!match) return
    setCountry(match.countries.find(place => place.id === id))
    setSelectedId(match.id)
  }

  return {
    feed, reports, countryReports, selection, country: country?.name, selectedId, setSelectedId,
    selectCountry, clearCountry: () => setCountry(undefined),
    ...preferences, loading, error, reload,
  }
}
