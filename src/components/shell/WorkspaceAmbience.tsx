import track from '../../../sounds/universfield-scary-music-box-165983.mp3'
import { Ambience } from '../ui/Ambience'
import styles from './WorkspaceAmbience.module.css'

export function WorkspaceAmbience() {
  return (
    <div className={styles.controls} role="group" aria-label="Workspace audio">
      <Ambience track={track} scope="workspace" />
    </div>
  )
}
