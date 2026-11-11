import assert from 'node:assert/strict'
import { battlefieldForReport } from '../src/components/battle/battlefield'
import { advanceBattle, battleSnapshot, sendHelp, startBattle, totalWaves } from '../src/components/battle/battleSimulation'
import type { Outbreak } from '../src/lib/outbreaks'
import { reviewedReportById } from '../src/lib/reviewedReports'

const report: Outbreak = {
  id: '2026-DON625', title: 'Bundibugyo virus disease', publishedAt: '2026-11-06',
  updatedAt: '2026-11-06', url: 'https://www.who.int/',
  countries: [{ id: '180', name: 'Democratic Republic of the Congo' }, { id: '566', name: 'Nigeria' }],
}

const congo = battlefieldForReport(report)
const nigeria = battlefieldForReport(report, 'Nigeria')
assert.equal(nigeria.location, 'Nigeria')
assert.notEqual(congo.id, nigeria.id)
assert.notDeepEqual(congo.coordinates, nigeria.coordinates)
assert.equal(congo.threat.art, 'filament')
const point = battlefieldForReport({ ...report, point: { name: 'Beni', latitude: .49, longitude: 29.47 } }, 'Nigeria')
assert.deepEqual(point.coordinates, [29.47, .49])
assert.equal(point.location, 'Beni')
assert.equal(battlefieldForReport({ ...report, id: 'unknown', countries: [] }).coordinates, undefined)

const dengue = battlefieldForReport(reviewedReportById.get('paho-dengue-2026-02')!)
const chad = battlefieldForReport(reviewedReportById.get('who-sleeping-sickness-chad-2024')!)
assert.equal(dengue.location, 'Americas')
assert.equal(dengue.threat.art, 'mosquito')
assert.equal(chad.location, 'Chad')
assert.equal(chad.threat.art, 'tsetse')
assert(chad.coordinates)

for (const field of [dengue, chad, congo]) {
  const assisted = startBattle(field)
  const unassisted = startBattle(field)
  assert.equal(battleSnapshot(assisted).active, 8)
  assert.equal(battleSnapshot(assisted).wave, 1)
  assert(sendHelp(assisted, 'crossing'))
  assert.equal(battleSnapshot(assisted).active, 8, 'A dispatched squad must travel before joining the battle')
  assert.equal(battleSnapshot(assisted).reserve, 1)
  for (let frame = 0; frame < 7200 && (!assisted.outcome || !unassisted.outcome); frame++) {
    if (frame === 840) {
      assert(sendHelp(assisted, 'center'))
      assert.equal(sendHelp(assisted, 'camp'), false)
    }
    advanceBattle(assisted, 1 / 60)
    advanceBattle(unassisted, 1 / 60)
  }
  const status = battleSnapshot(assisted)
  assert.equal(status.outcome, 'secured')
  assert.equal(status.wave, totalWaves)
  assert.equal(status.reserve, 0)
  assert.equal(status.active + status.wounded + status.fallen + status.evacuated, 14)
  assert.equal(battleSnapshot(unassisted).outcome, 'overrun')
  assert.equal(sendHelp(assisted, 'camp'), false)
}

console.log('Battle locations, enemy families, finite reinforcements, evacuation, and both outcomes verified')
