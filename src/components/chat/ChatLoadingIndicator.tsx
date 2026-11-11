import styles from './ChatLoadingIndicator.module.css'

export function ChatLoadingIndicator() {
  return <span className={styles.indicator} role="status" aria-label="Wisp is thinking"><span aria-hidden="true" /></span>
}
