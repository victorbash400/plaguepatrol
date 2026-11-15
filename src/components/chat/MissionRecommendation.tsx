import type { MissionRecommendation as Recommendation } from '../../lib/chatParts'
import styles from './WispWidgets.module.css'

export function MissionRecommendation({ mission, onOpen }: { mission: Recommendation; onOpen?: () => void }) {
  return (
    <section className={styles.mission} aria-label="Mission recommendation">
      <header>
        <p className={styles.location}>Mission recommendation</p>
        <h3>{mission.title}</h3>
        <p className={styles.destination}>{mission.country}</p>
      </header>
      <p>{mission.reason}</p>
      <footer><button type="button" onClick={onOpen} disabled={!onOpen}>Open briefing <span aria-hidden="true">↗</span></button></footer>
    </section>
  )
}
