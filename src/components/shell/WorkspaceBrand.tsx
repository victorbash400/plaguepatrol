import type { RefObject } from 'react'
import { Bug, X } from '../icons'
import skin from '../ui/patrol.module.css'
import styles from './WorkspaceBrand.module.css'

export function WorkspaceBrand({ close, onClose }: { close: RefObject<HTMLButtonElement>; onClose: () => void }) {
  return (
    <div className={styles.brand}>
      <Bug className={styles.emblem} aria-hidden="true" />
      <span>Plague<br />Patrol</span>
      <button ref={close} className={`${skin.iconButton} ${styles.close}`} onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
    </div>
  )
}
