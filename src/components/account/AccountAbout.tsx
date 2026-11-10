import { ArrowLeft, Building2, Map, MessageSquare } from 'lucide-react'
import { AccountPanel } from './AccountPanel'
import styles from './AccountAbout.module.css'
import panelStyles from './AccountPanel.module.css'

export function AccountAbout({ onBack }: { onBack: () => void }) {
  return (
    <AccountPanel title="Learn more" focusTitle>
      <ul className={styles.features}>
        <li><Map size={18} aria-hidden="true" /> WHO outbreak reports on a world map</li>
        <li><Building2 size={18} aria-hidden="true" /> Public-health organization directory</li>
        <li><MessageSquare size={18} aria-hidden="true" /> Assistant for finding reports and organizations</li>
      </ul>
      <button className={panelStyles.back} onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back</button>
    </AccountPanel>
  )
}
