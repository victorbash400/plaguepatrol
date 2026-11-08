import assert from 'node:assert/strict'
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

console.log('All report source link checks passed')
