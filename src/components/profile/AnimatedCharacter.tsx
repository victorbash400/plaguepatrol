import { useState, type CSSProperties } from 'react'
import styles from './AnimatedCharacter.module.css'

type Stance = { sheet: string; frames: 'four' | 'two'; row?: 'top' | 'bottom' }

export function AnimatedCharacter({ label, src, active, reaction, stance }: {
  label: string
  src: string
  active: boolean
  reaction: number
  stance?: Stance
}) {
  const [loaded, setLoaded] = useState<string>()
  if (!stance) return <img className={styles.art} src={src} alt={label} width="640" height="640" />
  const style = { '--stance-sheet': `url("${stance.sheet}")` } as CSSProperties
  return (
    <div key={src + ':' + reaction} className={styles.portrait} data-active={active}
      data-ready={loaded === stance.sheet || undefined} data-frames={stance.frames} data-row={stance.row} style={style}>
      <img className={styles.art} src={src} alt={label} width="640" height="640" />
      <span className={styles.stance} aria-hidden="true" />
      <img className={styles.preload} src={stance.sheet} alt="" onLoad={() => setLoaded(stance.sheet)} />
    </div>
  )
}
