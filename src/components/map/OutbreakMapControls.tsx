import { LocateFixed, Minus, Plus } from 'lucide-react'
import styles from './OutbreakMapControls.module.css'

export function OutbreakMapControls({ globe, onProjection, onZoom, onReset }: {
  globe: boolean
  onProjection: () => void
  onZoom: (direction: number) => void
  onReset: () => void
}) {
  return (
    <div className={styles.controls} role="group" aria-label="Map controls">
      <div className={styles.projection}>
        <span aria-hidden="true">2D</span>
        <button type="button" role="switch" aria-label="3D globe" aria-checked={globe} className={styles.switch} onClick={onProjection}>
          <span />
        </button>
        <span aria-hidden="true">3D</span>
      </div>
      <div className={styles.zoom}>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => onZoom(-1)}><Minus /></button>
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => onZoom(1)}><Plus /></button>
      </div>
      <button type="button" aria-label="Reset map" title="Reset map" onClick={onReset}><LocateFixed /></button>
    </div>
  )
}
