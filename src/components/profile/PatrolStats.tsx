import { PatrolIcon } from '../icons/PatrolIcon'
import { patrolAchievements } from '../../lib/patrolAchievements'
import type { PatrolProgress } from '../../lib/patrolProgress'
import { PatrolAchievements } from './PatrolAchievements'
import { PatrolXpBar } from './PatrolXpBar'
import styles from './PatrolStats.module.css'

export function PatrolStats({ progress, error }: { progress: PatrolProgress; error: string }) {
  const earned = patrolAchievements.filter(badge => progress.counts[badge.metric] >= badge.target).length

  return (
    <div className={styles.stats}>
      <dl className={styles.overview}>
        <div className={styles.level}>
          <dt>Skill level</dt>
          <dd className={styles.rank}><span>{progress.level}</span></dd>
          <dd className={styles.xp}><PatrolXpBar value={progress.levelProgress} />{progress.levelProgress} / 100 XP</dd>
        </div>
        <div>
          <dt><PatrolIcon name="flag" /> Battles entered</dt>
          <dd>{progress.counts.battle}</dd>
        </div>
        <div>
          <dt><PatrolIcon name="watchtower" /> Operations completed</dt>
          <dd>{progress.counts.operation}</dd>
        </div>
        <div>
          <dt><PatrolIcon name="outpost" /> Badges earned</dt>
          <dd>{earned}<small> / {patrolAchievements.length}</small></dd>
        </div>
      </dl>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <PatrolAchievements counts={progress.counts} />
    </div>
  )
}
