import { Volume2, VolumeX } from '../icons'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { getMenuAudioContext } from './menuSound'
import { useHoverSound } from './useHoverSound'
import skin from './patrol.module.css'
import styles from './Ambience.module.css'

function initialPreference(preferenceKey: string) {
  try { return localStorage.getItem(preferenceKey) !== 'off' }
  catch { return true }
}

function initialVolume(volumeKey: string) {
  try {
    const saved = localStorage.getItem(volumeKey)
    if (saved !== null) {
      const value = Number(saved)
      if (Number.isInteger(value) && value >= 0 && value <= 100) return value
    }
  } catch { /* Storage may be disabled. */ }
  return 50
}

export function Ambience({ track, scope, suspended = false }: {
  track: string
  scope: 'menu' | 'workspace' | 'mission' | 'battle'
  suspended?: boolean
}) {
  const preferenceKey = `plaguepatrol:${scope}-ambience`
  const volumeKey = `plaguepatrol:${scope}-volume`
  const [enabled, setEnabled] = useState(() => initialPreference(preferenceKey))
  const [volume, setVolume] = useState(() => initialVolume(volumeKey))
  useHoverSound(scope !== 'battle' && enabled && volume > 0 && !suspended)
  const [failed, setFailed] = useState(false)
  const [awaitingGesture, setAwaitingGesture] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  const level = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const graph = useRef<{ source: MediaElementAudioSourceNode; gain: GainNode; context: AudioContext }>()

  const play = useCallback(() => {
    const player = audio.current
    if (!player || !player.paused) return
    const value = (level.current?.valueAsNumber ?? 50) / 100
    if (!graph.current) {
      player.volume = .5
      if (player.volume !== .5) {
        // A read-only media volume needs a gain node created after interaction.
        if (!navigator.userActivation?.hasBeenActive) {
          setAwaitingGesture(true)
          return
        }
        const context = getMenuAudioContext()
        if (!context) { setFailed(true); return }
        const source = context.createMediaElementSource(player)
        const gain = context.createGain()
        source.connect(gain).connect(context.destination)
        graph.current = { source, gain, context }
      }
    }
    const nodes = graph.current
    if (nodes) nodes.gain.gain.value = value
    else player.volume = value

    const resume = nodes?.context.state === 'suspended' ? nodes.context.resume() : undefined
    void Promise.all([player.play(), resume]).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setAwaitingGesture(true)
        return
      }
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFailed(true)
    })
  }, [])

  useEffect(() => {
    const nodes = graph.current
    if (nodes) nodes.source.connect(nodes.gain).connect(nodes.context.destination)
    return () => {
      graph.current?.source.disconnect()
      graph.current?.gain.disconnect()
    }
  }, [])

  useEffect(() => {
    const player = audio.current
    if (!enabled || suspended || !player) return

    function unlock(event: Event) {
      if (event.target instanceof Node && toggle.current?.contains(event.target)) return
      play()
    }
    function removeUnlockListeners() {
      window.removeEventListener('click', unlock)
      window.removeEventListener('keydown', unlock)
    }

    window.addEventListener('click', unlock)
    window.addEventListener('keydown', unlock)
    player.addEventListener('playing', removeUnlockListeners, { once: true })
    play()
    return () => {
      removeUnlockListeners()
      player.removeEventListener('playing', removeUnlockListeners)
      player.pause()
    }
  }, [enabled, play, suspended, track])

  function changePreference() {
    if (failed) {
      setFailed(false)
      audio.current?.load()
      if (!suspended) play()
      return
    }

    if (enabled && awaitingGesture && !suspended) {
      play()
      return
    }

    const next = !enabled
    setEnabled(next)
    try { localStorage.setItem(preferenceKey, next ? 'on' : 'off') }
    catch { /* This tab can still use the preference. */ }
    if (next && !suspended) play()
    else audio.current?.pause()
  }

  function changeVolume(value: number) {
    setVolume(value)
    if (graph.current) graph.current.gain.gain.value = value / 100
    else if (audio.current) audio.current.volume = value / 100
    try { localStorage.setItem(volumeKey, String(value)) }
    catch { /* This tab can still use the preference. */ }
  }

  const playing = enabled && !awaitingGesture && !failed
  const label = `${failed ? 'Retry' : playing ? 'Mute' : 'Play'} ${scope} ambience`

  return (
    <>
      <audio ref={audio} src={track} loop preload="none" onError={() => setFailed(true)}
        onPlaying={() => setAwaitingGesture(false)} />
      <input className={styles.level} ref={level} type="range" min={0} max={100} value={volume}
        aria-label={scope === 'menu' ? 'Music volume' : scope === 'workspace' ? 'Workspace music volume' : scope[0].toUpperCase() + scope.slice(1) + ' ambience volume'} aria-valuetext={volume + '%'}
        style={{ '--music-level': volume + '%' } as CSSProperties}
        onChange={event => changeVolume(event.currentTarget.valueAsNumber)} />
      <button ref={toggle} className={`${skin.iconButton} ${styles.toggle}`} type="button"
        aria-label={label} title={label} onClick={changePreference} data-inactive={!playing}>
        {playing && volume > 0 ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
      </button>
    </>
  )
}
