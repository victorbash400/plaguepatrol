import { X } from '../icons'
import { DiseaseIcon } from '../icons/DiseaseIcon'
import { diseases } from '../../lib/diseases'
import styles from './FollowedDiseases.module.css'

export function FollowedDiseases({ ids, active, onSelect, onUnfollow }: {
  ids: string[]
  active?: string
  onSelect: (id?: string) => void
  onUnfollow: (id: string) => void
}) {
  const followed = diseases.filter(disease => ids.includes(disease.id))
  if (!followed.length) return null

  return (
    <ul className={styles.diseases} aria-label="Diseases followed on this device">
      <li><button className={styles.all} aria-pressed={!active} onClick={() => onSelect()}>All</button></li>
      {followed.map(({ id, name }) => (
        <li key={id}>
          <button type="button" aria-pressed={active === id} onClick={() => onSelect(active === id ? undefined : id)}>
            <DiseaseIcon diseaseId={id} />{name}
          </button>
          <button className={styles.remove} type="button" aria-label={`Unfollow ${name}`} title={`Unfollow ${name}`}
            onClick={() => onUnfollow(id)}><X size={16} aria-hidden="true" /></button>
        </li>
      ))}
    </ul>
  )
}
