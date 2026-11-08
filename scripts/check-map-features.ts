import assert from 'node:assert/strict'
import { outbreakFeatures } from '../src/components/map/outbreakFeatures'
import { whoReportUrl, type Outbreak } from '../src/lib/outbreaks'
import { readOutbreakFeed } from '../src/lib/readOutbreakFeed'

const fetchedAt = '2026-11-08T00:00:00Z'
function report(id: string, fields: Partial<Outbreak> = {}): Outbreak {
  return { id, title: id, url: whoReportUrl(id), publishedAt: fetchedAt, updatedAt: fetchedAt, countries: [], ...fields }
}

const france = { id: '250', name: 'France' }
const area = report('test-area', { countries: [france] })
const sameArea = report('test-area-revision', { countries: [france] })
const point = report('test-point', { point: { name: 'Fixture location', longitude: 0, latitude: 0 } })
const overlap = { ...point, id: 'test-overlap', url: whoReportUrl('test-overlap') }
const unknown = report('test-unknown')
const feed = { reports: [area, sameArea, point, overlap, unknown], fetchedAt, stale: false }
const parsed = readOutbreakFeed(feed)
const { areas, points } = outbreakFeatures(parsed.reports, overlap)

assert.deepEqual(areas.features.map(feature => feature.properties), [{ country: '250', selected: false }])
assert.deepEqual(points.features.map(feature => feature.properties), [
  { report: 'test-point', selected: false },
  { report: 'test-overlap', selected: true },
])
assert.deepEqual(points.features[0].geometry, { type: 'Point', coordinates: [0, 0] })
assert.equal(outbreakFeatures([point], point).areas.features.length, 0)
assert.equal(outbreakFeatures([area], area).points.features.length, 0)
assert.equal(outbreakFeatures([unknown]).areas.features.length, 0)
assert.equal(outbreakFeatures([unknown]).points.features.length, 0)
assert.equal(outbreakFeatures([area, sameArea], sameArea).areas.features[0].properties?.selected, true)

for (const invalid of [
  { name: 'Outside longitude range', longitude: 181, latitude: 0 },
  { name: 'Outside latitude range', longitude: 0, latitude: -91 },
  { name: 'Non-finite coordinate', longitude: 0, latitude: Number.NaN },
]) {
  assert.throws(() => readOutbreakFeed({ ...feed, reports: [{ ...point, point: invalid }] }), { message: 'Invalid WHO report feed' })
}
console.log('Verified country areas, distinct point reports and coordinate validation')
