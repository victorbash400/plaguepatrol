import type { ReactNode } from 'react'
import styles from './ProfileGroup.module.css'

export function ProfileGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className={styles.group} role="group" aria-label={label}>{children}</div>
}
