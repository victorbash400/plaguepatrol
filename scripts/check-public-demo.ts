import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createAuth } from '../server/auth'

const env = { PLAGUE_PUBLIC_DEMO: '1', PATROL_MISSION_SECRET: 'test-secret-for-public-demo-sessions', PLAGUE_SECURE_COOKIES: '1' }
const auth = createAuth(env, 'us-east-1')
const freshInstance = createAuth(env, 'us-east-1')
const server = createServer(async (request, response) => {
  const url = new URL(request.url!, 'http://localhost')
  const instance = url.searchParams.has('fresh') ? freshInstance : auth
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(await instance.route(url.pathname.slice(1), {}, request, response)))
})
await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
try {
  const address = server.address()
  assert(address && typeof address === 'object')
  const base = 'http://127.0.0.1:' + address.port
  const session = await fetch(base + '/session')
  assert.equal((await session.json()).demo, true)
  const enter = await fetch(base + '/demo', { method: 'POST' })
  const user = (await enter.json()).user
  const cookie = enter.headers.get('set-cookie')!
  assert.match(cookie, /Secure/)
  assert.match(cookie, /HttpOnly/)
  const token = cookie.split(';')[0]
  const restored = await fetch(base + '/session?fresh', { headers: { cookie: token } })
  assert.deepEqual((await restored.json()).user, user)
  const other = await fetch(base + '/demo', { method: 'POST' })
  assert.notEqual((await other.json()).user.id, user.id)
  const tampered = token.slice(0, -1) + (token.endsWith('0') ? '1' : '0')
  const invalid = await fetch(base + '/session?fresh', { headers: { cookie: tampered } })
  assert.equal((await invalid.json()).user, null)
  const out = await fetch(base + '/sign-out', { method: 'POST', headers: { cookie: token } })
  assert.match(out.headers.get('set-cookie')!, /Max-Age=0/)
  console.log('Verified public demo entry, separate visitors, fresh instance recovery, tamper rejection and sign-out')
} finally {
  server.close()
}
