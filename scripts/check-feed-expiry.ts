import assert from 'node:assert/strict'
import { createFeed } from '../server/feed'

const originalFetch = globalThis.fetch
const originalNow = Date.now
let requests = 0
try {
  globalThis.fetch = async () => {
    requests++
    if (requests > 1) return new Response(null, { status: 503 })
    return Response.json({
      value: [{
        DonId: 'test-DON1',
        Title: 'Test report',
        PublicationDate: '2026-01-01T00:00:00Z',
        LastModified: '2026-01-01T00:00:00Z',
      }],
    })
  }

  const read = createFeed(undefined, 'us-east-1')
  const first = await read()
  const expiresAt = Date.parse(first.fetchedAt) + 7 * 24 * 60 * 60_000

  Date.now = () => expiresAt - 60_000
  const stale = await read()
  assert.deepEqual(stale, { ...first, stale: true })
  assert.equal(requests, 2)
  assert.deepEqual(await read(), stale)
  assert.equal(requests, 2, 'Cooldown avoids another upstream request')

  Date.now = () => expiresAt
  await assert.rejects(read(), { message: 'WHO returned HTTP 503' })
  assert.equal(requests, 3, 'An expired entry must not survive the cooldown')
  console.log('Verified stale feed retention and expiry during WHO failure')
} finally {
  globalThis.fetch = originalFetch
  Date.now = originalNow
}
