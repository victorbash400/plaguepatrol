import { useEffect, useState } from 'react'
import { defaultProfile, loadPatrolProfile, profileKey, type PatrolProfile } from './patrolProfile'

export function usePatrolProfile(accountId: string) {
  const [profile, setProfile] = useState(defaultProfile)
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    try {
      setProfile(loadPatrolProfile(localStorage, accountId))
    } catch {
      setProfileError('Could not load profile settings.')
    }
  }, [accountId])

  function saveProfile(next: PatrolProfile) {
    localStorage.setItem(profileKey(accountId), JSON.stringify(next))
    setProfile(next)
    setProfileError('')
  }

  return { profile, profileError, saveProfile }
}
