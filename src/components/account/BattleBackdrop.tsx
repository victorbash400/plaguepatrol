import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { BattleStreams } from './BattleStreams'
import { MenuAmbience } from './MenuAmbience'
import styles from './BattleBackdrop.module.css'

export function BattleBackdrop({ menuReady }: { menuReady: boolean }) {
  const [paused, setPaused] = useState(false)
  const action = paused ? 'Play background animation' : 'Pause background animation'

  return (
    <>
      <div className={styles.backdrop} aria-hidden="true" data-paused={paused}>
        <div className={styles.battlefield}>
          <div className={styles.hantavirus} />
          <BattleStreams paused={paused} />
        </div>
        <div className={styles.skySmoke} />
        <div className={styles.wraith} />
        <div className={styles.groundSmoke} />
      </div>
      <div className={styles.controls}>
        {menuReady && <MenuAmbience />}
        <button className={styles.motion} type="button" aria-label={action} title={action} data-inactive={paused}
          onClick={() => setPaused(previous => !previous)}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      </div>
    </>
  )
}
