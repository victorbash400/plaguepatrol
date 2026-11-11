import { diseaseForReport } from '../../lib/diseases'
import type { Outbreak } from '../../lib/outbreaks'
import { X } from '../icons'
import skin from '../ui/patrol.module.css'
import { FollowedDiseases } from './FollowedDiseases'
import { OutbreakTable } from './OutbreakTable'
import styles from './FollowedReports.module.css'

export function FollowedReports({ ids, reports, selectedId, active, onFilter, onSelect, onUnfollow, onClose }: {
  ids: string[]
  reports: Outbreak[]
  selectedId?: string
  active?: string
  onFilter: (id?: string) => void
  onSelect: (id: string, trigger: HTMLButtonElement) => void
  onUnfollow: (id: string) => void
  onClose: () => void
}) {
  return (
    <section className={styles.panel} aria-label="Following" onKeyDown={event => {
      if (event.key === 'Escape') onClose()
    }}>
      <header className={styles.header}>
        <h2>Following</h2>
        <button className={`${skin.iconButton} ${styles.close}`} type="button" aria-label="Close Following" title="Close Following" onClick={onClose}>
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      <div className={`${skin.scroll} ${styles.body}`} tabIndex={0} role="region" aria-label="Followed reports">
        <FollowedDiseases ids={ids} active={active} onSelect={onFilter} onUnfollow={onUnfollow} />
        <OutbreakTable reports={active ? reports.filter(report => diseaseForReport(report.id)?.id === active) : reports}
          selectedId={selectedId} onSelect={onSelect} />
      </div>
    </section>
  )
}
