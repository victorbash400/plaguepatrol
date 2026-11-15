import assert from 'node:assert/strict'
import { patrolAchievements } from '../src/lib/patrolAchievements'
import { loadPatrolProgress, progressPrefix, saveProgressEntry, summarizePatrolProgress, type ProgressEntry } from '../src/lib/patrolProgress'

const records = new Map<string, string>()
const storage = {
  getItem: (key: string) => records.get(key) ?? null,
  setItem: (key: string, value: string) => { records.set(key, value) },
  key: (index: number) => [...records.keys()][index] ?? null,
  get length() { return records.size },
}
const account = 'patrol:one'
const other = 'patrol:one:two'
const first = { kind: 'report', id: '2026-DON625', disease: 'bundibugyo', locations: ['COD', 'KEN', 'NGA'], publisher: 'WHO' } as const
const opened: ProgressEntry = { ...first, locations: [...first.locations] }
const actions: ProgressEntry[] = [opened, { kind: 'pin', id: first.id }, { kind: 'follow', id: first.disease }, { kind: 'class', id: 'herald' }]

for (const action of actions) saveProgressEntry(storage, account, action)
for (const action of actions) saveProgressEntry(storage, account, action)
saveProgressEntry(storage, other, { kind: 'class', id: 'patron' })

const progress = summarizePatrolProgress(loadPatrolProgress(storage, account))
assert.deepEqual(progress.counts, { report: 1, location: 3, disease: 1, publisher: 1, pin: 1, follow: 1, class: 1, battle: 0, operation: 0, fieldwork: 0 })
assert.equal(progress.xp, 60)
assert.equal(progress.level, 1)
assert.equal(progress.levelProgress, 60)
assert.equal(loadPatrolProgress(storage, other).length, 1)
assert.equal(patrolAchievements.length, 32)
assert.equal(new Set(patrolAchievements.map(badge => badge.id)).size, 32)
assert.equal(patrolAchievements.filter(badge => progress.counts[badge.metric] >= badge.target).length, 7)
assert.equal(patrolAchievements.filter(badge => badge.metric === 'battle' && progress.counts.battle >= badge.target).length, 0)

saveProgressEntry(storage, account, { kind: 'battle', id: 'battle-1' })
const veteran = summarizePatrolProgress(loadPatrolProgress(storage, account))
assert.equal(veteran.counts.battle, 1)
assert.equal(veteran.level, 2)
assert.equal(veteran.levelProgress, 0)

saveProgressEntry(storage, account, { kind: 'operation', id: 'mission-1' })
saveProgressEntry(storage, account, { kind: 'operation', id: 'mission-1' })
const handover = summarizePatrolProgress(loadPatrolProgress(storage, account))
assert.equal(handover.counts.operation, 1)
assert.equal(handover.xp, veteran.xp + 60)

const fieldwork: ProgressEntry = { kind: 'fieldwork', id: 'mission:["report-1","pathfinder"]' }
saveProgressEntry(storage, account, fieldwork)
saveProgressEntry(storage, account, fieldwork)
const volunteer = summarizePatrolProgress(loadPatrolProgress(storage, account))
assert.equal(volunteer.counts.fieldwork, 1)
assert.ok(volunteer.completedFieldwork.has(fieldwork.id))
assert.equal(volunteer.xp, handover.xp + 50)
assert.equal(summarizePatrolProgress(loadPatrolProgress(storage, other)).counts.fieldwork, 0)
assert.throws(() => saveProgressEntry(storage, account, { kind: 'fieldwork', id: 'unknown' }))

records.set(progressPrefix(account) + 'report:bad', JSON.stringify({ kind: 'report', id: 'bad', locations: [3] }))
assert.throws(() => loadPatrolProgress(storage, account))
console.log('Verified patrol receipt deduplication, account isolation, rank thresholds and badge milestones')
