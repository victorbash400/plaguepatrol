import track from '../../../sounds/idoberg-halloween-pad-v2-249318.mp3'
import missionTrack from '../../../sounds/freesound_community-creepy-vocal-ambience-6074.mp3'
import { Pause, Play } from '../icons'
import { Ambience } from '../ui/Ambience'
import skin from '../ui/patrol.module.css'
import styles from './WorkspaceEffects.module.css'

export function WorkspaceEffects({ paused, onToggle, mission }: { paused: boolean; mission?: boolean; onToggle: () => void }) {
  const action = paused ? 'Resume workspace animation' : 'Pause workspace animation'

  return (
    <div className={styles.controls} role="group" aria-label="Workspace audio and animation">
      <Ambience key={mission ? 'mission' : 'workspace'} track={mission ? missionTrack : track} scope={mission ? 'mission' : 'workspace'} />
      <button type="button" className={`${skin.iconButton} ${styles.motion}`}
        aria-label={action} title={action} onClick={onToggle}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </div>
  )
}
