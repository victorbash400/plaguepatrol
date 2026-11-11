import { useEffect, useLayoutEffect, useRef } from 'react'
import type { PatrolClass, PatrolVariant } from '../../lib/patrolProfile'
import { characterMotion } from './characterMotion'
import { createCharacterPose } from './characterPose'
import styles from './AnimatedCharacter.module.css'

type PoseInput = { src: string; role: PatrolClass['id']; variant: PatrolVariant; active: boolean; reaction: number }

export function AnimatedCharacter({ label, src, role, variant, active, reaction }: PoseInput & { label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const artRef = useRef<HTMLImageElement>(null)
  const input = useRef<PoseInput>({ src, role, variant, active, reaction })
  const refresh = useRef<() => void>()

  useLayoutEffect(() => {
    input.current = { src, role, variant, active, reaction }
    refresh.current?.()
  }, [active, reaction, role, src, variant])

  useEffect(() => {
    const canvas = canvasRef.current
    const art = artRef.current
    if (!canvas || !art) return

    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let renderer: ReturnType<typeof createCharacterPose> = null
    let decoded = ''
    let decoding: { src: string } | undefined
    let displayed = ''
    let visible = false
    let removed = false
    let contextLost = false
    let frame = 0
    let previous = 0
    let elapsed = 0
    let glance = 0
    let target = 0
    let lastReaction = input.current.reaction
    let reactionStart = -2
    let motion = characterMotion(input.current.role, input.current.variant)

    function tick(now: number) {
      const delta = previous ? Math.min(.05, (now - previous) / 1000) : 0
      previous = now
      elapsed += delta
      glance += (target - glance) * (1 - Math.exp(-7 * delta))
      if (displayed === input.current.src && lastReaction !== input.current.reaction) {
        lastReaction = input.current.reaction
        reactionStart = elapsed
      }
      const phase = Math.min(1, (elapsed - reactionStart) / motion.duration)
      renderer?.draw(elapsed, glance, Math.sin(phase * Math.PI) ** 2)
      frame = requestAnimationFrame(tick)
    }

    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      previous = 0
    }

    function sizeCanvas() {
      if (!canvas || !renderer || !canvas.clientWidth) return
      const size = Math.min(640, Math.ceil(canvas.clientWidth * Math.min(devicePixelRatio, 2)))
      if (canvas.width !== size || canvas.height !== size) renderer.resize(size)
    }

    function sync() {
      if (removed || !canvas || !art) return
      const next = input.current
      if (!next.active || media.matches || !visible || document.hidden || contextLost) {
        stop()
        delete canvas.dataset.ready
        return
      }
      if (decoded !== next.src || !art.complete || !art.naturalWidth) {
        if (decoding?.src === next.src) return
        const requested = { src: next.src }
        decoding = requested
        void art.decode().then(() => {
          if (removed || decoding !== requested) return
          decoding = undefined
          if (input.current.src !== requested.src) return
          decoded = requested.src
          sync()
        }, () => {
          if (removed || decoding !== requested) return
          decoding = undefined
          if (input.current.src !== requested.src) return
          stop()
          delete canvas.dataset.ready
        })
        return
      }
      decoding = undefined
      renderer ??= createCharacterPose(canvas)
      if (!renderer) return
      if (displayed !== next.src) {
        motion = characterMotion(next.role, next.variant)
        renderer.setCharacter(art, motion, next.role === 'herald')
        displayed = next.src
        reactionStart = -2
        sizeCanvas()
      }
      if (!frame) tick(performance.now())
      canvas.dataset.ready = ''
    }

    function look(event: PointerEvent) {
      if (!canvas || event.pointerType !== 'mouse') return
      const box = canvas.getBoundingClientRect()
      if (box.width) target = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1))
    }

    function center() { target = 0 }

    function lost(event: Event) {
      event.preventDefault()
      contextLost = true
      displayed = ''
      renderer = null
      sync()
    }

    function restored() {
      contextLost = false
      sync()
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const resize = new ResizeObserver(sizeCanvas)
    observer.observe(canvas)
    resize.observe(canvas)
    refresh.current = sync
    media.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pageshow', sync)
    canvas.addEventListener('pointermove', look)
    canvas.addEventListener('pointerleave', center)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)

    return () => {
      removed = true
      stop()
      refresh.current = undefined
      observer.disconnect()
      resize.disconnect()
      media.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pageshow', sync)
      canvas.removeEventListener('pointermove', look)
      canvas.removeEventListener('pointerleave', center)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      renderer?.dispose()
      delete canvas.dataset.ready
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} className={styles.canvas} width="1" height="1" aria-hidden="true" />
      <img ref={artRef} className={styles.poster} src={src} alt={label} width="640" height="640" />
    </>
  )
}
