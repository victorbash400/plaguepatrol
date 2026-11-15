import { useEffect, useState } from 'react'
import { changeReminder, readReminders, reminderKey, type Reminder } from '../../lib/patrolReminders'
import styles from './WispWidgets.module.css'

export function PatrolReminderAlerts({ accountId }: { accountId: string }) {
  const [due, setDue] = useState<Reminder[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    function refresh() {
      try { setDue(readReminders(accountId).filter(item => !item.state && item.due <= Date.now())) }
      catch { setDue([]) }
    }
    const key = reminderKey(accountId)
    const timer = window.setInterval(refresh, 1000)
    refresh()
    window.addEventListener(key, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener(key, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [accountId])
  const next = due[0]
  if (!next) return null
  return <aside className={styles.alert} aria-label="Patrol reminder">
    <div>
      <p className={styles.location}>Reminder due</p>
      <h3 role="status">{next.title}</h3>
      <button type="button" onClick={() => {
        try { changeReminder(accountId, { ...next, state: 'dismissed' }); setError('') }
        catch { setError('Could not dismiss the reminder.') }
      }}>Dismiss</button>
      {error && <p role="alert">{error}</p>}
    </div>
  </aside>
}
