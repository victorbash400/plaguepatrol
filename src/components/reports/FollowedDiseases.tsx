import { X } from 'lucide-react'
import { diseases } from '../../lib/diseases'
import styles from './FollowedDiseases.module.css'

export function FollowedDiseases({ ids, onUnfollow }: {
  ids: string[]
  onUnfollow: (id: string) => void
}) {
  const followed = diseases.filter(disease => ids.includes(disease.id))
  if (!followed.length) return null

  return (
    <ul className={styles.diseases} aria-label="Diseases followed on this device">
      {followed.map(({ id, name }) => (
        <li key={id}>
          <button type="button" aria-label={`Unfollow ${name}`} onClick={() => onUnfollow(id)}>
            {name}<X size={13} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  )
}
