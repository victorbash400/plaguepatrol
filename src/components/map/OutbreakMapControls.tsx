import { LocateFixed, Minus, Plus } from '../icons'
import skin from '../ui/patrol.module.css'
import styles from './OutbreakMapControls.module.css'

export function OutbreakMapControls({ globe, onProjection, onZoom, onReset }: {
  globe: boolean
  onProjection: (globe: boolean) => void
  onZoom: (direction: number) => void
  onReset: () => void
}) {
  return (
    <div className={`${skin.rail} ${styles.controls}`} role="group" aria-label="Map controls">
      <button type="button" aria-label="2D map" aria-pressed={!globe} className={skin.rail} onClick={() => onProjection(false)}>2D</button>
      <button type="button" aria-label="3D globe" aria-pressed={globe} className={skin.rail} onClick={() => onProjection(true)}>3D</button>
      <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => onZoom(-1)}><Minus /></button>
      <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => onZoom(1)}><Plus /></button>
      <button type="button" aria-label="Reset map" title="Reset map" onClick={onReset}><LocateFixed /></button>
    </div>
  )
}
