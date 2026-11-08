import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, RotateCw } from 'lucide-react'
import styles from './OutbreakMapOrientation.module.css'

type Orientation = { longitude?: number; latitude?: number; bearing?: number }

const controls = [
  { label: 'Globe rotation', position: 'north', actions: [
    { label: 'Rotate west', icon: ArrowLeft, change: { longitude: -25 } },
    { label: 'View north', icon: ArrowUp, change: { latitude: 20 } },
    { label: 'Rotate east', icon: ArrowRight, change: { longitude: 25 } },
  ] },
  { label: 'Globe orientation', position: 'south', actions: [
    { label: 'Turn counterclockwise', icon: RotateCcw, change: { bearing: -20 } },
    { label: 'View south', icon: ArrowDown, change: { latitude: -20 } },
    { label: 'Turn clockwise', icon: RotateCw, change: { bearing: 20 } },
  ] },
] as const

export function OutbreakMapOrientation({ onChange }: { onChange: (change: Orientation) => void }) {
  return controls.map(group => (
    <div key={group.position} className={`${styles.controls} ${styles[group.position]}`} role="group" aria-label={group.label}>
      {group.actions.map(({ label, icon: Icon, change }) => (
        <button key={label} type="button" aria-label={label} title={label} onClick={() => onChange(change)}><Icon /></button>
      ))}
    </div>
  ))
}
