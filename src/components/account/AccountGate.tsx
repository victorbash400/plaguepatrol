import { Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import '@fontsource/pirata-one/latin-400.css'
import { AccountError, accountRequest, readAccount, type Account } from '../../lib/account'
import skin from '../ui/patrol.module.css'
import { AccountAbout } from './AccountAbout'
import { AccountSpinner } from './AccountSpinner'
import { BattleBackdrop } from './BattleBackdrop'
import { SignInForm } from './SignInForm'
import { SignInWelcome, type WelcomeAction } from './SignInWelcome'
import styles from './AccountGate.module.css'

export function AccountGate({ children }: { children: (user: Account, signOut: () => Promise<void>) => ReactNode }) {
  const [state, setState] = useState<{ user: Account | null; demo: boolean }>()
  const [screen, setScreen] = useState<WelcomeAction | null>(null)
  const [lastAction, setLastAction] = useState<WelcomeAction | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setError('')
    try {
      const { user, demo } = await accountRequest('session')
      if (typeof demo !== 'boolean') throw new AccountError('Invalid account response')
      setState({ user: user === null ? null : readAccount(user), demo })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Account unavailable')
    }
  }, [])
  useEffect(() => { void load() }, [load])

  async function signOut() {
    const result = await accountRequest('sign-out', {}, state?.user?.id)
    if (result.signedOut !== true) throw new AccountError('Sign out failed')
    setState(previous => previous && { ...previous, user: null })
    setScreen(null)
    setLastAction(null)
  }

  if (state?.user) {
    return (
      <Suspense fallback={
        <main className={`${skin.theme} ${styles.scene}`}>
          <div className={styles.status}><AccountSpinner label="Loading workspace" /></div>
        </main>
      }>
        {children(state.user, signOut)}
      </Suspense>
    )
  }
  return (
    <main className={`${skin.theme} ${styles.scene}`}>
      {!state ? (
        <div className={styles.status}>
          {error ? <><p role="alert">{error}</p><button onClick={load}>Retry account</button></> : <AccountSpinner label="Loading account" />}
        </div>
      ) : screen === 'learn-more' ? (
        <AccountAbout onBack={() => setScreen(null)} onLogin={() => {
          setLastAction('sign-in')
          setScreen('sign-in')
        }} />
      ) : screen ? (
        <SignInForm entry={screen} demo={state.demo} onBack={() => setScreen(null)} onSignedIn={user => setState({ ...state, user })} />
      ) : (
        <SignInWelcome restoreFocus={lastAction} onChoose={action => {
          setLastAction(action)
          setScreen(action)
        }} />
      )}
      <BattleBackdrop menuReady={!!state} />
    </main>
  )
}
