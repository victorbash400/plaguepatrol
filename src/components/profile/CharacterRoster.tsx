import { useId } from 'react'
import { ShieldCheck } from 'lucide-react'
import { patrolClasses, type PatrolClass, type PatrolProfile, type PatrolVariant } from '../../lib/patrolProfile'
import { characterArt } from './characterArt'
import styles from './CharacterRoster.module.css'

export function CharacterRoster({ role, variant, equipped, onChange }: {
  role: PatrolClass['id']
  variant: PatrolVariant
  equipped: PatrolProfile
  onChange: (role: PatrolClass['id']) => void
}) {
  const status = useId()

  return (
    <div className={styles.roster} role="group" aria-label="Character roster">
      {patrolClasses.map(character => (
        <button key={character.id} type="button" aria-pressed={character.id === role}
          data-equipped={character.id === equipped.role} aria-label={character.name}
          aria-describedby={character.id === equipped.role ? status : undefined} onClick={() => onChange(character.id)}>
          <img src={characterArt(character.id, character.id === equipped.role ? equipped.variant : variant, true)} alt="" width="44" height="44" />
          <span className={styles.identity}>
            <span>{character.name}</span>
            {character.id === equipped.role && <span className={styles.equipped} id={status}><ShieldCheck size={12} aria-hidden="true" /> Equipped</span>}
          </span>
        </button>
      ))}
    </div>
  )
}
