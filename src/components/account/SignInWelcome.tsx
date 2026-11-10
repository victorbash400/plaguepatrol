import { Bug } from 'lucide-react'
import { playMenuSound } from './menuSound'
import styles from './SignInWelcome.module.css'

export type WelcomeAction = 'sign-in' | 'sign-up' | 'learn-more'

const actions = [
  ['sign-in', 'Login'],
  ['sign-up', 'Create account'],
  ['learn-more', 'Learn more'],
] as const

export function SignInWelcome({ onChoose, restoreFocus }: {
  onChoose: (action: WelcomeAction) => void
  restoreFocus: WelcomeAction | null
}) {
  return (
    <section className={styles.welcome} aria-labelledby="patrol-title">
      <h1 id="patrol-title" className={styles.title}>
        <Bug className={styles.emblem} aria-hidden="true" />
        <span>Plague Patrol</span>
      </h1>
      <div className={styles.actions}>
        {actions.map(([action, label]) => (
          <button key={action} autoFocus={restoreFocus === action}
            onPointerEnter={event => { if (event.pointerType !== 'touch') playMenuSound('hover') }}
            onClick={() => { playMenuSound('click'); onChoose(action) }}>
            {label}
          </button>
        ))}
      </div>
    </section>
  )
}
