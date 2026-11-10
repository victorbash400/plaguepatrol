import { Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import track from '../../../sounds/idoberg-halloween-pad-v2-249318.mp3'
import { getMenuAudioContext } from './menuSound'
import styles from './MenuAmbience.module.css'

const preferenceKey = 'plaguepatrol:menu-ambience'
const volumeKey = 'plaguepatrol:menu-volume'

function initialPreference() {
  try { return localStorage.getItem(preferenceKey) !== 'off' }
  catch { return true }
}

function initialVolume() {
  try {
    const saved = localStorage.getItem(volumeKey)
    if (saved !== null) {
      const value = Number(saved)
      if (Number.isInteger(value) && value >= 0 && value <= 100) return value
    }
  } catch { /* Storage may be disabled. */ }
  return 50
}

export function MenuAmbience() {
  const [enabled, setEnabled] = useState(initialPreference)
  const [volume, setVolume] = useState(initialVolume)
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
    if (!enabled || !player) return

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
  }, [enabled, play])

  function changePreference() {
    if (failed) {
      setFailed(false)
      audio.current?.load()
      play()
      return
    }

    if (enabled && awaitingGesture) {
      play()
      return
    }

    const next = !enabled
    setEnabled(next)
    try { localStorage.setItem(preferenceKey, next ? 'on' : 'off') }
    catch { /* This tab can still use the preference. */ }
    if (next) play()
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
  const label = failed ? 'Retry menu ambience' : playing ? 'Mute menu ambience' : 'Play menu ambience'

  return (
    <>
      <audio ref={audio} src={track} loop preload="none" onError={() => setFailed(true)}
        onPlaying={() => setAwaitingGesture(false)} />
      <input className={styles.level} ref={level} type="range" min={0} max={100} value={volume}
        aria-label="Music volume" aria-valuetext={volume + '%'}
        style={{ '--music-level': volume + '%' } as CSSProperties}
        onChange={event => changeVolume(event.currentTarget.valueAsNumber)} />
      <button ref={toggle} type="button" aria-label={label} title={label} onClick={changePreference} data-inactive={!playing}>
        {playing && volume > 0 ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
      </button>
    </>
  )
}
