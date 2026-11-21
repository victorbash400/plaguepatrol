import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApi } from '../server/api'
import { createChatStorage } from '../server/chatStore'
import { accountScopeHeader } from '../src/lib/account'

const env = { PLAGUE_PUBLIC_DEMO: '1', PATROL_MISSION_SECRET: 'test-secret-for-chat-history', PLAGUE_LOCAL_DEMO: '1' }
const chatStorage = createChatStorage(env, 'us-east-1')
const instances = [createApi(env, { chatStorage }), createApi(env, { chatStorage })]
const server = createServer((request, response) => instances[request.headers['x-test-instance'] ? 1 : 0](
  request, response, () => { response.writeHead(404); response.end('{}') },
))
await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
try {
  const address = server.address()
  assert(address && typeof address === 'object')
  const origin = 'http://127.0.0.1:' + address.port
  async function enter() {
    const response = await fetch(origin + '/api/auth/demo', { method: 'POST', body: '{}' })
    const { user } = await response.json()
    const cookie = response.headers.get('set-cookie')!.split(';')[0]
    return { cookie, [accountScopeHeader]: user.id }
  }
  async function history(headers: Record<string, string>, path = '', body?: object) {
    const response = await fetch(origin + '/api/chat/history' + path, {
      headers: { ...headers, ...(body && { 'Content-Type': 'application/json' }) },
      method: body ? 'POST' : 'GET',
      body: body && JSON.stringify(body),
    })
    return { status: response.status, data: await response.json() }
  }
  const [alice, bob] = await Promise.all([enter(), enter()])
  assert.notEqual(alice[accountScopeHeader], bob[accountScopeHeader])
  const aliceFresh = { ...alice, 'x-test-instance': 'fresh' }

  const id = 'import-' + 'a'.repeat(64)
  const path = '/' + id
  const valid = { id: '2026-DON625', title: 'Official report', url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON625' }
  const thread = {
    title: 'Saved briefing', reportId: valid.id,
    messages: [{ role: 'user', content: 'Show me the briefing.' }, {
      role: 'assistant', content: 'Here it is.', parts: [{ type: 'text', text: 'Here it is.' }],
      sources: [valid, { ...valid, url: valid.url.replace('625', '624') }],
    }],
  }
  const importRequest = { action: 'import', thread }
  assert.equal((await history({}, path)).status, 401)
  assert.equal((await history(alice, path, importRequest)).status, 200)
  assert.equal((await history(aliceFresh, path, importRequest)).status, 200)
  const restored = await history(aliceFresh, path)
  assert.equal(restored.status, 200)
  assert.deepEqual(restored.data.thread.messages[1].sources, [valid])
  assert.deepEqual(restored.data.thread.messages[1].parts, thread.messages[1].parts)
  assert.equal(restored.data.thread.revision, 1)
  assert.deepEqual((await history(aliceFresh)).data.threads.map((entry: { id: string }) => entry.id), [id])
  assert.equal((await history(bob, path)).status, 404)
  assert.deepEqual((await history(bob)).data.threads, [])
  assert.equal((await history({ ...bob, [accountScopeHeader]: alice[accountScopeHeader] }, path)).status, 409)
  assert.equal((await history({ ...alice, 'sec-fetch-site': 'cross-site' }, path, { action: 'delete', revision: 1 })).status, 403)

  const otherId = 'import-' + 'b'.repeat(64)
  const thirdId = 'import-' + 'c'.repeat(64)
  const concurrent = await Promise.all([otherId, thirdId].map(entry => history(alice, '/' + entry, importRequest)))
  assert.deepEqual(concurrent.map(result => result.status), [200, 200])
  assert.equal((await history(alice, path, { action: 'rename', title: 'Congo notes', revision: 1 })).status, 200)
  assert.equal((await history(aliceFresh, path, importRequest)).status, 200)
  assert.equal((await history(aliceFresh, path)).data.thread.title, 'Congo notes')
  assert.equal((await history(alice, path, { action: 'delete', revision: 1 })).status, 409)
  assert.equal((await history(alice, path, { action: 'delete', revision: 2 })).status, 200)
  assert.equal((await history(aliceFresh, path, importRequest)).status, 200)
  assert.equal((await history(aliceFresh, path)).status, 404)
  assert.deepEqual(new Set((await history(aliceFresh)).data.threads.map((entry: { id: string }) => entry.id)), new Set([otherId, thirdId]))
  console.log('Verified scoped chat history across instances, concurrent saves, recoverable legacy citations, and idempotent imports and deletions')
} finally {
  server.close()
}
