import { existsSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider'
import { createApi } from './api'

export function createVercelHandler(env: NodeJS.ProcessEnv, ffmpeg: string) {
  const roleArn = env.PLAGUE_VERCEL_AWS_ROLE_ARN
  const credentials = roleArn ? awsCredentialsProvider({ roleArn }) : undefined
  const configured = Boolean(roleArn && existsSync(ffmpeg) && env.COGNITO_CLIENT_ID &&
    env.OUTBREAK_CACHE_TABLE && env.BEDROCK_PROJECT_ID && env.PATROL_MISSION_SECRET)
  const api = createApi({
    ...env,
    BEDROCK_VOICE_MODEL_ID: env.VERCEL_ENV === 'preview'
      ? env.BEDROCK_VOICE_MODEL_ID?.trim() || 'amazon.nova-2-sonic-v1:0'
      : 'amazon.nova-2-sonic-v1:0',
    PLAGUE_LOCAL_DEMO: '0',
    PLAGUE_PUBLIC_DEMO: '1',
    PLAGUE_SECURE_COOKIES: '1',
  }, { credentials, ffmpeg })

  return (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const path = url.searchParams.get('_plague_route')
    if (url.pathname === '/api/handler' && path) request.url = `/api/${path}`
    if (request.method === 'GET' && request.url?.split('?')[0] === '/api/health') {
      response.writeHead(configured ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      response.end(JSON.stringify({ status: configured ? 'ready' : 'configuration-required' }))
      return
    }
    return api(request, response, () => {
      response.writeHead(404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      response.end(JSON.stringify({ error: 'API route not found' }))
    })
  }
}
