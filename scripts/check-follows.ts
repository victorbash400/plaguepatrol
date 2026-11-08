import assert from 'node:assert/strict'
import { diseaseForReport } from '../src/lib/diseases'
import { followsReport, loadFollows, saveFollow } from '../src/lib/follows'

const values = new Map([['plaguepatrol:follows:v1', JSON.stringify(['2026-DON625', 'unclassified-report'])]])
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value) },
}
const legacy = loadFollows(storage)
assert(followsReport(legacy, '2026-DON625'))
assert(!followsReport(legacy, '2026-DON622'), 'Legacy pins stay report-specific')
assert(followsReport(legacy, 'unclassified-report'))

const disease = diseaseForReport('2026-DON625')
assert.equal(disease?.id, 'bundibugyo')
assert.equal(diseaseForReport('2026-DON620'), undefined, 'An unresolved cause stays unclassified')
const blocked = { ...storage, setItem: () => { throw new Error('Storage quota exceeded') } }
assert.throws(() => saveFollow(blocked, 'diseaseIds', disease.id, true), { message: 'Storage quota exceeded' })
assert.deepEqual(loadFollows(storage), legacy, 'Failed first migration leaves v1 pins intact')

const updated = saveFollow(storage, 'diseaseIds', disease.id, true)
assert(followsReport(updated, '2026-DON622'))
assert(!followsReport(updated, '2025-DON589'), 'A distinct Ebola virus report stays separate')
assert.deepEqual(loadFollows(storage), updated, 'Follow persists across reloads')
assert.deepEqual(saveFollow(storage, 'diseaseIds', disease.id, true), updated, 'Saving twice adds one follow')

assert.throws(() => saveFollow(blocked, 'diseaseIds', disease.id, false), { message: 'Storage quota exceeded' })
assert.deepEqual(loadFollows(storage), updated, 'Failed writes preserve the last saved follows')

const unfollowed = saveFollow(storage, 'diseaseIds', disease.id, false)
assert(!followsReport(unfollowed, '2026-DON622'))
assert(followsReport(unfollowed, '2026-DON625'), 'Unfollowing a disease preserves the individual pin')
assert(followsReport(unfollowed, 'unclassified-report'))
assert.deepEqual(loadFollows(storage), unfollowed)

console.log('Verified follow persistence, legacy pins, disease scope and failed saves')
