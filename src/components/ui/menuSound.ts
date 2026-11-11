let audio: AudioContext | undefined

export function getMenuAudioContext() {
  if (window.AudioContext) return audio ??= new AudioContext()
}

function strike(context: AudioContext) {
  const length = .086
  const gain = .062
  const frequencies = [480, 1590]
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

export function playMenuClick() {
  const context = getMenuAudioContext()
  if (!context) return
  if (context.state === 'running') strike(context)
  else void context.resume().then(
    () => strike(context),
    error => console.warn('Could not play the welcome menu sound', error),
  )
}
