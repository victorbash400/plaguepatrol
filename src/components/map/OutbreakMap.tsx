import { useEffect, useRef } from 'react'
import type { MotionPoint } from '../ui/genieGeometry'
import type { Outbreak } from '../../lib/outbreaks'
import type { Battlefield } from '../battle/battlefield'
import 'maplibre-gl/dist/maplibre-gl.css'
import { BasicOutbreakMap } from './BasicOutbreakMap'
import { MapParchment } from './MapParchment'
import { OutbreakMapControls } from './OutbreakMapControls'
import { OutbreakMapOrientation } from './OutbreakMapOrientation'
import { useGlobeSpring } from './useGlobeSpring'
import { useOutbreakMap } from './useOutbreakMap'
import skin from '../ui/patrol.module.css'
import styles from './OutbreakMap.module.css'

export function OutbreakMap({ reports, selected, loading, allowRotation, chatOpen, battle, approaching, animationPaused, onArrival, onCountry, onReport }: {
  reports: Outbreak[]
  loading: boolean
  selected?: Outbreak
  allowRotation: boolean
  chatOpen: boolean
  battle?: Battlefield
  approaching: boolean
  animationPaused: boolean
  onArrival: () => void
  onCountry: (id: string, point: MotionPoint) => void
  onReport: (id: string, point: MotionPoint) => void
}) {
  const scanning = loading && !battle
  const map = useOutbreakMap(reports, selected, allowRotation, onCountry, onReport, scanning, animationPaused, Boolean(battle && !approaching))
  useGlobeSpring(map.host, chatOpen, map.ready && map.globe && allowRotation, map.resize)
  const { approach, returnFromBattle } = map
  const previousBattle = useRef<Battlefield>()
  useEffect(() => {
    if (previousBattle.current && !battle) returnFromBattle(!animationPaused)
    previousBattle.current = battle
    if (battle && approaching) return approach(battle.coordinates, battle.zoom, !animationPaused, onArrival)
  }, [animationPaused, approach, approaching, battle, onArrival, returnFromBattle])
  return (
    <div className={styles.surface} data-approaching={approaching || undefined}>
      <MapParchment flat={!map.globe || map.graphicsError}>
        <div ref={map.host} className={styles.canvas} data-projection={map.globe ? 'globe' : 'flat'} role="region" aria-label="Interactive outbreak map" aria-hidden={map.graphicsError || undefined} />
        {map.graphicsError && <BasicOutbreakMap reports={reports} selected={selected} onCountry={onCountry} onReport={onReport} />}
      </MapParchment>
      {(map.graphicsError || map.basicMap) && <div className={`${skin.rail} ${styles.notice}`} role="status">
        {map.graphicsError ? 'Basic map' : 'Basemap detail unavailable'}
        <button type="button" onClick={map.graphicsError ? map.retry : map.retryDetail}>
          {map.graphicsError ? 'Retry graphics' : 'Retry basemap'}
        </button>
      </div>}
      {map.ready && <>
        <OutbreakMapOrientation onChange={map.orient} />
        <OutbreakMapControls globe={map.globe} allowRotation={allowRotation} rotating={map.rotation.rotating && allowRotation} onRotation={map.rotation.toggle}
          onProjection={map.projection} onZoom={map.zoom} onReset={map.reset} />
      </>}
      <div className={styles.scanStatus} role="status">{scanning && 'Scanning for outbreaks…'}</div>
      <span className={`${skin.rail} ${styles.credit}`}>{!map.graphicsError && <><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · </>}<a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></span>
    </div>
  )
}
