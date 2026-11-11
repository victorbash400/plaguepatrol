import { ArrowLeft, ArrowRight, Globe2 } from '../icons'
import { HandHeart, Workflow } from 'lucide-react'
import skin from '../ui/patrol.module.css'
import { AccountPanel } from './AccountPanel'
import styles from './AccountAbout.module.css'

export function AccountAbout({ onBack, onLogin }: { onBack: () => void; onLogin: () => void }) {
  return (
    <AccountPanel title="Learn more" className={styles.panel} focusTitle>
      <div className={styles.guide} role="region" aria-label="About Plague Patrol" tabIndex={0}>
        <section className={styles.chapter}>
          <Globe2 size={22} aria-hidden="true" />
          <div>
            <h2>See where outbreaks are reported</h2>
            <p>Plague Patrol helps communities stay informed about disease outbreaks so they can respond. Explore World Health Organization reports on the map, see when they were published, and open the original sources. Wisp helps you find reports and public-health organizations.</p>
          </div>
        </section>
        <section className={styles.chapter}>
          <HandHeart size={22} aria-hidden="true" />
          <div>
            <h2>Everyone can do their part</h2>
            <p>Follow diseases you want to keep track of, share official updates with your community, and find organizations involved in public-health response. Use the guidance from local health authorities to decide what actions make sense where you live.</p>
          </div>
        </section>
        <section className={styles.chapter}>
          <Workflow size={22} aria-hidden="true" />
          <div>
            <h2>Built with Kiro</h2>
            <p>Kiro specs helped turn the outbreak map from an idea into a set of requirements and tasks. Kiro hooks run project checks, including tests that keep reports connected to their original sources.</p>
          </div>
        </section>
      </div>
      <footer className={styles.actions}>
        <button type="button" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back</button>
        <button type="button" className={skin.rail} onClick={onLogin}>Login <ArrowRight size={16} aria-hidden="true" /></button>
      </footer>
    </AccountPanel>
  )
}
