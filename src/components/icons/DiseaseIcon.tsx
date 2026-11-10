import { diseaseForReport } from '../../lib/diseases'
import { PatrolIcon } from './PatrolIcon'
import styles from './DiseaseIcon.module.css'

const families: Record<string, string> = {
  bundibugyo: 'filovirus',
  ebola: 'filovirus',
  marburg: 'filovirus',
  'yellow-fever': 'flavivirus',
  shamonda: 'bunyavirus',
  mers: 'coronavirus',
  hantavirus: 'hantavirus',
  nipah: 'paramyxovirus',
  measles: 'paramyxovirus',
  'avian-influenza': 'influenza',
  'seasonal-influenza': 'influenza',
  mpox: 'poxvirus',
  diphtheria: 'bacterium',
}

export function DiseaseIcon({ diseaseId, reportId }: { diseaseId?: string; reportId?: string }) {
  const id = diseaseId ?? (reportId ? diseaseForReport(reportId)?.id : undefined)
  const family = id && families[id]
  if (!family) return <PatrolIcon name="pathogen" className={styles.fallback} />
  return <span aria-hidden="true" className={`${styles.icon} ${styles[family]}`} />
}
