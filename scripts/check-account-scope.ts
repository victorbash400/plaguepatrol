import assert from 'node:assert/strict'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { createApi } from '../server/api'
import { accountScopeHeader } from '../src/lib/account'

const api = createApi({ PLAGUE_LOCAL_DEMO: '1' })

async function request(url: string, method: string, cookie = '', account?: string) {
  const headers = { host: 'localhost', cookie, [accountScopeHeader]: account }
  const input = Object.assign(Readable.from([Buffer.from('{}')]), { url, method, headers })
  let status = 0
  let setCookie = ''
  let body: unknown
  const output = {
    setHeader(_name: string, value: string) { setCookie = value },
    writeHead(code: number) { status = code },
    end(json: string) { body = JSON.parse(json) },
  }
  await api(input as unknown as IncomingMessage, output as unknown as ServerResponse, () => assert.fail('Unknown route'))
  return { status, body, cookie: setCookie.split(';')[0] }
}

const demo = await request('/api/auth/demo', 'POST')
assert.equal(demo.status, 200)
assert.ok(demo.cookie)
for (const path of ['/api/chat', '/api/audio/transcribe', '/api/auth/sign-out']) {
  const result = await request(path, 'POST', demo.cookie, 'previous-account')
  assert.equal(result.status, 409)
  assert.deepEqual(result.body, { error: 'Account changed. Reload to continue.' })
  assert.equal(result.cookie, '')
}
assert.deepEqual((await request('/api/auth/session', 'GET', demo.cookie)).body, {
  user: { id: 'local-demo', name: 'Demo' }, demo: true,
})
assert.equal((await request('/api/auth/sign-out', 'POST', demo.cookie, 'local-demo')).status, 200)
assert.deepEqual((await request('/api/auth/session', 'GET', demo.cookie)).body, { user: null, demo: true })
assert.equal((await request('/api/chat', 'POST', demo.cookie, 'local-demo')).status, 401)
console.log('Verified account changes block chat, dictation, and sign-out from stale tabs')
