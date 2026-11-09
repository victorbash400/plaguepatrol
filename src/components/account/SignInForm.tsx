import { Bug, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AccountError, accountRequest, readAccount, type Account } from '../../lib/account'
import { AccountSpinner } from './AccountSpinner'
import { AccountField } from './AccountField'
import { VerificationCodeInput } from './VerificationCodeInput'
import styles from './SignInForm.module.css'

const labels = {
  'sign-in': 'Sign in',
  'sign-up': 'Create account',
  confirm: 'Verify email',
  reset: 'Reset password',
  'reset-confirm': 'Set password',
}
type Step = keyof typeof labels

export function SignInForm({ demo, onBack, onSignedIn }: { demo: boolean; onBack: () => void; onSignedIn: (user: Account) => void }) {
  const [step, setStep] = useState<Step>('sign-in')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resent, setResent] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => { form.current?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus({ preventScroll: true }) }, [step])

  function change(next: Step) {
    setStep(next)
    setPassword('')
    setCode('')
    setError('')
    setResent(false)
  }

  async function submit(action: Step | 'demo' | 'resend') {
    setBusy(true)
    setError('')
    try {
      const address = email.trim()
      const payloads = {
        'sign-in': { email: address, password },
        'sign-up': { email: address, name: name.trim(), password },
        confirm: { email: address, code },
        reset: { email: address },
        'reset-confirm': { email: address, code, password },
        resend: { email: address },
        demo: {},
      }
      const result = await accountRequest(action, payloads[action])
      if (action === 'sign-in' || action === 'demo') {
        onSignedIn(readAccount(result.user))
      } else if (action === 'sign-up') {
        if (typeof result.confirmationRequired !== 'boolean') throw new AccountError('Invalid sign-up response')
        change(result.confirmationRequired ? 'confirm' : 'sign-in')
      } else if (action === 'resend' || action === 'reset') {
        if (result.sent !== true) throw new AccountError('Code could not be sent')
        if (action === 'resend' || step === 'reset-confirm') setResent(true)
        else change('reset-confirm')
      } else {
        if (result[action === 'confirm' ? 'confirmed' : 'updated'] !== true) {
          throw new AccountError('Account update failed')
        }
        change('sign-in')
      }
    } catch (failure) {
      if (failure instanceof AccountError && failure.code === 'UserNotConfirmedException') change('confirm')
      else if (failure instanceof AccountError && failure.code === 'PasswordResetRequiredException') change('reset')
      else setError(failure instanceof Error ? failure.message : 'Account request failed')
    } finally {
      setBusy(false)
    }
  }

  const needsCode = step === 'confirm' || step === 'reset-confirm'
  const needsPassword = step === 'sign-in' || step === 'sign-up' || step === 'reset-confirm'
  const ready = !!email.trim() && (!needsCode || code.length === 6) &&
    (!needsPassword || password.length >= (step === 'sign-in' ? 1 : 12)) &&
    (step !== 'sign-up' || !!name.trim())

  return (
    <div className={styles.surface}>
      <header className={styles.brand}><Bug size={26} /> Plague Patrol</header>
      {step !== 'sign-in' && <h1>{labels[step]}</h1>}
      <form ref={form} aria-label={labels[step]} onSubmit={event => { event.preventDefault(); if (ready && !busy) void submit(step) }}>
        {step === 'sign-up' && <AccountField icon={UserRound} label="Name" autoComplete="name" value={name} maxLength={100} required disabled={busy} onChange={event => setName(event.target.value)} />}
        {needsCode
          ? <p className={styles.email}>{email}</p>
          : <AccountField icon={Mail} label="Email" type="email" autoComplete="username" value={email} maxLength={254} required disabled={busy} onChange={event => setEmail(event.target.value)} />}
        {needsCode && <VerificationCodeInput value={code} onChange={setCode} disabled={busy} />}
        {needsPassword && <AccountField icon={LockKeyhole} label={step === 'reset-confirm' ? 'New password' : 'Password'} type="password" autoComplete={step === 'sign-in' ? 'current-password' : 'new-password'} value={password} maxLength={256} required disabled={busy} onChange={event => setPassword(event.target.value)} />}
        {step === 'sign-in' && <div className={styles.links}>
          {demo && <button type="button" disabled={busy} onClick={() => void submit('demo')}>Sign in with demo</button>}
          <button type="button" disabled={busy} onClick={() => change('sign-up')}>Create account</button>
        </div>}
        {needsCode && <div className={styles.links}>
          <button type="button" disabled={busy} onClick={() => void submit(step === 'confirm' ? 'resend' : 'reset')}>{resent ? 'Code sent · Resend' : 'Resend code'}</button>
          <button type="button" disabled={busy} onClick={() => change(step === 'confirm' ? 'sign-up' : 'reset')}>Change email</button>
        </div>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.submit} disabled={busy || !ready} aria-busy={busy} aria-label={labels[step]}>
          {busy ? <AccountSpinner label="Processing account request" /> : labels[step]}
        </button>
        {step === 'sign-in' && <button type="button" className={styles.recovery} disabled={busy} onClick={() => change('reset')}>Forgot password</button>}
        <button type="button" className={styles.back} disabled={busy} onClick={() => step === 'sign-in' ? onBack() : change('sign-in')}>Back</button>
      </form>
    </div>
  )
}
