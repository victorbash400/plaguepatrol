import type { PatrolStatus as Status } from '../../lib/chatParts'
import { patrolClasses } from '../../lib/patrolProfile'
import styles from './WispWidgets.module.css'

export function PatrolStatus({ status, onResume }: { status: Status; onResume?: () => void }) {
  const { role, level, xp, completed, active } = status.patrol
  const character = patrolClasses.find(item => item.id === role)
  return (
    <section className={styles.ledger} aria-label="Patrol status">
      <header>
        <p className={styles.location}>Patrol log</p>
        <h3>{character?.name ?? 'No character equipped'}</h3>
      </header>
      <dl className={styles.readings}>
        <div><dt>Level</dt><dd>{level}</dd></div>
        <div><dt>Experience</dt><dd>{xp} XP</dd></div>
        <div><dt>Missions completed</dt><dd>{completed}</dd></div>
      </dl>
      <footer>{active ? <>
        <h4>{active.title}</h4>
        <p>{active.objective}</p>
        {onResume && <button type="button" onClick={onResume}>Resume mission <span aria-hidden="true">↗</span></button>}
      </> : <p>No active briefing.</p>}</footer>
    </section>
  )
}
