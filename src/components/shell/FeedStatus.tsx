import { reportDate, type OutbreakFeed } from '../../lib/outbreaks'
import styles from './FeedStatus.module.css'

export function FeedStatus({ feed, error, onReload }: {
  feed?: OutbreakFeed
  error?: string
  onReload: () => void
}) {
  if (error) {
    return (
      <div className={styles.status}>
        <span role="alert">{error}</span>
        <button onClick={onReload}>Retry</button>
      </div>
    )
  }
  if (!feed?.stale) return null
  return (
    <div className={styles.status} role="status">
      Cached WHO reports · <time dateTime={feed.fetchedAt}>{reportDate(feed.fetchedAt)}</time>
    </div>
  )
}
