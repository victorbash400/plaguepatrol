import assert from 'node:assert/strict'
import { createFeed } from '../server/feed'

const read = createFeed(undefined, 'us-east-1')
const [first, second] = await Promise.all([read(), read()])
assert.equal(first, second, 'Concurrent calls share one refresh')
assert.equal(first.stale, false)
assert.ok(first.reports.length > 0, 'WHO returned reports')
assert.equal(new Set(first.reports.map(report => report.id)).size, first.reports.length)
assert.ok(first.reports.every(report => {
  const url = new URL(report.url)
  return url.hostname === 'www.who.int' && Number.isFinite(Date.parse(report.publishedAt))
}))
assert.equal(await read(), first, 'Fresh data remains in the cache')
console.log(`Verified ${first.reports.length} WHO reports and cache reuse`)
