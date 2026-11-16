import { patrolContextSchema, type PatrolContext } from '../src/lib/chatPatrol'
import type { AwsCredentialIdentityProvider } from '@aws-sdk/types'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { chatStreamType, type ChatEvent } from '../src/lib/chatEvents'
import type { ChatMessage } from '../src/lib/outbreaks'
import { reviewedReports } from '../src/lib/reviewedReports'
import { createFeed } from './feed'
import { AuthError, createAuth } from './auth'
import { decodeRecording } from './transcription'
import { createMissionVoice, MissionVoiceUnavailable } from './missionVoice'
import { createMissionAgent, MissionExpired, missionRequest } from './missionAgent'
import { ChatUnavailable, createChat } from './chat'

class InvalidRequest extends Error {}

async function readBody(request: IncomingMessage, limit = 32_768) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > limit) throw new InvalidRequest('Request is too large')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new InvalidRequest('Invalid JSON request')
  }
}

function readMessages(body: unknown): { messages: ChatMessage[]; selectedId?: string; patrol?: PatrolContext; timeZone?: string } {
  if (!body || typeof body !== 'object' || !('messages' in body) ||
      !Array.isArray(body.messages) || !body.messages.length || body.messages.length > 13) {
    throw new InvalidRequest('Send a chat message')
  }
  const messages: ChatMessage[] = body.messages.map((message, index) => {
    if (!message || message.role !== (index % 2 === 0 ? 'user' : 'assistant') ||
        typeof message.content !== 'string' || !message.content.trim() || message.content.length > 3000) {
      throw new InvalidRequest('Invalid chat message')
    }
    return { role: message.role, content: message.content }
  })
  if (messages.at(-1)?.role !== 'user') throw new InvalidRequest('Send a user message')
  const selectedId = 'selectedId' in body && typeof body.selectedId === 'string' ? body.selectedId : undefined
  const patrol = patrolContextSchema.optional().safeParse('patrol' in body ? body.patrol : undefined)
  if (!patrol.success) throw new InvalidRequest('Invalid patrol context')
  let timeZone: string | undefined
  if ('timeZone' in body && typeof body.timeZone === 'string' && body.timeZone.length < 100) {
    try { timeZone = new Intl.DateTimeFormat('en', { timeZone: body.timeZone }).resolvedOptions().timeZone }
    catch { throw new InvalidRequest('Invalid time zone') }
  }
  return { messages, selectedId, patrol: patrol.data, timeZone }
}

export function createApi(
  env: NodeJS.ProcessEnv,
  options: { credentials?: AwsCredentialIdentityProvider; ffmpeg?: string } = {},
) {
  const region = env.AWS_REGION || 'us-east-1'
  const readWhoFeed = createFeed(env.OUTBREAK_CACHE_TABLE, region, env.AWS_PROFILE || undefined, options.credentials)
  async function readFeed() {
    const feed = await readWhoFeed()
    const reports = [...feed.reports, ...reviewedReports]
    reports.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    return { ...feed, reports }
  }
  const chat = createChat(env, region, options.credentials)
  const readMissionAloud = createMissionVoice(env, region, options.credentials)
  const missions = createMissionAgent(env, chat.workspaceModel, chat.inspectMissionImage)
  const auth = createAuth(env, region)
  let activeChats = 0

  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const path = request.url?.split('?')[0]
    const authAction = path?.startsWith('/api/auth/') ? path.slice('/api/auth/'.length) : undefined
    const transcription = path === '/api/audio/transcribe'
    const mission = path === '/api/mission'
    if (!mission && !transcription && !authAction && path !== '/api/outbreaks' && path !== '/api/chat') return next()

    function send(status: number, data: unknown) {
      if (response.destroyed) return
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      response.end(JSON.stringify(data))
    }

    try {
      if (authAction) {
        const method = authAction === 'session' ? 'GET' : 'POST'
        if (request.method !== method) return send(405, { error: 'Method unavailable' })
        if (method === 'POST' && request.headers['sec-fetch-site'] === 'cross-site') {
          return send(403, { error: 'Cross-site request rejected' })
        }
        return send(200, await auth.route(authAction, method === 'POST' ? await readBody(request) : {}, request, response))
      }
      if (path === '/api/outbreaks' && request.method === 'GET') return send(200, await readFeed())
      if ((mission || path === '/api/chat' || transcription) && request.method === 'POST') {
        if ((mission || transcription) && request.headers['sec-fetch-site'] === 'cross-site') return send(403, { error: 'Cross-site request rejected' })
        const account = await auth.account(request)
        if (!account) return send(401, { error: 'Sign in to continue' })
        if (activeChats >= 2) return send(429, { error: 'Chat is busy. Try again.' })
        const controller = new AbortController()
        const disconnect = () => controller.abort()
        response.once('close', disconnect)
        activeChats++
        try {
          if (mission) {
            const input = missionRequest.safeParse(await readBody(request, 2_810_000))
            if (!input.success) throw new InvalidRequest('Choose a report and role, or confirm completion with valid evidence.')
            const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(75_000)])
            if (input.data.action === 'voice') {
              const audio = await readMissionAloud(missions.narration(account, input.data.token), signal)
              if (!response.destroyed) {
                response.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' })
                response.end(audio)
              }
              return
            }
            if (input.data.action === 'review') return send(200, await missions.review(account, input.data, signal))
            const { reportId, role, callSign, country } = input.data
            const { reports } = await readFeed()
            const report = reports.find(item => item.id === reportId)
            if (!report) throw new InvalidRequest('The selected report is unavailable')
            return send(200, await missions.brief({ ...account, name: callSign || account.name }, role, report, signal, report.countries.find(place => place.name === country)?.name))
          }
          if (transcription) {
            const audio = await decodeRecording(request, controller.signal, options.ffmpeg)
            return send(200, { text: await chat.transcribe(audio, controller.signal) })
          }
          const { messages, selectedId, patrol, timeZone } = readMessages(await readBody(request))
          const { reports } = await readFeed()
          if (selectedId && !reports.some(report => report.id === selectedId)) {
            throw new InvalidRequest('The selected report is unavailable')
          }
          controller.signal.throwIfAborted()
          if (request.headers.accept !== chatStreamType) {
            return send(200, await chat.answer(messages, reports, selectedId, controller.signal, undefined, patrol, timeZone))
          }
          response.writeHead(200, { 'Content-Type': chatStreamType, 'Cache-Control': 'no-store' })
          response.flushHeaders()
          function emit(event: ChatEvent) {
            if (!response.destroyed) response.write(JSON.stringify(event) + '\n')
          }
          const reply = await chat.answer(messages, reports, selectedId, controller.signal, emit, patrol, timeZone)
          emit({ type: 'reply', message: reply })
          response.end()
          return
        } finally {
          response.off('close', disconnect)
          activeChats--
        }
      }
      return send(405, { error: 'Method unavailable' })
    } catch (error) {
      if (response.destroyed) return
      const message = error instanceof Error ? error.message : 'Request failed'
      if (response.headersSent) {
        if (!(error instanceof ChatUnavailable)) console.error(message)
        response.end(JSON.stringify({
          type: 'error', message: error instanceof ChatUnavailable ? message : 'Chat unavailable. Try again.',
        }) + '\n')
        return
      }
      if (error instanceof AuthError) return send(error.status, { error: message, code: error.code })
      if (error instanceof ChatUnavailable) return send(503, { error: message })
      if (error instanceof MissionVoiceUnavailable) {
        if (error.cause instanceof Error) console.error('[mission voice]', error.cause.name, error.cause.message)
        return send(503, { error: message })
      }
      if (error instanceof MissionExpired) return send(409, { error: message, code: 'mission-expired' })
      if (error instanceof InvalidRequest) return send(400, { error: message })
      console.error(message)
      return send(502, { error: mission ? 'Wisp could not finish this mission request. Try again.' : authAction ? 'Account service unavailable. Try again.' : transcription ? 'Transcription unavailable. Try again.' : path === '/api/chat' ? 'Chat unavailable. Try again.' : 'WHO reports unavailable. Try again.' })
    }
  }
}
