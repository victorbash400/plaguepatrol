import { Crosshair, Minus, Pause, Play, Plus } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import skin from '../ui/patrol.module.css'
import { battleImage, fieldHeight, fieldWidth } from './battleArt'
import { sectors, type Biome, type Position, type Sector } from './battlefield'
import styles from './BattlefieldStage.module.css'

export function BattlefieldStage({ biome, canvas, sector, onSector, paused, onPause, ready, failed, onRetry, ended }: {
  biome: Biome
  canvas: RefObject<HTMLCanvasElement>
  sector: Sector
  onSector: (sector: Sector) => void
  paused: boolean
  onPause: () => void
  ready: boolean
  failed: boolean
  onRetry: () => void
  ended: boolean
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointer: number; position: Position; offset: Position }>()
  const [camera, setCamera] = useState({ zoom: 1, x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)

  function clamp(zoom: number, x: number, y: number) {
    const { clientWidth = 0, clientHeight = 0 } = viewport.current ?? {}
    const scale = zoom * Math.max(clientWidth / fieldWidth, clientHeight / fieldHeight)
    const maxX = Math.max(0, (fieldWidth * scale - clientWidth) / 2)
    const maxY = Math.max(0, (fieldHeight * scale - clientHeight) / 2)
    return { zoom, x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) }
  }

  useEffect(() => {
    if (!viewport.current) return
    const observer = new ResizeObserver(() => setCamera(previous => clamp(previous.zoom, previous.x, previous.y)))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])

  function zoom(delta: number) {
    setCamera(previous => clamp(Math.max(1, Math.min(2, previous.zoom + delta)), previous.x, previous.y))
  }

  function release(pointer: number) {
    if (drag.current?.pointer !== pointer) return
    drag.current = undefined
    setDragging(false)
  }

  return (
    <div ref={viewport} className={styles.stage} data-dragging={dragging || undefined} data-zoomed={camera.zoom > 1 || undefined}
      role="region" aria-label="Battlefield terrain" tabIndex={0}
      onPointerDown={event => {
        if (event.button !== 0 || (event.target instanceof Element && event.target.closest('button'))) return
        drag.current = { pointer: event.pointerId, position: { x: event.clientX, y: event.clientY }, offset: camera }
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(true)
      }}
      onPointerMove={event => {
        const start = drag.current
        if (!start || start.pointer !== event.pointerId) return
        setCamera(clamp(camera.zoom, start.offset.x + event.clientX - start.position.x, start.offset.y + event.clientY - start.position.y))
      }}
      onLostPointerCapture={event => release(event.pointerId)}
      onPointerUp={event => release(event.pointerId)}
      onPointerCancel={event => release(event.pointerId)}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return
        const directions: Record<string, Position> = { ArrowLeft: { x: 40, y: 0 }, ArrowRight: { x: -40, y: 0 },
          ArrowUp: { x: 0, y: 40 }, ArrowDown: { x: 0, y: -40 } }
        const direction = directions[event.key]
        if (!direction) return
        event.preventDefault()
        setCamera(previous => clamp(previous.zoom, previous.x + direction.x, previous.y + direction.y))
      }}>
      <div className={styles.world} style={{ transform: `translate(-50%, -50%) translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})` }}>
        <img className={styles.art} src={battleImage(biome)} alt="" draggable={false} />
        <canvas className={styles.art} ref={canvas} width={fieldWidth} height={fieldHeight} hidden={!ready} aria-hidden="true" />
        {(Object.entries(sectors[biome]) as [Sector, typeof sectors[Biome][Sector]][]).map(([id, landmark]) =>
          <button key={id} type="button" aria-pressed={id === sector} className={styles.landmark} onClick={() => onSector(id)}
            style={{ left: landmark.position.x / fieldWidth * 100 + '%', top: landmark.position.y / fieldHeight * 100 + '%',
              scale: String(1 / camera.zoom) }}>{landmark.name}</button>,
        )}
      </div>
      {failed && <div className={`${skin.rail} ${styles.notice}`} role="alert">
        Battlefield unavailable <button type="button" onClick={onRetry}>Retry</button>
      </div>}
      {!ready && !failed && <div className={`${skin.rail} ${styles.notice}`} role="status">Loading battlefield</div>}
      <div role="group" aria-label="Battlefield controls" className={`${skin.rail} ${styles.controls}`}>
        <button type="button" aria-label={paused ? 'Resume battle' : 'Pause battle'} onClick={onPause} disabled={!ready || ended}>
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Zoom out of battlefield" onClick={() => zoom(-.25)} disabled={camera.zoom === 1}><Minus aria-hidden="true" /></button>
        <button type="button" aria-label="Zoom into battlefield" onClick={() => zoom(.25)} disabled={camera.zoom === 2}><Plus aria-hidden="true" /></button>
        <button type="button" aria-label="Reset battlefield camera" onClick={() => setCamera({ zoom: 1, x: 0, y: 0 })}><Crosshair aria-hidden="true" /></button>
      </div>
    </div>
  )
}
