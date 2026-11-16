import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import type { IncomingMessage } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { AuthError } from './auth'

const run = promisify(execFile)

const formats = new Map([
  ['audio/webm', 'matroska'], ['audio/mp4', 'mov'], ['audio/ogg', 'ogg'], ['audio/wav', 'wav'],
])

export async function decodeRecording(request: IncomingMessage, signal: AbortSignal, ffmpeg = 'ffmpeg') {
  const type = request.headers['content-type']?.split(';')[0].trim()
  const format = type && formats.get(type)
  if (!format) {
    throw new AuthError('Unsupported recording format', 415)
  }

  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > 2_000_000) throw new AuthError('Recording exceeds 2 MB', 413)
    chunks.push(chunk)
  }
  if (!size) throw new AuthError('Recording is empty')
  const directory = await mkdtemp(join(tmpdir(), 'plaguepatrol-audio-'))
  try {
    const input = join(directory, 'recording')
    const output = join(directory, 'recording.wav')
    await writeFile(input, Buffer.concat(chunks))
    try {
      await run(ffmpeg, ['-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'file', '-f', format, '-i', input, '-vn',
        '-t', '61', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', output], { signal, timeout: 15000 })
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
        throw new AuthError('Dictation requires FFmpeg on the server', 503)
      }
      throw new AuthError('Could not decode recording')
    }
    const audio = await readFile(output)
    if (audio.length > 60 * 32_000 + 1024) throw new AuthError('Recording exceeds one minute', 413)
    return audio
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
