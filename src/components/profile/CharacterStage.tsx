import type { PatrolClass, PatrolVariant } from '../../lib/patrolProfile'
import { characterArt, characterStance } from './characterArt'
import { AnimatedCharacter } from './AnimatedCharacter'
import { StageFog } from './StageFog'
import styles from './CharacterStage.module.css'

export function CharacterStage({ character, variant, active, reaction }: {
  character: PatrolClass
  variant: PatrolVariant
  active: boolean
  reaction: number
}) {
  const src = characterArt(character.id, variant)
  const label = `${variant === 'male' ? 'Male' : 'Female'} ${character.name}`
  return (
    <div className={styles.stage}>
      <div className={styles.figure}>
        <AnimatedCharacter src={src} label={label} stance={characterStance(character.id, variant)} active={active} reaction={reaction} />
      </div>
      <StageFog />
    </div>
  )
}
