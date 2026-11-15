// Mission narration is mono PCM WAV. Sample its volume at 50 Hz so the
// animation can use the player's clock, including during playback stalls.
export async function narrationEnvelope(audio: Blob) {
  const bytes = await audio.arrayBuffer()
  if (bytes.byteLength < 46) return
  const data = new DataView(bytes)
  if (data.getUint32(0) !== 0x52494646 || data.getUint32(8) !== 0x57415645 ||
      data.getUint32(36) !== 0x64617461 || data.getUint16(20, true) !== 1 ||
      data.getUint16(22, true) !== 1 || data.getUint16(34, true) !== 16) return

  const windowSize = Math.round(data.getUint32(24, true) / 50)
  if (!windowSize) return
  const samples = Math.floor(Math.min(data.getUint32(40, true), bytes.byteLength - 44) / 2)
  const envelope = new Float32Array(Math.ceil(samples / windowSize))
  for (let start = 0; start < samples; start += windowSize) {
    const end = Math.min(start + windowSize, samples)
    let power = 0
    for (let sample = start; sample < end; sample++) {
      const amplitude = data.getInt16(44 + sample * 2, true) / 32768
      power += amplitude * amplitude
    }
    envelope[start / windowSize] = Math.min(1, Math.sqrt(power / (end - start)) * 6)
  }
  return envelope
}
