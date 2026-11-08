import { useCallback, useEffect, useRef, useState } from 'react'
import type { Country, OutbreakFeed } from './outbreaks'
import { readOutbreakFeed } from './readOutbreakFeed'

const storageKey = 'plaguepatrol:follows:v1'

export function useOutbreakWorkspace() {
  const [feed, setFeed] = useState<OutbreakFeed>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const [selectedId, setSelectedId] = useState<string>()
  const [country, setCountry] = useState<Country>()
  const [followed, setFollowed] = useState<string[]>([])
  const [followError, setFollowError] = useState<string>()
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
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      if (!Array.isArray(saved) || !saved.every(id => typeof id === 'string')) throw new Error('Invalid follows')
      setFollowed(saved)
    } catch {
      setFollowError('Could not load followed reports')
    }
    return () => request.current?.abort()
  }, [reload])

  const reports = feed?.reports ?? []
  const selection = reports.find(report => report.id === selectedId)
  const filtered = country ? reports.filter(report => report.countries.some(place => place.id === country.id)) : reports

  function selectCountry(id: string) {
    const match = reports.find(report => report.countries.some(place => place.id === id))
    if (!match) return
    setCountry(match.countries.find(place => place.id === id))
    setSelectedId(match.id)
  }

  function toggleFollow(id: string) {
    const next = followed.includes(id) ? followed.filter(value => value !== id) : [...followed, id]
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setFollowed(next)
      setFollowError(undefined)
    } catch {
      setFollowError('Could not save follow. Try again.')
    }
  }

  return {
    feed, reports, filtered, selection, country: country?.name, selectedId, setSelectedId,
    selectCountry, clearCountry: () => setCountry(undefined),
    followed, toggleFollow, followError, loading, error, reload,
  }
}
