import assert from 'node:assert/strict'
import type { Battlefield, Position } from '../src/components/battle/battlefield'
import { advance, complete, createOperation, districtProtected, foundation, order, place, train, type BuildingKind, type Difficulty, type Role } from '../src/components/operations/operation'

function campaign(diseaseId: string, countryId: string, art: Battlefield['threat']['art'], difficulty: Difficulty = 'standard') {
  const state = createOperation({
    id: 'test:' + diseaseId, sourceId: diseaseId === 'salmonella' ? 'cdc-salmonella-oysters-2026-10' : undefined, title: diseaseId, diseaseId, countryId, precision: 'country', location: 'Test deployment', zoom: 5.7,
    threat: { art, biome: 'town', name: 'Wraith', health: 3, speed: 25, damage: 1, swarm: 6 },
  }, undefined, difficulty)
  const [hauler, builder, engineer, scout, nurse] = state.crew
  const site = (id: string) => state.terrain.sites.find(item => item.id === id)!
  const send = (unit: typeof scout, id: string, queued = false) => order(state, [unit.id], site(id), site(id), queued)
  const tick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(state, .05) }
  const waitFor = (check: () => boolean, timeout = 60) => {
    const deadline = state.time + timeout
    while (!check() && !state.outcome && state.time < deadline) tick(1)
    assert.ok(check(), `${diseaseId} at ${state.time.toFixed(1)}s: ${state.message}; ${JSON.stringify(state.districts)}`)
  }
  const build = (kind: BuildingKind, point: Position, unit = engineer) => {
    assert.equal(place(state, kind, foundation(kind, point, false), [unit.id]), '', `${diseaseId}: ${kind}`)
    return state.structures.at(-1)!
  }
  const hire = (kind: BuildingKind, role: Role) => {
    const facility = state.structures.find(item => item.kind === kind)!
    train(state, facility, role)
    assert.ok(facility.queue.some(item => item.role === role), state.message)
  }
  const findRole = (role: Role) => state.crew.find(unit => unit.role === role)!

  send(hauler, 'materials')
  send(scout, 'survey-west')
  send(scout, 'survey-east', true)
  if (difficulty === 'veteran') send(scout, 'survey-south', true)
  const command = build('command', { x: 65, y: 76 })
  waitFor(() => complete(command))
  const clinic = build('clinic', { x: 58, y: 76 })
  return { state, hauler, builder, engineer, nurse, send, tick, waitFor, build, hire, findRole, clinic }
}

const dengue = campaign('dengue', '076', 'mosquito')
const vectorWorkshop = dengue.build('vector', { x: 65, y: 83 }, dengue.builder)
dengue.waitFor(() => complete(vectorWorkshop))

const dengueOutreach = dengue.build('outreach', { x: 58, y: 83 })
dengue.send(dengue.hauler, 'supplies')
dengue.waitFor(() => complete(dengueOutreach) && dengue.state.stock[1] >= 22)

const vector = dengue.builder
dengue.send(vector, 'survey-west')
dengue.send(vector, 'survey-east', true)
dengue.waitFor(() => dengue.state.districts.every(district => district.coverage > 0))
assert.equal(dengue.state.hold, 0, 'container covers need household daytime outreach for handover')
dengue.send(dengue.findRole('nurse'), 'west-home')
dengue.send(dengue.findRole('nurse'), 'east-home', true)
dengue.waitFor(() => dengue.state.outcome, 150)
assert.ok(dengue.state.districts.every(district => districtProtected(dengue.state, district)))
console.log('Completed urban dengue from clean deployment with container covers and separate daytime outreach.')

const contact = campaign('bundibugyo', '180', 'filament')
contact.waitFor(() => complete(contact.clinic) && contact.state.surveyed.length === 2)
contact.hire('clinic', 'nurse')
const annex = contact.build('annex', { x: 70, y: 75 })
contact.waitFor(() => complete(annex) && Boolean(contact.findRole('nurse')))
const specialist = contact.findRole('nurse')
contact.send(specialist, 'west-home')
contact.waitFor(() => contact.state.message.includes('operational first'))
assert.equal(contact.state.districts[0].coverage, 0)
order(contact.state, [specialist.id], annex, annex)
contact.waitFor(() => annex.active)
contact.send(specialist, 'west-home')
contact.send(specialist, 'east-home', true)
contact.waitFor(() => contact.state.districts.every(district => districtProtected(contact.state, district)))
for (const district of contact.state.districts.filter(item => item.referrals)) {
  for (let count = 0; count < district.referrals; count++) contact.send(contact.nurse, district.id, true)
}
contact.waitFor(() => contact.state.outcome, 155)
assert.equal(contact.state.wraiths.length, 0, 'contact pressure does not create physical targets')
console.log('Completed protected-contact response with annex commissioning and district follow-up.')

const measles = campaign('measles', '840', 'virus-violet')
const outreach = measles.build('outreach', { x: 65, y: 83 }, measles.builder)
measles.send(measles.hauler, 'supplies')
measles.waitFor(() => complete(outreach) && complete(measles.clinic) && measles.state.surveyed.length === 2)

measles.hire('clinic', 'nurse')
const post = measles.build('immunization', { x: 58, y: 83 })
measles.waitFor(() => complete(post) && Boolean(measles.findRole('nurse')))
measles.send(measles.findRole('nurse'), 'west-home')
measles.send(measles.findRole('nurse'), 'east-home', true)
measles.waitFor(() => post.appointments?.length === 2)
assert.equal(measles.state.districts[0].coverage, 0)
const postNurse = measles.state.crew.filter(unit => unit.role === 'nurse').at(-1)!
assert.notEqual(postNurse.id, measles.nurse.id)
order(measles.state, [postNurse.id], post, post)
measles.waitFor(() => measles.state.districts.some(district => district.immunizationDue !== undefined))
assert.equal(measles.state.districts[0].coverage, 0)
measles.waitFor(() => measles.state.districts.every(district => districtProtected(measles.state, district)), 90)
measles.waitFor(() => {
  if (!measles.nurse.task) {
    const urgent = measles.state.districts.find(district => district.referrals)
    if (urgent) measles.send(measles.nurse, urgent.id)
  }
  return measles.state.outcome
}, 220)
console.log('Completed respiratory measles response with staffed appointments, maturation, and referral clearance.')

const veteran = campaign('malaria', '404', 'mosquito', 'veteran')
const veteranVector = veteran.build('vector', { x: 65, y: 83 }, veteran.builder)
veteran.waitFor(() => complete(veteranVector))

veteran.waitFor(() => veteran.state.surveyed.length === 3)
const veteranLead = veteran.builder
veteran.send(veteranLead, 'west-home')
veteran.send(veteranLead, 'east-home', true)
veteran.waitFor(() => veteran.state.districts.slice(0, 2).every(district => districtProtected(veteran.state, district)))
assert.equal(veteran.state.hold, 0, 'the extra district is required for handover')
veteran.send(veteranLead, 'south-home')
veteran.waitFor(() => veteran.state.outcome, 170)
assert.ok(veteran.state.districts.every(district => districtProtected(veteran.state, district)))
console.log('Completed Veteran malaria with surveys and protection in all three districts.')

const harbor = campaign('salmonella', '840', 'bacterium')
assert.equal(harbor.state.terrain.layout, 'port')
const harborDepot = harbor.build('depot', { x: 65, y: 83 }, harbor.builder)
harbor.waitFor(() => complete(harborDepot) && complete(harbor.clinic))
harbor.hire('depot', 'gatherer')
const serviceStation = harbor.build('environmental', { x: 70, y: 75 })
harbor.waitFor(() => complete(serviceStation) && Boolean(harbor.findRole('gatherer')))
harbor.send(harbor.engineer, 'survey-west')
harbor.send(harbor.engineer, 'survey-east', true)
harbor.waitFor(() => harbor.state.districts.every(district => district.lotHeld))
assert.equal(harbor.state.hold, 0, 'holding the affected lot is only part of the harbor response')
const foodRunner = harbor.findRole('gatherer')
harbor.send(foodRunner, 'west-home')
harbor.send(foodRunner, 'east-home', true)
harbor.waitFor(() => harbor.state.districts.every(district => district.replacementDelivered))
harbor.waitFor(() => {
  if (!harbor.nurse.task) {
    const urgent = harbor.state.districts.find(district => district.referrals)
    if (urgent) harbor.send(harbor.nurse, urgent.id)
  }
  return harbor.state.outcome
}, 160)
assert.equal(harbor.state.wraiths.length, 0)
console.log('Completed the harbor response by tracing a shared lot, holding affected stock and delivering replacements.')

const water = campaign('cholera', '404', 'bacterium')
const washWorkshop = water.build('workshop', { x: 65, y: 83 }, water.builder)
water.waitFor(() => complete(washWorkshop) && complete(water.clinic))
water.hire('workshop', 'engineer')
const safeWater = water.build('water', { x: 58, y: 83 })
water.waitFor(() => complete(safeWater) && Boolean(water.findRole('engineer')))
const wash = water.findRole('engineer')
water.send(wash, 'survey-west')
water.waitFor(() => water.state.message.includes('operational first'))
assert.equal(water.state.districts[0].coverage, 0)
order(water.state, [wash.id], safeWater, safeWater)
water.waitFor(() => safeWater.active)
water.send(wash, 'survey-west')
water.send(wash, 'survey-east', true)
water.waitFor(() => {
  if (!water.nurse.task) {
    const urgent = water.state.districts.find(district => district.referrals)
    if (urgent) water.send(water.nurse, urgent.id)
  }
  return water.state.outcome
}, 175)
console.log('Completed cholera from clean deployment with commissioned safe water and district service.')

const { trainingFields } = await import('../src/components/operations/geography')
const { deployOperation, formDefense, clinicPatientScenes, clinicStaffed, healAndProtect, produce, protectedClinic, shelterPatient, stopOrders } = await import('../src/components/operations/operation')
const { accessCells } = await import('../src/components/operations/terrain')
const { saveOperation, restoreOperation } = await import('../src/components/operations/operationSave')
const missionCheckpoints = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: (key: string) => missionCheckpoints.get(key) ?? null,
  setItem: (key: string, value: string) => missionCheckpoints.set(key, value),
} })
const careExercise = deployOperation(createOperation(trainingFields.find(field => field.exercise === 'heal-and-protect')!))
const careNurse = careExercise.crew.find(unit => unit.role === 'nurse')!
const careRifleman = careExercise.crew.find(unit => unit.role === 'rifleman')!
const patientHome = careExercise.terrain.sites.find(site => site.id === healAndProtect.patientDistrict)!
const herbPatch = careExercise.terrain.sites.find(site => site.id === 'herbs')!
assert.ok(shelterPatient(careExercise))
assert.equal(place(careExercise, 'clinic', foundation('clinic', { x: 58, y: 76 }, 0), [careNurse.id]), '')
const careStages = new Set<string>()
const careSupplies = careExercise.stock[1]
let nextCareOrder: 'forage' | 'staff' | 'produce' | 'escort' | 'done' = 'forage'
let sawRaid = false
let careReplay: typeof careExercise | undefined
for (let step = 0; step < 5200 && !careExercise.outcome; step++) {
  const clinic = protectedClinic(careExercise)
  if (clinic && nextCareOrder === 'forage') {
    order(careExercise, [careNurse.id], herbPatch, herbPatch)
    formDefense(careExercise, [careRifleman.id])
    nextCareOrder = 'staff'
  }
  if (clinic && nextCareOrder === 'staff' && careExercise.herbs >= 6) {
    stopOrders(careExercise, [careNurse.id])
    for (const access of accessCells(clinic)) {
      if (clinicStaffed(careExercise, clinic)) break
      order(careExercise, [careNurse.id], access)
      if (careNurse.path.length) break
    }
    nextCareOrder = 'produce'
  }
  if (clinic && nextCareOrder === 'produce' && clinicStaffed(careExercise, clinic)) {
    produce(careExercise, clinic, 'relief')
    nextCareOrder = 'escort'
  }
  if (nextCareOrder === 'escort' && careExercise.reliefPacks === 3) {
    order(careExercise, [careNurse.id], patientHome, patientHome)
    nextCareOrder = 'done'
  }
  advance(careExercise, .05)
  if (careReplay) {
    advance(careReplay, .05)
    assert.equal(careReplay.hold, careExercise.hold)
    assert.equal(careReplay.served, careExercise.served)
    assert.equal(careReplay.outcome, careExercise.outcome)
  } else if (careNurse.task?.patient) {
    assert.ok(saveOperation('heal-and-protect', careExercise))
    careReplay = deployOperation(restoreOperation('heal-and-protect', careExercise.field))
    assert.deepEqual(careReplay.crew.find(unit => unit.id === careNurse.id)?.task?.patient, careNurse.task.patient)
  }
  if (careNurse.task?.patient) careStages.add('escort')
  if (careExercise.wraiths.length) sawRaid = true
  if (clinic) for (const patient of clinicPatientScenes(careExercise, clinic)) careStages.add(patient.stage)
}
assert.equal(careExercise.outcome, true, careExercise.message)
assert.ok(sawRaid)
assert.ok(careReplay?.outcome)
assert.deepEqual(careReplay.timeline, careExercise.timeline)
assert.equal(careExercise.served, 1)
assert.equal(careExercise.hold, healAndProtect.defenseSeconds)
assert.equal(careExercise.stock[1], careSupplies - 6)
assert.equal(careExercise.herbs, 3)
assert.equal(careExercise.reliefPacks, 3)
assert.equal(shelterPatient(careExercise), undefined)
for (const stage of ['escort', 'admit', 'resting', 'discharge']) assert.ok(careStages.has(stage), stage)
console.log('Completed Heal & Protect from deployment through herb delivery, staffed Relief Pack production, escort, admission, defense and discharge.')
