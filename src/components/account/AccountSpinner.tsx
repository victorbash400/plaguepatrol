import styles from './AccountSpinner.module.css'

export function AccountSpinner({ label }: { label: string }) {
  return <span className={styles.spinner} role="status" aria-label={label} />
}
