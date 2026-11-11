import { useId, useRef, useState } from 'react'
import { LogOut, UserRound } from '../icons'
import { ChevronUp } from 'lucide-react'
import { PatrolXpBar } from '../profile/PatrolXpBar'
import { characterArt } from '../profile/characterArt'
import { PatrolIcon } from '../icons/PatrolIcon'
import skin from '../ui/patrol.module.css'
import { PatrolPresence } from '../ui/PatrolPresence'
import { patrolClasses, type PatrolProfile } from '../../lib/patrolProfile'
import styles from './WorkspaceAccount.module.css'

export function WorkspaceAccount({ name, profileOpen, profile, level, levelProgress, onProfile, onSignOut }: { name: string; profileOpen: boolean; profile: PatrolProfile; level: number; levelProgress: number; onProfile: () => void; onSignOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const description = useId()
  const trigger = useRef<HTMLButtonElement>(null)

  const role = patrolClasses.find(option => option.id === profile.role)

  return (
    <footer className={styles.footer} onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }}>
      <button ref={trigger} className={`${skin.rail} ${styles.player}`} aria-label="Account menu" aria-describedby={description} aria-current={profileOpen ? 'page' : undefined} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={styles.portrait}>
          {profile.role
            ? <img src={characterArt(profile.role, profile.variant, true)} alt="" width="96" height="96" />
            : <PatrolIcon name="responder" />}
        </span>
        <span id={description} className={styles.identity}>
          <strong title={name}>{name}</strong>
          <span className={styles.rank}><span>{role?.name ?? 'Unassigned'}</span><b> · Lv. {level}</b></span>
          <PatrolXpBar value={levelProgress} decorative />
        </span>
        <ChevronUp className={styles.chevron} size={13} aria-hidden="true" />
      </button>
      <PatrolPresence target={trigger} className={`${skin.frame} ${styles.account}`}>{open && <>
        <button type="button" className={skin.rail} onClick={() => {
          setOpen(false)
          onProfile()
        }}><UserRound size={15} aria-hidden="true" /> Profile</button>
        <button className={skin.rail} onClick={() => {
          setError('')
          void onSignOut().catch(error => setError(error instanceof Error ? error.message : 'Sign out failed'))
        }}><LogOut size={15} /> Sign out</button>
        {error && <span role="alert">{error}</span>}
      </>}</PatrolPresence>
    </footer>
  )
}
