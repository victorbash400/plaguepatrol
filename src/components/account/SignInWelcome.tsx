import { Bug } from 'lucide-react'
import { WelcomeArtwork } from './WelcomeArtwork'
import styles from './SignInWelcome.module.css'

export function SignInWelcome({ onSignIn }: { onSignIn: () => void }) {
  return (
    <section className={styles.welcome} aria-label="Welcome to Plague Patrol">
      <div className={styles.canvas}>
        <WelcomeArtwork />
        <div className={styles.identity}>
          <Bug className={styles.logo} strokeWidth={1.35} aria-hidden="true" />
          <h1>Plague Patrol</h1>
          <button onClick={onSignIn}>Sign in</button>
        </div>
      </div>
    </section>
  )
}
