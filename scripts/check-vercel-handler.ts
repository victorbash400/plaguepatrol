import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import ffmpeg from 'ffmpeg-static'

delete process.env.PLAGUE_VERCEL_AWS_ROLE_ARN
const { default: handler } = await import('../api/handler')

const server = createServer(handler)
await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
try {
  assert(ffmpeg, 'FFmpeg is missing for the current platform')
  assert.match(execFileSync(ffmpeg, ['-version'], { encoding: 'utf8' }), /ffmpeg version/)
  const address = server.address()
  assert(address && typeof address === 'object')
  const base = `http://127.0.0.1:${address.port}/api/handler?_plague_route=`
  const session = await fetch(base + 'auth/session')
  assert.equal(session.status, 200)
  assert.deepEqual(await session.json(), { user: null, demo: false })
  const chat = await fetch(base + 'chat', { method: 'POST', body: '{}' })
  assert.equal(chat.status, 401)
  const unknown = await fetch(base + 'unrecognized')
  assert.equal(unknown.status, 404)
  const health = await fetch(base + 'health')
  assert.equal(health.status, 503)
  console.log('Verified Vercel routing, session gating, health and bundled FFmpeg')
} finally {
  server.close()
}
