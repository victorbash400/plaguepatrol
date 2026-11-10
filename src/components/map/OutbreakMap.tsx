import type { Outbreak } from '../../lib/outbreaks'
import 'maplibre-gl/dist/maplibre-gl.css'
import { MapParchment } from './MapParchment'
import { OutbreakMapControls } from './OutbreakMapControls'
import { OutbreakMapOrientation } from './OutbreakMapOrientation'
import { useOutbreakMap } from './useOutbreakMap'
import skin from '../ui/patrol.module.css'
import styles from './OutbreakMap.module.css'

export function OutbreakMap({ reports, selected, allowRotation, onCountry, onReport }: {
  reports: Outbreak[]
  selected?: Outbreak
  allowRotation: boolean
  onCountry: (id: string) => void
  onReport: (id: string) => void
}) {
  const map = useOutbreakMap(reports, selected, allowRotation, onCountry, onReport)
  return (
    <div className={styles.surface}>
      <MapParchment flat={!map.globe}>
        <div ref={map.host} className={styles.canvas} data-projection={map.globe ? 'globe' : 'flat'} role="region" aria-label="Interactive outbreak map" />
      </MapParchment>
      {map.error && <div className={`${skin.frame} ${styles.error}`} role="alert">
        Map unavailable
        <button className={skin.rail} type="button" onClick={map.retry}>Retry</button>
      </div>}
      {map.ready && <>
        <OutbreakMapOrientation onChange={map.orient} />
        <OutbreakMapControls globe={map.globe} allowRotation={allowRotation} rotating={map.rotation.rotating && allowRotation} onRotation={map.rotation.toggle}
          onProjection={map.projection} onZoom={map.zoom} onReset={map.reset} />
      </>}
      <span className={`${skin.rail} ${styles.credit}`}><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></span>
    </div>
  )
}
