import { getMenuAudioContext } from '../ui/menuSound'

const profiles = {
  hammer: { duration: .17, pitch: 165, color: 1400, ring: 820, decay: 25 },
  pick: { duration: .22, pitch: 115, color: 3400, ring: 1830, decay: 23 },
  chop: { duration: .15, pitch: 105, color: 750, ring: 275, decay: 26 },
  rustle: { duration: .18, pitch: 62, color: 2100, ring: 0, decay: 17 },
  unload: { duration: .18, pitch: 69, color: 520, ring: 118, decay: 20 },
  rifle: { duration: .36, pitch: 87, color: 4100, ring: 0, decay: 16 },
  impact: { duration: .16, pitch: 74, color: 1000, ring: 0, decay: 25 },
}

export type FieldSound = keyof typeof profiles

function renderSound(context: AudioContext, name: FieldSound) {
  const { duration, pitch, color, ring, decay } = profiles[name]
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate)
  const samples = buffer.getChannelData(0)
  const filter = 1 - Math.exp(-2 * Math.PI * color / rate)
  let noise = 0
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate
    noise += filter * (Math.random() * 2 - 1 - noise)
    const onset = Math.min(1, time * 800)
    const tail = Math.min(1, (duration - time) * 120)
    const body = Math.sin(2 * Math.PI * pitch * time / (1 + time * 8)) * Math.exp(-time * 48) * .5
    const resonance = ring ? Math.sin(2 * Math.PI * ring * time) * Math.exp(-time * decay) * .18 : 0
    const reflection = name === 'rifle' && time > .065 ? noise * Math.exp(-(time - .065) * 22) * .19 : 0
    samples[i] = onset * tail * (noise * Math.exp(-time * decay) * .72 + body + resonance + reflection)
  }
  return buffer
}

const buffers = new Map<FieldSound, AudioBuffer>()

export function createFieldSound() {
  let output: GainNode | undefined
  let lastPlayed = -Infinity

  return {
    unlock() {
      const context = getMenuAudioContext()
      if (context?.state === 'suspended') void context.resume().catch(() => undefined)
    },
    play(name: FieldSound, volume: number) {
      const context = getMenuAudioContext()
      if (!context || context.state !== 'running' || context.currentTime - lastPlayed < .045) return
      lastPlayed = context.currentTime
      if (!output) {
        output = context.createGain()
        output.connect(context.destination)
      }
      let buffer = buffers.get(name)
      if (!buffer) {
        buffer = renderSound(context, name)
        buffers.set(name, buffer)
      }
      const source = context.createBufferSource()
      const gain = context.createGain()
      source.buffer = buffer
      source.playbackRate.value = .91 + Math.random() * .18
      gain.gain.value = volume * (name === 'rifle' ? .26 : .21)
      source.connect(gain).connect(output)
      source.onended = () => { source.disconnect(); gain.disconnect() }
      source.start()
    },
    silence() {
      output?.disconnect()
      output = undefined
      lastPlayed = -Infinity
    },
  }
}
