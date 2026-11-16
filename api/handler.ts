import type { IncomingMessage, ServerResponse } from 'node:http'
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider'
import ffmpeg from 'ffmpeg-static'
import { createApi } from '../server/api'

const roleArn = process.env.PLAGUE_VERCEL_AWS_ROLE_ARN
const credentials = roleArn ? awsCredentialsProvider({ roleArn }) : undefined
const configured = Boolean(roleArn && ffmpeg && process.env.COGNITO_CLIENT_ID &&
  process.env.OUTBREAK_CACHE_TABLE && process.env.BEDROCK_PROJECT_ID && process.env.PATROL_MISSION_SECRET)
const api = createApi({
  ...process.env,
  PLAGUE_LOCAL_DEMO: '0',
  PLAGUE_SECURE_COOKIES: '1',
}, { credentials, ffmpeg: ffmpeg ?? undefined })

export default function handler(request: IncomingMessage, response: ServerResponse) {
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
