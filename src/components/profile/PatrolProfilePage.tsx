import { useLayoutEffect, useRef, useState } from 'react'
import { Award, Settings, UserRound } from 'lucide-react'
import { PanelLeft, X } from '../icons'
import skin from '../ui/patrol.module.css'
import type { PatrolProgress } from '../../lib/patrolProgress'
import type { PatrolProfile } from '../../lib/patrolProfile'
import { CharacterSelect } from './CharacterSelect'
import { PatrolStats } from './PatrolStats'
import { ProfileSettings } from './ProfileSettings'
import styles from './PatrolProfilePage.module.css'

export function PatrolProfilePage({ name, profile, profileError, progress, progressError, paused, onToggleMotion, onSave, onClose, onNavigation, onSignOut }: {
  name: string
  profile: PatrolProfile
  profileError: string
  progress: PatrolProgress
  progressError: string
  paused: boolean
  onToggleMotion: () => void
  onSave: (profile: PatrolProfile) => void
  onClose: () => void
  onNavigation: () => void
  onSignOut: () => Promise<void>
}) {
  const [view, setView] = useState<'characters' | 'stats' | 'settings'>('characters')
  const title = useRef<HTMLHeadingElement>(null)
  const content = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { title.current?.focus() }, [])

  function changeView(next: typeof view) {
    setView(next)
    if (content.current) content.current.scrollTop = 0
  }

  return (
    <section className={styles.page} data-view={view} aria-labelledby="patrol-profile-heading" onKeyDown={event => {
      if (event.key === 'Escape') onClose()
    }}>
      <header className={styles.header}>
        <button type="button" className={`${skin.iconButton} ${styles.mobile}`} aria-label="Open navigation" onClick={onNavigation}>
          <PanelLeft size={17} aria-hidden="true" />
        </button>
        <h1 id="patrol-profile-heading" ref={title} tabIndex={-1}>Profile</h1>
        <nav className={styles.views} aria-label="Profile views">
          <button type="button" className={skin.rail} aria-pressed={view === 'characters'} onClick={() => changeView('characters')}>
            <UserRound size={15} aria-hidden="true" /> Characters
          </button>
          <button type="button" className={skin.rail} aria-pressed={view === 'stats'} onClick={() => changeView('stats')}>
            <Award size={15} aria-hidden="true" /> Stats
          </button>
          <button type="button" className={skin.rail} aria-pressed={view === 'settings'} onClick={() => changeView('settings')}>
            <Settings size={15} aria-hidden="true" /> Settings
          </button>
        </nav>
        <button type="button" className={skin.iconButton} aria-label="Close profile" title="Close profile" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div ref={content} className={`${skin.scroll} ${styles.content}`}>
        <CharacterSelect profile={profile} profileError={profileError} onSave={onSave} hidden={view !== 'characters'} paused={paused} />
        {view === 'stats' && <PatrolStats progress={progress} error={progressError} />}
        {view === 'settings' && <ProfileSettings name={name} profile={profile} onSaveCallSign={callSign => onSave({ ...profile, callSign })} paused={paused} onToggleMotion={onToggleMotion} onSignOut={onSignOut} />}
      </div>
    </section>
  )
}
