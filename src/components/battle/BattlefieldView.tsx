import { ArrowLeft, PanelLeft, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import skin from '../ui/patrol.module.css'
import { sectors, type Sector } from './battlefield'
import type { Battle } from './battleSimulation'
import { BattlefieldStage } from './BattlefieldStage'
import { BattlefieldStatus } from './BattlefieldStatus'
import { useBattle } from './useBattle'
import styles from './BattlefieldView.module.css'

export function BattlefieldView({ session, animationPaused, onClose, onNavigation, onRestart, onToggleAnimation }: {
  session: Battle
  animationPaused: boolean
  onClose: () => void
  onNavigation: () => void
  onRestart: () => void
  onToggleAnimation: () => void
}) {
  const [paused, setPaused] = useState(false)
  const [sector, setSector] = useState<Sector>('crossing')
  const heading = useRef<HTMLHeadingElement>(null)
  const field = session.field
  const battle = useBattle(session, paused || animationPaused, sector)
  const current = sectors[field.threat.biome][sector]

  useEffect(() => { heading.current?.focus() }, [])

  return (
    <section className={`${skin.frame} ${skin.scroll} ${styles.field}`} aria-labelledby="battlefield-heading"
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onClose() } }}>
      <header className={styles.header}>
        <div className={styles.navigation}>
          <button type="button" className={`${skin.iconButton} ${styles.menu}`} aria-label="Open navigation" onClick={onNavigation}><PanelLeft size={17} aria-hidden="true" /></button>
          <button type="button" onClick={onClose} aria-label="Back to map"><ArrowLeft size={19} aria-hidden="true" /> Map</button>
          <span aria-hidden="true">/</span><span>Battlefield</span>
        </div>
        <div className={styles.identity}>
          <h1 id="battlefield-heading" tabIndex={-1} ref={heading}>{field.title}</h1>
          <p>{field.location} · Simulation</p>
        </div>
        <button className={`${skin.iconButton} ${styles.close}`} type="button" aria-label="Close battlefield" onClick={onClose}><X size={19} aria-hidden="true" /></button>
      </header>
      <div className={styles.layout}>
        <BattlefieldStage biome={field.threat.biome} canvas={battle.canvas} sector={sector} onSector={setSector}
          paused={paused || animationPaused} onPause={() => {
            if (animationPaused) { setPaused(false); onToggleAnimation() }
            else setPaused(value => !value)
          }} ready={battle.ready} failed={battle.failed}
          onRetry={battle.retry} ended={!!battle.snapshot.outcome} />
        <BattlefieldStatus status={battle.snapshot} ready={battle.ready} target={current.name} onRestart={onRestart} onDispatch={() => battle.dispatch(sector)} />
      </div>
    </section>
  )
}
