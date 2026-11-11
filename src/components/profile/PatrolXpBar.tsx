import type { CSSProperties } from 'react'
import styles from './PatrolXpBar.module.css'

export function PatrolXpBar({ value, decorative = false }: { value: number; decorative?: boolean }) {
  return <span className={styles.track} style={{ '--xp': value + '%' } as CSSProperties}
    role={decorative ? undefined : 'progressbar'} aria-hidden={decorative || undefined}
    aria-label={decorative ? undefined : 'Experience to next skill level'}
    aria-valuemin={decorative ? undefined : 0} aria-valuemax={decorative ? undefined : 100}
    aria-valuenow={decorative ? undefined : value} />
}
