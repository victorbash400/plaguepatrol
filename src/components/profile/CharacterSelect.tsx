import { useState } from 'react'
import { patrolClasses, type PatrolProfile } from '../../lib/patrolProfile'
import { CharacterDetails } from './CharacterDetails'
import { CharacterRoster } from './CharacterRoster'
import { CharacterStage } from './CharacterStage'
import styles from './CharacterSelect.module.css'

export function CharacterSelect({ profile, profileError, onSave, hidden, paused }: {
  profile: PatrolProfile
  profileError: string
  onSave: (profile: PatrolProfile) => void
  hidden: boolean
  paused: boolean
}) {
  const [role, setRole] = useState(profile.role || patrolClasses[0].id)
  const [variant, setVariant] = useState(profile.variant)
  const [reaction, setReaction] = useState(0)
  const [error, setError] = useState('')
  const character = patrolClasses.find(option => option.id === role) ?? patrolClasses[0]

  function equip() {
    try {
      onSave({ ...profile, role, variant })
      setError('')
      setReaction(count => count + 1)
    } catch {
      setError('Could not save character. Try again.')
    }
  }

  return (
    <div className={styles.selection} hidden={hidden}>
      <CharacterRoster role={role} variant={variant} equipped={profile} onChange={next => { setRole(next); setReaction(0) }} />
      <CharacterStage character={character} variant={variant} active={!hidden && !paused} reaction={reaction} />
      <CharacterDetails character={character} variant={variant} equippedVariant={profile.role === role ? profile.variant : undefined}
        error={error || profileError} onVariant={next => { setVariant(next); setReaction(0) }} onEquip={equip} />
    </div>
  )
}
