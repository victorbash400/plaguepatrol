import type { ReactNode } from 'react'
import styles from './MapParchment.module.css'

export function MapParchment({ flat, children }: { flat: boolean; children: ReactNode }) {
  return <div className={styles.stage} data-flat={flat}><div className={styles.sheet}>{children}</div></div>
}
