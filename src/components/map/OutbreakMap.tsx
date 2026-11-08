import type { Outbreak } from '../../lib/outbreaks'
import 'maplibre-gl/dist/maplibre-gl.css'
import { OutbreakMapControls } from './OutbreakMapControls'
import { OutbreakMapOrientation } from './OutbreakMapOrientation'
import { useOutbreakMap } from './useOutbreakMap'
import styles from './OutbreakMap.module.css'

export function OutbreakMap({ reports, selected, onCountry, onReport }: {
  reports: Outbreak[]
  selected?: Outbreak
  onCountry: (id: string) => void
  onReport: (id: string) => void
}) {
  const map = useOutbreakMap(reports, selected, onCountry, onReport)
  return (
    <div className={styles.surface}>
      <div ref={map.host} className={styles.canvas} role="region" aria-label="Interactive outbreak map" />
      {map.error && <div className={styles.error} role="alert">
        Map unavailable
        <button type="button" onClick={map.retry}>Retry</button>
      </div>}
      {map.ready && <>
        <OutbreakMapOrientation onChange={map.orient} />
        <OutbreakMapControls globe={map.globe} onProjection={map.projection} onZoom={map.zoom} onReset={map.reset} />
      </>}
      <span className={styles.credit}><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></span>
    </div>
  )
}
