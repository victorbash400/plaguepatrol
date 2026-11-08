import { Bug, Building2, Cross, Globe2 } from 'lucide-react'
import styles from './WelcomeArtwork.module.css'

export function WelcomeArtwork() {
  return (
    <div className={styles.artwork} aria-hidden="true">
      <svg className={styles.thread} viewBox="0 0 1000 563" fill="none" preserveAspectRatio="none">
        <path d="M260 198C108 193 96 311 214 329s76 105 201 111M580 432c133 5 89-133 207-120s141-112 41-124" stroke="#a6bfbe" />
        <circle cx="142" cy="272" r="5" fill="#83aead" />
        <circle cx="715" cy="376" r="5" fill="#a3ab93" />
        <circle cx="737" cy="193" r="7" fill="#aec5c3" />
      </svg>
      <div className={styles.care}><Cross strokeWidth={1.25} /></div>
      <div className={styles.relief}><Globe2 strokeWidth={1.25} /></div>
      <div className={styles.health}><Bug strokeWidth={1.25} /></div>
      <div className={styles.encounter}><Building2 strokeWidth={1.25} /></div>
    </div>
  )
}
