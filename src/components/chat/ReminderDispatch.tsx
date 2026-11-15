import { useEffect, useState } from 'react'
import { changeReminder, readReminders, reminderKey, type Reminder } from '../../lib/patrolReminders'
import styles from './WispWidgets.module.css'

function getSaved(accountId: string, id: string) {
  try { return readReminders(accountId).find(item => item.id === id) }
  catch { return undefined }
}

function localInput(due: number) {
  const date = new Date(due)
  return new Date(due - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function ReminderDispatch({ proposal, accountId }: { proposal: Reminder; accountId: string }) {
  const [saved, setSaved] = useState(() => getSaved(accountId, proposal.id))
  const [draft, setDraft] = useState<string>()
  const cancelled = saved?.state === 'cancelled'
  const [error, setError] = useState('')
  const current = saved ?? proposal

  useEffect(() => {
    const key = reminderKey(accountId)
    const refresh = () => setSaved(getSaved(accountId, proposal.id))
    window.addEventListener(key, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(key, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [accountId, proposal.id])

  function save(due: number) {
    if (!Number.isFinite(due)) {
      setError('Enter a valid date and time.')
      return
    }
    const next = { ...proposal, due }
    try {
      changeReminder(accountId, next)
      setSaved(next)
      setDraft(undefined)
      setError('')
    } catch {
      setError(due <= Date.now() ? 'Choose a time in the future.' : 'The reminder could not be saved.')
    }
  }

  function cancel() {
    try {
      changeReminder(accountId, { ...current, state: 'cancelled' })
      setError('')
      setDraft(undefined)
    } catch { setError('The reminder could not be cancelled.') }
  }

  return (
    <section className={styles.reminder} aria-label="Patrol reminder">
      <header>
        <p className={styles.location}>{cancelled ? 'Reminder cancelled' : saved?.state === 'dismissed' ? 'Reminder delivered' : saved ? 'Reminder scheduled' : 'Proposed reminder'}</p>
        <h3>{current.title}</h3>
      </header>
      <div className={styles.schedule}>
        {draft === undefined ? <time dateTime={new Date(current.due).toISOString()}>
          <span>{new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(current.due)}</span>
          <span>{new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(current.due)}</span>
        </time> : <label>Local date and time
          <input type="datetime-local" value={draft} onChange={event => setDraft(event.target.value)} />
        </label>}
        {!cancelled && !saved?.state && <p className={styles.delivery}>Delivered in Plague Patrol while it is open.</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      {(!cancelled || draft !== undefined) && <footer className={styles.actions}>
        {draft !== undefined ? <>
          <button type="button" onClick={() => save(new Date(draft).getTime())}>Save time</button>
          <button type="button" onClick={() => { setDraft(undefined); setError('') }}>Discard edit</button>
        </> : <>
          {!saved && <button type="button" onClick={() => save(current.due)}>Schedule reminder</button>}
          <button type="button" onClick={() => setDraft(localInput(current.due))}>{saved ? 'Edit' : 'Change time'}</button>
        </>}
        {saved && !saved.state && <button type="button" onClick={cancel}>Cancel reminder</button>}
      </footer>}
    </section>
  )
}
