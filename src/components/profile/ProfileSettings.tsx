import { useState } from 'react'
import { LogOut } from '../icons'
import skin from '../ui/patrol.module.css'
import { PatrolIcon } from '../icons/PatrolIcon'
import { patrolClasses, type PatrolProfile } from '../../lib/patrolProfile'
import { characterArt } from './characterArt'
import styles from './ProfileSettings.module.css'

export function ProfileSettings({ name, profile, onSaveCallSign, paused, onToggleMotion, onSignOut }: {
  name: string
  profile: PatrolProfile
  onSaveCallSign: (name: string) => void
  paused: boolean
  onToggleMotion: () => void
  onSignOut: () => Promise<void>
}) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(profile.callSign ?? '')
  const [saved, setSaved] = useState(false)

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      await onSignOut()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Sign out failed')
      setSigningOut(false)
    }
  }

  const role = patrolClasses.find(option => option.id === profile.role)
  const portrait = role && characterArt(role.id, profile.variant, true)

  return (
    <div className={styles.settings}>
      <section className={styles.identity} aria-label="Patrol identity">
        <div className={styles.portrait}>
          {portrait ? <img src={portrait} alt="" /> : <PatrolIcon name="outpost" />}
        </div>
        {role && <p className={styles.role}>{role.name}</p>}
        <h2>{profile.callSign || name}</h2>
        {profile.callSign && profile.callSign !== name && <p className={styles.account}>Account · {name}</p>}
      </section>
      <div className={styles.controls}>
        <form className={styles.section} onSubmit={event => {
          event.preventDefault()
          setError('')
          try { onSaveCallSign(draft.trim()); setSaved(true) }
          catch { setError('Could not save your call sign.') }
        }}>
          <label htmlFor="patrol-call-sign">Call sign</label>
          <p id="patrol-call-sign-help">Wisp uses this name in your mission briefings.</p>
          <div className={styles.form}>
            <input id="patrol-call-sign" name="patrol-call-sign" aria-describedby="patrol-call-sign-help" autoComplete="off"
              maxLength={40} value={draft} placeholder={name} onChange={event => { setDraft(event.target.value); setSaved(false) }} />
            <button type="submit" className={skin.rail}>Save</button>
          </div>
          <span className={styles.saved} role="status">{saved ? 'Call sign saved' : ''}</span>
        </form>
        <section className={styles.section} aria-labelledby="workspace-motion-heading">
          <h2 id="workspace-motion-heading">Workspace animation</h2>
          <div className={styles.motion}>
            <span>{paused ? 'Paused' : 'Playing'}</span>
            <button type="button" className={skin.rail} onClick={onToggleMotion}>
              {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </section>
        <button type="button" className={`${skin.rail} ${styles.signOut}`} disabled={signingOut} onClick={() => void signOut()}>
          <LogOut size={16} aria-hidden="true" />{signingOut ? 'Signing out' : 'Sign out'}
        </button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
    </div>
  )
}
