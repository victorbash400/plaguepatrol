import assert from 'node:assert/strict'
import type { Battlefield } from '../src/components/battle/battlefield'
import { advance, attack, canBuild, capacity, complete, createOperation, foundation, order, place, placementError, train, cancelTraining, upgrade, cancelResearch, roles, setRally, stopOrders, cancelFoundation, moveTrainingUp, evacuate, operationEnded, salvage } from '../src/components/operations/operation'
import { accessCells, cartWalkMask, findPath, origin, project, spriteFacing, tileIndex, unproject } from '../src/components/operations/terrain'

const field: Battlefield = {
  id: 'lake-training', diseaseId: 'malaria', title: 'Malaria training', location: 'Lakeshore exercise', zoom: 8,
  threat: { art: 'mosquito', name: 'Mosquito swarm', biome: 'river', health: 2, speed: 38, damage: 1, swarm: 8 },
}
const state = createOperation(field)
const tick = (seconds: number) => { for (let index = 0; index < seconds * 20; index++) advance(state, .05) }
const [worker, , engineer, scout] = state.crew
assert.deepEqual(unproject(project(origin)), origin)
assert.equal(state.structures.length, 0)
assert.equal(capacity(state), 6)
assert.equal(state.walk[tileIndex(69, 69)], false, 'the visible tree blocks its trunk tile')
assert.equal(state.walk[tileIndex(83, 77)], false, 'deep water blocks walkers')
assert.equal(state.walk[tileIndex(83, 81)], true, 'the bridge spans the river')
const east = state.terrain.sites.find(site => site.id === 'east-home')!
const crossing = findPath(state.walk, worker, accessCells(east))
assert.ok(crossing?.some(point => state.terrain.tiles[tileIndex(Math.floor(point.x), Math.floor(point.y))] === 'bridge'))
assert.equal(placementError(state, foundation('command', { x: 83, y: 77 }, false), 'command'), 'Choose dry ground away from routes')

const command = foundation('command', { x: 65, y: 76 }, false)
assert.equal(place(state, 'command', command, [engineer.id]), '')
assert.deepEqual(state.stock, [75, 73, 35])
assert.equal(state.walk[tileIndex(command.x, command.y)], false)
const materials = state.terrain.sites.find(site => site.id === 'materials')!
order(state, [worker.id], materials, materials)
const survey = state.terrain.sites.find(site => site.id === 'survey-west')!
order(state, [scout.id], survey, survey)
tick(36)
assert.ok(complete(state.structures[0]))
assert.ok(state.stock[0] > 75, 'hauling deposits materials')
assert.ok(state.surveyed.includes(survey.id))
assert.equal(capacity(state), 10)

const post = state.structures[0]
const supplies = state.stock[1]
train(state, post, 'crew')
assert.equal(post.queue.length, 1)
cancelTraining(state, post, post.queue[0].id)
assert.equal(state.stock[1], supplies)
post.rally = { x: 69, y: 77 }
train(state, post, 'crew')
tick(15)
assert.equal(state.crew.length, 6)
assert.deepEqual(state.crew.at(-1)?.path.at(-1), { x: 69.5, y: 77.5 })
console.log('Verified terrain collision, crossing, foundation, hauling, survey, construction, queue refund and rally.')

state.time = 479.99
advance(state, .05)
assert.equal(state.walk[tileIndex(83, 81)], false)
assert.ok(findPath(state.walk, worker, accessCells(east))?.some(point => Math.floor(point.y) === 63))
assert.match(state.message, /flooded/)

const { restoreOperation, saveOperation } = await import('../src/components/operations/operationSave')
const values = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value) },
} })
assert.equal(saveOperation('patrol-a', state), true)
assert.deepEqual(restoreOperation('patrol-a', field).stock, state.stock)
assert.deepEqual(restoreOperation('patrol-a', field).structures, JSON.parse(JSON.stringify(state.structures)))
assert.equal(restoreOperation('patrol-a', field).walk[tileIndex(83, 81)], false)
assert.equal(restoreOperation('patrol-b', field).structures.length, 0)
console.log('Verified flood rerouting and account-scoped checkpoint restore.')

const longMission = createOperation(field)
const edge = 143.995
Object.assign(longMission.crew[0], { x: edge, y: 70.5, hp: 19 })
longMission.time = 500
longMission.districts[0].referrals = 6
const courier = longMission.crew[4]
courier.hp = 1
courier.task = { kind: 'referral', target: 'disabled-clinic', district: longMission.districts[0].id, elapsed: 0 }
longMission.shots.push({
  id: 'checkpoint-counterfire', hostile: true, from: { x: courier.x - 2, y: courier.y }, to: courier,
  target: courier.id, launchedAt: 499.8, impactAt: 500.05, damage: 1,
})
advance(longMission, .05)
assert.equal(longMission.districts[0].referrals, 7)
assert.equal(courier.hp, 0)
longMission.structures.push(...Array.from({ length: 301 }, (_, index) => ({
  id: 'wall-' + index, kind: 'barrier' as const,
  x: 15 + index % 40, y: 30 + Math.floor(index / 40), width: 1, height: 1,
  work: 10, integrity: 100, ward: 0, patients: 0, care: 0, queue: [], samples: [], active: false,
})))
assert.ok(saveOperation('long-mission', longMission))
const resumedLongMission = restoreOperation('long-mission', field)
assert.equal(resumedLongMission.time, longMission.time)
assert.equal(resumedLongMission.crew[0].x, edge)
assert.equal(resumedLongMission.crew[4].hp, 0)
assert.equal(resumedLongMission.structures.length, 301)
assert.equal(resumedLongMission.districts[0].referrals, 7)
assert.equal(resumedLongMission.shots.length, 0)
console.log('Verified map-edge coordinates, large defenses and interrupted referrals survive checkpoint restore.')

const investigation = createOperation({ ...field, diseaseId: 'shamonda' })
assert.equal(investigation.prevention.lead, 'nurse')
assert.equal(investigation.prevention.duration, 0)
const dengue = createOperation({ ...field, diseaseId: 'dengue' })
assert.equal(dengue.prevention.site, 'survey')
assert.equal(dengue.prevention.lead, 'crew')
const contact = createOperation({ ...field, diseaseId: 'bundibugyo' })
assert.equal(contact.prevention.lead, 'nurse')
assert.equal(contact.prevention.facility, 'annex')

const operation = createOperation({ ...field, diseaseId: 'bundibugyo', threat: { ...field.threat, art: 'filament' } })
const [ , , builder, , nurse] = operation.crew
const run = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(operation, .05) }
assert.equal(place(operation, 'command', foundation('command', { x: 65, y: 76 }, false), [builder.id]), '')
run(35)
assert.ok(complete(operation.structures[0]))
assert.equal(place(operation, 'clinic', foundation('clinic', { x: 58, y: 76 }, false), [builder.id]), '')
run(36)
const escort = operation.crew.findLast(unit => unit.role === 'rifleman')!
assert.ok(escort)
const clinic = operation.structures[1]
assert.ok(complete(clinic))

operation.wraiths.push({ id: 'test-wraith', x: escort.x, y: escort.y, hp: 6, ward: 20, path: [], district: 'west-home' })
run(.5)
assert.equal(operation.wraiths.length, 0, 'a Rifleman fires against a nearby threat')

const patient = operation.crew[0]
patient.hp = 0
patient.x = nurse.x + .25
patient.y = nurse.y
run(1.45)
assert.equal(patient.hp, 0, 'stabilization waits for care contact')
run(.05)
assert.equal(patient.hp, 15, 'an idle Nurse can stabilize a downed responder')

const west = operation.terrain.sites.find(site => site.id === 'west-home')!
operation.districts[0].referrals = 1
order(operation, [nurse.id], west, west)
for (let step = 0; step < 600 && !(nurse.task?.patient?.stride); step++) run(.05)
const walkingReferral = nurse.task?.patient
assert.ok(walkingReferral)
assert.ok(Math.hypot(walkingReferral.x - nurse.x, walkingReferral.y - nurse.y) >= .6)
assert.equal(clinic.patients, 0)
assert.ok(saveOperation('walking-referral', operation))
const restoredReferral = restoreOperation('walking-referral', operation.field)
const restoredEscort = restoredReferral.crew.find(unit => unit.id === nurse.id)!
assert.deepEqual(restoredEscort.task?.patient, walkingReferral)
const mixedEscort = restoreOperation('walking-referral', operation.field)
const transportNurse = mixedEscort.crew.find(unit => unit.id === nurse.id)!
const defenseRifleman = mixedEscort.crew.find(unit => unit.role === 'rifleman')!
const threatAtEscort = { id: 'escort-interruption', x: transportNurse.x, y: transportNurse.y, hp: 24, ward: mixedEscort.time + 100, path: [], district: 'west-home' }
mixedEscort.wraiths.push(threatAtEscort)
const escortTask = structuredClone(transportNurse.task)
attack(mixedEscort, [transportNurse.id], threatAtEscort)
assert.equal(mixedEscort.message, 'No available attackers.')
assert.equal(canBuild(transportNurse, 'clinic'), false)
attack(mixedEscort, [transportNurse.id, defenseRifleman.id], threatAtEscort)
assert.equal(defenseRifleman.task?.target, threatAtEscort.id)
assert.deepEqual(transportNurse.task, escortTask)
transportNurse.path = []
const previousEscortStrike = transportNurse.strikeAt
advance(mixedEscort, .05)
assert.equal(transportNurse.strikeAt, previousEscortStrike, 'a waiting escort does not abandon care to engage')
const interruptedReferral = restoreOperation('walking-referral', operation.field)
const interruptedNurse = interruptedReferral.crew.find(unit => unit.id === nurse.id)!
const interruptedClinic = interruptedReferral.structures[1]
interruptedClinic.integrity = 0
advance(interruptedReferral, .05)
assert.equal(interruptedNurse.task?.kind, 'referral')
assert.equal(interruptedNurse.task?.waiting, true)
assert.equal(interruptedNurse.path.length, 0)
assert.deepEqual(interruptedNurse.task?.patient, walkingReferral)
assert.equal(interruptedReferral.districts[0].referrals, 0)
assert.ok(saveOperation('waiting-referral', interruptedReferral))
const waitingReferral = restoreOperation('waiting-referral', operation.field)
const waitingNurse = waitingReferral.crew.find(unit => unit.id === nurse.id)!
const repairedClinic = waitingReferral.structures[1]
assert.deepEqual(waitingNurse.task, interruptedNurse.task)
repairedClinic.integrity = 100
for (let step = 0; step < 600 && !repairedClinic.patients; step++) advance(waitingReferral, .05)
assert.equal(repairedClinic.patients, 1)
assert.equal(waitingNurse.task, undefined)
advance(waitingReferral, .05)
assert.equal(repairedClinic.patients, 1)
run(.25)
for (let step = 0; step < 5; step++) advance(restoredReferral, .05)
assert.deepEqual(restoredEscort.task?.patient, nurse.task?.patient)
for (let step = 0; step < 600 && !clinic.patients; step++) run(.05)
assert.equal(operation.districts[0].referrals, 0)
assert.equal(clinic.patients, 1, 'referral travels to clinic rather than resolving instantly at the dwelling')
const { clinicPatientScenes } = await import('../src/components/operations/operation')
assert.equal(clinicPatientScenes(operation, clinic)[0]?.stage, 'admit')
assert.ok(saveOperation('referral-admission', operation))
const admittedReferral = restoreOperation('referral-admission', operation.field)
assert.deepEqual(clinicPatientScenes(admittedReferral, admittedReferral.structures[1]), clinicPatientScenes(operation, clinic))
const admissionFrames = new Set<number>()
for (let step = 0; step < 18; step++) {
  const scene = clinicPatientScenes(operation, clinic)[0]
  assert.equal(scene.stage, 'admit')
  assert.equal(clinic.care, 0, 'bedside care begins after admission')
  assert.deepEqual(clinicPatientScenes(admittedReferral, admittedReferral.structures[1])[0], scene)
  if (step >= 9) assert.deepEqual(scene.anchor, clinic.admission?.to, 'the patient plants at the bedside before sitting')
  admissionFrames.add(scene.frame)
  run(.05)
  advance(admittedReferral, .05)
}
assert.deepEqual([...admissionFrames], [0, 1, 2, 3, 4, 5])
assert.equal(clinic.patients, 1)
assert.equal(admittedReferral.structures[1].patients, 1)
assert.deepEqual(clinicPatientScenes(admittedReferral, admittedReferral.structures[1]), clinicPatientScenes(operation, clinic))
const clinicSupplies = operation.stock[1]
operation.stock[1] = 1
clinic.care = 0
run(1)
assert.equal(clinicPatientScenes(operation, clinic)[0]?.stage, 'waiting')
operation.stock[1] = clinicSupplies
run(.05)
assert.equal(clinicPatientScenes(operation, clinic)[0]?.stage, 'resting')
const suppliesBeforeDischarge = operation.stock[1]
for (let step = 0; step < 400 && clinic.patients; step++) run(.05)
assert.equal(clinic.patients, 0)
assert.equal(operation.stock[1], suppliesBeforeDischarge - 2)
assert.equal(clinicPatientScenes(operation, clinic)[0]?.stage, 'discharge')
assert.ok(saveOperation('referral-discharge', operation))
const dischargedReferral = restoreOperation('referral-discharge', operation.field)
assert.deepEqual(clinicPatientScenes(dischargedReferral, dischargedReferral.structures[1]), clinicPatientScenes(operation, clinic))
run(2)
assert.deepEqual(clinicPatientScenes(operation, clinic), [])
assert.equal(operation.stock[1], suppliesBeforeDischarge - 2)
console.log('Verified Rifleman attack, downed responder recovery, referral transport and staffed clinic service.')

const road = { x: 72, y: 81 }
assert.equal(place(operation, 'barrier', foundation('barrier', road, false), [builder.id]), '')
run(14)
const barricade = operation.structures.at(-1)!
assert.ok(complete(barricade))
assert.equal(operation.walk[tileIndex(road.x, road.y)], false)
const approach = accessCells(barricade)[0]
barricade.integrity = 6
operation.wraiths.push({ id: 'test-breach', x: approach.x + .5, y: approach.y + .5, hp: 24, ward: 0, path: [], district: 'west-home' })
run(.05)
assert.equal(barricade.integrity, 0)
assert.equal(operation.walk[tileIndex(road.x, road.y)], true, 'a breached barricade opens its footprint')
operation.wraiths.length = 0
order(operation, [builder.id], road, barricade)
run(3)
assert.ok(barricade.integrity > 0)
assert.equal(operation.walk[tileIndex(road.x, road.y)], false, 'repairs restore the obstacle')
console.log('Verified a ground threat can breach a barricade and a crew can rebuild it.')

assert.equal(roles.rifleman.name, 'Patrol Rifleman')
const researchStock = [...operation.stock]
upgrade(operation, operation.structures[0], 'harness')
assert.equal(operation.structures[0].research?.remaining, 22)
assert.ok(!operation.upgrades.includes('harness'))
cancelResearch(operation, operation.structures[0], operation.structures[0].research!.id)
assert.deepEqual(operation.stock, researchStock)
upgrade(operation, operation.structures[0], 'harness')
train(operation, operation.structures[0], 'gatherer')
run(23)
assert.ok(operation.upgrades.includes('harness'))
assert.ok(operation.structures[0].queue[0].remaining > 14, 'training waits for research to finish')

assert.equal(cartWalkMask(operation.terrain, operation.walk)[tileIndex(83, 81)], false)
assert.equal(cartWalkMask(operation.terrain, operation.walk)[tileIndex(83, 63)], true)
console.log('Verified research timing, cancellation, shared facility queue and cart crossings.')

const study = createOperation({ ...field, diseaseId: 'shamonda' })
const studyBuilder = study.crew[2]
const studyScout = study.crew[3]
const studyTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(study, .05) }
assert.equal(place(study, 'command', foundation('command', { x: 65, y: 76 }, false), [studyBuilder.id]), '')
studyTick(35)
assert.equal(place(study, 'lab', foundation('lab', { x: 58, y: 75 }, false), [studyBuilder.id]), '')
studyTick(32)
const lab = study.structures[1]
assert.ok(complete(lab))
const officer = studyBuilder
assert.ok(officer)
const studySite = study.terrain.sites.find(site => site.id === 'survey-west')!
order(study, [studyScout.id], studySite, studySite)
studyTick(20)
assert.deepEqual(study.confirmed, [])
order(study, [officer.id], studySite, studySite)
studyTick(20)
assert.equal(officer.task?.kind, 'specimen')
assert.ok(saveOperation('study-patrol', study))
const studyReplay = restoreOperation('study-patrol', study.field)
const replayOfficer = studyReplay.crew.find(unit => unit.id === officer.id)!
assert.deepEqual(replayOfficer.task, officer.task)
const disabledLab = studyReplay.structures[1]
disabledLab.integrity = 0
const replacementLab = { ...disabledLab, id: 'replacement-lab', integrity: 100, samples: [] as string[] }
studyReplay.structures = studyReplay.structures.filter(item => item !== disabledLab)
studyReplay.structures.push(replacementLab)
advance(studyReplay, .05)
assert.equal(replayOfficer.task?.kind, 'specimen')
assert.equal(replayOfficer.task?.target, replacementLab.id)
assert.equal(replayOfficer.task?.district, studySite.id)
for (let step = 0; step < 1000 && !studyReplay.confirmed.length; step++) advance(studyReplay, .05)
assert.deepEqual(studyReplay.confirmed, [studySite.id])
assert.equal(replacementLab.samples.length, 0)
assert.equal(studyReplay.districts[0].referrals, study.districts[0].referrals)
studyTick(45)
assert.deepEqual(study.confirmed, [studySite.id])
order(study, [officer.id], studySite, studySite)
studyTick(50)
assert.deepEqual(study.confirmed, [studySite.id], 'repeating a sample does not create independent evidence')
console.log('Verified Engineer specimen transport, checkpoint, analysis and deduplication.')

const water = createOperation({ ...field, diseaseId: 'cholera' })
const waterBuilder = water.crew[2]
const waterTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(water, .05) }
assert.equal(place(water, 'command', foundation('command', { x: 65, y: 76 }, false), [waterBuilder.id]), '')
waterTick(35)
assert.equal(place(water, 'workshop', foundation('workshop', { x: 58, y: 75 }, false), [waterBuilder.id]), '')
waterTick(33)
train(water, water.structures[1], 'engineer')
assert.equal(place(water, 'water', foundation('water', { x: 67, y: 73 }, false), [waterBuilder.id]), 'Footprint overlaps an obstacle')
assert.equal(place(water, 'water', foundation('water', { x: 70, y: 75 }, false), [waterBuilder.id]), '')
waterTick(28)
const point = water.structures[2]
const technician = water.crew.find(unit => unit.role === 'engineer')!
assert.ok(technician)
assert.equal(point.active, false)
order(water, [technician.id], point, point)
for (let tick = 0; tick < 480 && (technician.workCue?.kind !== 'activate' || technician.workCue.phase < .995); tick++) advance(water, .05)
assert.equal(technician.workCue?.kind, 'activate')
assert.equal(technician.workCue.contact, false)
assert.equal(point.active, false)
assert.ok(saveOperation('water-contact', water))
const restoredWater = restoreOperation('water-contact', water.field)
for (const operation of [water, restoredWater]) {
  const worker = operation.crew.find(unit => unit.id === technician.id)!
  const utility = operation.structures.find(item => item.id === point.id)!
  advance(operation, .05)
  assert.equal(utility.active, true)
  assert.equal(worker.workCue?.contact, true)
  assert.equal(worker.task, undefined)
  order(operation, [worker.id], utility, utility)
  assert.notEqual(worker.task?.kind, 'activate')
}
console.log('Verified Engineer commissioning contact and checkpoint resume.')

const freight = createOperation(field)
const freightBuilder = freight.crew[2]
const freightTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(freight, .05) }
assert.equal(place(freight, 'command', foundation('command', { x: 65, y: 76 }, false), [freightBuilder.id]), '')
freightTick(35)
assert.equal(place(freight, 'depot', foundation('depot', { x: 58, y: 75 }, false), [freightBuilder.id]), '')
freightTick(25)
train(freight, freight.structures[1], 'gatherer')
freightTick(21)
const runner = freight.crew.find(unit => unit.role === 'gatherer')!
assert.ok(runner)
const cache = freight.terrain.sites.find(site => site.id === 'materials')!
const beforeFreight = freight.stock[0]
order(freight, [runner.id], cache, cache)
freightTick(18)
assert.equal(freight.stock[0], beforeFreight + 24)
stopOrders(freight, [runner.id])
freight.confirmed.push('survey-west')
const freightDepot = freight.structures[1]
upgrade(freight, freightDepot, 'axle')
assert.equal(freightDepot.research?.upgrade, 'axle')
freightTick(30)
assert.ok(freight.upgrades.includes('axle'))
const beforeReinforced = freight.stock[0]
order(freight, [runner.id], cache, cache)
for (let step = 0; step < 450 && !runner.load; step++) advance(freight, .05)
assert.equal(runner.load?.amount, 30)
assert.equal(freight.stock[0], beforeReinforced)
assert.ok(saveOperation('axle-loaded', freight))
const reinforcedFreight = restoreOperation('axle-loaded', freight.field)
const loadedCart = reinforcedFreight.crew.find(unit => unit.id === runner.id)!
const openWalk = reinforcedFreight.walk
reinforcedFreight.walk = openWalk.map(() => false)
loadedCart.path = []
advance(reinforcedFreight, .05)
assert.equal(loadedCart.task?.waiting, true)
assert.equal(loadedCart.load?.amount, 30)
assert.equal(reinforcedFreight.stock[0], beforeReinforced)
for (let step = 0; step < 10; step++) advance(reinforcedFreight, .05)
assert.ok(loadedCart.task!.elapsed > .45, 'blocked cart does not rerun its search every tick')
assert.ok(saveOperation('axle-waiting', reinforcedFreight))
const reopenedFreight = restoreOperation('axle-waiting', freight.field)
const resumedCart = reopenedFreight.crew.find(unit => unit.id === runner.id)!
assert.equal(resumedCart.task?.waiting, true)
assert.deepEqual(resumedCart.load, loadedCart.load)
for (let step = 0; step < 500 && resumedCart.load; step++) advance(reopenedFreight, .05)
assert.equal(resumedCart.load, undefined)
assert.equal(reopenedFreight.stock[0], beforeReinforced + 30)
advance(reopenedFreight, .05)
assert.equal(reopenedFreight.stock[0], beforeReinforced + 30)
const cartMarsh = reopenedFreight.terrain.tiles.findIndex((tile, index) =>
  tile === 'marsh' && reopenedFreight.walk[index] && reopenedFreight.terrain.grades[index] <= 3.4)
assert.ok(cartMarsh >= 0)
assert.equal(cartWalkMask(reopenedFreight.terrain, reopenedFreight.walk)[cartMarsh], false)
assert.equal(cartWalkMask(reopenedFreight.terrain, reopenedFreight.walk, true)[cartMarsh], true)
const stalledPickup = restoreOperation('axle-loaded', freight.field)
const pickupWorker = stalledPickup.crew.find(unit => unit.id === runner.id)!
pickupWorker.path = []
pickupWorker.load = undefined
pickupWorker.task = { kind: 'haul', target: cache.id, elapsed: 5.95 }
const availableBeforePickup = stalledPickup.caches.materials
stalledPickup.walk = stalledPickup.walk.map(() => false)
advance(stalledPickup, .05)
assert.equal(pickupWorker.task.elapsed, 6)
assert.ok(pickupWorker.task.retryPickupAt)
assert.equal(pickupWorker.workCue?.contact, false)
assert.equal(pickupWorker.workCue?.phase, 1)
assert.equal(stalledPickup.caches.materials, availableBeforePickup)
assert.ok(saveOperation('blocked-pickup', stalledPickup))
const pickupReplay = restoreOperation('blocked-pickup', freight.field)
const replayPickupWorker = pickupReplay.crew.find(unit => unit.id === runner.id)!
assert.equal(replayPickupWorker.task?.retryPickupAt, pickupWorker.task.retryPickupAt)
for (let step = 0; step < 19; step++) advance(pickupReplay, .05)
assert.equal(replayPickupWorker.load, undefined)
advance(pickupReplay, .05)
assert.equal(replayPickupWorker.workCue?.contact, true)
assert.equal(replayPickupWorker.load?.amount, 30)
assert.equal(pickupReplay.caches.materials, availableBeforePickup - 30)
advance(pickupReplay, .05)
assert.equal(pickupReplay.caches.materials, availableBeforePickup - 30)
console.log('Verified blocked pickup holds its contact pose and reserves cargo once after restoring a route.')
console.log('Verified Reinforced Axle, load growth, and a blocked delivery replaying once after the route reopens.')
console.log('Verified a trained Resource Gatherer delivers a full cart load.')

const { layoutForField, trainingFields, scopeLabel } = await import('../src/components/operations/geography')
const reported: Battlefield = { ...field, precision: 'country', countryId: '180', location: 'Democratic Republic of the Congo' }
assert.equal(layoutForField(reported), 'forest')
assert.equal(layoutForField({ ...reported, diseaseId: 'dengue' }), 'forest', 'disease does not select geography')
assert.equal(layoutForField({ ...reported, countryId: '682' }), 'foothills')
assert.equal(layoutForField({ ...reported, countryId: '840', sourceId: 'cdc-salmonella-oysters-2026-10' }), 'port')
assert.equal(layoutForField({ ...reported, precision: 'point', countryId: '404', location: 'Kisumu', coordinates: [34.75, -.1] }), 'lakeshore')
assert.equal(layoutForField({ ...reported, countryId: undefined, precision: 'global', coordinates: [34.75, -.1] }), 'courtyard')
assert.match(scopeLabel(reported), /representative/)

const authored = [
  createOperation(trainingFields[0]), createOperation(reported), createOperation({ ...reported, countryId: '682' }),
  createOperation({ ...reported, countryId: '840', sourceId: 'cdc-salmonella-oysters-2026-10' }), createOperation(trainingFields[1]),
]
for (const mission of authored) {
  const cart = cartWalkMask(mission.terrain, mission.walk)
  for (const site of mission.terrain.sites.filter(site => ['home', 'survey', 'cache'].includes(site.kind))) {
    assert.ok(findPath(mission.walk, mission.crew[0], accessCells(site)), mission.terrain.layout + ': walking route to ' + site.id)
    if (site.kind === 'cache') assert.ok(findPath(cart, mission.crew[0], accessCells(site)), mission.terrain.layout + ': cart route to ' + site.id)
  }
  assert.equal(place(mission, 'command', foundation('command', { x: 65, y: 76 }, false), [mission.crew[2].id]), '')
}
const [lake, forest, dry, port, town] = authored
assert.equal(lake.terrain.tiles[tileIndex(105, 61)], 'water')
assert.equal(lake.terrain.sites.find(site => site.id === 'survey-west')?.habitat, 'surveyed-pool')
assert.equal(forest.terrain.crossings.north, 67)
assert.equal(dry.terrain.tiles[tileIndex(81, 79)], 'slope')
assert.equal(port.terrain.tiles[tileIndex(99, 70)], 'bridge')
assert.equal(town.terrain.tiles[tileIndex(90, 80)], 'road')
saveOperation('layout-test', lake)
assert.equal(restoreOperation('layout-test', trainingFields[0]).terrain.layout, 'lakeshore')
const oldKey = 'plaguepatrol:operation:' + JSON.stringify(['layout-test', trainingFields[0].id])
const old = JSON.parse(values.get(oldKey)!)
delete old.layout
values.set(oldKey, JSON.stringify(old))
assert.equal(restoreOperation('layout-test', trainingFields[0]).terrain.layout, 'legacy')
console.log('Verified geography selection, valid authored access routes, and saved layout compatibility.')

const plague = createOperation(trainingFields[2])
const plagueBuilder = plague.crew[2]
const plagueTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(plague, .05) }
assert.equal(place(plague, 'command', foundation('command', { x: 65, y: 76 }, false), [plagueBuilder.id]), '')
plagueTick(35)
assert.equal(place(plague, 'vector', foundation('vector', { x: 58, y: 75 }, false), [plagueBuilder.id]), '')
plagueTick(29)
const vector = plague.crew[0]
assert.ok(vector)
plague.surveyed.push('survey-west', 'survey-east')
const fleaSite = plague.terrain.sites.find(site => site.id === 'survey-west')!
const dwelling = plague.terrain.sites.find(site => site.id === 'west-home')!
order(plague, [vector.id], dwelling, dwelling)
plagueTick(20)
assert.equal(plague.districts[0].coverage, 0)
assert.match(plague.message, /before rodent exclusion/)
order(plague, [vector.id], fleaSite, fleaSite)
plagueTick(20)
assert.ok(plague.districts[0].fleaControlled)
order(plague, [vector.id], dwelling, dwelling)
plagueTick(18)
assert.ok(plague.districts[0].coverage > 0)
console.log('Verified flea control must precede rodent exclusion in the plague exercise.')

const { elevationAt, mapSize } = await import('../src/components/operations/terrain')
const elevationField = createOperation({ ...reported, countryId: '682' })
const ridge = { x: 88.2, y: 85.7 }
const projected = project(ridge, elevationField.terrain)
assert.ok(elevationAt(elevationField.terrain, ridge) > 40)
assert.ok(projected.y < project(ridge).y - 40)
for (const mission of authored) {
  for (const point of [{ x: 63, y: 65 }, { x: 88.25, y: 86.25 }, { x: 89.75, y: 85.75 }, { x: mapSize, y: mapSize }]) {
    const picked = unproject(project(point, mission.terrain), mission.terrain)
    assert.ok(Math.hypot(point.x - picked.x, point.y - picked.y) < .00001)
  }
}
const grade = elevationField.terrain.grades.findIndex((value, index) => value > 3.4 && elevationField.terrain.tiles[index] === 'earth')
assert.ok(grade >= 0)
const steep = { x: grade % mapSize, y: Math.floor(grade / mapSize) }
assert.equal(placementError(elevationField, foundation('command', steep, false), 'command'), 'The ground is too steep for this foundation')
assert.equal(elevationField.walk[grade], true)
assert.equal(cartWalkMask(elevationField.terrain, elevationField.walk)[grade], false)
console.log('Verified height-field projection, ground picking, steep foundation rejection and cart grades.')

const { projectBase, floodLowCrossing } = await import('../src/components/operations/terrain')
const crossingMission = createOperation(trainingFields[0])
const lowDeck = { x: 84.5, y: 81.5 }
const lowTile = { x: 84, y: 81 }
const raised = project(lowDeck, crossingMission.terrain)
assert.equal(projectBase(lowDeck, crossingMission.terrain).y - raised.y, 8)
const pickedDeck = unproject(raised, crossingMission.terrain)
assert.ok(Math.hypot(pickedDeck.x - lowDeck.x, pickedDeck.y - lowDeck.y) < .00001)
assert.equal(project(lowDeck, floodLowCrossing(crossingMission.terrain)).y, projectBase(lowDeck, crossingMission.terrain).y)
assert.ok(crossingMission.terrain.decks.has(tileIndex(lowTile.x, lowTile.y)))

const crossingCrew = crossingMission.crew[0]
Object.assign(crossingCrew, lowDeck)
const eastBank = { x: 97, y: 81 }
order(crossingMission, [crossingCrew.id], eastBank)
crossingMission.time = 479.99
advance(crossingMission, .05)
assert.ok(crossingCrew.retreat)
assert.deepEqual(crossingCrew.resume, eastBank)
for (let step = 0; step < 2200; step++) advance(crossingMission, .05)
assert.equal(Math.floor(crossingCrew.x), eastBank.x)
assert.equal(Math.floor(crossingCrew.y), eastBank.y)
console.log('Verified bridge deck picking, flood removal, and resuming an interrupted crossing order.')

const commands = createOperation(field)
const commander = commands.crew[0]
const commandTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(commands, .05) }
const stockpile = commands.terrain.sites.find(site => site.id === 'materials')!
order(commands, [commander.id], stockpile, stockpile)
order(commands, [commander.id], { x: 72, y: 76 }, undefined, true)
assert.equal(commander.orders?.length, 1)
assert.equal(commander.task?.kind, 'haul')
assert.ok(saveOperation('queue-test', commands))
assert.deepEqual(restoreOperation('queue-test', field).crew[0].orders, commander.orders)
commandTick(65)
assert.equal(commands.stock[0], 132, 'queued follow-up ends hauling after one delivery')
assert.equal(Math.floor(commander.x), 72)
assert.equal(Math.floor(commander.y), 76)
order(commands, [commander.id], { x: 70, y: 75 })
order(commands, [commander.id], { x: 70, y: 76 }, undefined, true)
stopOrders(commands, [commander.id])
assert.equal(commander.path.length, 0)
assert.equal(commander.orders, undefined)

const queuedBuilder = commands.crew[2]
const commandBox = foundation('command', { x: 65, y: 76 }, false)
assert.equal(place(commands, 'command', commandBox, [queuedBuilder.id]), '')
cancelFoundation(commands, commands.structures[0])
assert.equal(commands.stock[0], 132, 'unworked foundation refunds the full cost')
assert.equal(commands.walk[tileIndex(65, 76)], true)
assert.equal(place(commands, 'command', commandBox, [queuedBuilder.id]), '')
commandTick(35)
const rallyPost = commands.structures[0]
assert.equal(setRally(commands, rallyPost, stockpile, stockpile), true)
train(commands, rallyPost, 'gatherer')
train(commands, rallyPost, 'crew')
moveTrainingUp(commands, rallyPost, rallyPost.queue[1].id)
assert.equal(rallyPost.queue[0].role, 'crew')
commandTick(15)
assert.equal(commands.crew.at(-1)?.task?.kind, 'haul')
console.log('Verified queued actions, stop, foundation refunds, queue reordering, and contextual rally orders.')

const play = createOperation(trainingFields[0])
const [hauler, builderCrew, siteEngineer, surveyor] = play.crew
const playTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(play, .05) }
const waitFor = (check: () => boolean, deadline: number) => {
  while (!check() && play.time < deadline && !play.outcome) playTick(1)
  assert.ok(check(), `At ${play.time.toFixed(1)}s: ${play.message}; ${JSON.stringify(play.districts)}`)
}
const siteAt = (id: string) => play.terrain.sites.find(site => site.id === id)!
const materialsSite = siteAt('materials')
order(play, [hauler.id], materialsSite, materialsSite)
order(play, [surveyor.id], siteAt('survey-west'), siteAt('survey-west'))
order(play, [surveyor.id], siteAt('survey-east'), siteAt('survey-east'), true)
assert.equal(place(play, 'command', foundation('command', { x: 65, y: 76 }, false), [siteEngineer.id]), '')
waitFor(() => complete(play.structures[0]), 45)
assert.equal(place(play, 'clinic', foundation('clinic', { x: 58, y: 76 }, false), [siteEngineer.id]), '')
assert.equal(place(play, 'vector', foundation('vector', { x: 70, y: 75 }, false), [builderCrew.id]), '')
waitFor(() => complete(play.structures[2]), 85)
assert.equal(play.surveyed.length, 2)
const vectorLead = builderCrew
order(play, [vectorLead.id], siteAt('west-home'), siteAt('west-home'))
order(play, [vectorLead.id], siteAt('east-home'), siteAt('east-home'), true)
waitFor(() => play.hold >= 30, 205)
assert.ok(saveOperation('mission-playthrough', play))
const resumed = restoreOperation('mission-playthrough', play.field)
while (!play.outcome && play.time < 260) {
  advance(play, .05)
  advance(resumed, .05)
}
assert.equal(play.outcome, true, 'the malaria exercise is winnable from its clean deployment')
assert.equal(resumed.outcome, true)
assert.equal(resumed.time, play.time)
assert.deepEqual(resumed.timeline, play.timeline)
assert.equal(play.hold >= 90, true)
assert.ok(play.timeline.some(event => event.text.includes('handover')))
console.log('Completed the lakeshore malaria exercise from a clean deployment and verified deterministic mid-mission resume.')

const inquiry = createOperation({ ...reported, id: 'investigation-playthrough', diseaseId: 'shamonda', countryId: '250' })
const [inquiryHauler, inquiryCrew, inquiryEngineer, inquiryScout, inquiryNurse] = inquiry.crew
const inquiryTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(inquiry, .05) }
const inquirySite = (id: string) => inquiry.terrain.sites.find(site => site.id === id)!
const send = (unit: typeof inquiryScout, id: string, queued = false) =>
  order(inquiry, [unit.id], inquirySite(id), inquirySite(id), queued)
send(inquiryHauler, 'materials')
send(inquiryScout, 'survey-west')
send(inquiryScout, 'survey-east', true)
assert.equal(place(inquiry, 'command', foundation('command', { x: 65, y: 76 }, false), [inquiryEngineer.id]), '')
inquiryTick(34)
assert.equal(place(inquiry, 'clinic', foundation('clinic', { x: 65, y: 83 }, false), [inquiryEngineer.id]), '')
assert.equal(place(inquiry, 'lab', foundation('lab', { x: 58, y: 76 }, false), [inquiryCrew.id]), '')
inquiryTick(40)
assert.equal(inquiry.surveyed.length, 2)
assert.equal(inquiry.districts[0].referrals, 1)
send(inquiryNurse, 'west-home')
assert.equal(place(inquiry, 'outreach', foundation('outreach', { x: 58, y: 83 }, false), [inquiryEngineer.id]), '')
send(inquiryHauler, 'supplies')
inquiryTick(35)
const inquiryOfficer = inquiryEngineer
assert.ok(inquiryOfficer)
send(inquiryOfficer, 'survey-west')
send(inquiryOfficer, 'survey-east', true)
inquiryTick(28)
const outreach = inquiry.crew.find(unit => unit.role === 'nurse')!
assert.ok(outreach)
send(outreach, 'west-home')
send(outreach, 'east-home', true)
inquiryTick(95)
assert.ok(inquiry.outcome, inquiry.message)
assert.equal(inquiry.served, 1)
assert.equal(inquiry.confirmed.length, 2)
assert.ok(inquiry.districts.every(district => district.trust >= 68))
console.log('Completed an investigation using independent lab findings, outreach, and a civilian referral.')

const rescue = createOperation(trainingFields[0])
rescue.stock = [0, 0, 0]
for (let step = 0; step < 1250; step++) advance(rescue, .05)
assert.ok(rescue.emergencyDrop)
assert.deepEqual(rescue.stock, [35, 25, 10])
rescue.crew.forEach(unit => { unit.hp = 0 })
advance(rescue, .05)
assert.ok(rescue.relief)
assert.equal(rescue.crew.at(-1)?.role, 'nurse')
rescue.crew.forEach(unit => { unit.hp = 0 })
advance(rescue, .05)
assert.equal(rescue.ending, 'crew-down')
assert.ok(operationEnded(rescue))

const withdrawn = createOperation(trainingFields[0])
evacuate(withdrawn)
const finalTime = withdrawn.time
advance(withdrawn, 10)
assert.equal(withdrawn.time, finalTime)
assert.equal(withdrawn.ending, 'evacuated')
assert.equal(withdrawn.outcome, false)
saveOperation('evacuation-test', withdrawn)
assert.equal(restoreOperation('evacuation-test', withdrawn.field).ending, 'evacuated')
console.log('Verified one-time emergency supply and crew relief, defeat, and a saved partial evacuation.')

const logistics = createOperation({ ...field, diseaseId: 'bundibugyo', threat: { ...field.threat, art: 'filament' } })
const [firstCarrier, secondCarrier, thirdCarrier] = logistics.crew
const stockSource = logistics.terrain.sites.find(site => site.id === 'materials')!
const pickup = accessCells(stockSource)[0]
for (const carrier of [firstCarrier, secondCarrier, thirdCarrier]) {
  Object.assign(carrier, { x: pickup.x + .5, y: pickup.y + .5 })
  order(logistics, [carrier.id], stockSource, stockSource)
}
const logisticsTick = (seconds: number) => { for (let step = 0; step < seconds * 20; step++) advance(logistics, .05) }
logisticsTick(6.05)
assert.equal(firstCarrier.load?.amount, 12)
assert.equal(secondCarrier.load?.amount, 12)
assert.equal(thirdCarrier.load, undefined)
assert.equal(logistics.caches.materials, 136)
assert.equal(logistics.stock[0], 120, 'loads are not spendable until deposited')
stopOrders(logistics, [secondCarrier.id, thirdCarrier.id])
firstCarrier.hp = 2
logistics.wraiths.push({ id: 'cargo-threat', x: firstCarrier.x, y: firstCarrier.y, hp: 24, ward: 0, path: [], district: 'west-home' })
logisticsTick(.05)
assert.equal(firstCarrier.hp, 0)
assert.equal(firstCarrier.load, undefined)
assert.equal(logistics.cargo[0].amount, 12)
logistics.wraiths.length = 0
assert.ok(saveOperation('logistics-check', logistics))
const restoredLogistics = restoreOperation('logistics-check', logistics.field)
assert.deepEqual(restoredLogistics.cargo, logistics.cargo)
order(logistics, [thirdCarrier.id], logistics.cargo[0], logistics.cargo[0])
logisticsTick(20)
assert.equal(logistics.cargo.length, 0)
assert.equal(logistics.stock[0], 132)
const drop = logistics.terrain.sites[0]
order(logistics, [secondCarrier.id], drop, drop)
logisticsTick(20)
assert.equal(logistics.stock[0], 144)
assert.equal(logistics.caches.materials + logistics.stock[0], 280, 'materials are conserved through recovery and delivery')
console.log('Verified cache intake capacity, dropped cargo recovery, checkpointing and explicit unloading.')

const dock = createOperation(field)
const dockSite = dock.terrain.sites[0]
const dockCell = accessCells(dockSite)[0]
for (const carrier of dock.crew.slice(0, 3)) {
  Object.assign(carrier, { x: dockCell.x + .5, y: dockCell.y + .5, load: { resource: 0, amount: 12 } })
  order(dock, [carrier.id], dockSite, dockSite)
}
for (let step = 0; step < 41; step++) advance(dock, .05)
assert.equal(dock.stock[0], 144)
assert.equal(dock.crew[2].load?.amount, 12, 'drop point has two simultaneous unload slots')
for (let step = 0; step < 42; step++) advance(dock, .05)
assert.equal(dock.stock[0], 156)
assert.equal(dock.crew[2].load, undefined)

const idleDepot = freight.structures[1]
const beforeSalvage = freight.stock[0]
stopOrders(freight, [runner.id])
salvage(freight, idleDepot)
assert.equal(freight.stock[0], beforeSalvage + 11)
assert.equal(freight.walk[tileIndex(idleDepot.x, idleDepot.y)], true)
console.log('Verified depot unload limits and salvage reopening the occupied footprint.')

const story = createOperation(trainingFields[0], undefined, 'story')
assert.deepEqual(story.stock, [150, 106, 44])
story.time = 179.99
advance(story, .05)
assert.match(story.message, /rises in 60 seconds/)
story.time = 239.99
advance(story, .05)
assert.ok(story.districts.some(district => district.pressure > 18))

const veteran = createOperation(trainingFields[0], undefined, 'veteran')
assert.deepEqual(veteran.stock, [120, 85, 35])
assert.equal(veteran.districts.length, 3)
const veteranHome = veteran.terrain.sites.find(site => site.id === 'south-home')!
assert.ok(findPath(veteran.walk, veteran.crew[0], accessCells(veteranHome), veteran.terrain))
veteran.time = 119.99
advance(veteran, .05)
assert.match(veteran.message, /rises in 30 seconds/)
saveOperation('veteran-test', veteran)
const restoredVeteran = restoreOperation('veteran-test', veteran.field)
assert.equal(restoredVeteran.difficulty, 'veteran')
assert.deepEqual(restoredVeteran.districts, veteran.districts)
assert.ok(restoredVeteran.terrain.sites.some(site => site.id === 'survey-south'))
console.log('Verified difficulty stock and warning timings, third-district routes, and checkpoint restoration.')

const { canTravelStraight, movementPath } = await import('../src/components/operations/terrain')
const openGrid = Array<boolean>(mapSize ** 2).fill(true)
const start = { x: 5.5, y: 5.5 }
const destination = { x: 13, y: 9 }
assert.deepEqual(movementPath(openGrid, start, [destination]), [{ x: 13.5, y: 9.5 }])
openGrid[tileIndex(7, 5)] = false
openGrid[tileIndex(6, 6)] = false
assert.equal(canTravelStraight(openGrid, { x: 6.5, y: 5.5 }, { x: 7.5, y: 6.5 }), false)
const lakeWalk = createOperation(trainingFields[0])
const across = movementPath(lakeWalk.walk, { x: 76.5, y: 77.5 }, [{ x: 96, y: 81 }], lakeWalk.terrain)!
assert.ok(across.length > 1)
let waypoint = { x: 76.5, y: 77.5 }
for (const next of across) {
  assert.ok(canTravelStraight(lakeWalk.walk, waypoint, next, lakeWalk.terrain))
  waypoint = next
}
console.log('Verified straight movement, blocked corners, and legal bridge detours.')

const markedWraith = { id: 'ordered-wraith', x: escort.x + .5, y: escort.y, hp: 6, ward: 0, path: [], district: 'west-home' }
const otherWraith = { ...markedWraith, id: 'other-wraith', x: markedWraith.x + 2.5 }
escort.ward = 0
operation.wraiths.push(otherWraith, markedWraith)
attack(operation, [escort.id], markedWraith)
assert.equal(escort.task?.kind, 'attack')
escort.guardUntil = 0
run(.5)
assert.equal(operation.wraiths.some(item => item.id === 'ordered-wraith'), false)
assert.equal(operation.wraiths.some(item => item.id === 'other-wraith'), true)
console.log('Verified Attack prioritizes the chosen wraith.')

const { baseTerritory, deployOperation, formDefense, setStance, swarmSchedule, threatenedShelter } = await import('../src/components/operations/operation')
const deployed = deployOperation(createOperation(trainingFields[0]))
const headquarters = deployed.structures.find(item => item.kind === 'command')!
assert.ok(complete(headquarters))
assert.ok(deployed.structures.some(item => item.kind === 'barrier' && complete(item)))
assert.equal(deployed.walk[tileIndex(headquarters.x, headquarters.y)], false)
const border = baseTerritory(deployed)!
assert.equal(border.radius, 13)
const outside = foundation('barrier', { x: 51, y: 77 }, false)
assert.equal(placementError(deployed, outside, 'barrier'), 'Outside the base perimeter')
upgrade(deployed, headquarters, 'perimeter')
for (let step = 0; step < 500; step++) advance(deployed, .05)
assert.equal(baseTerritory(deployed)?.radius, 22)
assert.equal(placementError(deployed, outside, 'barrier'), undefined)
formDefense(deployed, deployed.crew.map(unit => unit.id))
assert.equal(deployed.crew.every(unit => unit.stance === 'hold'), true)
assert.equal(new Set(deployed.crew.map(unit => JSON.stringify(unit.path.at(-1)))).size, deployed.crew.length)
deployed.time = 179.98
const gate = swarmSchedule(deployed)!.source
advance(deployed, .05)
assert.equal(deployed.wraiths.length, 2)
assert.ok(deployed.wraiths.every(threat => Math.hypot(threat.x - gate.x, threat.y - gate.y) < 3))

assert.equal(swarmSchedule(deployed)?.next, 255)
deployed.time = 209.98
advance(deployed, .05)
assert.equal(deployed.wraiths.length, 2, 'the old 30-second cadence does not spawn another raid')

const { setPracticeRaidDelay } = await import('../src/components/operations/operation')
const practice = deployOperation(createOperation(trainingFields[0]))
const official = deployOperation(createOperation(field))
assert.equal(setPracticeRaidDelay(official, 5), false)
assert.equal(swarmSchedule(official)?.next, 180)
for (const invalid of [0, 4.5, 601, NaN]) assert.equal(setPracticeRaidDelay(practice, invalid), false)
practice.time = 20.35
assert.equal(setPracticeRaidDelay(practice, 5), true)
assert.equal(swarmSchedule(practice)?.next, 25.35)
assert.ok(saveOperation('practice-raid', practice))
const restoredPractice = restoreOperation('practice-raid', practice.field)
for (const run of [practice, restoredPractice]) {
  for (let step = 0; step < 99; step++) advance(run, .05)
  assert.equal(run.wraiths.length, 0)
  advance(run, .05)
  assert.equal(run.time, 25.35)
  assert.equal(run.wraiths.length, run.districts.length)
  assert.ok(Math.abs(swarmSchedule(run)!.next - 100.35) < 1e-9)
  assert.ok(run.districts.every(district => district.pressure === 18), 'the practice timer changes raids independently of district pressure')
  run.wraiths = []
  run.time = 100.3
  advance(run, .05)
  assert.equal(run.wraiths.length, run.districts.length, 'the recurring wave stays on the simulation tick')
  assert.equal(setPracticeRaidDelay(run), true)
  assert.equal(swarmSchedule(run)?.next, 180)
}
console.log('Verified practice-only raid timing, checkpoint replay, recurring waves and difficulty defaults.')

const warded = deployOperation(createOperation(trainingFields[0]))
const wardGoal = accessCells(warded.structures.find(item => item.kind === 'command')!)[0]
const wall = warded.structures.find(item => item.kind === 'barrier')!
const flight = { id: 'warded-flight', x: wall.x + 1.5, y: wall.y + .5, hp: 14, ward: 0, path: [], district: 'west-home' }
const direction = Math.hypot(wall.x - wardGoal.x, wall.y - wardGoal.y)
assert.ok(direction > 0)
flight.x = wall.x + .5 + (wall.x - wardGoal.x) / direction
flight.y = wall.y + .5 + (wall.y - wardGoal.y) / direction
for (const unit of warded.crew) unit.stance = 'passive'
warded.wraiths.push(flight)
const heldAt = { x: flight.x, y: flight.y }
for (let step = 0; step < 200; step++) advance(warded, .05)
assert.deepEqual({ x: flight.x, y: flight.y }, heldAt, 'a crossing swarm stays outside the warded segment')
assert.equal(wall.integrity, 84, 'one swarm deals four hits in ten seconds')
wall.integrity = 4
for (let step = 0; step < 100; step++) advance(warded, .05)
assert.equal(wall.integrity, 0)
assert.equal(warded.walk[tileIndex(wall.x, wall.y)], true)
assert.ok(warded.timeline.some(event => event.text === 'Barricade breached.'))
assert.notDeepEqual({ x: flight.x, y: flight.y }, heldAt, 'a breach lets a swarm continue')
console.log('Verified the longer raid cadence and a warded barricade stopping a flying swarm until it breaches.')

const sentryState = deployOperation(createOperation(trainingFields[2]))
assert.equal(threatenedShelter(sentryState)?.id, 'west-home')
const [sentry, ...rest] = sentryState.crew
Object.assign(sentry, { x: 52.5, y: 75.5 })
for (const unit of rest) Object.assign(unit, { x: 59, y: 81, stance: 'passive' })
const intruder = { id: 'stance-threat', x: 54, y: 75.5, hp: 20, ward: 0, path: [], district: 'west-home' }
sentryState.wraiths.push(intruder)
setStance(sentryState, [sentry.id], 'passive')
advance(sentryState, .05)
assert.equal(intruder.hp, 20, 'Hold fire suppresses automatic attacks')
setStance(sentryState, [sentry.id], 'hold')
advance(sentryState, .05)
assert.equal(intruder.hp, 18, 'an ordinary Field Crew returns fire automatically')
assert.equal(sentry.path.length, 0, 'Hold ground does not chase')
intruder.x = 56.5
sentry.guardUntil = 0
setStance(sentryState, [sentry.id], 'pursue')
advance(sentryState, .05)
assert.equal(sentry.task?.kind, 'attack')
assert.deepEqual(sentry.guardPost, { x: 52, y: 75 })
sentryState.wraiths.length = 0
advance(sentryState, .05)
assert.equal(sentry.guardPost, undefined)
assert.notEqual(sentry.task?.kind, 'attack')
console.log('Verified the starting base, perimeter expansion, defensive formation, fixed raid entry and crew stances.')

const { canTreat, targetOrder, treat } = await import('../src/components/operations/operation')
const contextual = deployOperation(createOperation(trainingFields[0]))
const [repairer, injured, , observer, fieldNurse] = contextual.crew
const damaged = contextual.structures.find(item => item.kind === 'command')!
damaged.integrity = 60
const repairOrder = targetOrder(contextual, [observer.id, repairer.id], damaged)
assert.deepEqual(repairOrder, { kind: 'repair', ids: [repairer.id] })
order(contextual, repairOrder!.ids, damaged, damaged)
assert.equal(repairer.task?.kind, 'repair')
assert.equal(observer.task, undefined)
injured.hp = 25
assert.equal(canTreat(contextual, [repairer.id], injured), false)
assert.equal(canTreat(contextual, [repairer.id, fieldNurse.id], injured), true)
treat(contextual, [repairer.id, fieldNurse.id], injured)
assert.equal(fieldNurse.task?.kind, 'heal')
for (let step = 0; step < 360; step++) advance(contextual, .05)
assert.ok(damaged.integrity > 60)
assert.ok(injured.hp > 25)
order(contextual, [observer.id], { x: 73, y: 84 }, undefined, false, true)
assert.equal(observer.task?.kind, 'advance')
const queuedEnemy = { id: 'queued-enemy', x: 74, y: 84, hp: 14, ward: 0, path: [], district: 'west-home' }
contextual.wraiths.push(queuedEnemy)
attack(contextual, [observer.id], queuedEnemy, true)
assert.deepEqual(observer.orders?.at(-1), { point: { x: 74, y: 84 }, target: 'queued-enemy', action: 'attack' })
console.log('Verified mixed-selection repair, targeted treatment, attack-move and queued hostile orders.')

const { buildAvailability, combatProfile, trainingAvailability } = await import('../src/components/operations/operation')
const recruitment = deployOperation(createOperation(trainingFields[0]))
const recruits = recruitment.crew.map(unit => unit.id)
const trainingPost = recruitment.structures.find(item => item.kind === 'command')!
assert.equal(buildAvailability(recruitment, 'command'), 'A Command Post is already placed')
assert.equal(trainingAvailability(recruitment, trainingPost, 'rifleman'), 'Training unavailable')
const trainingBox = foundation('barracks', { x: 57, y: 76 }, false)
assert.equal(place(recruitment, 'barracks', trainingBox, recruits), '')
const barracks = recruitment.structures.find(item => item.kind === 'barracks')!
const builders = recruitment.crew.filter(unit => unit.task?.target === barracks.id)
assert.equal(builders.length, 3)
assert.equal(new Set(builders.map(unit => JSON.stringify(unit.path.at(-1) ?? { x: unit.x, y: unit.y }))).size, builders.length)
for (let step = 0; step < 840; step++) advance(recruitment, .05)
assert.ok(complete(barracks))
assert.ok(builders.some(unit => unit.movedAt && unit.stride !== undefined))
train(recruitment, barracks, 'rifleman')
assert.equal(barracks.queue[0]?.role, 'rifleman')
for (let step = 0; step < 560; step++) advance(recruitment, .05)
assert.ok(recruitment.crew.some(unit => unit.role === 'rifleman'))
const groundDefense = deployOperation(createOperation(trainingFields[2]))
assert.equal(combatProfile(groundDefense, 'rifleman').range, 8)
assert.equal(combatProfile(deployOperation(createOperation(trainingFields[0])), 'rifleman').damage, 5)
console.log('Verified distinct construction slots, stride tracking, Barracks construction and Rifleman recruitment.')

const { createOperationClock, simulationStepMs, renderStepMs } = await import('../src/components/operations/operationClock')
const clock = createOperationClock(0)
const recorded: number[] = []
const recordTick = (seconds: number) => recorded.push(seconds)
assert.equal(clock.pump(49, 1, recordTick), 0)
assert.equal(clock.renderPhase(49, 1), .98)
assert.equal(clock.pump(51, 1, recordTick), 1)
assert.equal(clock.pump(120, 1, recordTick), 1)
assert.equal(clock.pump(800, 0, recordTick), 0)
clock.reset(800)
assert.equal(clock.renderPhase(800, 2), .4)
assert.equal(clock.pump(840, 2, recordTick), 2)
assert.equal(clock.pump(9840, 1, recordTick), 8)
assert.ok(recorded.every(step => step === simulationStepMs / 1000))
assert.equal(renderStepMs, 1000 / 30)

const { batchMovementPaths, makeTerrain, sceneryNear, siteOccupied } = await import('../src/components/operations/terrain')
const destinations = [{ start: { x: 76.5, y: 77.5 }, goal: { x: 96, y: 81 } }, { start: { x: 75.5, y: 76.5 }, goal: { x: 97, y: 81 } }]
const batched = batchMovementPaths(lakeWalk.walk, destinations, destinations[0].goal, lakeWalk.terrain)
for (const [index, path] of batched.entries()) {
  assert.ok(path && path.length > 1)
  const { start: from, goal } = destinations[index]
  assert.deepEqual(path.at(-1), { x: goal.x + .5, y: goal.y + .5 })
  assert.ok(path.every((point, hop) => canTravelStraight(lakeWalk.walk, hop === 0 ? from : path[hop - 1], point, lakeWalk.terrain)))
}
assert.ok(siteOccupied(lakeWalk.terrain, origin.x, origin.y))

for (const layout of ['lakeshore', 'forest', 'foothills', 'courtyard', 'port'] as const) {
  const terrain = makeTerrain('river', layout)
  const repeat = makeTerrain('river', layout)
  const scenery = sceneryNear(terrain, 0, 0, mapSize, mapSize)
  assert.ok(scenery.length)
  assert.deepEqual(scenery, sceneryNear(repeat, 0, 0, mapSize, mapSize))
  for (const site of terrain.sites.filter(site => site.kind === 'tree')) {
    assert.equal(terrain.tiles[tileIndex(site.x, site.y)], 'earth')
    assert.ok(!(site.x >= 56 && site.x <= 69 && site.y >= 71 && site.y <= 84))
  }
}
console.log('Verified deterministic layout scenery, clear camps, and fractional fixed-tick timing.')

const works = deployOperation(createOperation(trainingFields[0]))
const defenseGate = works.terrain.crossings.low
const starterWalls = works.structures.filter(item => item.kind === 'barrier')
assert.ok(starterWalls.every(item => item.barrierAxis === 'y'))
assert.equal(new Set(starterWalls.map(item => item.x)).size, 1)
assert.deepEqual(starterWalls.map(item => item.y - defenseGate), [-4, -3, -2, -1, 1, 2, 3, 4])
assert.ok(works.walk[tileIndex(starterWalls[0].x, defenseGate)])
assert.ok(starterWalls.every(item => !works.walk[tileIndex(item.x, item.y)]))
assert.equal(place(works, 'barracks', foundation('barracks', { x: 57, y: 76 }, false), works.crew.map(unit => unit.id)), '')
for (let step = 0; step < 130; step++) advance(works, .05)
const workingFoundation = works.structures.find(item => item.kind === 'barracks')!
assert.ok(workingFoundation.work > 0 && !complete(workingFoundation))
const reassigned = works.crew.find(unit => unit.role === 'engineer')!
order(works, [reassigned.id], { x: 64, y: 85 })
assert.equal(reassigned.task?.kind, 'move')
const progressBefore = workingFoundation.work
for (let step = 0; step < 140; step++) advance(works, .05)
assert.ok(workingFoundation.work > progressBefore, 'the other builders continue construction')
assert.ok(Math.hypot(reassigned.x - 64.5, reassigned.y - 85.5) < .1)
console.log('Verified fixed tick timing, batched bridge routing, aligned gate barricades and construction reassignment.')

const { constructionError, placeWall, wallFootprints } = await import('../src/components/operations/operation')
const wallSite = deployOperation(createOperation(trainingFields[0]))
const wallBuilders = wallSite.crew.filter(unit => unit.role === 'crew' || unit.role === 'engineer').map(unit => unit.id)
const wallStart = { x: 58, y: 71 }
const wallEnd = { x: 61, y: 71 }
const wallPieces = wallFootprints(wallSite, wallStart, wallEnd)
assert.equal(wallPieces.length, 2)
assert.ok(wallPieces.every((box, index) => box.x === wallStart.x + index * 2 && box.width === 2 && box.y === wallStart.y && box.barrierAxis === 'x'))
assert.equal(constructionError(wallSite, wallPieces, 'barrier'), undefined)
const materialsBeforeWall = wallSite.stock[0]
assert.equal(placeWall(wallSite, wallStart, wallEnd, wallBuilders), '')
assert.equal(wallSite.stock[0], materialsBeforeWall - 16)
const existingWall = wallSite.structures.slice(-2)
assert.equal(wallSite.crew.find(unit => unit.id === wallBuilders[0])?.orders?.length, 1)
assert.equal(wallFootprints(wallSite, wallEnd, { x: 63, y: 71 }).length, 1)
const { constructionCost, constructionWork } = await import('../src/components/operations/operation')
assert.deepEqual(constructionCost('barrier', wallPieces), [16, 0, 0])
assert.ok(existingWall.every(item => constructionWork(item) === 8))
const reverse = wallFootprints(wallSite, { x: 65, y: 71 }, wallEnd)
assert.deepEqual(reverse.map(box => [box.x, box.width]), [[64, 2], [62, 2]])
const corner = wallFootprints(wallSite, wallEnd, { x: wallEnd.x, y: 68 })
assert.deepEqual(corner.map(box => [box.x, box.y, box.height]), [[61, 68, 3]])
const diagonalRun = wallFootprints(wallSite, { x: 58, y: 69 }, { x: 61, y: 66 })
assert.deepEqual(diagonalRun.map(({ x, y, barrierAxis }) => [x, y, barrierAxis]), [
  [58, 69, 'antidiagonal'], [59, 68, 'antidiagonal'], [60, 67, 'antidiagonal'], [61, 66, 'antidiagonal'],
])
assert.deepEqual(constructionCost('barrier', diagonalRun), [20, 0, 0])

const poorWall = deployOperation(createOperation(trainingFields[0]))
poorWall.stock[0] = 15
assert.equal(placeWall(poorWall, wallStart, wallEnd, wallBuilders), 'Insufficient stock')
const refundedWall = deployOperation(createOperation(trainingFields[0]))
assert.equal(placeWall(refundedWall, wallStart, wallEnd, wallBuilders), '')
cancelFoundation(refundedWall, refundedWall.structures.at(-1)!)
assert.equal(refundedWall.stock[0], 112, 'an unstarted medium section refunds its own eight materials')
const beforeInvalid = [...wallSite.stock]
const countBeforeInvalid = wallSite.structures.length
assert.ok(placeWall(wallSite, { x: 60, y: 77 }, { x: 64, y: 77 }, wallBuilders))
assert.deepEqual(wallSite.stock, beforeInvalid)
assert.equal(wallSite.structures.length, countBeforeInvalid)

assert.equal(place(wallSite, 'quarters', foundation('quarters', { x: 57, y: 76 }, false), wallBuilders, true), '')
assert.equal(wallSite.crew.find(unit => unit.id === wallBuilders[0])?.orders?.at(-1)?.action, 'construct')
for (let step = 0; step < 1400; step++) advance(wallSite, .05)
assert.ok(existingWall.every(complete))
assert.ok(wallSite.structures.some(item => item.kind === 'quarters' && complete(item)))
console.log('Verified snapped wall runs, atomic rejection, and queued repeat construction.')


const { entranceCells, nextFacing } = await import('../src/components/operations/terrain')
const { previewConstructionError } = await import('../src/components/operations/operation')
const turns = [0, 1, 2, 3] as const
const plot = { x: 66, y: 86 }
const orientations = turns.map(turn => foundation('quarters', plot, turn))
assert.deepEqual(turns.map(nextFacing), [1, 2, 3, 0])
assert.deepEqual(orientations.map(box => [box.width, box.height]), [[3, 2], [2, 3], [3, 2], [2, 3]])
assert.deepEqual(orientations.map(box => entranceCells(box)[0]), [
  { x: 66, y: 88 }, { x: 68, y: 86 }, { x: 66, y: 85 }, { x: 65, y: 86 },
])

const gateTest = deployOperation(createOperation(trainingFields[2]))
const patrolGate = gateTest.structures.find(item => item.kind === 'gate')!
assert.ok(patrolGate && complete(patrolGate))
const gateIndex = tileIndex(patrolGate.x, patrolGate.y)
assert.equal(gateTest.walk[gateIndex], true, 'friendly movement can use the gate')
assert.equal(previewConstructionError(gateTest, [foundation('barrier', patrolGate, true)], 'barrier'), 'Footprint overlaps an obstacle')
const gateBuilder = gateTest.crew.find(unit => unit.role === 'engineer')!
const gateApproach = accessCells(patrolGate).find(cell => cell.x === patrolGate.x + 1 && gateTest.walk[tileIndex(cell.x, cell.y)])!
for (const unit of gateTest.crew) unit.stance = 'passive'
const gateIntruder = { id: 'gate-intruder', x: gateApproach.x + .5, y: gateApproach.y + .5, hp: 24, ward: 0, path: [], district: 'west-home' }
gateTest.wraiths.push(gateIntruder)
patrolGate.integrity = 6
advance(gateTest, .05)
assert.equal(patrolGate.integrity, 0)
assert.equal(gateTest.walk[gateIndex], true)
assert.match(gateTest.message, /Patrol Gate breached/)
gateTest.wraiths.length = 0
order(gateTest, [gateBuilder.id], patrolGate, patrolGate)
for (let tick = 0; tick < 300; tick++) advance(gateTest, .05)
assert.ok(patrolGate.integrity > 0)
const gatePlan = gateTest.structures.find(item => item.kind === 'command')!
gatePlan.facing = 3
assert.ok(saveOperation('gate-test', gateTest))
const restoredGate = restoreOperation('gate-test', gateTest.field)
assert.equal(restoredGate.structures.find(item => item.kind === 'command')?.facing, 3)
assert.equal(restoredGate.structures.find(item => item.kind === 'gate')?.integrity, patrolGate.integrity)
console.log('Verified all four building entrances and gate traversal, breach, repair, and checkpoint round-trip.')

const pursuit = deployOperation(createOperation(trainingFields[2]))
const pursuer = pursuit.crew.find(unit => unit.role === 'crew')!
Object.assign(pursuer, { x: 38.5, y: 46.5, stance: 'passive', guardPost: { x: 37, y: 46 } })
for (const unit of pursuit.crew) unit.stance = 'passive'
const fleeing = { id: 'pursuit-target', x: 45.2, y: 46.5, hp: 24, ward: 20, path: [], district: 'west-home', nextRouteAt: 20 }
pursuit.wraiths.push(fleeing)
attack(pursuit, [pursuer.id], fleeing)
assert.equal(pursuer.task?.target, fleeing.id)
assert.equal(pursuer.guardPost, undefined, 'an explicit attack supersedes automatic return to post')
for (let tick = 0; tick < 120 && fleeing.hp === 24; tick++) {
  if (tick < 20) fleeing.x += .035
  advance(pursuit, .05)
}
assert.ok(fleeing.hp < 24, 'the crew follows a moving target and fires at weapon range')
assert.ok(pursuer.x < fleeing.x - 1.25, 'the crew stops short of the target')
const reached = { x: pursuer.x, y: pursuer.y }
pursuit.wraiths.length = 0
advance(pursuit, .05)
assert.deepEqual({ x: pursuer.x, y: pursuer.y }, reached)
assert.equal(pursuer.task, undefined, 'explicit attack completion holds its current position')
assert.equal(pursuer.path.length, 0)
console.log('Verified explicit attack approach, moving target tracking, and hold position after the target disappears.')

const grouped = deployOperation(createOperation(trainingFields[2]))
for (const [index, unit] of grouped.crew.entries()) Object.assign(unit, { x: 38.5, y: 42.5 + index })
order(grouped, grouped.crew.map(unit => unit.id), { x: 45, y: 45 })
const groupEnds = grouped.crew.map(unit => unit.path.at(-1)!)
assert.ok(groupEnds.every(Boolean))
assert.equal(new Set(groupEnds.map(point => JSON.stringify(point))).size, grouped.crew.length)
for (let index = 1; index < 3; index++) {
  assert.ok(groupEnds[index].y >= groupEnds[index - 1].y, 'the front rank retains its lateral ordering')
}
console.log('Verified movement-facing group destinations and lateral rank ordering.')

const advanceTest = deployOperation(createOperation(trainingFields[2]))
const advanceUnit = advanceTest.crew[0]
Object.assign(advanceUnit, { x: 38.5, y: 46.5, stance: 'pursue' })
const advanceDestination = { x: 45, y: 45 }
order(advanceTest, [advanceUnit.id], advanceDestination, undefined, false, true)
advanceTest.wraiths.push({ id: 'advance-target', x: 43.5, y: 46.5, hp: 24, ward: 20, path: [], district: 'west-home', nextRouteAt: 20 })
advance(advanceTest, .05)
assert.equal(advanceUnit.task?.kind, 'attack')
assert.deepEqual(advanceUnit.task?.resumeAdvance, advanceDestination)
advanceTest.wraiths.length = 0
advance(advanceTest, .05)
assert.equal(advanceUnit.task?.kind, 'advance')
assert.deepEqual(advanceUnit.path.at(-1), { x: 45.5, y: 45.5 })
console.log('Verified attack-move resumes its original destination after a stance-driven detour.')

const advanceOutpost = deployOperation(createOperation(trainingFields[0]))
const assaultRifleman = advanceOutpost.crew.find(unit => unit.role === 'rifleman')!
const advancePost = advanceOutpost.outpost!
Object.assign(assaultRifleman, { x: advancePost.x - 7.3, y: advancePost.y, stance: 'hold' })
advancePost.hp = 8
advancePost.nextShotAt = 100
const assaultDestination = { x: advancePost.x - 8, y: advancePost.y + 2 }
order(advanceOutpost, [assaultRifleman.id], assaultDestination, undefined, false, true)
assert.equal(assaultRifleman.task?.kind, 'advance')
const marchPath = structuredClone(assaultRifleman.path)
const marchStart = assaultRifleman.x
advance(advanceOutpost, .05)
assert.equal(assaultRifleman.pendingShot?.target, advancePost.id, 'attack-move uses ground range against the outpost on a swarm map')
assert.equal(assaultRifleman.x, marchStart)
assert.deepEqual(assaultRifleman.path, marchPath)
assert.ok(saveOperation('advance-outpost', advanceOutpost))
const assaultReplay = restoreOperation('advance-outpost', advanceOutpost.field)
const replayAssaultRifleman = assaultReplay.crew.find(unit => unit.id === assaultRifleman.id)!
for (let tick = 0; tick < 120 && replayAssaultRifleman.task; tick++) {
  advance(assaultReplay, .05)
  if (assaultReplay.outpost!.hp) assert.equal(replayAssaultRifleman.x, marchStart)
}
assert.equal(assaultReplay.outpost?.hp, 0)
assert.equal(replayAssaultRifleman.x, assaultDestination.x + .5)
assert.equal(replayAssaultRifleman.y, assaultDestination.y + .5)
assert.equal(replayAssaultRifleman.task, undefined)
console.log('Verified attack-move uses ground range for a raid outpost and resumes the saved march once it falls.')

const { buildings, clearRally, produce, cancelProduction, timberRemaining, turretProfile } = await import('../src/components/operations/operation')
const economy = deployOperation(createOperation(trainingFields[2]))
const headquartersForRally = economy.structures.find(item => item.kind === 'command')!
assert.ok(setRally(economy, headquartersForRally, { x: 60, y: 82 }))
assert.ok(setRally(economy, headquartersForRally, { x: 61, y: 84 }, undefined, true))
train(economy, headquartersForRally, 'crew')
for (let i = 0; i < 282; i++) advance(economy, .05)
assert.deepEqual(economy.crew.at(-1)?.orders, [{ point: { x: 61, y: 84 }, target: undefined }])
clearRally(headquartersForRally)
assert.equal(headquartersForRally.rally, undefined)
assert.equal(headquartersForRally.rallyOrders, undefined)

const tree = economy.terrain.sites.filter(site => site.kind === 'tree')
  .find(site => Math.hypot(site.x - origin.x, site.y - origin.y) < 17 && accessCells(site).some(point => economy.walk[tileIndex(point.x, point.y)]))!
assert.ok(tree)
assert.equal(timberRemaining(economy, tree), 48)
economy.timber[tree.id] = 10
const gatherer = economy.crew[0]
const workingSide = accessCells(tree).find(point => economy.walk[tileIndex(point.x, point.y)])!
Object.assign(gatherer, { x: workingSide.x + .5, y: workingSide.y + .5 })
const stockBeforeTimber = economy.stock[0]
order(economy, [gatherer.id], tree, tree)
for (let i = 0; i < 500 && economy.stock[0] === stockBeforeTimber; i++) advance(economy, .05)
assert.equal(economy.stock[0], stockBeforeTimber + 10)
assert.equal(economy.timber[tree.id], 0)
assert.equal(economy.walk[tileIndex(tree.x, tree.y)], true)
assert.ok(saveOperation('timber-test', economy))
assert.ok(!restoreOperation('timber-test', economy.field).terrain.sites.some(site => site.id === tree.id))

const treeOrders = deployOperation(createOperation(trainingFields[2]))
const rallyTree = treeOrders.terrain.sites.find(site => site.id === tree.id)!
const treePost = treeOrders.structures.find(item => item.kind === 'command')!
const treeWorker = treeOrders.crew[0]
assert.ok(setRally(treeOrders, treePost, rallyTree, rallyTree))
order(treeOrders, [treeWorker.id], { x: 60, y: 82 })
order(treeOrders, [treeWorker.id], rallyTree, rallyTree, true)
assert.equal(treeWorker.orders?.[0].target, rallyTree.id)
assert.ok(saveOperation('tree-targets', treeOrders))
const treeSaveKey = 'plaguepatrol:operation:' + JSON.stringify(['tree-targets', treeOrders.field.id])
const oldTreeSave = JSON.parse(localStorage.getItem(treeSaveKey)!)
delete oldTreeSave.state.clearedResourceSites
localStorage.setItem(treeSaveKey, JSON.stringify(oldTreeSave))
const restoredTrees = restoreOperation('tree-targets', treeOrders.field)
assert.equal(restoredTrees.terrain.sites.some(site => site.id === rallyTree.id), true)
assert.equal(restoredTrees.walk[tileIndex(rallyTree.x, rallyTree.y)], false)
assert.equal(restoredTrees.structures[0].rallyTarget, rallyTree.id)
assert.deepEqual(restoredTrees.crew[0].orders, [{ point: { x: rallyTree.x, y: rallyTree.y }, target: rallyTree.id }])
const woodBefore = restoredTrees.stock[0]
for (let tick = 0; tick < 750 && restoredTrees.stock[0] === woodBefore; tick++) advance(restoredTrees, .05)
assert.equal(restoredTrees.stock[0], woodBefore + 12)
const routeTree = treeOrders.terrain.sites.find(site => site.kind === 'tree' && site.id !== rallyTree.id)!
oldTreeSave.state.crew[1].path = [{ x: routeTree.x + .5, y: routeTree.y + .5 }]
localStorage.setItem(treeSaveKey, JSON.stringify(oldTreeSave))
const migratedRoute = restoreOperation('tree-targets', treeOrders.field)
assert.ok(migratedRoute.clearedResourceSites.includes(routeTree.id))
assert.equal(migratedRoute.terrain.sites.some(site => site.id === routeTree.id), false)
migratedRoute.crew[1].path = []
assert.ok(saveOperation('tree-targets', migratedRoute))
const clearedRoute = restoreOperation('tree-targets', treeOrders.field)
assert.equal(clearedRoute.terrain.sites.some(site => site.id === routeTree.id), false)
assert.equal(clearedRoute.terrain.sites.some(site => site.id === rallyTree.id), true)
console.log('Verified queued harvest and rally targets survive restore and legacy route clearing stays permanent.')

const buildFixture = (kind: 'clinic' | 'garden' | 'sentry' | 'skyward', x: number, y: number) => {
  const building = { ...foundation(kind, { x, y }, 0), id: 'test-' + kind, kind,
    work: buildings[kind].seconds, integrity: 100, ward: 0, patients: 0, care: 0, queue: [], samples: [], active: true }
  economy.structures.push(building)
  return building
}
const garden = buildFixture('garden', 62, 84)
const clinicSupply = buildFixture('clinic', 57, 85)
const stockBeforeProduction = [...economy.stock]
const timberBeforeProduction = economy.materialStock.timber
produce(economy, garden, 'provisions')
produce(economy, clinicSupply, 'kits')
assert.deepEqual(economy.stock, [stockBeforeProduction[0] - 4, stockBeforeProduction[1] - 8, stockBeforeProduction[2]])
assert.equal(economy.materialStock.timber, timberBeforeProduction - 4)
assert.ok(saveOperation('typed-craft-reservation', economy))
const savedCraft = restoreOperation('typed-craft-reservation', economy.field)
const restoredCraftClinic = savedCraft.structures.find(item => item.id === clinicSupply.id)!
cancelProduction(savedCraft, restoredCraftClinic, restoredCraftClinic.production![0].id)
assert.equal(savedCraft.materialStock.timber, timberBeforeProduction)
assert.deepEqual(savedCraft.stock, stockBeforeProduction)
cancelProduction(economy, clinicSupply, economy.structures.find(item => item.id === clinicSupply.id)!.production![0].id)
assert.equal(economy.materialStock.timber, timberBeforeProduction)
assert.deepEqual(economy.stock, stockBeforeProduction)
produce(economy, clinicSupply, 'kits')
advance(economy, .05)
assert.equal(economy.structures.find(item => item.id === clinicSupply.id)?.production?.[0].remaining, 24)
const productionNurse = economy.crew.find(unit => unit.role === 'nurse')!
Object.assign(productionNurse, accessCells(clinicSupply)[0], { path: [] })
for (let i = 0; i < 702; i++) advance(economy, .05)
assert.equal(economy.stock[1], stockBeforeProduction[1] + 2)
assert.equal(economy.stock[2], stockBeforeProduction[2] + 6)

// An older checkpoint may contain a kit job paid from mixed Materials.
const productionCheckpointKey = 'plaguepatrol:operation:' + JSON.stringify(['typed-craft-reservation', economy.field.id])
const legacyProduction = JSON.parse(localStorage.getItem(productionCheckpointKey)!)
const legacyClinic = legacyProduction.state.structures.find((item: { id: string }) => item.id === clinicSupply.id)
delete legacyClinic.production[0].id
delete legacyClinic.production[0].materialsPaid
legacyProduction.state.materialStock.timber = timberBeforeProduction
localStorage.setItem(productionCheckpointKey, JSON.stringify(legacyProduction))
const productionReplay = restoreOperation('typed-craft-reservation', economy.field)
const replayClinic = productionReplay.structures.find(item => item.id === clinicSupply.id)!
stopOrders(productionReplay, productionReplay.crew.map(unit => unit.id))
const firstBatch = replayClinic.production![0]
assert.ok(firstBatch.id.startsWith('legacy-production-'))
const beforePayout = productionReplay.stock[2]
for (let step = 0; step < 20; step++) advance(productionReplay, .05)
assert.equal(firstBatch.remaining, 24, 'legacy Care Kits still need a Nurse')
const replayNurse = productionReplay.crew.find(unit => unit.role === 'nurse')!
Object.assign(replayNurse, accessCells(replayClinic)[0], { path: [] })
produce(productionReplay, replayClinic, 'kits')
const followingBatch = replayClinic.production![1]
assert.notEqual(followingBatch.id, firstBatch.id)
for (let step = 0; step < 240; step++) advance(productionReplay, .05)
assert.equal(firstBatch.remaining, 12)
const staffingPosition = { x: replayNurse.x, y: replayNurse.y }
Object.assign(replayNurse, { x: 50.5, y: 50.5 })
for (let step = 0; step < 20; step++) advance(productionReplay, .05)
assert.equal(firstBatch.remaining, 12, 'a partly completed batch pauses when the Nurse leaves')
Object.assign(replayNurse, staffingPosition)
for (let step = 0; step < 239; step++) advance(productionReplay, .05)
assert.equal(firstBatch.remaining, .05)
assert.equal(productionReplay.stock[2], beforePayout)
assert.ok(saveOperation('before-production-contact', productionReplay))
const productionContact = restoreOperation('before-production-contact', productionReplay.field)
const contactClinic = productionContact.structures.find(item => item.id === replayClinic.id)!
assert.equal(contactClinic.production![0].id, firstBatch.id)
advance(productionContact, .05)
assert.equal(productionContact.stock[2], beforePayout + 6)
assert.equal(contactClinic.production![0].remaining, 24)
cancelProduction(productionContact, contactClinic, firstBatch.id)
assert.equal(contactClinic.production![0].id, followingBatch.id, 'stale cancellation never removes the next batch')
assert.ok(saveOperation('after-production-contact', productionContact))
const afterProduction = restoreOperation('after-production-contact', productionContact.field)
const afterClinic = afterProduction.structures.find(item => item.id === replayClinic.id)!
cancelProduction(afterProduction, afterClinic, followingBatch.id)
advance(afterProduction, .05)
assert.equal(afterProduction.stock[2], beforePayout + 6)
assert.equal(afterProduction.materialStock.timber, timberBeforeProduction)
assert.equal(afterClinic.production!.length, 0)
console.log('Verified legacy batch staffing, exact completion across checkpoints and cancellation by stable job ID.')

const sentryTower = buildFixture('sentry', 47, 49)
const skyTower = buildFixture('skyward', 49, 49)
const towerTarget = { id: 'sentry-shot-test', x: 52, y: 50, hp: 24, ward: 20, path: [], district: 'west-home', nextRouteAt: 200 }
economy.wraiths.push(towerTarget)
advance(economy, .05)
assert.equal(towerTarget.hp, 24 - turretProfile('sentry')!.damage)
assert.equal(sentryTower.ward, turretProfile('sentry')!.cooldown)
assert.equal(skyTower.ward, 0)
console.log('Verified queued rallies, timber depletion and persistence, supply and clinic production, and turret targeting.')

const wallFollow = deployOperation(createOperation(trainingFields[0]))
const followBuilder = wallFollow.crew.find(unit => unit.role === 'engineer')!
assert.equal(placeWall(wallFollow, { x: 58, y: 71 }, { x: 61, y: 71 }, [followBuilder.id]), '')
const followWall = wallFollow.structures.slice(-2)
stopOrders(wallFollow, [followBuilder.id])
order(wallFollow, [followBuilder.id], followWall[0], followWall[0])
assert.equal(followBuilder.orders?.length ?? 0, 0, 'the builder has only been assigned the first piece')
for (let i = 0; i < 900 && !followWall.every(complete); i++) advance(wallFollow, .05)
assert.ok(followWall.every(complete), 'a single foundation order continues into an adjacent unfinished section')
console.log('Verified a builder automatically continues an unqueued neighboring wall foundation.')

const airDefense = deployOperation(createOperation(trainingFields[0]))
for (const unit of airDefense.crew) unit.stance = 'passive'
const airTower = { ...foundation('skyward', { x: 56, y: 79 }, 0), id: 'test-air-turret', kind: 'skyward' as const,
  work: buildings.skyward.seconds, integrity: 100, ward: 0, patients: 0, care: 0, queue: [], samples: [], active: false }
airDefense.structures.push(airTower)
const airTarget = { id: 'air-turret-target', x: 54, y: 80, hp: 14, ward: 0, path: [], district: 'west-home' }
airDefense.wraiths.push(airTarget)
advance(airDefense, .05)
assert.equal(airTarget.hp, 14 - turretProfile('skyward')!.damage)
assert.equal(airTower.ward, turretProfile('skyward')!.cooldown)

const quarry = deployOperation(createOperation(trainingFields[0]))
for (const sourceId of ['stone', 'salvage']) {
  const source = quarry.terrain.sites.find(site => site.id === sourceId)!
  const quarryCrew = quarry.crew[0]
  const quarrySide = accessCells(source).find(point => quarry.walk[tileIndex(point.x, point.y)])!
  Object.assign(quarryCrew, { x: quarrySide.x + .5, y: quarrySide.y + .5 })
  const materials = quarry.stock[0]
  const reserve = quarry.caches[sourceId]
  const material = sourceId === 'stone' ? 'stone' : 'metal'
  order(quarry, [quarryCrew.id], source, source)
  for (let i = 0; i < 300 && !quarryCrew.load; i++) advance(quarry, .05)
  assert.deepEqual(quarryCrew.load, { resource: 0, amount: 12, material })
  assert.equal(quarry.materialStock[material], 0)
  assert.ok(saveOperation('typed-in-transit', quarry))
  assert.deepEqual(restoreOperation('typed-in-transit', quarry.field).crew[0].load, quarryCrew.load)
  for (let i = 0; i < 500 && !(quarryCrew.workCue?.kind === 'unload' && quarryCrew.workCue.phase >= .974); i++) advance(quarry, .05)
  assert.equal(quarryCrew.workCue?.kind, 'unload')
  assert.equal(quarryCrew.workCue.contact, false)
  assert.equal(quarry.stock[0], materials)
  assert.ok(saveOperation('unload-before-contact', quarry))
  const unloading = restoreOperation('unload-before-contact', quarry.field)
  for (const replay of [quarry, unloading]) {
    advance(replay, .05)
    assert.equal(replay.crew[0].workCue?.contact, true)
    assert.equal(replay.crew[0].load, undefined)
    advance(replay, .05)
    assert.equal(replay.stock[0], materials + 12)
  }
  assert.equal(quarry.stock[0], materials + 12)
  assert.equal(quarry.materialStock[material], 12)
  assert.equal(quarry.caches[sourceId], reserve - 12)
  stopOrders(quarry, [quarryCrew.id])
}
console.log('Verified skyward turret shots and delivered Materials from stone and salvage sources.')

for (const layout of ['legacy', 'lakeshore', 'forest', 'foothills', 'courtyard', 'port'] as const) {
  const field = createOperation(trainingFields[0], layout)
  assert.equal(field.caches.stone, 96)
  assert.ok(field.terrain.sites.some(site => site.deposit === 'stone'))
}
const exhaustedQuarry = deployOperation(createOperation(trainingFields[0]))
const outcrop = exhaustedQuarry.terrain.sites.find(site => site.deposit === 'stone')!
const [miner, secondMiner] = exhaustedQuarry.crew
const miningCell = accessCells(outcrop).find(point => exhaustedQuarry.walk[tileIndex(point.x, point.y)])!
Object.assign(miner, { x: miningCell.x + .5, y: miningCell.y + .5 })
exhaustedQuarry.caches.stone = 1
order(exhaustedQuarry, [miner.id], outcrop, outcrop)
secondMiner.task = { kind: 'haul', target: outcrop.id, elapsed: 0 }
secondMiner.orders = [{ point: outcrop, target: outcrop.id }]
for (let i = 0; i < 300 && !miner.load; i++) advance(exhaustedQuarry, .05)
assert.deepEqual(miner.load, { resource: 0, amount: 1, material: 'stone' })
assert.equal(exhaustedQuarry.caches.stone, 0)
assert.ok(!exhaustedQuarry.terrain.sites.includes(outcrop))
assert.equal(secondMiner.task, undefined)
assert.deepEqual(secondMiner.orders, [])
order(exhaustedQuarry, [secondMiner.id], outcrop, outcrop)
assert.equal(secondMiner.task, undefined)
assert.ok(saveOperation('exhausted-stone', exhaustedQuarry))
const replayQuarry = restoreOperation('exhausted-stone', exhaustedQuarry.field)
assert.ok(!replayQuarry.terrain.sites.some(site => site.id === outcrop.id))
for (let i = 0; i < 500 && replayQuarry.crew[0].load; i++) advance(replayQuarry, .05)
assert.equal(replayQuarry.materialStock.stone, 1)
console.log('Verified stone on every layout, exhausted orders cleared, and final load delivered after restoring.')

const { useClinicKit, cancelClinicKit, availableKits } = await import('../src/components/operations/operation')
const clinicNurse = economy.crew.find(unit => unit.role === 'nurse')!
const clinicPatient = economy.crew.find(unit => unit.role === 'rifleman')!
const [staffPosition, patientPosition] = accessCells(clinicSupply)
Object.assign(clinicNurse, { x: staffPosition.x + .5, y: staffPosition.y + .5, path: [] })
Object.assign(clinicPatient, { x: patientPosition.x + .5, y: patientPosition.y + .5, hp: 20, path: [] })
const stockedKits = economy.stock[2]
assert.ok(useClinicKit(economy, clinicSupply))
assert.equal(economy.stock[2], stockedKits)
assert.equal(availableKits(economy), stockedKits - 1)
assert.equal(clinicPatient.hp, 20)
cancelClinicKit(economy, clinicSupply)
assert.equal(availableKits(economy), stockedKits)
assert.ok(useClinicKit(economy, clinicSupply))
const contactId = clinicNurse.task?.careEvent
for (let step = 0; step < 29; step++) advance(economy, .05)
assert.equal(clinicPatient.hp, 20)
assert.ok(saveOperation('clinic-kit-contact', economy))
const resumedKit = restoreOperation('clinic-kit-contact', economy.field)
assert.equal(resumedKit.crew.find(unit => unit.id === clinicNurse.id)?.task?.careEvent, contactId)
assert.equal(availableKits(resumedKit), stockedKits - 1)
for (const attempt of [economy, resumedKit]) {
  advance(attempt, .05)
  advance(attempt, .05)
  assert.equal(attempt.stock[2], stockedKits - 1)
  assert.equal(attempt.crew.find(unit => unit.id === clinicPatient.id)?.hp, 44)
}
console.log('Verified Care Kit reservations, cancellation, and one contact across checkpoints.')

const { roles: playableRoles, legacyRoles, maxHealth } = await import('../src/components/operations/operation')
const migration = deployOperation(createOperation(trainingFields[0]))
assert.deepEqual(Object.keys(playableRoles), ['crew', 'gatherer', 'engineer', 'nurse', 'rifleman'])
const medicalBuilder = migration.crew.find(unit => unit.role === 'nurse')!
assert.equal(canBuild(medicalBuilder, 'clinic'), true)
assert.equal(canBuild(medicalBuilder, 'barrier'), false)
assert.equal(place(migration, 'clinic', foundation('clinic', { x: 57, y: 76 }, false), [medicalBuilder.id]), '')
for (let step = 0; step < 1100; step++) advance(migration, .05)
assert.ok(complete(migration.structures.at(-1)!))
assert.ok(saveOperation('old-roster', migration))
const migrationKey = [...values.keys()].find(key => key.includes('"old-roster"'))!
const v1 = JSON.parse(values.get(migrationKey)!)
v1.version = 1
v1.state.crew = Object.entries(legacyRoles).map(([oldRole, config], index) => ({
  ...v1.state.crew[0], id: 'migrated-' + index, role: oldRole, hp: index ? config.hp / 2 : 0,
  load: { resource: 0, amount: 3 }, orders: [{ point: { x: 59, y: 80 } }],
}))
v1.state.structures[0].queue = [{ role: 'escort', remaining: 20 }]
values.set(migrationKey, JSON.stringify(v1))
const migrated = restoreOperation('old-roster', migration.field)
assert.equal(migrated.time, migration.time)
for (const [index, config] of Object.values(legacyRoles).entries()) {
  const unit = migrated.crew[index]
  assert.equal(unit.id, 'migrated-' + index)
  assert.equal(unit.role, config.role)
  assert.equal(unit.hp, index ? Math.round(maxHealth(migrated, unit.role) / 2) : 0)
  assert.deepEqual(unit.load, { resource: 0, amount: 3 })
  assert.deepEqual(unit.orders, [{ point: { x: 59, y: 80 } }])
}
const migrationQueue = migrated.structures[0].queue
const retiredJobId = migrationQueue[0].id
assert.equal(migrationQueue[0].duration, 20)
assert.ok(retiredJobId.startsWith('legacy-training-'))
const queueReplay = restoreOperation('old-roster', migration.field)
const replayPost = queueReplay.structures[0]
queueReplay.crew = queueReplay.crew.slice(0, 5)
train(queueReplay, replayPost, 'crew')
const crewJobId = replayPost.queue[1].id
moveTrainingUp(queueReplay, replayPost, crewJobId)
assert.equal(replayPost.queue[0].id, crewJobId, 'untouched legacy job can be moved behind a new job')
moveTrainingUp(queueReplay, replayPost, retiredJobId)
assert.equal(replayPost.queue[0].id, retiredJobId)
replayPost.queue[0].remaining = .05
moveTrainingUp(queueReplay, replayPost, crewJobId)
assert.equal(replayPost.queue[0].id, retiredJobId, 'a started legacy job stays in front')
assert.ok(saveOperation('legacy-training-contact', queueReplay))
const readyRecruit = restoreOperation('legacy-training-contact', queueReplay.field)
const readyPost = readyRecruit.structures[0]
const crewBeforeRecruit = readyRecruit.crew.length
advance(readyRecruit, .05)
assert.equal(readyRecruit.crew.length, crewBeforeRecruit + 1)
assert.equal(readyRecruit.crew.at(-1)?.role, 'rifleman')
cancelTraining(readyRecruit, readyPost, retiredJobId)
assert.equal(readyPost.queue[0].id, crewJobId)
assert.ok(saveOperation('legacy-training-complete', readyRecruit))
const afterRecruit = restoreOperation('legacy-training-complete', readyRecruit.field)
advance(afterRecruit, .05)
assert.equal(afterRecruit.crew.length, crewBeforeRecruit + 1)
console.log('Verified legacy training duration, reordering, single recruitment and stale cancellation.')
const queuedBalance = [...migrated.stock]
assert.equal(migrated.structures[0].queue[0].role, 'rifleman')
cancelTraining(migrated, migrated.structures[0], migrated.structures[0].queue[0].id)
assert.deepEqual(migrated.stock, [queuedBalance[0] + 8, queuedBalance[1] + 18, queuedBalance[2]])
assert.ok(saveOperation('old-roster', migrated))
assert.deepEqual(restoreOperation('old-roster', migration.field).crew, migrated.crew)
console.log('Verified all legacy role mappings, preserved orders and health, original queue refunds, and Nurse Clinic construction.')

const { riflemanRecovery } = await import('../src/components/operations/operation')
const { riflemanAimFrame, riflemanShot } = await import('../src/components/operations/spriteAtlas')
const timedFight = deployOperation(createOperation(trainingFields[2]))
const marksman = timedFight.crew.find(unit => unit.role === 'rifleman')!
for (const unit of timedFight.crew) unit.stance = 'passive'
Object.assign(marksman, { x: 38.5, y: 46.5 })
const timedEnemy = { id: 'timed-shot-test', x: 44.5, y: 46.5, hp: 24, ward: 20, path: [], district: 'west-home', nextRouteAt: 200 }
timedFight.wraiths.push(timedEnemy)
attack(timedFight, [marksman.id], timedEnemy)
advance(timedFight, .05)
assert.ok(marksman.pendingShot)
stopOrders(timedFight, [marksman.id])
for (let i = 0; i < 10; i++) advance(timedFight, .05)
assert.equal(timedEnemy.hp, 24)
assert.equal(timedFight.shots.length, 0)
assert.equal(riflemanRecovery(timedFight, marksman), undefined)
attack(timedFight, [marksman.id], timedEnemy)
advance(timedFight, .05)
const pendingShotId = marksman.pendingShot?.id
assert.ok(pendingShotId)
assert.ok(saveOperation('shot-aiming', timedFight))
const restoredAim = restoreOperation('shot-aiming', timedFight.field)
assert.equal(restoredAim.crew.find(unit => unit.id === marksman.id)?.pendingShot?.id, pendingShotId)
const groundAimFrames = new Set<number>()
for (let i = 0; i < 7; i++) {
  groundAimFrames.add(riflemanAimFrame(timedFight.time, marksman.pendingShot!.releaseAt, false))
  advance(timedFight, .05)
  advance(restoredAim, .05)
}
assert.deepEqual([...groundAimFrames], [0, 1, 2, 3])
assert.deepEqual(restoredAim.shots, timedFight.shots)
assert.equal(timedFight.shots.length, 1)
assert.equal(timedFight.shots[0].id, pendingShotId)
assert.equal(timedEnemy.hp, 24)
assert.deepEqual(riflemanRecovery(timedFight, marksman), { clip: 'fire', frame: 0, facing: 7 })
stopOrders(timedFight, [marksman.id])
assert.ok(saveOperation('shot-in-flight', timedFight))
const restoredShot = restoreOperation('shot-in-flight', timedFight.field)
assert.equal(restoredShot.shots[0].id, pendingShotId)
assert.equal(restoredShot.shots[0].airborne, false)
const restoredMarksman = restoredShot.crew.find(unit => unit.id === marksman.id)!
for (let i = 0; i < 25; i++) {
  const recovery = riflemanRecovery(timedFight, marksman)
  assert.deepEqual(riflemanRecovery(restoredShot, restoredMarksman), recovery)
  if (i < 8) assert.equal(recovery?.frame, i)
  if (i >= 8 && i < 20) assert.deepEqual(recovery, { clip: 'reload', frame: Math.floor((i - 8) / 2), facing: 7 })
  advance(timedFight, .05)
  advance(restoredShot, .05)
}
assert.equal(timedEnemy.hp, 16)
assert.equal(restoredShot.wraiths[0].hp, 16)
assert.equal(restoredShot.shots.length, 0)
const impactFixture = restoreOperation('shot-in-flight', timedFight.field)
const [queuedImpact] = impactFixture.shots
const liveTarget = impactFixture.wraiths[0]
liveTarget.y += .5
const expectedImpact = { x: liveTarget.x, y: liveTarget.y, at: queuedImpact.impactAt, target: 'ground', hostile: false }
for (const speed of [.5, 1, 2]) {
  assert.ok(saveOperation('impact-speed', impactFixture))
  const run = restoreOperation('impact-speed', impactFixture.field)
  const impactClock = createOperationClock(0)
  let timestamp = 0
  while (run.time < queuedImpact.impactAt && timestamp < 2000) {
    impactClock.pump(timestamp += 16, speed, seconds => advance(run, seconds))
  }
  assert.deepEqual(run.shotImpacts, [expectedImpact])
  assert.equal(run.wraiths[0].hp, 16)
  assert.ok(saveOperation('impact-contact', run))
  const afterImpact = restoreOperation('impact-contact', run.field)
  assert.deepEqual(afterImpact.shotImpacts, [expectedImpact])
  assert.equal(afterImpact.shots.length, 0)
  for (let tick = 0; tick < 4; tick++) advance(afterImpact, .05)
  assert.equal(afterImpact.shotImpacts.length, 0)
  assert.equal(afterImpact.wraiths[0].hp, 16)
}
console.log('Verified projectile impact position, timing at three speeds and no repeated damage after restoring contact.')

console.log('Verified canceled windup and a released projectile impacting exactly once across checkpoint restore.')

const airborneFight = deployOperation(createOperation(trainingFields[0]))
const airRifleman = airborneFight.crew.find(unit => unit.role === 'rifleman')!
for (const unit of airborneFight.crew) unit.stance = 'passive'
Object.assign(airRifleman, { x: 59.5, y: 77.5 })
const flyingTarget = { id: 'air-frame-test', x: 64.5, y: 77.5, hp: 14, ward: 10, path: [], district: 'west-home' }
airborneFight.wraiths.push(flyingTarget)
attack(airborneFight, [airRifleman.id], flyingTarget)
advance(airborneFight, .05)
const raisedAimFrames = new Set<number>()
while (airRifleman.pendingShot && airborneFight.time < 1) {
  raisedAimFrames.add(riflemanAimFrame(airborneFight.time, airRifleman.pendingShot.releaseAt, true))
  assert.equal(flyingTarget.hp, 14)
  advance(airborneFight, .05)
}
assert.deepEqual([...raisedAimFrames], [4, 5, 6, 7])
assert.equal(airborneFight.shots[0].airborne, true)
assert.equal(airRifleman.strikeAirborne, true)
assert.ok(saveOperation('raised-rifle-shot', airborneFight))
const restoredAir = restoreOperation('raised-rifle-shot', airborneFight.field)
const restoredAirRifleman = restoredAir.crew.find(unit => unit.id === airRifleman.id)!
assert.equal(restoredAirRifleman.strikeAirborne, true)
assert.equal(restoredAir.shots[0].airborne, true)
for (let frame = 0; frame < riflemanShot.fireFrames; frame++) {
  assert.equal(riflemanRecovery(restoredAir, restoredAirRifleman)?.frame, frame)
  advance(restoredAir, .05)
}
assert.equal(restoredAir.wraiths[0].hp, 9)
console.log('Verified four ground and raised aim frames, eight release-driven fire frames, and shot angle across reload.')

const { hasAche, useReliefPack } = await import('../src/components/operations/operation')
const reliefField = deployOperation(createOperation(trainingFields[0]))
const herbPatch = reliefField.terrain.sites.find(site => site.id === 'herbs')!
assert.ok(herbPatch)
const herbNurse = reliefField.crew.find(unit => unit.role === 'nurse')!
const oldStocks = [...reliefField.stock]
order(reliefField, [herbNurse.id], herbPatch, herbPatch)
for (let i = 0; i < 600 && !herbNurse.load; i++) advance(reliefField, .05)
assert.deepEqual(herbNurse.load, { resource: 3, amount: 6 })
assert.equal(reliefField.herbs, 0)
assert.ok(saveOperation('herbs-in-transit', reliefField))
const resumedHerbs = restoreOperation('herbs-in-transit', reliefField.field)
const resumedNurse = resumedHerbs.crew.find(unit => unit.id === herbNurse.id)!
assert.deepEqual(resumedNurse.load, herbNurse.load)
for (let i = 0; i < 600 && !resumedHerbs.herbs; i++) advance(resumedHerbs, .05)
assert.equal(resumedHerbs.herbs, 6)
assert.deepEqual(resumedHerbs.stock, oldStocks)
stopOrders(resumedHerbs, [resumedNurse.id])

const reliefClinic = { ...foundation('clinic', { x: 56, y: 80 }, 0), id: 'test-relief-clinic', kind: 'clinic' as const,
  work: buildings.clinic.seconds, integrity: 100, ward: 0, patients: 0, care: 0, queue: [], samples: [], active: true }
resumedHerbs.structures.push(reliefClinic)
produce(resumedHerbs, reliefClinic, 'relief')
assert.equal(resumedHerbs.herbs, 3)
assert.equal(resumedHerbs.stock[1], oldStocks[1] - 4)
advance(resumedHerbs, .05)
assert.equal(resumedHerbs.structures.at(-1)?.production?.[0].remaining, 16)
cancelProduction(resumedHerbs, reliefClinic, resumedHerbs.structures.at(-1)!.production![0].id)
assert.equal(resumedHerbs.herbs, 6)
assert.deepEqual(resumedHerbs.stock, oldStocks)
const [clinicSide, patientSide] = accessCells(reliefClinic)
Object.assign(resumedNurse, clinicSide)
produce(resumedHerbs, reliefClinic, 'relief')
for (let i = 0; i < 120; i++) advance(resumedHerbs, .05)
assert.ok(resumedHerbs.structures.at(-1)!.production![0].remaining < 16)
assert.ok(saveOperation('relief-in-production', resumedHerbs))
const resumedRelief = restoreOperation('relief-in-production', resumedHerbs.field)
const restoredClinic = resumedRelief.structures.at(-1)!
for (let i = 0; i < 420; i++) advance(resumedRelief, .05)
assert.equal(resumedRelief.reliefPacks, 3)
assert.equal(restoredClinic.production?.length, 0)
assert.equal(useReliefPack(resumedRelief, restoredClinic), false)
const achingCrew = resumedRelief.crew[0]
Object.assign(achingCrew, patientSide, { acheUntil: resumedRelief.time + 10 })
assert.ok(hasAche(resumedRelief, achingCrew))
assert.ok(useReliefPack(resumedRelief, restoredClinic))
assert.equal(useReliefPack(resumedRelief, restoredClinic), false)
assert.equal(resumedRelief.reliefPacks, 2)
assert.ok(saveOperation('relief-used', resumedRelief))
const afterRelief = restoreOperation('relief-used', resumedRelief.field)
assert.equal(afterRelief.reliefPacks, 2)
assert.equal(hasAche(afterRelief, afterRelief.crew[0]), false)
console.log('Verified herb cargo, staffed Relief Pack production and refunds, and single use across checkpoints.')

const { facilityName, facilityArt, researchAvailability, researchWaitingForStaff } = await import('../src/components/operations/operation')
const hospitalState = deployOperation(createOperation(trainingFields[0]))
const conversionClinic: typeof hospitalState.structures[number] = {
  ...reliefClinic, patients: 1, care: 4, rally: { x: 57, y: 85 },
}
const otherClinic = { ...conversionClinic, ...foundation('clinic', { x: 63, y: 84 }, 0), id: 'other-clinic', patients: 0 }
hospitalState.structures.push(conversionClinic, otherClinic)
assert.equal(researchAvailability(hospitalState, conversionClinic, 'hospital'), 'Needs a lab finding')
hospitalState.confirmed.push('hospital-test')
const conversionStock = [...hospitalState.stock]
const conversionMaterials = { ...hospitalState.materialStock }
upgrade(hospitalState, conversionClinic, 'hospital')
assert.deepEqual(hospitalState.stock, conversionStock.map((amount, index) => amount - [30, 18, 8][index]))
assert.equal(researchAvailability(hospitalState, otherClinic, 'hospital'), undefined, 'Hospital conversion is per Clinic')
assert.equal(researchWaitingForStaff(hospitalState, conversionClinic), true)
advance(hospitalState, .05)
assert.equal(conversionClinic.research?.remaining, 32)
cancelResearch(hospitalState, conversionClinic, conversionClinic.research!.id)
assert.deepEqual(hospitalState.stock, conversionStock)
assert.deepEqual(hospitalState.materialStock, conversionMaterials)
upgrade(hospitalState, conversionClinic, 'hospital')
const dutyNurse = hospitalState.crew.find(unit => unit.role === 'nurse')!
Object.assign(dutyNurse, accessCells(conversionClinic)[0])
assert.equal(researchWaitingForStaff(hospitalState, conversionClinic), false)
advance(hospitalState, .05)
assert.ok(conversionClinic.research!.remaining < 32)
conversionClinic.research!.remaining = .05
assert.ok(saveOperation('hospital-conversion', hospitalState))
const finishingHospital = restoreOperation('hospital-conversion', hospitalState.field)
const converted = finishingHospital.structures.find(item => item.id === conversionClinic.id)!
const beforeConversionCare = converted.care
advance(finishingHospital, .05)
assert.equal(facilityName(converted), 'Hospital')
assert.equal(facilityArt(converted), 'field-hospital')
assert.deepEqual(converted.rally, conversionClinic.rally)
assert.equal(converted.patients, 1)
assert.ok(Math.abs(converted.care - beforeConversionCare - .05) < 1e-6)
assert.equal(converted.research, undefined)
assert.equal(researchAvailability(finishingHospital, converted, 'hospital'), 'Already researched or queued')
assert.ok(saveOperation('hospital-converted', finishingHospital))
const staffedHospital = restoreOperation('hospital-converted', hospitalState.field)
const restoredHospital = staffedHospital.structures.find(item => item.id === converted.id)!
const careBeforeHospitalTick = restoredHospital.care
const hospitalSupplies = staffedHospital.stock[1]
advance(staffedHospital, .05)
assert.ok(Math.abs(restoredHospital.care - careBeforeHospitalTick - .075) < 1e-6)
for (let i = 0; i < 240; i++) advance(staffedHospital, .05)
assert.equal(restoredHospital.patients, 0)
assert.equal(staffedHospital.stock[1], hospitalSupplies - 2)
assert.equal(staffedHospital.served, finishingHospital.served + 1)
console.log('Verified independent Hospital conversion, Nurse staffing, refunds, and referral care across checkpoints.')

const { activeWorkCue, availableSupplies } = await import('../src/components/operations/operation')
const { nurseBuild, nurseBuildFrame, nurseProtection, nurseProtectionFrame } = await import('../src/components/operations/spriteAtlas')
const { vaccinationPreview, queueVaccinations, cancelVaccinations, isProtected } = await import('../src/components/operations/operation')
const vaccineState = deployOperation(createOperation(trainingFields[0]))
const hospital: typeof vaccineState.structures[number] = { ...reliefClinic, hospital: true, production: [] }
vaccineState.structures.push(hospital)
const [vaccinePatient, departingPatient, distant, rifle, vaccineNurse] = vaccineState.crew
const vaccinationSide = accessCells(hospital)
Object.assign(vaccineNurse, vaccinationSide[0], { ward: 100 })
Object.assign(vaccinePatient, vaccinationSide[1])
Object.assign(departingPatient, vaccinationSide[2])
Object.assign(distant, { x: 48.5, y: 78.5 })
Object.assign(rifle, { x: 47.5, y: 77.5 })
vaccineState.herbs = 4
const vaccineStock = [...vaccineState.stock]
assert.equal(vaccinationPreview(vaccineState, hospital).unavailable, 'Insufficient Protection Doses')
assert.equal(queueVaccinations(vaccineState, hospital), false)
produce(vaccineState, hospital, 'protection')
cancelProduction(vaccineState, hospital, hospital.production![0].id)
assert.deepEqual(vaccineState.stock, vaccineStock)
assert.equal(vaccineState.herbs, 4)
produce(vaccineState, hospital, 'protection')
assert.equal(vaccineState.herbs, 2)
assert.deepEqual(vaccineState.stock, [vaccineStock[0], vaccineStock[1] - 4, vaccineStock[2] - 2])
for (let tick = 0; tick < 399; tick++) advance(vaccineState, .05)
assert.equal(vaccineState.protectionDoses, 0)
assert.ok(saveOperation('dose-in-production', vaccineState))
const resumedProduction = restoreOperation('dose-in-production', vaccineState.field)
advance(resumedProduction, .05)
advance(resumedProduction, .05)
assert.equal(resumedProduction.protectionDoses, 4)
advance(vaccineState, .05)
assert.equal(vaccineState.protectionDoses, 4)
const vaccinePreview = vaccinationPreview(vaccineState, hospital)
assert.deepEqual(vaccinePreview.eligible.map(unit => unit.id), [vaccinePatient.id, departingPatient.id, vaccineNurse.id])
assert.ok(queueVaccinations(vaccineState, hospital))
assert.equal(queueVaccinations(vaccineState, hospital), false)
assert.equal(vaccineState.protectionDoses, 1)
assert.equal(new Set(hospital.vaccinations?.map(job => job.id)).size, 3)
const patientJob = hospital.vaccinations?.[0].id
Object.assign(departingPatient, { x: 75.5, y: 83.5 })
const pausedForNurse = { ...vaccineNurse }
// Stand nearby without occupying a Hospital service tile.
Object.assign(vaccineNurse, { x: hospital.x - 2, y: hospital.y + 1 })
advance(vaccineState, .05)
assert.equal(hospital.vaccinations?.[0].remaining, 2)
assert.equal(vaccineState.protectionDoses, 2)
Object.assign(vaccineNurse, pausedForNurse)
advance(vaccineState, .05)
assert.equal(activeWorkCue(vaccineState, vaccineNurse)?.kind, 'protect')
assert.ok(saveOperation('vaccination-queued', vaccineState))
const resumedVaccination = restoreOperation('vaccination-queued', vaccineState.field)
const resumedHospital = resumedVaccination.structures.find(item => item.id === hospital.id)!
assert.equal(resumedHospital.vaccinations?.[0].id, patientJob)
const protectionFrames = new Set<number>([0])
const protectedCrew = resumedVaccination.crew.find(unit => unit.id === vaccinePatient.id)!
const resumedVaccinatingNurse = resumedVaccination.crew.find(unit => unit.id === vaccineNurse.id)!
for (let tick = 1; tick < nurseProtection.seconds * 20; tick++) {
  advance(resumedVaccination, .05)
  const cue = activeWorkCue(resumedVaccination, resumedVaccinatingNurse)
  assert.ok(cue && cue.kind === nurseProtection.clip)
  assert.equal(cue.contact, isProtected(resumedVaccination, protectedCrew))
  const frame = nurseProtectionFrame(cue.phase, cue.contact)
  assert.equal(frame === nurseProtection.contactFrame, cue.contact)
  protectionFrames.add(frame)
}
assert.deepEqual([...protectionFrames], Array.from({ length: nurseProtection.frames }, (_, frame) => frame))
assert.ok(isProtected(resumedVaccination, protectedCrew))
assert.equal(resumedVaccination.protectionDoses, 2)
assert.equal(resumedHospital.vaccinations?.length, 1)
cancelVaccinations(resumedVaccination, resumedHospital)
cancelVaccinations(resumedVaccination, resumedHospital)
assert.equal(resumedVaccination.protectionDoses, 3)
assert.ok(saveOperation('vaccination-complete', resumedVaccination))
const vaccineDone = restoreOperation('vaccination-complete', vaccineState.field)
const doseRecipient = vaccineDone.crew.find(unit => unit.id === protectedCrew.id)!
assert.equal(doseRecipient.protectedUntil, protectedCrew.protectedUntil)
assert.equal(vaccineDone.protectionDoses, 3)
const undosed = vaccineDone.crew.find(unit => unit.id === distant.id)!
const defendingRifleman = vaccineDone.crew.find(unit => unit.id === rifle.id)!
defendingRifleman.stance = 'passive'
Object.assign(doseRecipient, { x: 53.5, y: 78.5, stance: 'passive' })
Object.assign(undosed, { x: 48.5, y: 78.5, stance: 'passive' })
const protectedHp = doseRecipient.hp
const unprotectedHp = undosed.hp
vaccineDone.wraiths.push(
  { id: 'protected-hit', x: doseRecipient.x, y: doseRecipient.y, hp: 24, ward: 0, path: [], district: 'west-home' },
  { id: 'unprotected-hit', x: undosed.x, y: undosed.y, hp: 24, ward: 0, path: [], district: 'west-home' },
)
advance(vaccineDone, .05)
assert.equal(doseRecipient.hp, protectedHp - 1)
assert.equal(undosed.hp, unprotectedHp - 2)
assert.equal(hasAche(vaccineDone, doseRecipient), false)
assert.equal(hasAche(vaccineDone, undosed), true)
console.log('Verified Protection Dose production, eligibility, staffing pauses, checkpoint contact, refunds and combat protection.')

const medicalWork = deployOperation(createOperation(trainingFields[1]))
const nurseBuilder = medicalWork.crew.find(unit => unit.role === 'nurse')!
Object.assign(nurseBuilder, { x: 67.5, y: 75.5, ward: 100 })
assert.equal(place(medicalWork, 'clinic', foundation('clinic', { x: 71, y: 77 }, 0), [nurseBuilder.id]), '')
assert.equal(activeWorkCue(medicalWork, nurseBuilder), undefined)
for (let step = 0; step < 400 && !activeWorkCue(medicalWork, nurseBuilder); step++) advance(medicalWork, .05)
const medicalFrames = new Set<number>()
for (let step = 0; step < nurseBuild.cycleSeconds * 20; step++) {
  const cue = activeWorkCue(medicalWork, nurseBuilder)
  assert.ok(cue && cue.kind === nurseBuild.clip)
  const frame = nurseBuildFrame(cue.phase, cue.contact, false)
  if (cue.contact) assert.equal(frame, nurseBuild.contactFrame)
  medicalFrames.add(frame)
  advance(medicalWork, .05)
}
assert.deepEqual([...medicalFrames], Array.from({ length: nurseBuild.frames }, (_, frame) => frame))
const medicalFoundation = medicalWork.structures.at(-1)!
const interruptedWork = medicalFoundation.work
stopOrders(medicalWork, [nurseBuilder.id])
advance(medicalWork, .05)
assert.equal(activeWorkCue(medicalWork, nurseBuilder), undefined)
assert.equal(medicalFoundation.work, interruptedWork)
console.log('Verified all Nurse construction poses, mallet contact, and immediate interruption.')

const { engineerSiege, engineerSiegeFrame, spriteAtlas } = await import('../src/components/operations/spriteAtlas')
const { hostileOutpost, hostileTarget } = await import('../src/components/operations/operation')
const siegeField = deployOperation(createOperation(trainingFields[0]))
const enemyPost = siegeField.outpost!
assert.ok(enemyPost && siegeField.walk[tileIndex(enemyPost.x - 1, enemyPost.y - 1)] === false)
const siegeEngineer = siegeField.crew.find(unit => unit.role === 'engineer')!
const siegeRifleman = siegeField.crew.find(unit => unit.role === 'rifleman')!
for (const unit of siegeField.crew) unit.stance = 'passive'
assert.equal(combatProfile(siegeField, 'rifleman').damage, 5)
assert.equal(combatProfile(siegeField, 'rifleman', enemyPost).damage, 8)
assert.equal(combatProfile(siegeField, 'engineer', enemyPost).damage, 2)
const siegeShop = { ...foundation('workshop', { x: 56, y: 78 }, 0), kind: 'workshop' as const, id: 'siege-workshop',
  work: buildings.workshop.seconds, integrity: 100, ward: 0, patients: 0, care: 0, queue: [], samples: [], active: true }
siegeField.structures.push(siegeShop)
const preResearchStock = [...siegeField.stock]
upgrade(siegeField, siegeShop, 'breach')
assert.deepEqual(siegeField.stock, preResearchStock.map((amount, index) => amount - [24, 12, 4][index]))
for (let step = 0; step < 521; step++) advance(siegeField, .05)
assert.equal(combatProfile(siegeField, 'engineer', enemyPost).damage, 18)
assert.equal(combatProfile(siegeField, 'engineer').damage, 2)
Object.assign(siegeRifleman, { x: enemyPost.x - 7.5, y: enemyPost.y })
Object.assign(siegeEngineer, { x: enemyPost.x - 1.7, y: enemyPost.y })
attack(siegeField, [siegeEngineer.id, siegeRifleman.id], enemyPost)
advance(siegeField, .05)
assert.ok(siegeEngineer.pendingShot)
assert.ok(siegeRifleman.pendingShot)
const retaliation = siegeField.shots.find(shot => shot.hostile)
assert.ok(retaliation && retaliation.target === siegeEngineer.id)
assert.ok(saveOperation('outpost-counterfire', siegeField))
const restoredSiege = restoreOperation('outpost-counterfire', siegeField.field)
assert.equal(restoredSiege.walk[tileIndex(enemyPost.x - 1, enemyPost.y - 1)], false)
assert.deepEqual(restoredSiege.shots, siegeField.shots)
const seenSiegeFrames = new Set<number>()
const restoredEngineer = restoredSiege.crew.find(unit => unit.id === siegeEngineer.id)!
const initialOutpostHealth = enemyPost.hp
for (let step = 0; step < engineerSiege.windupSeconds * 20; step++) {
  advance(siegeField, .05)
  advance(restoredSiege, .05)
  const cue = activeWorkCue(siegeField, siegeEngineer)
  assert.ok(cue && cue.kind === engineerSiege.clip)
  assert.deepEqual(activeWorkCue(restoredSiege, restoredEngineer), cue)
  const frame = engineerSiegeFrame(cue.phase, cue.contact)
  assert.equal(frame === engineerSiege.impactFrame, cue.contact)
  if (!cue.contact) assert.ok(enemyPost.hp >= initialOutpostHealth - 8)
  seenSiegeFrames.add(frame)
}
assert.deepEqual([...seenSiegeFrames], Array.from({ length: engineerSiege.frames }, (_, frame) => frame))
assert.equal(engineerSiege.contactPoints.length, spriteAtlas.facings.length)
assert.equal(activeWorkCue(siegeField, siegeEngineer)?.kind, 'siege')
assert.equal(activeWorkCue(siegeField, siegeEngineer)?.contact, true)
assert.equal(siegeEngineer.hp, roles.engineer.hp - hostileOutpost.damage)
assert.equal(restoredSiege.crew.find(unit => unit.id === siegeEngineer.id)?.hp, siegeEngineer.hp)
assert.equal(enemyPost.hp, hostileOutpost.hp - 18 - 8)
assert.equal(restoredSiege.outpost?.hp, enemyPost.hp)
for (let step = 0; step < 400 && enemyPost.hp; step++) advance(siegeField, .05)
assert.equal(enemyPost.hp, 0)
assert.equal(hostileTarget(siegeField, enemyPost.id), undefined)
assert.equal(siegeField.walk[tileIndex(enemyPost.x - 1, enemyPost.y - 1)], true)
assert.ok(siegeField.timeline.some(entry => entry.text.includes('Raid Outpost destroyed')))
assert.ok(setPracticeRaidDelay(siegeField, 5))
for (let step = 0; step < 101; step++) advance(siegeField, .05)
assert.equal(siegeField.wraiths.length, 0)
assert.ok(saveOperation('outpost-destroyed', siegeField))
const clearedOutpost = restoreOperation('outpost-destroyed', siegeField.field)
assert.equal(clearedOutpost.outpost?.hp, 0)
assert.equal(clearedOutpost.walk[tileIndex(enemyPost.x - 1, enemyPost.y - 1)], true)
console.log('Verified Workshop breach research, Rifleman ground targeting, timed siege and counterfire across checkpoints, and raid suppression.')

const workField = deployOperation(createOperation(trainingFields[0]))
const [workPatient, , workEngineer, , workNurse] = workField.crew
Object.assign(workPatient, { x: 50.5, y: 76.5, hp: 25 })
Object.assign(workNurse, { x: 51.5, y: 76.5, ward: 100 })
workField.stock[1] = 1
treat(workField, [workNurse.id], workPatient)
advance(workField, .05)
assert.equal(activeWorkCue(workField, workNurse)?.kind, 'heal')
assert.equal(activeWorkCue(workField, workNurse)?.contact, false)
assert.equal(availableSupplies(workField), 0)
assert.equal(workField.stock[1], 1)
assert.equal(workPatient.hp, 25)
stopOrders(workField, [workNurse.id])
assert.equal(activeWorkCue(workField, workNurse), undefined)
assert.equal(availableSupplies(workField), 1)
treat(workField, [workNurse.id], workPatient)
advance(workField, .05)
workPatient.hp = maxHealth(workField, workPatient.role)
advance(workField, .05)
assert.equal(availableSupplies(workField), 1)
assert.equal(activeWorkCue(workField, workNurse), undefined)
workPatient.hp = 25
treat(workField, [workNurse.id], workPatient)
for (let step = 0; step < 29; step++) advance(workField, .05)
assert.equal(workPatient.hp, 25)
assert.equal(availableSupplies(workField), 0)
assert.ok(saveOperation('heal-at-contact', workField))
const workRestored = restoreOperation('heal-at-contact', workField.field)
assert.equal(availableSupplies(workRestored), 0)
assert.deepEqual(activeWorkCue(workRestored, workRestored.crew[4]), activeWorkCue(workField, workNurse))
for (const operation of [workField, workRestored]) {
  const nurse = operation.crew[4]
  advance(operation, .05)
  assert.equal(activeWorkCue(operation, nurse)?.contact, true)
  assert.equal(operation.stock[1], 0)
  assert.equal(operation.crew[0].hp, 40)
  assert.ok(saveOperation('heal-after-contact', operation))
  const restoredContact = restoreOperation('heal-after-contact', operation.field)
  assert.deepEqual(activeWorkCue(restoredContact, restoredContact.crew[4]), activeWorkCue(operation, nurse))
  advance(restoredContact, .05)
  assert.equal(restoredContact.stock[1], 0)
  assert.equal(restoredContact.crew[0].hp, 40)
  advance(operation, .05)
  assert.equal(operation.stock[1], 0)
  assert.equal(operation.crew[0].hp, 40)
}

const stoneWork = workField.terrain.sites.find(site => site.id === 'stone')!
order(workField, [workEngineer.id], stoneWork, stoneWork)
assert.equal(activeWorkCue(workField, workEngineer), undefined)
for (let step = 0; step < 400 && !activeWorkCue(workField, workEngineer); step++) advance(workField, .05)
assert.equal(activeWorkCue(workField, workEngineer)?.kind, 'mine')
assert.equal(workEngineer.load, undefined)
for (let step = 0; step < 200 && !workEngineer.load; step++) advance(workField, .05)
assert.equal(activeWorkCue(workField, workEngineer)?.contact, true)
assert.ok(workEngineer.load)
assert.ok(saveOperation('gather-after-contact', workField))
const gatherContactReplay = restoreOperation('gather-after-contact', workField.field)
assert.deepEqual(activeWorkCue(gatherContactReplay, gatherContactReplay.crew[2]), activeWorkCue(workField, workEngineer))
assert.deepEqual(gatherContactReplay.crew[2].load, workEngineer.load)
const buildingWork = deployOperation(createOperation(trainingFields[0]))
const builderUnit = buildingWork.crew.find(unit => unit.role === 'engineer')!
assert.equal(place(buildingWork, 'clinic', foundation('clinic', { x: 57, y: 76 }, 0), [builderUnit.id]), '')
assert.ok(builderUnit.path.length)
assert.equal(activeWorkCue(buildingWork, builderUnit), undefined)
for (let step = 0; step < 400 && !activeWorkCue(buildingWork, builderUnit); step++) advance(buildingWork, .05)
assert.equal(activeWorkCue(buildingWork, builderUnit)?.kind, 'build')
assert.ok(saveOperation('build-in-progress', buildingWork))
const buildReplay = restoreOperation('build-in-progress', buildingWork.field)
assert.deepEqual(activeWorkCue(buildReplay, buildReplay.crew[2]), activeWorkCue(buildingWork, builderUnit))
assert.ok(buildingWork.structures.at(-1)!.work > 0)
stopOrders(buildingWork, [builderUnit.id])
assert.equal(activeWorkCue(buildingWork, builderUnit), undefined)
console.log('Verified work cues at arrival, heal reservation cancellation and contact after restore, gather contact, and construction interruption.')

const { idleCycle, idleFrame, walkCycle, walkFrame } = await import('../src/components/operations/spriteAtlas')
const idleField = deployOperation(createOperation(trainingFields[0]))
const idleUnit = idleField.crew[0]
const idleFrames = new Set<number>()
for (let step = 0; step < idleCycle.frames * idleCycle.frameMs / 50; step++) {
  idleFrames.add(idleFrame(idleField.time, idleUnit.id))
  advance(idleField, .05)
}
assert.equal(idleFrames.size, idleCycle.frames)
assert.notEqual(idleFrame(idleField.time, idleUnit.id), idleFrame(idleField.time, idleField.crew[1].id))
assert.ok(saveOperation('atlas-idle', idleField))
const idleReplay = restoreOperation('atlas-idle', idleField.field)
assert.equal(idleFrame(idleReplay.time, idleReplay.crew[0].id), idleFrame(idleField.time, idleUnit.id))

const carryField = deployOperation(createOperation(trainingFields[0]))
const crewCarrier = carryField.crew[0]
const crewCache = carryField.terrain.sites.find(site => site.id === 'materials')!
const crewPickup = accessCells(crewCache)[0]
Object.assign(crewCarrier, { x: crewPickup.x + .5, y: crewPickup.y + .5 })
carryField.caches.materials = 12
const depositedBefore = carryField.stock[0]
const timberBefore = carryField.materialStock.timber
order(carryField, [crewCarrier.id], crewCache, crewCache)
for (let step = 0; step < 180 && !crewCarrier.movedAt; step++) advance(carryField, .05)
assert.ok(crewCarrier.movedAt && crewCarrier.stride)
assert.deepEqual(crewCarrier.load, { resource: 0, amount: 12, material: 'timber' })
assert.equal(carryField.stock[0], depositedBefore)
assert.ok(saveOperation('field-crew-carry', carryField))
const carryReplay = restoreOperation('field-crew-carry', carryField.field)
const replayCarrier = carryReplay.crew[0]
assert.equal(replayCarrier.movedAt, crewCarrier.movedAt)
const loadedFrames = new Set<number>()
for (let step = 0; step < 600 && crewCarrier.load; step++) {
  assert.deepEqual(replayCarrier.load, crewCarrier.load)
  assert.deepEqual(replayCarrier.path, crewCarrier.path)
  assert.equal(replayCarrier.facing, crewCarrier.facing)
  assert.equal(replayCarrier.stride, crewCarrier.stride)
  assert.equal(carryReplay.stock[0], depositedBefore)
  if (crewCarrier.path.length) loadedFrames.add(walkFrame(crewCarrier.stride))
  advance(carryField, .05)
  advance(carryReplay, .05)
}
assert.equal(loadedFrames.size, walkCycle.frames)
for (const run of [carryField, carryReplay]) {
  assert.equal(run.crew[0].load, undefined)
  assert.equal(run.stock[0], depositedBefore + 12)
  assert.equal(run.materialStock.timber, timberBefore + 12)
  const handoff = activeWorkCue(run, run.crew[0])
  assert.equal(handoff?.kind, 'unload')
  assert.equal(handoff?.contact, true)
  assert.deepEqual(handoff?.cargo, { resource: 0, amount: 12, material: 'timber' })
  assert.ok(saveOperation('after-timber-contact', run))
  const resumed = restoreOperation('after-timber-contact', run.field)
  assert.deepEqual(activeWorkCue(resumed, resumed.crew[0]), handoff)
  for (let tick = 0; tick < 5; tick++) advance(resumed, .05)
  assert.equal(activeWorkCue(resumed, resumed.crew[0]), undefined)
  assert.equal(resumed.stock[0], depositedBefore + 12)
  assert.equal(resumed.materialStock.timber, timberBefore + 12)
  advance(run, .05)
  assert.equal(run.stock[0], depositedBefore + 12)
}
console.log('Verified loaded walk and unload contact across reload with a single Field Crew timber deposit.')

const atlasDirections = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]]
assert.deepEqual(atlasDirections.map(([x, y]) => spriteFacing({ x: 10, y: 10 }, { x: 10 + x, y: 10 + y })),
  [0, 1, 2, 3, 4, 5, 6, 7])
const atlasMovement = deployOperation(createOperation(trainingFields[0]))
const atlasRifleman = atlasMovement.crew.find(unit => unit.role === 'rifleman')!
Object.assign(atlasRifleman, { x: 43.5, y: 48.5, path: [{ x: 45.5, y: 48.5 }] })
advance(atlasMovement, .05)
assert.equal(atlasRifleman.facing, 7)
assert.ok(saveOperation('atlas-facing', atlasMovement))
assert.equal(restoreOperation('atlas-facing', atlasMovement.field).crew.find(unit => unit.id === atlasRifleman.id)?.facing, 7)
console.log('Verified all eight projected atlas rows and checkpoint facing.')

const { mixedMaterials, productionAvailability } = await import('../src/components/operations/operation')
assert.ok(saveOperation('old-material-stock', quarry))
const oldStockKey = [...values.keys()].find(key => key.includes('"old-material-stock"'))!
const oldStockSave = JSON.parse(values.get(oldStockKey)!)
delete oldStockSave.state.materialStock
values.set(oldStockKey, JSON.stringify(oldStockSave))
const oldStock = restoreOperation('old-material-stock', quarry.field)
assert.deepEqual(oldStock.stock, quarry.stock)
assert.equal(mixedMaterials(oldStock), quarry.stock[0])
assert.deepEqual(oldStock.materialStock, { timber: 0, stone: 0, metal: 0 })
assert.equal(productionAvailability(oldStock, clinicSupply, 'kits'), 'Insufficient timber')
const typedBuild = deployOperation(createOperation(trainingFields[0]))
const typedBuilder = typedBuild.crew.find(unit => unit.role === 'engineer')!
typedBuild.materialStock = { timber: 20, stone: 20, metal: 20 }
typedBuild.stock[0] = 60
assert.equal(place(typedBuild, 'clinic', foundation('clinic', { x: 57, y: 76 }, false), [typedBuilder.id]), '')
assert.ok(typedBuild.materialStock.stone < 20)
assert.ok(saveOperation('typed-foundation', typedBuild))
const restoredTypedBuild = restoreOperation('typed-foundation', typedBuild.field)
cancelFoundation(restoredTypedBuild, restoredTypedBuild.structures.at(-1)!)
assert.deepEqual(restoredTypedBuild.materialStock, { timber: 20, stone: 20, metal: 20 })
assert.equal(restoredTypedBuild.stock[0], 60)
console.log('Verified legacy material migration and exact typed foundation refunds after reload.')

const { crewReaction } = await import('../src/components/operations/operation')
const reactionField = deployOperation(createOperation(trainingFields[2]))
const reactionRifleman = reactionField.crew.find(unit => unit.role === 'rifleman')!
Object.assign(reactionRifleman, { x: 38.5, y: 46.5, hp: 4, stance: 'passive', facing: 7 })
const reactionEnemy = { id: 'reaction-test', x: 39, y: 46.5, hp: 24, ward: 0, path: [], district: 'west-home', nextRouteAt: 200 }
reactionField.wraiths.push(reactionEnemy)
advance(reactionField, .05)
assert.equal(reactionRifleman.hp, 2)
assert.deepEqual(crewReaction(reactionField, reactionRifleman), { clip: 'hit', frame: 0 })
advance(reactionField, .05)
assert.deepEqual(crewReaction(reactionField, reactionRifleman), { clip: 'hit', frame: 1 })
reactionEnemy.ward = 0
advance(reactionField, .05)
assert.equal(reactionRifleman.hp, 0)
assert.deepEqual(crewReaction(reactionField, reactionRifleman), { clip: 'downed', frame: 0 })
assert.ok(saveOperation('downed-animation', reactionField))
const restoredReaction = restoreOperation('downed-animation', reactionField.field)
const restoredCasualty = restoredReaction.crew.find(unit => unit.id === reactionRifleman.id)!
for (let tick = 0; tick < 12; tick++) {
  assert.deepEqual(crewReaction(restoredReaction, restoredCasualty), crewReaction(reactionField, reactionRifleman))
  advance(reactionField, .05)
  advance(restoredReaction, .05)
}
assert.deepEqual(crewReaction(restoredReaction, restoredCasualty), { clip: 'downed', frame: 3 })
restoredCasualty.hitAt = undefined
assert.deepEqual(crewReaction(restoredReaction, restoredCasualty), { clip: 'downed', frame: 3 })
console.log('Verified hit and downed frames from actual damage and checkpoint restore.')

const { assignFieldDuty } = await import('../src/components/operations/operation')
const patrolField = deployOperation(createOperation(trainingFields[2]))
const fieldGuard = patrolField.crew.find(unit => unit.role === 'rifleman')!
const escorted = patrolField.crew.find(unit => unit.role === 'nurse')!
Object.assign(fieldGuard, { x: 40.5, y: 45.5 })
Object.assign(escorted, { x: 40.5, y: 47.5 })
assert.equal(assignFieldDuty(patrolField, [escorted.id], 'patrol', { x: 46, y: 45 }), false)
assert.equal(assignFieldDuty(patrolField, [fieldGuard.id], 'escort', fieldGuard, fieldGuard.id), false)
assert.ok(assignFieldDuty(patrolField, [fieldGuard.id], 'patrol', { x: 46, y: 45 }))
const patrolEnemy = { id: 'patrol-threat', x: 46.5, y: 45.5, hp: 8, ward: 20, path: [], district: 'west-home', nextRouteAt: 100 }
patrolField.wraiths.push(patrolEnemy)
for (let step = 0; step < 40 && patrolEnemy.hp > 0; step++) advance(patrolField, .05)
assert.equal(patrolEnemy.hp, 0)
assert.equal(fieldGuard.x, 40.5, 'patrol holds position while firing')
assert.ok(saveOperation('rifleman-patrol', patrolField))
const patrolReplay = restoreOperation('rifleman-patrol', patrolField.field)
const restoredGuard = patrolReplay.crew.find(unit => unit.id === fieldGuard.id)!
let reachedFarEnd = false
for (let step = 0; step < 210; step++) {
  advance(patrolField, .05)
  advance(patrolReplay, .05)
  assert.deepEqual(restoredGuard.task, fieldGuard.task)
  assert.equal(restoredGuard.x, fieldGuard.x)
  if (fieldGuard.x > 46) reachedFarEnd = true
  if (reachedFarEnd && fieldGuard.x < 41) break
}
assert.ok(reachedFarEnd && fieldGuard.x < 41, 'patrol returns after reaching the far endpoint')
assert.ok(assignFieldDuty(patrolField, [fieldGuard.id], 'escort', escorted, escorted.id, true))
assert.equal(fieldGuard.orders?.[0]?.action, 'escort')
order(patrolField, [escorted.id], { x: 50, y: 47 })
for (let step = 0; step < 300; step++) advance(patrolField, .05)
assert.equal(fieldGuard.task?.kind, 'escort')
assert.ok(Math.hypot(fieldGuard.x - escorted.x, fieldGuard.y - escorted.y) <= 2)
const escortEnemy = { ...patrolEnemy, id: 'escort-threat', x: fieldGuard.x + 4, y: fieldGuard.y, hp: 8 }
patrolField.wraiths.push(escortEnemy)
for (let step = 0; step < 40 && escortEnemy.hp > 0; step++) advance(patrolField, .05)
assert.equal(escortEnemy.hp, 0, 'an escort defends its ally')
assert.equal(fieldGuard.task?.target, escorted.id)
assert.ok(saveOperation('rifleman-escort', patrolField))
const restoredDuty = restoreOperation('rifleman-escort', patrolField.field)
assert.equal(restoredDuty.crew.find(unit => unit.id === fieldGuard.id)?.task?.target, escorted.id)
escorted.hp = 0
advance(patrolField, .05)
assert.equal(fieldGuard.task, undefined)
assert.equal(fieldGuard.path.length, 0)
console.log('Verified Rifleman patrol combat, returning route, queued escort, and checkpoint continuity.')

const { isCharted } = await import('../src/components/operations/reconnaissance')
const reconField = deployOperation(createOperation(trainingFields[2]))
const reconRifleman = reconField.crew.find(unit => unit.role === 'rifleman')!
const reconWorker = reconField.crew[0]
Object.assign(reconRifleman, { x: 40.5, y: 45.5 })
Object.assign(reconWorker, { x: 40.5, y: 47.5 })
const reconGoal = { x: 46, y: 45 }
const workerGoal = { x: 50, y: 47 }
const distantSector = { x: 58.5, y: 43.5 }
assert.equal(isCharted(reconField.explored, distantSector), false)
assert.equal(assignFieldDuty(reconField, [reconWorker.id], 'scout', reconGoal), false)
order(reconField, [reconWorker.id], workerGoal)
order(reconField, [reconRifleman.id], { x: 42, y: 45 })
assert.ok(assignFieldDuty(reconField, [reconRifleman.id], 'scout', reconGoal, undefined, true))
assert.equal(reconRifleman.orders?.[0]?.action, 'scout')
for (let step = 0; step < 140 && reconRifleman.task?.kind !== 'scout'; step++) advance(reconField, .05)
assert.equal(reconRifleman.task?.kind, 'scout')
assert.ok(saveOperation('reconnaissance', reconField))
const reconReplay = restoreOperation('reconnaissance', reconField.field)
assert.equal(reconReplay.crew.find(unit => unit.id === reconRifleman.id)?.task?.kind, 'scout')
for (let step = 0; step < 200; step++) {
  advance(reconField, .05)
  advance(reconReplay, .05)
}
assert.deepEqual(reconField.explored, reconReplay.explored)
assert.ok(isCharted(reconField.explored, distantSector), 'extended Scout sight reaches beyond passive Rifleman sight')
assert.ok(isCharted(reconField.explored, { x: 52.5, y: 52.5 }), 'ordinary worker movement charts nearby ground')
assert.equal(reconRifleman.task, undefined, 'scouting finishes at its destination')
assert.equal(reconRifleman.x, reconGoal.x + .5)
order(reconField, [reconRifleman.id], { x: 40, y: 45 })
for (let step = 0; step < 150; step++) advance(reconField, .05)
assert.ok(isCharted(reconField.explored, distantSector), 'surveyed terrain remains charted after returning')
const reconKey = 'plaguepatrol:operation:' + JSON.stringify(['reconnaissance', reconField.field.id])
const previousReconSave = JSON.parse(localStorage.getItem(reconKey)!)
delete previousReconSave.state.exploration
localStorage.setItem(reconKey, JSON.stringify(previousReconSave))
const migratedRecon = restoreOperation('reconnaissance', reconField.field)
assert.ok(isCharted(migratedRecon.explored, migratedRecon.crew.find(unit => unit.id === reconRifleman.id)!))
assert.equal(migratedRecon.time, previousReconSave.state.time)
console.log('Verified Scout queue, passive crew exploration, checkpoint replay, and legacy exploration migration.')

const sightField = deployOperation(createOperation(trainingFields[0]))
const sightBarracks = { ...foundation('barracks', { x: 58, y: 76 }, 0), kind: 'barracks' as const, id: 'sight-barracks',
  work: buildings.barracks.seconds, integrity: 100, ward: 0, patients: 0, care: 0, queue: [], samples: [], active: false }
sightField.structures.push(sightBarracks)
const stockBeforeSights = [...sightField.stock]
const upgradeCost = [18, 12, 4]
upgrade(sightField, sightField.structures[0], 'sight')
assert.deepEqual(sightField.stock, stockBeforeSights)
upgrade(sightField, sightBarracks, 'sight')
assert.deepEqual(sightField.stock, stockBeforeSights.map((amount, index) => amount - upgradeCost[index]))
const cancelledSightJob = sightBarracks.research!.id
cancelResearch(sightField, sightBarracks, cancelledSightJob)
assert.deepEqual(sightField.stock, stockBeforeSights)
upgrade(sightField, sightBarracks, 'sight')
const currentSightJob = sightBarracks.research!.id
assert.notEqual(currentSightJob, cancelledSightJob)
cancelResearch(sightField, sightBarracks, cancelledSightJob)
assert.equal(sightBarracks.research?.id, currentSightJob)
assert.deepEqual(sightField.stock, stockBeforeSights.map((amount, index) => amount - upgradeCost[index]))
const airProfileBefore = combatProfile(sightField, 'rifleman')
const groundProfileBefore = combatProfile(sightField, 'rifleman', sightField.outpost)
for (let step = 0; step < 479; step++) advance(sightField, .05)
assert.deepEqual(combatProfile(sightField, 'rifleman'), airProfileBefore)
assert.ok(saveOperation('barracks-sights', sightField))
const sightReplay = restoreOperation('barracks-sights', sightField.field)
assert.equal(sightReplay.structures.find(item => item.id === sightBarracks.id)?.research?.id, currentSightJob)
const sightSaveKey = 'plaguepatrol:operation:' + JSON.stringify(['barracks-sights', sightField.field.id])
const legacySightSave = JSON.parse(localStorage.getItem(sightSaveKey)!)
delete legacySightSave.state.structures.find((item: { id: string }) => item.id === sightBarracks.id).research.id
localStorage.setItem(sightSaveKey, JSON.stringify(legacySightSave))
const legacySightReplay = restoreOperation('barracks-sights', sightField.field)
assert.equal(legacySightReplay.structures.find(item => item.id === sightBarracks.id)?.research?.id, 'legacy-research-sight-barracks-sight')
for (const operation of [sightField, sightReplay, legacySightReplay]) {
  advance(operation, .05)
  assert.deepEqual(combatProfile(operation, 'rifleman'), { ...airProfileBefore, range: 7 })
  assert.deepEqual(combatProfile(operation, 'rifleman', operation.outpost), { ...groundProfileBefore, range: 9 })
  advance(operation, .05)
  assert.deepEqual(operation.upgrades, ['sight'])
  operation.upgrades.push('lantern')
  assert.equal(combatProfile(operation, 'rifleman', operation.outpost).range, 9)
}
const calibratedRifleman = sightReplay.crew.find(unit => unit.role === 'rifleman')!
Object.assign(calibratedRifleman, { x: 59.5, y: 77.5, stance: 'passive' })
const beyondOriginalRange = { id: 'sight-test', x: 66, y: 77.5, hp: 14, ward: 10, path: [], district: 'west-home' }
sightReplay.wraiths.push(beyondOriginalRange)
attack(sightReplay, [calibratedRifleman.id], beyondOriginalRange)
advance(sightReplay, .05)
assert.equal(calibratedRifleman.path.length, 0, 'calibrated Rifleman can fire past the original air range without moving')
assert.equal(calibratedRifleman.pendingShot?.target, beyondOriginalRange.id)
console.log('Verified Barracks sights reserve and refund costs, apply on the completion tick across reload, and retain legacy ground range.')

const lanternField = deployOperation(createOperation(trainingFields[0]))
const lanternCommand = lanternField.structures.find(item => item.kind === 'command')!
const lanternRifleman = lanternField.crew.find(unit => unit.role === 'rifleman')!
const riflemanHp = lanternRifleman.hp
lanternField.confirmed.push('survey-west')
upgrade(lanternField, lanternCommand, 'lantern')
assert.ok(lanternCommand.research)
lanternCommand.research.remaining = .05
const completedLanternJob = { ...lanternCommand.research }
advance(lanternField, .05)
assert.equal(lanternRifleman.hp, riflemanHp + 15)
lanternCommand.research = completedLanternJob
assert.ok(saveOperation('repeated-lantern', lanternField))
const repeatedLantern = restoreOperation('repeated-lantern', lanternField.field)
advance(repeatedLantern, .05)
assert.deepEqual(repeatedLantern.upgrades, ['lantern'])
assert.equal(repeatedLantern.crew.find(unit => unit.id === lanternRifleman.id)?.hp, riflemanHp + 15)
assert.equal(repeatedLantern.structures.find(item => item.id === lanternCommand.id)?.research, undefined)
console.log('Verified stale research cancellation, legacy job identity, and single application of the Lantern health bonus.')
