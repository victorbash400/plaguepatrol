import { Award, Flame, Flag, ClipboardCheck } from 'lucide-react'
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
          <dt><Flame size={17} aria-hidden="true" /> Skill level</dt>
          <dd>{progress.level}</dd>
          <dd className={styles.xp}><PatrolXpBar value={progress.levelProgress} />{progress.levelProgress} / 100 XP</dd>
        </div>
        <div>
          <dt><Flag size={17} aria-hidden="true" /> Battles entered</dt>
          <dd>{progress.counts.battle}</dd>
        </div>
        <div>
          <dt><ClipboardCheck size={17} aria-hidden="true" /> Operations completed</dt>
          <dd>{progress.counts.operation}</dd>
        </div>
        <div>
          <dt><Award size={17} aria-hidden="true" /> Badges earned</dt>
          <dd>{earned}<span> / {patrolAchievements.length}</span></dd>
        </div>
      </dl>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <PatrolAchievements counts={progress.counts} />
    </div>
  )
}
