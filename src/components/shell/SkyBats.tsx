import styles from './SkyBats.module.css'

const flock = [styles.lead, styles.second, styles.distant]

export function SkyBats() {
  return flock.map(flight => (
    <svg key={flight} className={`${styles.bat} ${flight}`} viewBox="0 0 64 36" fill="currentColor">
      <path className={styles.left} d="M30 17Q23 8 13 5L2 3Q8 9 8 16q7-4 10 3 6-4 9 5l4-3Z" />
      <path className={styles.right} d="M34 17Q41 8 51 5l11-2q-6 6-6 13-7-4-10 3-6-4-9 5l-4-3Z" />
      <path d="m28 17 1-7 3 3 3-3 1 7q4 5 1 10l-5 5-5-5q-3-5 1-10Z" />
    </svg>
  ))
}
