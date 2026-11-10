type MenuSound = 'hover' | 'click'

const sounds = {
  hover: { length: .048, gain: .035, frequencies: [1480, 2330] },
  click: { length: .086, gain: .062, frequencies: [480, 1590] },
}

let audio: AudioContext | undefined

export function getMenuAudioContext() {
  if (window.AudioContext) return audio ??= new AudioContext()
}

function strike(context: AudioContext, sound: MenuSound) {
  const { length, gain, frequencies } = sounds[sound]
  const start = context.currentTime
  const end = start + length

  frequencies.forEach((frequency, index) => {
    const oscillator = context.createOscillator()
    const volume = context.createGain()
    oscillator.frequency.setValueAtTime(frequency, start)
    oscillator.frequency.exponentialRampToValueAtTime(frequency * .76, end)
    volume.gain.setValueAtTime(.001, start)
    volume.gain.exponentialRampToValueAtTime(gain / (index + 1), start + .004)
    volume.gain.exponentialRampToValueAtTime(.001, end)
    oscillator.connect(volume).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(end)
  })
}

export function playMenuSound(sound: MenuSound) {
  if (sound === 'hover' && !navigator.userActivation?.hasBeenActive) return

  const context = getMenuAudioContext()
  if (!context) return
  if (context.state === 'running') strike(context, sound)
  else void context.resume().then(
    () => strike(context, sound),
    error => console.warn('Could not play the welcome menu sound', error),
  )
}
