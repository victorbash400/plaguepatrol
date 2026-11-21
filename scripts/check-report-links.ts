import assert from 'node:assert/strict'
import { readChatHistory, readChatReply } from '../src/lib/chatHistory'
import { readOutbreakFeed } from '../src/lib/readOutbreakFeed'

const base = 'https://www.who.int/emergencies/disease-outbreak-news/item/'
const fetchedAt = '2026-01-01T00:00:00Z'
const stale = false

function makeReport(id: string, url: string) {
  return { id, title: 'Test report', publishedAt: fetchedAt, updatedAt: fetchedAt, url, countries: [] }
}

// 3.1 Valid empty feed is accepted
readOutbreakFeed({ fetchedAt, stale, reports: [] })
console.log('Empty feed accepted')

// 3.1 Valid current ID: canonical URL matches the report's own ID
const currentId = '2026-DON625'
readOutbreakFeed({
  fetchedAt, stale,
  reports: [makeReport(currentId, base + encodeURIComponent(currentId))],
})
console.log('Current ID accepted')

// 3.1 Valid legacy ID (IDs without a year prefix)
const legacyId = 'DON588'
readOutbreakFeed({
  fetchedAt, stale,
  reports: [makeReport(legacyId, base + encodeURIComponent(legacyId))],
})
console.log('Legacy ID accepted')

// 1.1 Different report ID on the WHO domain is rejected
const otherId = '2026-DON624'
assert.throws(
  () => readOutbreakFeed({
    fetchedAt, stale,
    reports: [makeReport(currentId, base + encodeURIComponent(otherId))],
  }),
  { message: 'Invalid WHO report feed' },
  'Different report ID on WHO domain must be rejected',
)
console.log('Different report ID rejected')

// 1.1 Unrelated WHO page is rejected
assert.throws(
  () => readOutbreakFeed({
    fetchedAt, stale,
    reports: [makeReport(currentId, 'https://www.who.int/news/item/some-other-page')],
  }),
  { message: 'Invalid WHO report feed' },
  'Unrelated WHO page must be rejected',
)
console.log('Unrelated WHO page rejected')

const mersId = '2026-DON618'
const legacyMersUrl = base + mersId
const correctMersUrl = base + 'middle-east-respiratory-syndrome-coronavirus---kingdom-of-saudi-arabia'
for (const url of [legacyMersUrl, correctMersUrl]) {
  const feed = readOutbreakFeed({ fetchedAt, stale, reports: [makeReport(mersId, url)] })
  assert.equal(feed.reports[0].url, correctMersUrl)
}
assert.throws(() => readOutbreakFeed({ fetchedAt, stale, reports: [makeReport(currentId, correctMersUrl)] }),
  { message: 'Invalid WHO report feed' })
const reply = { role: 'assistant', content: 'Report found.', sources: [{ id: mersId, title: 'MERS', url: legacyMersUrl }] }
assert.equal(readChatReply(reply).sources?.[0].url, correctMersUrl)
const thread = { id: 0, title: 'MERS', messages: [{ role: 'user', content: 'Find MERS' }, reply] }
const saved = readChatHistory(JSON.stringify({ thread, history: [{ ...thread, id: 1 }] }))
assert.equal(saved.thread.messages[1].sources?.[0].url, correctMersUrl)
assert.equal(saved.history[0].messages[1].sources?.[0].url, correctMersUrl)
console.log('Verified the corrected WHO article URL in incoming feeds and saved chats')

const mismatched = { id: currentId, title: 'Other report', url: base + otherId }
const mixedReply = { ...reply, sources: [...reply.sources, mismatched] }
const mixedThread = { ...thread, messages: [thread.messages[0], mixedReply] }
const restored = readChatHistory(JSON.stringify({ thread: mixedThread, history: [{ ...thread, id: 1 }] }))
assert.equal(restored.thread.messages.length, 2)
assert.deepEqual(restored.thread.messages[1].sources, [{ ...reply.sources[0], url: correctMersUrl }])
assert.equal(restored.history.length, 1)
assert.throws(() => readChatReply(mixedReply), { message: 'Invalid chat reply' })

console.log('All report source link checks passed')
