import { useEffect, useState } from 'react'
import { emptyFollows, isFollowStorageKey, loadFollows, saveFollow, type Follows } from './follows'

export function useFollows() {
  const [follows, setFollows] = useState(emptyFollows)
  const [followError, setFollowError] = useState<string>()

  useEffect(() => {
    function restore() {
      try {
        setFollows(loadFollows(localStorage))
        setFollowError(undefined)
      } catch {
        setFollowError('Could not load saved follows')
      }
    }
    function sync(event: StorageEvent) {
      if (isFollowStorageKey(event.key)) restore()
    }

    restore()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function changeFollow(kind: keyof Follows, id: string, enabled: boolean) {
    try {
      setFollows(saveFollow(localStorage, kind, id, enabled))
      setFollowError(undefined)
      return true
    } catch {
      setFollowError('Could not save follow. Try again.')
      return false
    }
  }

  return { follows, changeFollow, followError }
}
