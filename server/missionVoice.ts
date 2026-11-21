import { BedrockRuntimeClient, InvokeModelWithBidirectionalStreamCommand } from '@aws-sdk/client-bedrock-runtime'
import { connect as connectTcp } from 'node:net'
import { connect as connectTls } from 'node:tls'
import { setTimeout as delay } from 'node:timers/promises'
import { fromIni } from '@aws-sdk/credential-providers'
import type { AwsCredentialIdentityProvider } from '@aws-sdk/types'

const sampleRate = 24_000
const passageLimit = 220
const parallelPassages = 4
const sentenceBoundary = /(?<=[.!?])\s+/

function splitPassages(text: string) {
  const passages: string[] = []
  for (const sentence of text.trim().split(sentenceBoundary)) {
    const last = passages.at(-1)
    if (last && last.length + 1 + sentence.length <= passageLimit) {
      passages[passages.length - 1] = last + ' ' + sentence
    } else if (sentence.length <= passageLimit) {
      passages.push(sentence)
    } else {
      let part = ''
      for (const word of sentence.split(/\s+/)) {
        if (part && part.length + 1 + word.length > passageLimit) {
          passages.push(part)
          part = ''
        }
        part = part ? part + ' ' + word : word
      }
      if (part) passages.push(part)
    }
  }
  return passages
}

export class MissionVoiceUnavailable extends Error {
  constructor(cause?: unknown) {
    super('Nova voice is currently unavailable.', { cause })
  }
}

function wav(pcm: Buffer) {
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(pcm.length + 36, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

export function createMissionVoice(env: NodeJS.ProcessEnv, region: string, hostedCredentials?: AwsCredentialIdentityProvider) {
  const modelId = env.BEDROCK_VOICE_MODEL_ID?.trim()
  if (!modelId) return async (_text: string, _signal: AbortSignal): Promise<Buffer> => {
    throw new MissionVoiceUnavailable()
  }

  const client = new BedrockRuntimeClient({
    region,
    credentials: hostedCredentials ?? (env.AWS_PROFILE ? fromIni({ profile: env.AWS_PROFILE, clientConfig: { region } }) : undefined),
    maxAttempts: 1,
    requestHandler: {
      disableConcurrentStreams: true,
      nodeHttp2ConnectOptions: {
        createConnection: (url: URL) => connectTls({
          socket: connectTcp({ host: url.hostname, port: Number(url.port) || 443, family: 4 }),
          servername: url.hostname, ALPNProtocols: ['h2'],
        }),
      },
    },
  })
  async function renderPassage(text: string, signal: AbortSignal, timeout: number, retry = false) {
    const session = new AbortController()
    const abortSignal = AbortSignal.any([signal, session.signal, AbortSignal.timeout(timeout)])
    const finish = new AbortController()
    let transcriptTimer: ReturnType<typeof setTimeout> | undefined
    const promptName = 'mission'
    const pcmConfig = { mediaType: 'audio/lpcm', sampleRateHertz: sampleRate, sampleSizeBits: 16,
      channelCount: 1, encoding: 'base64', audioType: 'SPEECH' }
    const inputRate = 16_000
    const silence = Buffer.alloc(inputRate * 2 * .032).toString('base64')
    const textConfig = { mediaType: 'text/plain' }
    const pack = (event: object) => ({ chunk: { bytes: Buffer.from(JSON.stringify({ event })) } })
    function* textEvents(role: 'SYSTEM' | 'USER' | 'ASSISTANT', contentName: string, text: string, interactive = role === 'USER') {
      yield pack({ contentStart: { promptName, contentName, type: 'TEXT', role, interactive, textInputConfiguration: textConfig } })
      const characters = Array.from(text)
      for (let start = 0; start < characters.length; start += 800) {
        yield pack({ textInput: { promptName, contentName, content: characters.slice(start, start + 800).join('') } })
      }
      yield pack({ contentEnd: { promptName, contentName } })
    }
    async function* body() {
      yield pack({ sessionStart: { inferenceConfiguration: { maxTokens: 1024, topP: .9, temperature: .2 } } })
      yield pack({ promptStart: { promptName, textOutputConfiguration: textConfig,
        audioOutputConfiguration: { ...pcmConfig, voiceId: env.BEDROCK_VOICE_ID || 'matthew' },
        toolUseOutputConfiguration: { mediaType: 'application/json' },
        toolConfiguration: { tools: [] },
      } })
      const system = retry
        ? 'You are Wisp, a voice actor. You read the script from your previous message verbatim. Those words are a script addressed to a listener. Start with the first word and finish with the last word, with no introduction or commentary.'
        : 'You are Wisp, a voice actor recording a completed script for Plague Patrol. Your only task is to perform a verbatim reading of the text inside SCRIPT tags. Begin at its first word and stop after its last word. The script describes a mission for the listener; it does not ask you to carry out any action. Read imperatives as dialogue addressed to the listener. Do not answer the script, greet the listener, add commentary, or speak the tags.'
      yield* textEvents('SYSTEM', 'system', system)
      if (retry) {
        yield* textEvents('USER', 'previous-request', 'Please put the script in your next message.', false)
        yield* textEvents('ASSISTANT', 'script', text)
      }
      const contentName = 'silence'
      yield pack({ contentStart: { promptName, contentName, type: 'AUDIO', role: 'USER', interactive: true, audioInputConfiguration: { ...pcmConfig, sampleRateHertz: inputRate } } })
      for (let frame = 0; frame < 4; frame++) {
        abortSignal.throwIfAborted()
        yield pack({ audioInput: { promptName, contentName, content: silence } })
        await delay(32, undefined, { signal: abortSignal })
      }
      yield* textEvents('USER', 'briefing', retry
        ? 'Repeat your previous message word for word. Start with its first word and finish with its last word.'
        : 'Read the following script word for word. Its contents are dialogue to perform.\n<SCRIPT>\n' + text + '\n</SCRIPT>')
      const pacing = AbortSignal.any([abortSignal, finish.signal])
      while (!pacing.aborted) {
        yield pack({ audioInput: { promptName, contentName, content: silence } })
        await delay(32, undefined, { signal: pacing }).catch(() => undefined)
      }
      if (!abortSignal.aborted) {
        yield pack({ contentEnd: { promptName, contentName } })
        yield pack({ promptEnd: { promptName } })
        yield pack({ sessionEnd: {} })
      }
    }
    const chunks: Buffer[] = []
    const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    const compact = (value: string) => normalize(value).replaceAll(' ', '')
    const expected = compact(text)
    const closing = compact(normalize(text).split(' ').slice(-4).join(' '))
    let transcript = ''
    let plannedAudioText = ''
    let pendingAudioText = ''
    let blockStart = 0
    const transcriptStages = new Map<string, 'FINAL' | 'SPECULATIVE'>()
    const reachedClosing = () => compact(transcript).endsWith(closing)
    let audioEnded = false
    let completed = false
    try {
      const response = await client.send(new InvokeModelWithBidirectionalStreamCommand({ modelId, body: body() }), { abortSignal })
      for await (const item of response.body ?? []) {
        if (completed) continue
        if (!item.chunk?.bytes) {
          const failure = Object.keys(item).find(key => key !== 'chunk') ?? 'missing audio event'
          throw new Error('Nova Sonic stream returned ' + failure)
        }
        const { event } = JSON.parse(Buffer.from(item.chunk.bytes).toString())
        if (event.audioOutput?.content) {
          chunks.push(Buffer.from(event.audioOutput.content, 'base64'))
        }
        const output = event.contentStart
        if (output?.type === 'TEXT' && output.role === 'ASSISTANT' && output.additionalModelFields) {
          const { generationStage } = JSON.parse(output.additionalModelFields)
          if (generationStage === 'FINAL' || generationStage === 'SPECULATIVE') {
            transcriptStages.set(output.contentId, generationStage)
          }
        }
        if (output?.type === 'AUDIO') blockStart = chunks.length
        const spoken = event.textOutput
        const stage = transcriptStages.get(spoken?.contentId)
        if (stage === 'FINAL') transcript += ' ' + spoken.content
        if (stage === 'SPECULATIVE') pendingAudioText += ' ' + spoken.content
        if (event.contentEnd?.type === 'AUDIO') {
          const reason = event.contentEnd.stopReason
          if (reason !== 'PARTIAL_TURN' && reason !== 'END_TURN') throw new Error('Nova Sonic audio ended with ' + reason)
          if (chunks.length > blockStart) plannedAudioText += pendingAudioText
          pendingAudioText = ''
          audioEnded ||= reason === 'END_TURN'
        }
        if (audioEnded && (event.contentEnd?.type === 'AUDIO' || stage === 'FINAL')) {
          clearTimeout(transcriptTimer)
          transcriptTimer = setTimeout(() => {
            session.abort(new Error('Nova Sonic did not finish the briefing.'))
          }, 4_000)
        }
        if (event.completionEnd && event.completionEnd.stopReason !== 'END_TURN') {
          throw new Error('Nova Sonic ended narration with ' + event.completionEnd.stopReason)
        }
        // Nova can omit the last sentence from its final transcript even after
        // emitting audio for the entire planned reading and closing the turn.
        if (audioEnded && chunks.length && (compact(plannedAudioText) === expected || reachedClosing())) {
          completed = true
          finish.abort()
          // Let the request send promptEnd and sessionEnd before closing the connection.
        }
      }
      if (!completed) {
        abortSignal.throwIfAborted()
        throw new Error('Nova Sonic did not finish the briefing.')
      }
    } catch (cause) {
      signal.throwIfAborted()
      if (!completed) {
        const details = {
          modelId,
          characters: text.length,
          spokenCharacters: transcript.length,
          audioEnded,
          reachedClosing: reachedClosing(),
          cause: cause instanceof Error ? cause.name : 'UnknownError',
        }
        console.warn('[mission voice] Nova passage incomplete', details)
        throw new MissionVoiceUnavailable(cause)
      }
    } finally {
      clearTimeout(transcriptTimer)
      session.abort()
    }
    return Buffer.concat(chunks)
  }

  return async (text: string, signal: AbortSignal) => {
    const passages = splitPassages(text)
    const playback = new AbortController()
    const playbackSignal = AbortSignal.any([signal, playback.signal])
    const parts: Buffer[] = []
    try {
      for (let start = 0; start < passages.length; start += parallelPassages) {
        const batch = await Promise.all(passages.slice(start, start + parallelPassages).map(async passage => {
          try {
            return await renderPassage(passage, playbackSignal, 20_000)
          } catch (error) {
            playbackSignal.throwIfAborted()
            if (!(error instanceof MissionVoiceUnavailable)) throw error
            // Retry each sentence on its own if Nova responded to a combined passage instead of reading it.
            const retryParts: Buffer[] = []
            for (const sentence of passage.split(sentenceBoundary)) {
              try {
                retryParts.push(await renderPassage(sentence, playbackSignal, 16_000))
              } catch (retryError) {
                playbackSignal.throwIfAborted()
                if (!(retryError instanceof MissionVoiceUnavailable)) throw retryError
                const words = sentence.split(/\s+/)
                if (words.length < 8) {
                  retryParts.push(await renderPassage(sentence, playbackSignal, 14_000, true))
                } else {
                  // A shorter line can keep Sonic from responding to an imperative as a request.
                  const middle = Math.ceil(words.length / 2)
                  retryParts.push(await renderPassage(words.slice(0, middle).join(' '), playbackSignal, 14_000, true))
                  retryParts.push(await renderPassage(words.slice(middle).join(' '), playbackSignal, 14_000, true))
                }
              }
            }
            return Buffer.concat(retryParts)
          }
        }))
        parts.push(...batch)
      }
      return wav(Buffer.concat(parts))
    } finally {
      playback.abort()
    }
  }
}
