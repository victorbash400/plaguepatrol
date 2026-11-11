import { useState } from 'react'
import { LogOut } from '../icons'
import skin from '../ui/patrol.module.css'
import { ProfileGroup } from './ProfileGroup'
import styles from './ProfileSettings.module.css'

export function ProfileSettings({ name, paused, onToggleMotion, onSignOut }: {
  name: string
  paused: boolean
  onToggleMotion: () => void
  onSignOut: () => Promise<void>
}) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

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

  return (
    <div className={styles.settings}>
      <ProfileGroup label="Account">
        <div className={styles.row}><span>Name</span><span>{name}</span></div>
        <div className={styles.row}>
          <button type="button" className={skin.rail} disabled={signingOut} onClick={() => void signOut()}>
            <LogOut size={16} aria-hidden="true" />{signingOut ? 'Signing out' : 'Sign out'}
          </button>
        </div>
      </ProfileGroup>
      <ProfileGroup label="Workspace">
        <div className={styles.row}>
          <span>Workspace animation</span>
          <button type="button" className={skin.rail} aria-pressed={!paused} onClick={onToggleMotion}>
            {paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </ProfileGroup>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  )
}
