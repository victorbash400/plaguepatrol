import { useState } from 'react'
import { Check, LockKeyhole } from 'lucide-react'
import { patrolAchievements } from '../../lib/patrolAchievements'
import type { PatrolProgress } from '../../lib/patrolProgress'
import styles from './PatrolAchievements.module.css'

const art = import.meta.glob<string>('./assets/badges/*.webp', { eager: true, query: '?url', import: 'default' })
const filters = ['All', 'Earned', 'Locked'] as const

export function PatrolAchievements({ counts }: { counts: PatrolProgress['counts'] }) {
  const [filter, setFilter] = useState<typeof filters[number]>('All')
  const badges = patrolAchievements.map(badge => ({ ...badge, earned: counts[badge.metric] >= badge.target }))
    .filter(badge => filter === 'All' || badge.earned === (filter === 'Earned'))
    .sort((a, b) => Number(b.earned) - Number(a.earned))

  return (
    <section aria-labelledby="patrol-achievements">
      <header className={styles.header}>
        <h2 id="patrol-achievements">Achievements</h2>
        <div className={styles.filters} role="group" aria-label="Achievement status">
          {filters.map(option => <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>)}
        </div>
      </header>
      <ul className={styles.badges} aria-label={`${filter} achievements`}>
        {badges.map(badge => (
          <li key={badge.id} data-earned={badge.earned}>
            <div className={styles.medal}>
              <img width="84" height="84" src={art[`./assets/badges/${badge.id}.webp`]} alt="" loading="lazy" />
              {badge.earned ? <Check size={15} role="img" aria-label="Earned" /> : <LockKeyhole size={14} role="img" aria-label="Locked" />}
            </div>
            <h3>{badge.name}</h3>
            <p>{Math.min(counts[badge.metric], badge.target)} / {badge.target} {badge.requirement}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
