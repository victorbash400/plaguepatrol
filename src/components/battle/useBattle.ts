import { useEffect, useRef, useState } from 'react'
import type { Sector } from './battlefield'
import { loadBattlefieldArt } from './battleArt'
import { createBattleRenderer } from './battleRenderer'
import { advanceBattle, battleSnapshot, sendHelp, type Battle } from './battleSimulation'

export function useBattle(battle: Battle, paused: boolean, sector: Sector) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const draw = useRef<ReturnType<typeof createBattleRenderer>>()
  const [snapshot, setSnapshot] = useState(() => battleSnapshot(battle))
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const selectedSector = useRef(sector)
  useEffect(() => {
    selectedSector.current = sector
    draw.current?.(true, sector)
  }, [sector])

  useEffect(() => {
    let cancelled = false
    void loadBattlefieldArt(battle.field).then(art => {
      if (cancelled) return
      const context = canvas.current?.getContext('2d', { alpha: false })
      if (!context) throw new Error('Battlefield canvas unavailable')
      draw.current = createBattleRenderer(context, battle, art)
      draw.current(true, selectedSector.current)
      setReady(true)
    }).catch(() => {
      if (!cancelled) setFailed(true)
    })
    return () => {
      cancelled = true
      draw.current = undefined
    }
  }, [attempt, battle])

  useEffect(() => {
    if (!ready || paused) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let previous = 0
    let lastDraw = -Infinity
    let publishedSecond = Math.floor(battle.elapsed)
    let publishedEvent = battle.serial
    let accumulator = 0
    const step = 1 / 60

    function tick(now: number) {
      accumulator += previous ? Math.min(.08, (now - previous) / 1000) : 0
      previous = now
      while (accumulator >= step) {
        advanceBattle(battle, step)
        accumulator -= step
      }
      if (!media.matches || now - lastDraw >= 110 || battle.outcome) {
        draw.current?.(media.matches, selectedSector.current)
        lastDraw = now
      }
      const second = Math.floor(battle.elapsed)
      if (second !== publishedSecond || battle.serial !== publishedEvent) {
        publishedSecond = second
        publishedEvent = battle.serial
        setSnapshot(battleSnapshot(battle))
      }
      frame = battle.outcome ? 0 : requestAnimationFrame(tick)
    }

    function sync() {
      cancelAnimationFrame(frame)
      previous = 0
      if (!document.hidden && !battle.outcome) frame = requestAnimationFrame(tick)
    }

    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      document.removeEventListener('visibilitychange', sync)
      cancelAnimationFrame(frame)
    }
  }, [battle, paused, ready])

  return {
    canvas, snapshot, ready, failed,
    retry: () => { setFailed(false); setReady(false); setAttempt(value => value + 1) },
    dispatch: (sector: Sector) => { if (ready && sendHelp(battle, sector)) setSnapshot(battleSnapshot(battle)) },
  }
}
