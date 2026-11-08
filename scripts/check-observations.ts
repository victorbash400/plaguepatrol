import assert from 'node:assert/strict'
import { reportObservations } from '../src/lib/reportObservations'

const nipah = { id: '2026-DON609', updatedAt: '2026-06-25T16:23:05Z' }
const observations = reportObservations(nipah)
assert.equal(observations?.asOf, '2026-06-18')
assert.equal(observations?.metrics.find(metric => metric.label === 'Reported secondary cases')?.value, 0)
assert.equal(reportObservations({ ...nipah, updatedAt: '2026-06-26T00:00:00Z' }), undefined)
assert.equal(reportObservations({ ...nipah, id: '2026-DON623' }), undefined)
assert.equal(
  reportObservations({ id: '2026-DON625', updatedAt: '2026-11-06T20:54:21.000Z' })?.metrics[0].value,
  10_668,
)

console.log('Verified source revisions, missing observations and reported zero values')
