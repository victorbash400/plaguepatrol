import styles from './WorkspaceAtmosphere.module.css'

export function WorkspaceAtmosphere({ paused }: { paused: boolean }) {
  return <div className={styles.sky} data-motion-paused={paused} aria-hidden="true"><span /></div>
}
