import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { accountRequest, type Account } from '../../lib/account'
import { SignInForm } from './SignInForm'
import { SignInWelcome } from './SignInWelcome'
import styles from './AccountGate.module.css'

export function AccountGate({ children }: { children: (user: Account, signOut: () => Promise<void>) => ReactNode }) {
  const [state, setState] = useState<{ user: Account | null; demo: boolean }>()
  const [form, setForm] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setError('')
    try {
      setState(await accountRequest<{ user: Account | null; demo: boolean }>('session'))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Account unavailable')
    }
  }, [])
  useEffect(() => { void load() }, [load])

  async function signOut() {
    await accountRequest('sign-out', {})
    setState(previous => previous && { ...previous, user: null })
    setForm(false)
  }

  if (state?.user) return children(state.user, signOut)
  if (!state) return (
    <main className={styles.status}>
      {error ? <><p role="alert">{error}</p><button onClick={load}>Retry account</button></> : <p role="status">Loading account</p>}
    </main>
  )
  if (!form) return <SignInWelcome onSignIn={() => setForm(true)} />
  return (
    <main className={styles.position}>
      <SignInForm demo={state.demo} onBack={() => setForm(false)} onSignedIn={user => setState({ ...state, user })} />
    </main>
  )
}
