import { SkyBats } from './SkyBats'
import styles from './WorkspaceAtmosphere.module.css'

export function WorkspaceAtmosphere({ paused }: { paused: boolean }) {
  return (
    <div className={styles.sky} data-motion-paused={paused} aria-hidden="true">
      <div className={styles.scene}>
        <div className={styles.clouds} />
        <div className={styles.moonlight}><div className={styles.clouds} /></div>
        <SkyBats />
        <div className={styles.trees} />
      </div>
    </div>
  )
}
