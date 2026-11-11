import { Flag, RotateCcw } from 'lucide-react'
import skin from '../ui/patrol.module.css'
import { totalWaves, type battleSnapshot } from './battleSimulation'
import styles from './BattlefieldStatus.module.css'

function elapsedTime(seconds: number) {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}

export function BattlefieldStatus({ status, target, ready, onDispatch, onRestart }: {
  status: ReturnType<typeof battleSnapshot>
  target: string
  ready: boolean
  onDispatch: () => void
  onRestart: () => void
}) {
  return (
    <aside className={`${skin.frame} ${styles.panel}`} aria-label="Battle status">
      <div className={styles.summary}>
        <h2>Battle status</h2>
        <p>{status.outcome ? (status.outcome === 'secured' ? 'Secured' : 'Overrun') : `Wave ${status.wave} of ${totalWaves}`}</p>
      </div>
      <dl className={styles.counts}>
        <div><dt>Active</dt><dd>{status.active}</dd></div>
        <div><dt>Wounded</dt><dd>{status.wounded}</dd></div>
        <div><dt>Fallen</dt><dd>{status.fallen}</dd></div>
      </dl>
      <section className={styles.updates} aria-labelledby="battlefield-updates">
        <h2 id="battlefield-updates">Field updates</h2>
        <ol className={skin.scroll} role="log" aria-labelledby="battlefield-updates">
          {status.updates.map(update => <li key={update.id}><time dateTime={`PT${update.at}S`}>{elapsedTime(update.at)}</time><span>{update.message}</span></li>)}
        </ol>
      </section>
      <div className={styles.support}>
        {status.outcome
          ? <button type="button" className={`${skin.rail} ${styles.send}`} onClick={onRestart}><RotateCcw size={18} aria-hidden="true" /> Restart battle</button>
          : <>
            <button type="button" className={`${skin.rail} ${styles.send}`} aria-label={`Send help to ${target}`}
              disabled={!ready || !status.reserve} onClick={onDispatch}>
              <Flag size={20} aria-hidden="true" /> Send help
            </button>
            <p>{target} · {status.reserve} {status.reserve === 1 ? 'squad' : 'squads'} available</p>
          </>}
      </div>
    </aside>
  )
}
