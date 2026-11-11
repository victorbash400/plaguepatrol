import { diseases } from '../../lib/diseases'
import type { Outbreak } from '../../lib/outbreaks'
import { DiseaseIcon } from '../icons/DiseaseIcon'
import { OutbreakList } from '../reports/OutbreakList'
import skin from '../ui/patrol.module.css'
import styles from './SidebarFollowing.module.css'

export function SidebarFollowing({ ids, active, pinned, selectedId, onDisease, onReport }: {
  ids: string[]
  active?: string
  pinned: Outbreak[]
  selectedId?: string
  onDisease: (id: string, trigger: HTMLButtonElement) => void
  onReport: (id: string, trigger: HTMLButtonElement) => void
}) {
  const followed = diseases.filter(disease => ids.includes(disease.id))
  if (!followed.length && !pinned.length) return null

  return (
    <section className={`${skin.scroll} ${styles.preview}`} aria-label="Following preview">
      {followed.length > 0 && <ul className={styles.diseases}>
        {followed.map(({ id, name }) => <li key={id}>
          <button type="button" aria-current={active === id ? 'true' : undefined} onClick={event => onDisease(id, event.currentTarget)}>
            <DiseaseIcon diseaseId={id} /><span>{name}</span>
          </button>
        </li>)}
      </ul>}
      {pinned.length > 0 && <OutbreakList reports={pinned} selectedId={selectedId} loading={false} onSelect={onReport} />}
    </section>
  )
}
