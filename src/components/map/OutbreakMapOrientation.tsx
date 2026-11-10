import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, RotateCw } from '../icons'
import skin from '../ui/patrol.module.css'
import styles from './OutbreakMapOrientation.module.css'

type Orientation = { longitude?: number; latitude?: number; bearing?: number }

const actions = [
  { label: 'Turn counterclockwise', icon: RotateCcw, change: { bearing: -20 } },
  { label: 'Rotate west', icon: ArrowLeft, change: { longitude: -25 } },
  { label: 'View north', icon: ArrowUp, change: { latitude: 20 } },
  { label: 'View south', icon: ArrowDown, change: { latitude: -20 } },
  { label: 'Rotate east', icon: ArrowRight, change: { longitude: 25 } },
  { label: 'Turn clockwise', icon: RotateCw, change: { bearing: 20 } },
]

export function OutbreakMapOrientation({ onChange }: { onChange: (change: Orientation) => void }) {
  return (
    <div className={`${skin.rail} ${styles.controls}`} role="group" aria-label="Map orientation">
      {actions.map(({ label, icon: Icon, change }) => (
        <button key={label} type="button" aria-label={label} title={label} onClick={() => onChange(change)}><Icon /></button>
      ))}
    </div>
  )
}
