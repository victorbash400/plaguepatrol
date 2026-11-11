import { ExternalLink, ShieldCheck } from 'lucide-react'
import type { PatrolClass, PatrolVariant } from '../../lib/patrolProfile'
import skin from '../ui/patrol.module.css'
import { characterArt } from './characterArt'
import styles from './CharacterDetails.module.css'

export function CharacterDetails({ character, variant, equippedVariant, error, onVariant, onEquip }: {
  character: PatrolClass
  variant: PatrolVariant
  equippedVariant?: PatrolVariant
  error: string
  onVariant: (variant: PatrolVariant) => void
  onEquip: () => void
}) {
  const equipped = equippedVariant === variant

  return (
    <section className={styles.details} aria-labelledby="character-name">
      <h2 id="character-name">{character.name}</h2>
      <p>{character.action}</p>
      <a href={character.url} target="_blank" rel="noreferrer">{character.link}<ExternalLink size={14} aria-hidden="true" /></a>
      <div className={styles.variants} role="group" aria-label="Character variant">
        {(['male', 'female'] as const).map(option => (
          <button key={option} type="button" aria-label={option === 'male' ? 'Male' : 'Female'} aria-pressed={variant === option}
            data-equipped={equippedVariant === option} onClick={() => onVariant(option)}>
            <img src={characterArt(character.id, option, true)} alt="" width="64" height="64" />
            <span>{option === 'male' ? 'Male' : 'Female'}</span>
            {equippedVariant === option && !equipped && <span className={styles.variantStatus}>Equipped</span>}
          </button>
        ))}
      </div>
      <button className={`${skin.rail} ${styles.equip}`} type="button" disabled={equipped} onClick={onEquip}>
        {equipped && <ShieldCheck size={18} aria-hidden="true" />}{equipped ? 'Equipped' : 'Select character'}
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
