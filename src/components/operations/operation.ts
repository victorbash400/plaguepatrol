import { revealTerrain } from './reconnaissance'
import { simulationStepMs } from './operationClock'
import { layoutForField, type Layout } from './geography'
import type { Battlefield, Position } from '../battle/battlefield'
import { accessCells, batchMovementPaths, canReachEvery, canTravelStraight, cartWalkMask, elevationAt, entranceCells, findPath, floodLowCrossing, inside, makeTerrain, makeWalkMask, mapSize, movementPath, occupies, origin, siteOccupied, sitesNear, spriteFacing, tileIndex, type Facing, type Footprint, type Site } from './terrain'
import { engineerSiege, nurseBuild, nurseProtection, patientAdmission, patientCare, reactionCycle, riflemanShot, walkCycle, workCycles } from './spriteAtlas'

export const difficulties = {
  story: { label: 'Story', stockScale: 1.25, escalation: 240, warning: 60, waveInterval: 100, extraDistrict: false },
  standard: { label: 'Standard', stockScale: 1, escalation: 180, warning: 45, waveInterval: 75, extraDistrict: false },
  veteran: { label: 'Veteran', stockScale: 1, escalation: 150, warning: 30, waveInterval: 50, extraDistrict: true },
} as const
export type Difficulty = keyof typeof difficulties
export const floodAt = 480

export const districtForSite = (id: string) => id.startsWith('survey-') ? id.slice(7) + '-home' : id
export const districtName = (id: string) => id[0].toUpperCase() + id.slice(1, -5)

type Ending = 'evacuated' | 'crew-down'
type FieldEvent = { at: number; text: string }
type Stock = [number, number, number]
const materialKinds = ['stone', 'metal', 'timber'] as const
type Material = typeof materialKinds[number]
type MaterialReceipt = Partial<Record<Material, number>>
export const roles = {
  crew: { hp: 70, name: 'Field Crew', art: 'crew-worker', cost: [0, 16, 0], seconds: 14, speed: 2.5 },
  gatherer: { hp: 65, name: 'Resource Gatherer', art: 'crew-runner', cost: [0, 14, 0], seconds: 16, speed: 2.8 },
  engineer: { hp: 90, name: 'Engineer', art: 'crew-engineer', cost: [12, 20, 0], seconds: 24, speed: 2.3 },
  nurse: { hp: 68, name: 'Field Nurse', art: 'crew-nurse', cost: [0, 22, 8], seconds: 25, speed: 2.5 },
  rifleman: { hp: 78, name: 'Patrol Rifleman', art: 'crew-rifleman', cost: [14, 24, 4], seconds: 27, speed: 2.4 },
} as const
export type Role = keyof typeof roles

export const legacyRoles = {
  scout: { role: 'rifleman', hp: 60, cost: [0, 18, 0], seconds: 18 },
  liaison: { role: 'nurse', hp: 65, cost: [0, 22, 4], seconds: 22 },
  technician: { role: 'crew', hp: 75, cost: [0, 18, 10], seconds: 25 },
  runner: { role: 'gatherer', hp: 75, cost: [10, 18, 0], seconds: 20 },
  wash: { role: 'engineer', hp: 78, cost: [10, 20, 8], seconds: 24 },
  ipc: { role: 'nurse', hp: 72, cost: [0, 20, 12], seconds: 28 },
  lab: { role: 'engineer', hp: 58, cost: [0, 20, 10], seconds: 26 },
  animal: { role: 'engineer', hp: 72, cost: [0, 20, 8], seconds: 25 },
  escort: { role: 'rifleman', hp: 110, cost: [8, 18, 0], seconds: 20 },
} as const satisfies Record<string, { role: Role; hp: number; cost: readonly number[]; seconds: number }>

export const buildings = {
  command: { name: 'Command Post', width: 4, height: 3, cost: [45, 12, 0], seconds: 32, art: 'command-post', trains: ['crew', 'gatherer'], capacity: 4 },
  quarters: { name: 'Crew Quarters', width: 3, height: 2, cost: [25, 8, 0], seconds: 22, art: 'stone-house', trains: [], capacity: 6 },
  depot: { name: 'Depot', width: 3, height: 2, cost: [22, 6, 0], seconds: 20, art: 'field-depot', trains: ['gatherer'], capacity: 0 },
  clinic: { name: 'Clinic', width: 4, height: 3, cost: [35, 18, 8], seconds: 32, art: 'tent', trains: ['nurse'], capacity: 0 },
  outreach: { name: 'Outreach Station', width: 3, height: 2, cost: [18, 10, 0], seconds: 20, art: 'lantern', trains: [], capacity: 0 },
  workshop: { name: 'Workshop', width: 4, height: 3, cost: [32, 10, 4], seconds: 30, art: 'engineering-workshop', trains: ['engineer'], capacity: 0 },
  lab: { name: 'Field Lab', width: 3, height: 3, cost: [27, 12, 8], seconds: 28, art: 'field-lab', trains: [], capacity: 0 },
  vector: { name: 'Vector Workshop', width: 3, height: 3, cost: [24, 10, 8], seconds: 26, art: 'vector-workshop', trains: [], capacity: 0 },
  water: { name: 'Safe-water Point', width: 2, height: 2, cost: [12, 8, 4], seconds: 18, art: 'water-point', trains: [], capacity: 0 },
  annex: { name: 'Referral Annex', width: 3, height: 3, cost: [24, 10, 8], seconds: 26, art: 'tent', trains: [], capacity: 0 },
  environmental: { name: 'Environmental Service Station', width: 2, height: 2, cost: [10, 6, 4], seconds: 16, art: 'environmental-station', trains: [], capacity: 0 },
  immunization: { name: 'Immunization Post', width: 3, height: 2, cost: [16, 10, 8], seconds: 18, art: 'immunization-post', trains: [], capacity: 0 },
  lantern: { name: 'Lantern Tower', width: 2, height: 2, cost: [18, 4, 4], seconds: 18, art: 'lantern', trains: [], capacity: 0 },
  sentry: { name: 'Sentry Turret', width: 2, height: 2, cost: [32, 12, 4], seconds: 24, art: 'sentry-turret', trains: [], capacity: 0 },
  skyward: { name: 'Skyward Turret', width: 2, height: 2, cost: [26, 12, 12], seconds: 26, art: 'skyward-turret', trains: [], capacity: 0 },
  garden: { name: 'Supply Garden', width: 3, height: 2, cost: [16, 4, 0], seconds: 18, art: 'water-point', trains: [], capacity: 0 },
  barrier: { name: 'Barricade', width: 1, height: 1, cost: [5, 0, 0], seconds: 5, art: 'barricade', trains: [], capacity: 0 },
  gate: { name: 'Patrol Gate', width: 1, height: 1, cost: [12, 0, 0], seconds: 8, art: 'barricade', trains: [], capacity: 0 },
  barracks: { name: 'Patrol Barracks', width: 4, height: 3, cost: [36, 18, 4], seconds: 34, art: 'patrol-barracks', trains: ['rifleman'], capacity: 0 },
} as const satisfies Record<string, { name: string; width: number; height: number; cost: readonly number[]; seconds: number; art: string; trains: readonly Role[]; capacity: number }>
export type BuildingKind = keyof typeof buildings
export const lanternRange = 6
const turretProfiles = {
  lantern: { range: lanternRange, damage: 4, cooldown: 4, airborne: false },
  sentry: { range: 8, damage: 6, cooldown: 2.5, airborne: false },
  skyward: { range: 7, damage: 5, cooldown: 2.7, airborne: true },
} as const
export function turretProfile(kind: BuildingKind) {
  return kind === 'lantern' || kind === 'sentry' || kind === 'skyward' ? turretProfiles[kind] : undefined
}

export const cargoNames = ['materials', 'supplies', 'kits', 'herbs'] as const

export const recipes = {
  provisions: { name: 'Harvest provisions', facility: 'garden', cost: [0, 0, 0], seconds: 35, resource: 1, output: 10, herbs: 0, outputName: 'Supplies', target: 'Field inventory' },
  kits: { name: 'Pack care kits', facility: 'clinic', cost: [4, 8, 0], seconds: 24, resource: 2, output: 6, herbs: 0, outputName: 'Kits', target: 'Wounded crew' },
  protection: { name: 'Pack Protection Doses', facility: 'clinic', cost: [0, 4, 2], seconds: 20, resource: null, output: 4, herbs: 2, outputName: 'Protection Doses', target: 'Unprotected crew near Hospital' },
  relief: { name: 'Pack relief supplies', facility: 'clinic', cost: [0, 4, 0], seconds: 16, resource: null, output: 3, herbs: 3, outputName: 'Relief Packs', target: 'Crew with Ache' },
} as const
type Recipe = keyof typeof recipes
type ProductionJob = { id: string; recipe: Recipe; remaining: number; materialsPaid?: MaterialReceipt }
export const maxWallPieces = 12
export const upgrades = {
  harness: { name: 'Load Harness', facility: 'command', cost: [12, 10, 4], seconds: 22, technical: false },
  sight: { name: 'Calibrated Rifle Sights', facility: 'barracks', cost: [18, 12, 4], seconds: 24, technical: false },
  optics: { name: 'Field Optics', facility: 'command', cost: [12, 10, 4], seconds: 22, technical: false },
  satchel: { name: 'Expanded Satchel', facility: 'clinic', cost: [12, 10, 4], seconds: 22, technical: false },
  axle: { name: 'Reinforced Axle', facility: 'depot', cost: [10, 12, 6], seconds: 30, technical: true },
  breach: { name: 'Breach Tools', facility: 'workshop', cost: [24, 12, 4], seconds: 26, technical: false },
  fittings: { name: 'Sealed Fittings', facility: 'workshop', cost: [10, 12, 6], seconds: 30, technical: true },
  hospital: { name: 'Upgrade to Hospital', facility: 'clinic', cost: [30, 18, 8], seconds: 32, technical: true },
  workflow: { name: 'Protected Workflow', facility: 'clinic', cost: [10, 12, 6], seconds: 30, technical: true },
  bench: { name: 'Parallel Bench', facility: 'lab', cost: [10, 12, 6], seconds: 30, technical: true },
  lantern: { name: 'Reinforced Lantern', facility: 'command', cost: [10, 12, 6], seconds: 30, technical: true },
  perimeter: { name: 'Expand Perimeter', facility: 'command', cost: [35, 18, 0], seconds: 24, technical: false },
  shelters: { name: 'Reinforce Shelters', facility: 'command', cost: [24, 12, 0], seconds: 20, technical: false },
} as const
type Upgrade = keyof typeof upgrades
type Task = { patrol?: { from: Position; to: Position }; careEvent?: string; automaticCare?: true; kitClinic?: string; patient?: Position & { facing: number; stride: number }; careReserved?: boolean; kind: 'move' | 'scout' | 'patrol' | 'escort' | 'advance' | 'attack' | 'heal' | 'haul' | 'deliver' | 'food-pickup' | 'food-deliver' | 'build' | 'survey' | 'visit' | 'referral' | 'recover' | 'repair' | 'sample' | 'specimen' | 'activate' | 'habitat'; target?: string; district?: string; elapsed: number; depot?: string; arrived?: number; waiting?: boolean; retryPickupAt?: number; failedApproaches?: number; resumeAdvance?: Position }
type FieldDuty = 'scout' | 'patrol' | 'escort'
type Command = { point: Position; target?: string; action?: 'attack' | 'heal' | 'advance' | 'construct' | FieldDuty }
export type Cargo = { resource: number; amount: number; material?: Material }
type DroppedCargo = Site & Cargo & { kind: 'cargo' }
export type Stance = 'hold' | 'pursue' | 'passive'
type PendingShot = { id?: string; target: string; releaseAt: number }
type Shot = { airborne?: boolean; hostile?: true; id?: string; target: string; impactAt: number; launchedAt: number; from: Position; to: Position; damage: number }
export const shotImpactSeconds = .2
type ShotImpact = Position & { at: number; target: 'crew' | 'ground' | 'air' | 'outpost'; hostile: boolean }
export const workKinds = ['siege', 'protect', 'heal', 'build', 'repair', 'chop', 'mine', 'harvest', 'collect', 'unload', 'activate'] as const
type WorkKind = typeof workKinds[number]
type WorkCue = { kind: WorkKind; target: Position; at: number; phase: number; contact: boolean; cargo?: Cargo }
type Crew = Position & { protectedUntil?: number; hitAt?: number; workCue?: WorkCue; acheUntil?: number; reliefUntil?: number; pendingShot?: PendingShot; id: string; role: Role; path: Position[]; task?: Task; load?: Cargo; morale: number; hp: number; ward: number; guardUntil?: number; strikeAt?: number; strikeAirborne?: boolean; strikeTarget?: Position; stride?: number; movedAt?: number; facingLeft?: boolean; facing?: number; stance?: Stance; guardPost?: Position; retreat?: boolean; resume?: Position; orders?: Command[] }
type Training = { id: string; materialsPaid?: MaterialReceipt; role: Role; remaining: number; paid?: Stock; duration?: number }
type Vaccination = { id: string; patient: string; remaining: number }
type Building = Footprint & { hospital?: true; vaccinations?: Vaccination[]; admission?: { at: number; from: Position; to: Position }; dischargedAt?: number; materialsPaid?: MaterialReceipt; id: string; kind: BuildingKind; work: number; queue: Training[]; integrity: number; ward: number; patients: number; care: number; samples: string[]; appointments?: { district: string; remaining: number }[]; active: boolean; research?: { id: string; upgrade: Upgrade; remaining: number; materialsPaid?: MaterialReceipt }; rally?: Position; rallyTarget?: string; rallyOrders?: Command[]; production?: ProductionJob[]; shotAt?: number; shotTarget?: Position }
type Wraith = Position & { id: string; hp: number; ward: number; path: Position[]; district: string; nextRouteAt?: number }
type Outpost = Position & { id: 'hostile-outpost'; hp: number; nextShotAt: number }
type CombatTarget = Wraith | Outpost
export const hostileOutpost = { id: 'hostile-outpost', name: 'Raid Outpost', art: 'hostile-outpost', hp: 96, range: 6, damage: 5, cooldown: 3 } as const
type District = { id: string; fleaControlled: boolean; lotHeld?: boolean; replacementDelivered?: boolean; outreach?: number; immunizationDue?: number; habitat: number; pressure: number; coverage: number; trust: number; referrals: number }

type Playbook = {
  action: string
  lesson: string
  lead: Role
  site: 'home' | 'survey'
  kits: number
  duration: number
  source: string
  facility?: BuildingKind
  evidence?: boolean
  pathway?: 'container' | 'contact' | 'immunization' | 'food'
  maturity?: number
}

const protectedCare: Playbook = {
  action: 'Set up protected referrals', lesson: 'Use protected care and contact follow-up to interrupt exposure.',
  lead: 'nurse', site: 'home', kits: 2, duration: 150, facility: 'annex', pathway: 'contact', source: 'https://www.who.int/news-room/fact-sheets/detail/marburg-virus-disease',
}
const aedes: Playbook = {
  action: 'Cover water-holding containers', lesson: 'Aedes source control starts at water-holding containers near homes.',
  lead: 'crew', site: 'survey', kits: 2, duration: 180, source: 'https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue',
}
const vaccination: Playbook = {
  action: 'Book immunization appointments', lesson: 'Outreach connects households to a staffed immunization post. Protection follows the appointment and a maturation interval.',
  lead: 'nurse', site: 'home', kits: 3, duration: 240, facility: 'immunization', pathway: 'immunization', maturity: 30, source: 'https://www.who.int/news-room/fact-sheets/detail/measles',
}
const investigation: Playbook = {
  action: 'Complete an evidence handover', lesson: 'Keep possible exposures separate from verified findings. Survey and brief each priority district.',
  lead: 'nurse', site: 'home', kits: 0, duration: 0, source: '', evidence: true,
}
const playbooks: Record<string, Playbook> = {
  dengue: { ...aedes, pathway: 'container' },
  chikungunya: { ...aedes, pathway: 'container', source: 'https://www.who.int/news-room/fact-sheets/detail/chikungunya' },
  plague: { ...aedes, site: 'home', action: 'Secure rodent access', lesson: 'Flea control comes before rodent control in the flea-associated scenario.',
    source: 'https://www.who.int/news-room/fact-sheets/detail/plague' },
  cholera: { ...aedes, action: 'Connect safe-water service', lesson: 'Trace the contaminated source and provide an alternative safe-water service.',
    lead: 'engineer', facility: 'water', source: 'https://www.who.int/news-room/fact-sheets/detail/cholera' },
  malaria: { ...aedes, action: 'Install household nets', lesson: 'Bed nets reduce night exposure. Open water and suitable shallow habitats have distinct roles.',
    site: 'home', source: 'https://www.who.int/teams/global-malaria-programme/prevention/vector-control' },
  'yellow-fever': { ...vaccination, source: 'https://www.who.int/news-room/fact-sheets/detail/yellow-fever' },
  measles: { ...vaccination, lesson: 'Arrange immunization outreach and use protected care for urgent referrals. In this exercise, coverage begins after staffed appointments and a maturation interval.' },
  'seasonal-influenza': { ...vaccination, source: 'https://www.who.int/news-room/fact-sheets/detail/influenza-%28seasonal%29' },
  diphtheria: { ...vaccination, source: 'https://www.who.int/news-room/fact-sheets/detail/diphtheria' },
  marburg: protectedCare,
  ebola: { ...protectedCare, source: 'https://www.who.int/news-room/fact-sheets/detail/ebola-disease' },
  bundibugyo: { ...protectedCare, lesson: 'Use protected referrals and contact follow-up. Vaccine eligibility depends on the virus species and current guidance.',
    source: 'https://www.who.int/publications/i/item/B09772' },
  mers: { ...protectedCare, source: 'https://www.who.int/news-room/fact-sheets/detail/middle-east-respiratory-syndrome-coronavirus-%28mers-cov%29' },
  nipah: { ...protectedCare, source: 'https://www.who.int/westernpacific/newsroom/fact-sheets/detail/nipah-virus' },
  mpox: { ...protectedCare, source: 'https://www.who.int/news-room/fact-sheets/detail/mpox' },
  'sleeping-sickness': { ...aedes, action: 'Set monitored vector traps', lesson: 'Combine targeted tsetse control with reachable screening and referral.',
    source: 'https://www.who.int/news-room/fact-sheets/detail/trypanosomiasis-human-african-%28sleeping-sickness%29' },
  hantavirus: { ...aedes, action: 'Secure storage and arrange safe cleanup', lesson: 'Rodent exclusion and safe cleanup address exposure at affected buildings.',
    source: 'https://www.cdc.gov/hantavirus/prevention/index.html' },
  'avian-influenza': { ...aedes, action: 'Coordinate site controls', lesson: 'Investigate exposure to affected birds and contaminated environments.', lead: 'engineer', facility: 'lab', evidence: true,
    source: 'https://www.who.int/news-room/fact-sheets/detail/influenza-%28avian-and-other-zoonotic%29' },
  salmonella: { ...aedes, action: 'Trace and hold affected stock', lesson: 'Trace the affected lot and preserve alternate food deliveries.',
    lead: 'engineer', facility: 'environmental', pathway: 'food', kits: 0, source: 'https://www.cdc.gov/salmonella/outbreaks/oysters-10-26/investigation.html' },
  shamonda: { ...investigation, source: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON623' },
}

export const healAndProtect = {
  patientDistrict: 'west-home',
  defenseSeconds: 30,
  firstRaidAt: { story: 75, standard: 60, veteran: 45 },
} as const

function isCareExercise(state: Pick<Operation, 'field'>) {
  return state.field.exercise === 'heal-and-protect'
}

export function protectedClinic(state: Operation) {
  if (!isCareExercise(state)) return
  const receiving = state.structures.find(item => item.patients > 0 || item.dischargedAt !== undefined)
  return receiving ? (careFacility(receiving) ? receiving : undefined) : state.structures.find(careFacility)
}

export function createOperation(field: Battlefield, layout: Layout = field.precision || field.trainingMap ? layoutForField(field) : 'legacy', difficulty: Difficulty = 'standard') {
  const terrain = makeTerrain(field.threat.biome, layout, difficulties[difficulty].extraDistrict)
  const prevention = field.exercise === 'heal-and-protect'
    ? { ...aedes, evidence: false, source: '', lesson: 'Build a Clinic, send a Field Nurse to the west dwelling, then defend the Clinic through discharge.' }
    : playbooks[field.diseaseId ?? ''] ?? investigation
  if (prevention.pathway === 'container') {
    for (const site of terrain.sites.filter(item => item.kind === 'survey')) {
      site.name = districtName(districtForSite(site.id)) + ' container cluster'
      site.art = 'supplies'
    }
  }
  if (prevention.pathway === 'food') {
    for (const site of terrain.sites.filter(item => item.kind === 'survey')) {
      site.name = districtName(districtForSite(site.id)) + ' records · exercise lot OY-17'
      site.art = 'supplies'
    }
  }
  const crew: Crew[] = (['crew', 'crew', 'engineer', 'rifleman', 'nurse'] as const).map((role, index) => ({
    id: 'crew-' + index, role, x: origin.x - 2.5 + index, y: origin.y + 3.5, path: [], morale: 75, hp: roles[role].hp, ward: 0,
  }))
  const explored = new Set<number>()
  revealTerrain(explored, origin, 14)
  for (const site of terrain.sites) {
    if (site.kind === 'home' || site.kind === 'survey' || site.kind === 'landmark') revealTerrain(explored, site, 4)
  }
  return {
    field, terrain, difficulty, crew, explored, clearedResourceSites: [] as string[], structures: [] as Building[], stock: [120, 85, 35].map(amount => Math.round(amount * difficulties[difficulty].stockScale)) as Stock, caches: { materials: 160, supplies: 120, kits: 65, stone: 96, salvage: 64, herbs: 36 } as Record<string, number>, timber: {} as Record<string, number>, materialStock: { timber: 12, stone: 0, metal: 0 }, herbs: 0, reliefPacks: 0, protectionDoses: 0,
    walk: makeWalkMask(terrain, []), surveyed: [] as string[], confirmed: [] as string[], districts: terrain.sites.filter(site => site.kind === 'home').map(({ id }) => ({ id, fleaControlled: false, habitat: 0, pressure: 18, coverage: 0, trust: 60, referrals: field.exercise === 'heal-and-protect' && id === healAndProtect.patientDistrict ? 1 : 0 })) as District[],
    wraiths: [] as Wraith[], outpost: undefined as Outpost | undefined, shots: [] as Shot[], shotImpacts: [] as ShotImpact[], cargo: [] as DroppedCargo[], nextId: 5, time: 0, practiceRaidAt: undefined as number | undefined, hold: 0, outcome: false, ending: undefined as Ending | undefined, timeline: [] as FieldEvent[], served: 0, deliveries: 0,
    relief: false, emergencyDrop: false, shortageSince: undefined as number | undefined, upgraded: false, upgrades: [] as Upgrade[], prevention, territorial: false, message: 'Select a builder and place the Command Post.',
  }
}
export type Operation = ReturnType<typeof createOperation>
export function revealCrewPosition(state: Operation, unit: Crew) {
  if (!unit.hp) return
  const optics = state.upgrades.includes('optics')
  const radius = unit.role === 'rifleman' ? (unit.task?.kind === 'scout' ? 14 : 10) + (optics ? 3 : 0) : 7
  revealTerrain(state.explored, unit, radius)
}

export const operationEnded = (state: Operation) => state.outcome || Boolean(state.ending)

export function deployOperation(state: Operation) {
  state.territorial = true
  if (operationEnded(state) || state.structures.some(item => item.kind === 'command')) return state
  const candidates = [{ x: 65, y: 76 }, { x: 58, y: 76 }, { x: 64, y: 83 }, { x: 57, y: 83 }]
  const box = candidates.map(point => foundation('command', point, false)).find(spot => !placementError(state, spot, 'command', true))
  if (!box) return state
  const starter = (kind: 'command' | 'barrier' | 'gate', footprint: Footprint): Building => ({
    ...footprint, kind, id: 'building-' + state.nextId++, work: buildings[kind].seconds, integrity: 100, ward: 0, queue: [], patients: 0, care: 0, samples: [], active: false,
  })
  state.structures.push(starter('command', box))
  state.walk = fieldWalkMask(state)
  if (state.time === 0) {
    const gate = state.terrain.raidEntry.y
    const wallX = box.x + box.width + (state.terrain.layout === 'courtyard' ? 0 : 1)
    const opening = foundation('gate', { x: wallX, y: gate }, true)
    const hasGate = !placementError(state, opening, 'gate', true)
    const offsets = hasGate ? [-4, -3, -2, -1, 1, 2, 3, 4] : [-4, -3, -2, 2, 3, 4]
    if (hasGate) state.structures.push(starter('gate', opening))
    for (const offset of offsets) {
      const segment = foundation('barrier', { x: wallX, y: gate + offset }, true)
      if (placementError(state, segment, 'barrier', true)) continue
      state.structures.push(starter('barrier', segment))
      state.walk = fieldWalkMask(state)
    }
    if (swarmSchedule(state)) {
      state.outpost = placeHostileOutpost(state)
      state.walk = fieldWalkMask(state)
    }
    state.message = 'Command Post online. Defend the perimeter and survey the districts.'
  }
  return state
}

export function baseTerritory(state: Operation) {
  const post = state.territorial && state.structures.find(item => item.kind === 'command' && complete(item))
  if (!post) return
  return { center: center(post), radius: state.upgrades.includes('perimeter') ? 22 : 13 }
}

function fieldEvent(state: Operation, text: string, announce = true) {
  if (announce) state.message = text
  state.timeline.push({ at: Math.floor(state.time), text })
  if (state.timeline.length > 40) state.timeline.shift()
}

export function evacuate(state: Operation) {
  if (operationEnded(state)) return
  state.ending = 'evacuated'
  fieldEvent(state, 'The team evacuated. Open referrals and survey work were included in the handover.')
}

export const capacity = (state: Operation) => Math.min(42, 6 + state.structures.reduce((sum, item) => sum + (complete(item) ? buildings[item.kind].capacity : 0), 0))
const wallLength = (box: Footprint) => Math.max(box.width, box.height)

export function constructionWork(item: Footprint & { kind: BuildingKind }) {
  return item.kind === 'barrier' && wallLength(item) > 1 ? wallLength(item) * 4 : buildings[item.kind].seconds
}

export function constructionCost(kind: BuildingKind, boxes: Footprint[]): Stock {
  if (kind === 'barrier') {
    const materials = boxes.reduce((sum, box) => sum + (wallLength(box) === 1 ? buildings.barrier.cost[0] : wallLength(box) * 4), 0)
    return [materials, 0, 0]
  }
  const [materials, supplies, kits] = buildings[kind].cost
  return [materials * boxes.length, supplies * boxes.length, kits * boxes.length]
}

export const complete = (item: Building) => item.integrity > 0 && item.work >= constructionWork(item)
export const canBuild = (crew: Crew, kind?: BuildingKind) => crew.hp > 0 && !carryingPatient(crew) && (
  crew.role === 'engineer' || crew.role === 'crew'
  || crew.role === 'nurse' && (!kind || kind === 'clinic' || kind === 'annex' || kind === 'immunization')
)
export const canGather = (crew: Crew) => crew.hp > 0 && (crew.role === 'crew' || crew.role === 'engineer' || crew.role === 'gatherer')
export const canSurvey = (crew: Crew) => crew.hp > 0 && (crew.role === 'crew' || crew.role === 'rifleman')
export const builderRate = (role: Role) => role === 'engineer' ? 1.4 : role === 'crew' ? 1 : role === 'nurse' ? .8 : 0
export function operationWalkMask(terrain: Operation['terrain'], structures: Building[], pending: Footprint[] = []) {
  const obstacles: Footprint[] = structures.filter(item => item.kind !== 'gate' && (item.kind !== 'barrier' || item.integrity > 0))
  obstacles.push(...pending)
  return makeWalkMask(terrain, obstacles)
}
function outpostFootprint(point: Position): Footprint {
  return { x: point.x - 1, y: point.y - 1, width: 2, height: 2 }
}

export function fieldWalkMask(state: Pick<Operation, 'terrain' | 'structures' | 'outpost'>, pending: Footprint[] = []) {
  const outpost = state.outpost
  const obstacles = outpost && outpost.hp > 0 ? [...pending, outpostFootprint(outpost)] : pending
  return operationWalkMask(state.terrain, state.structures, obstacles)
}

function placeHostileOutpost(state: Operation): Outpost | undefined {
  const entry = state.terrain.raidEntry
  for (const dy of [-4, 4, -6, 6, -8, 8]) {
    for (const dx of [0, 2, -2, 4, -4]) {
      const anchor = { x: entry.x + dx, y: entry.y + dy }
      const box = outpostFootprint(anchor)
      const tiles = [{ x: box.x, y: box.y }, { x: box.x + 1, y: box.y }, { x: box.x, y: box.y + 1 }, { x: box.x + 1, y: box.y + 1 }]
      if (tiles.every(point => inside(point) && state.walk[tileIndex(point.x, point.y)]
        && state.terrain.tiles[tileIndex(point.x, point.y)] === 'earth' && !siteOccupied(state.terrain, point.x, point.y))
        && accessCells(box).some(point => inside(point) && state.walk[tileIndex(point.x, point.y)])) {
        return { ...anchor, id: hostileOutpost.id, hp: hostileOutpost.hp, nextShotAt: 0 }
      }
    }
  }
}

export const availableSupplies = (state: Operation) => state.stock[1] - state.crew.filter(unit =>
  unit.hp > 0 && !unit.retreat && unit.task?.kind === 'heal' && unit.task.careReserved && !unit.task.kitClinic).length

export const availableKits = (state: Operation) => state.stock[2] - state.crew.filter(unit =>
  unit.hp > 0 && !unit.retreat && unit.task?.kind === 'heal' && unit.task.kitClinic).length

export const affordable = (state: Operation, cost: readonly number[]) => cost.every((amount, index) => amount <= (amount && index === 1 ? availableSupplies(state) : amount && index === 2 ? availableKits(state) : state.stock[index]))
export const mixedMaterials = (state: Operation) => state.stock[0] - materialKinds.reduce((sum, kind) => sum + state.materialStock[kind], 0)

function spend(state: Operation, cost: readonly number[], material?: Material) {
  const paid: MaterialReceipt = {}
  let needed = material ? cost[0] : Math.max(0, cost[0] - mixedMaterials(state))
  for (const kind of material ? [material] : materialKinds) {
    const amount = Math.min(needed, state.materialStock[kind])
    if (!amount) continue
    paid[kind] = amount
    state.materialStock[kind] -= amount
    needed -= amount
  }
  cost.forEach((amount, index) => { state.stock[index] -= amount })
  return Object.keys(paid).length ? paid : undefined
}

function refundStock(state: Operation, cost: readonly number[], ratio: number, paid?: MaterialReceipt) {
  cost.forEach((amount, index) => { state.stock[index] += Math.floor(amount * ratio) })
  for (const kind of materialKinds) state.materialStock[kind] += Math.floor((paid?.[kind] ?? 0) * ratio)
}

export function cargoName(load: Cargo) {
  return load.material ?? cargoNames[load.resource]
}
export const entity = (state: Operation, id: string) => state.terrain.sites.find(site => site.id === id) ?? state.structures.find(item => item.id === id) ?? state.cargo.find(item => item.id === id)

export function foundation(kind: BuildingKind, point: Position, orientation: Facing | boolean): Footprint {
  const { width, height } = buildings[kind]
  const facing = typeof orientation === 'boolean' ? orientation ? 1 : 0 : orientation
  const rotated = facing % 2 === 1
  return { x: Math.floor(point.x), y: Math.floor(point.y), width: rotated ? height : width, height: rotated ? width : height,
    ...(kind === 'barrier' || kind === 'gate' ? { barrierAxis: rotated ? 'y' : 'x' } : typeof orientation === 'number' ? { facing } : {}) }
}

export function buildAvailability(state: Operation, kind: BuildingKind, free = false) {
  if (operationEnded(state)) return 'This deployment has ended'
  if (kind !== 'command' && !state.structures.some(item => item.kind === 'command' && complete(item))) return 'Complete the Command Post first'
  if ((kind === 'annex' || kind === 'immunization') && (!state.structures.some(item => item.kind === 'clinic' && complete(item)) || state.surveyed.length < state.districts.length)) return 'Complete a Clinic and all district surveys first'
  if (kind === 'command' && state.structures.some(item => item.kind === 'command')) return 'A Command Post is already placed'
  if (!free && !affordable(state, buildings[kind].cost)) return 'Insufficient stock'
}

export function placementError(state: Operation, box: Footprint, kind: BuildingKind, free = false) {
  const availability = buildAvailability(state, kind, free)
  if (availability) return availability
  const territory = baseTerritory(state)
  if (territory && [{ x: box.x, y: box.y }, { x: box.x + box.width, y: box.y },
    { x: box.x, y: box.y + box.height }, { x: box.x + box.width, y: box.y + box.height }]
    .some(corner => !within(corner, territory.center, territory.radius))) return 'Outside the base perimeter'
  const supports: number[] = []
  for (let y = box.y; y < box.y + box.height; y++) {
    for (let x = box.x; x < box.x + box.width; x++) {
      const tile = state.terrain.tiles[tileIndex(x, y)]
      if (!inside({ x, y }) || (kind === 'gate' ? tile !== 'road' : tile !== 'earth' && !(kind === 'barrier' && tile === 'road'))) {
        return kind === 'gate' ? 'Choose a dry road for the gate' : 'Choose dry ground away from routes'
      }
      if (state.terrain.grades[tileIndex(x, y)] > 3) return 'The ground is too steep for this foundation'
      supports.push(elevationAt(state.terrain, { x, y }), elevationAt(state.terrain, { x: x + 1, y }),
        elevationAt(state.terrain, { x, y: y + 1 }), elevationAt(state.terrain, { x: x + 1, y: y + 1 }))
      if (!state.walk[tileIndex(x, y)] || siteOccupied(state.terrain, x, y)
        || state.structures.some(item => item.kind === 'gate' && occupies(item, { x, y }))) return 'Footprint overlaps an obstacle'
      if (state.crew.some(crew => Math.floor(crew.x) === x && Math.floor(crew.y) === y)) return 'Move crew clear of the footprint'
    }
  }
  if (Math.max(...supports) - Math.min(...supports) > 8) return 'Choose a more level footprint'
}

const cartMasks = new WeakMap<boolean[], boolean[]>()
const axleMasks = new WeakMap<boolean[], boolean[]>()
function walkFor(state: Operation, unit: Pick<Crew, 'role'>) {
  if (unit.role !== 'gatherer') return state.walk
  const axle = hasUpgrade(state, 'axle')
  const cache = axle ? axleMasks : cartMasks
  let mask = cache.get(state.walk)
  if (!mask) {
    mask = cartWalkMask(state.terrain, state.walk, axle)
    cache.set(state.walk, mask)
  }
  return mask
}

function route(state: Operation, crew: Crew, goals: Position[], task: Task) {
  if (crew.retreat || !crew.hp) return false
  const path = movementPath(walkFor(state, crew), crew, goals, state.terrain)
  if (!path) return false
  crew.path = path
  if (task.kind !== 'attack') crew.pendingShot = undefined
  crew.task = task
  return true
}

export function wallEndpoint(start: Position, end: Position): Position {
  const x = Math.floor(start.x)
  const y = Math.floor(start.y)
  const dx = Math.floor(end.x) - x
  const dy = Math.floor(end.y) - y
  const width = Math.abs(dx)
  const depth = Math.abs(dy)
  const diagonal = Math.min(width, depth) > Math.max(width, depth) * (Math.SQRT2 - 1)
  if (diagonal) {
    const span = Math.min(maxWallPieces - 1, Math.round((width + depth) / 2))
    return { x: x + Math.sign(dx) * span, y: y + Math.sign(dy) * span }
  }
  const span = Math.min(maxWallPieces - 1, Math.max(width, depth))
  return depth > width ? { x, y: y + Math.sign(dy) * span } : { x: x + Math.sign(dx) * span, y }
}

export function wallFootprints(state: Operation, start: Position, end: Position) {
  const x = Math.floor(start.x)
  const y = Math.floor(start.y)
  const endpoint = wallEndpoint(start, end)
  const stepX = Math.sign(endpoint.x - x)
  const stepY = Math.sign(endpoint.y - y)
  const distance = Math.max(Math.abs(endpoint.x - x), Math.abs(endpoint.y - y))
  const diagonal = Boolean(stepX && stepY)
  const axis = diagonal ? stepX === stepY ? 'diagonal' : 'antidiagonal' : stepY ? 'y' : 'x'
  const existing = (point: Position) => state.structures.some(item =>
    (item.kind === 'barrier' || item.kind === 'gate') && item.integrity > 0 && occupies(item, point))
  let first = Number(existing({ x, y }))
  const last = distance - Number(distance > 0 && existing(endpoint))
  const pieces: Footprint[] = []
  while (first <= last) {
    const remaining = last - first + 1
    const length = diagonal ? 1 : remaining === 4 ? 2 : Math.min(3, remaining)
    const end = first + length - 1
    pieces.push({
      x: x + Math.min(first * stepX, end * stepX), y: y + Math.min(first * stepY, end * stepY),
      width: stepX ? length : 1, height: stepY ? length : 1, barrierAxis: axis,
    })
    first += length
  }
  return pieces
}

export function constructionError(state: Operation, boxes: Footprint[], kind: BuildingKind) {
  if (!boxes.length) return 'Extend the wall into an open cell'
  if (!affordable(state, constructionCost(kind, boxes))) return 'Insufficient stock'
  for (const box of boxes) {
    const error = placementError(state, box, kind)
    if (error) return error
  }
}

function preservesServiceRoutes(state: Operation, walk: boolean[], boxes: Footprint[]) {
  const services = [...state.terrain.sites.filter(site => site.kind !== 'tree' && site.kind !== 'prop' && site.kind !== 'landmark'), ...state.structures, ...boxes]
  return canReachEvery(walk, { x: origin.x - 1, y: origin.y + 1 }, services.map(accessCells), state.terrain)
}

const placementPreviews = new WeakMap<Operation, { walk: boolean[]; key: string; error?: string }>()

export function previewConstructionError(state: Operation, boxes: Footprint[], kind: BuildingKind) {
  const geometry = boxes.map(box => [box.x, box.y, box.width, box.height, box.facing, box.barrierAxis].join(',')).join(';')
  const crewInside = state.crew.filter(unit => boxes.some(box => occupies(box, unit)))
    .map(unit => tileIndex(Math.floor(unit.x), Math.floor(unit.y))).sort((a, b) => a - b).join(',')
  const available = buildAvailability(state, kind)
  const canAffordRun = affordable(state, constructionCost(kind, boxes))
  const key = [kind, geometry, available, canAffordRun, baseTerritory(state)?.radius, crewInside].join('|')
  const cached = placementPreviews.get(state)
  if (cached?.walk === state.walk && cached.key === key) return cached.error
  let error = constructionError(state, boxes, kind)
  if (!error) {
    const walk = kind === 'gate' ? state.walk : fieldWalkMask(state, boxes)
    if (!preservesServiceRoutes(state, walk, boxes)) error = 'This footprint would block a service route'
  }
  placementPreviews.set(state, { walk: state.walk, key, error })
  return error
}

export function place(state: Operation, kind: BuildingKind, box: Footprint, selected: string[], queued = false) {
  return placeBlueprints(state, kind, [box], selected, queued)
}

export function placeWall(state: Operation, start: Position, end: Position, selected: string[], queued = false) {
  return placeBlueprints(state, 'barrier', wallFootprints(state, start, end), selected, queued)
}

function placeBlueprints(state: Operation, kind: BuildingKind, boxes: Footprint[], selected: string[], queued: boolean) {
  const error = constructionError(state, boxes, kind)
  if (error) return error
  const workers = state.crew.filter(unit => selected.includes(unit.id) && canBuild(unit, kind) && !unit.retreat)
  if (!workers.length) return 'Select a builder who can construct this facility'
  const walk = fieldWalkMask(state, kind === 'gate' ? [] : boxes)
  const first = boxes[0]
  const slots = accessCells(first)
  const entrances = entranceCells(first)
  const assignments = workers.flatMap(unit => {
    const append = queued && Boolean(unit.task || unit.orders?.length)
    if (append && (unit.orders?.length ?? 0) + boxes.length > 12) return []
    const preferred = entrances.filter(entrance => slots.some(slot => slot.x === entrance.x && slot.y === entrance.y))
    const path = (preferred.length ? movementPath(walk, unit, preferred, state.terrain) : undefined)
      ?? movementPath(walk, unit, slots.length ? slots : accessCells(first), state.terrain)
    if (!path) return []
    const destination = path.at(-1) ?? unit
    const index = slots.findIndex(cell => cell.x === Math.floor(destination.x) && cell.y === Math.floor(destination.y))
    if (index !== -1) slots.splice(index, 1)
    return [{ unit, path, append }]
  })
  if (!assignments.length) return 'No builder can reach the footprint or accept a queued foundation'
  if (!preservesServiceRoutes(state, walk, boxes)) return 'This footprint would block a service route'
  const placed = boxes.map((box): Building => ({
    ...box, id: 'building-' + state.nextId++, kind, work: 0, queue: [], integrity: 100, ward: 0, patients: 0, care: 0, samples: [], active: false,
  }))
  for (const item of placed) item.materialsPaid = spend(state, constructionCost(kind, [item]))
  state.structures.push(...placed)
  state.walk = walk
  const orders = placed.map((item): Command => ({ point: { x: item.x, y: item.y }, target: item.id, action: 'construct' }))
  for (const { unit, path, append } of assignments) {
    if (append) {
      unit.orders ??= []
      unit.orders.push(...orders)
      continue
    }
    unit.path = path
    unit.pendingShot = undefined
    unit.orders = orders.length > 1 ? orders.slice(1) : undefined
    unit.guardPost = undefined
    unit.task = { kind: 'build', target: placed[0].id, elapsed: 0 }
  }
  return ''
}

export function cancelFoundation(state: Operation, item: Building) {
  const work = constructionWork(item)
  if (operationEnded(state) || item.work >= work || !state.structures.includes(item)) return
  const refund = item.work === 0 ? 1 : .75 * (1 - item.work / work)
  refundStock(state, constructionCost(item.kind, [item]), refund, item.materialsPaid)
  removeStructure(state, item)
  state.message = buildings[item.kind].name + ' foundation canceled.'
}

function removeStructure(state: Operation, item: Building) {
  state.structures = state.structures.filter(building => building !== item)
  state.walk = fieldWalkMask(state)
  for (const unit of state.crew) {
    unit.orders = unit.orders?.filter(order => order.target !== item.id)
    if (unit.task?.target !== item.id) continue
    unit.task = undefined
    unit.path = []
  }
}

export function salvageValue(state: Operation, item: Building) {
  if (operationEnded(state) || item.kind === 'command' || item.active || item.work < constructionWork(item)
    || (isCareExercise(state) && item.dischargedAt !== undefined)
    || item.vaccinations?.length || item.queue.length || item.production?.length || item.research || item.patients || item.samples.length || item.appointments?.length
    || state.crew.some(unit => unit.task?.target === item.id || unit.task?.depot === item.id || unit.task?.kitClinic === item.id)) return 0
  return Math.floor(constructionCost(item.kind, [item])[0] / 2)
}

export function salvage(state: Operation, item: Building) {
  const materials = salvageValue(state, item)
  if (!materials || !state.structures.includes(item)) return
  removeStructure(state, item)
  state.stock[0] += materials
  fieldEvent(state, facilityName(item) + ' salvaged for ' + materials + ' Materials.')
}

export function cacheDepleted(state: Operation, site: Site | Building) {
  return site.kind === 'cache' && state.caches[site.id] === 0
}

function orderPlan(state: Operation, unit: Crew, point: Position, target?: Site | Building) {
  let kind: Task['kind'] = 'move'
  if (target && 'kind' in target) {
    if (unit.load && depotReady(target)) kind = 'deliver'
    else if ((target.kind === 'cache' || target.kind === 'cargo' || target.kind === 'tree') && (target.id === 'herbs' || 'resource' in target && target.resource === 3
      ? unit.hp > 0 && (unit.role === 'nurse' || unit.role === 'gatherer') : canGather(unit))) kind = 'haul'
    else if (state.prevention.pathway === 'food' && target.kind === 'home' && unit.role === 'gatherer') kind = 'food-pickup'
    else if (target.kind === 'survey' && canSurvey(unit) && (!state.surveyed.includes(target.id) || unit.role === 'rifleman')) kind = 'survey'
    else if (target.kind === 'survey' && unit.role === 'crew' && state.field.diseaseId === 'plague') kind = 'visit'
    else if ('habitat' in target && target.habitat && unit.role === 'crew' && state.field.diseaseId === 'malaria') kind = 'habitat'
    else if (target.kind === 'survey' && unit.role === 'engineer' && state.prevention.evidence
      && (unit.role !== state.prevention.lead || !state.confirmed.includes(target.id))) kind = 'sample'
    else if (isCareExercise(state) && target.id === healAndProtect.patientDistrict && unit.role === 'nurse') kind = 'visit'
    else if (!isCareExercise(state) && target.kind === 'home' && (unit.role === 'nurse' || unit.role === 'crew' && unit.role === state.prevention.lead)) kind = 'visit'
    else if (!isCareExercise(state) && target.kind === state.prevention.site && unit.role === state.prevention.lead) kind = 'visit'
    else if ('work' in target) {
      if (target.work < constructionWork(target) && canBuild(unit, target.kind)) kind = 'build'
      else if (target.integrity < 100 && canBuild(unit, target.kind)) kind = 'repair'
      else if (complete(target) && !target.active && (target.kind === 'water' && unit.role === 'engineer' || target.kind === 'annex' && unit.role === 'nurse')) kind = 'activate'
      else if (target.kind === 'clinic' && complete(target)) kind = 'recover'
    }
  }
  const destination = kind === 'food-pickup' ? state.structures.filter(item =>
    item.kind === 'depot' && complete(item) && foodDepotConnected(state, item)).flatMap(accessCells)
    : kind === 'haul' && unit.load ? depotsFor(state).flatMap(accessCells) : target ? serviceCells(target) : [point]
  return { destination, task: { kind, target: target?.id, elapsed: 0 } }
}

export function targetOrder(state: Operation, ids: string[], target: Site | Building) {
  if (cacheDepleted(state, target)) return
  const plans = state.crew.filter(unit => ids.includes(unit.id) && unit.hp > 0 && !unit.retreat && !carryingPatient(unit))
    .map(unit => ({ id: unit.id, kind: orderPlan(state, unit, target, target).task.kind }))
  const kind = plans.some(plan => plan.kind === 'repair') ? 'repair'
    : plans.some(plan => plan.kind === 'build') ? 'build'
      : plans.find(plan => plan.kind !== 'move')?.kind
  if (!kind) return
  return { kind, ids: plans.filter(plan => plan.kind === kind).map(plan => plan.id) }
}

function foodDepotConnected(state: Operation, item: Building) {
  const cart = walkFor(state, { role: 'gatherer' })
  return cart[tileIndex(deliveryEdge.x, deliveryEdge.y)]
    && !!findPath(cart, deliveryEdge, accessCells(item), state.terrain)
}

function assign(state: Operation, unit: Crew, point: Position, target?: Site | Building) {
  if (target && cacheDepleted(state, target)) return false
  const { destination, task } = orderPlan(state, unit, point, target)
  if (task.kind === 'food-pickup' && target) {
    const district = state.districts.find(entry => entry.id === target.id)
    if (!district || district.replacementDelivered || unit.load) return false
    return state.structures.some(item => item.kind === 'depot' && complete(item) && foodDepotConnected(state, item)
      && route(state, unit, accessCells(item), { ...task, target: item.id, district: district.id }))
  }
  if (unit.load && (task.kind === 'haul' || task.kind === 'deliver')) {
    return sendToDepot(state, unit, task, task.kind === 'deliver' ? target : undefined)
  }
  return route(state, unit, destination, task)
}

const carryingPatient = (unit: Crew) => unit.task?.kind === 'referral' || unit.task?.kind === 'specimen'

export function order(state: Operation, ids: string[], point: Position, target?: Site | Building, queued = false, attackMove = false) {
  if (!inside(point) || operationEnded(state)) return
  if (target?.kind === 'cache' && cacheDepleted(state, target)) {
    state.message = target.name + ' is depleted.'
    return
  }
  let assigned = false
  let waiting = false
  const selectedIds = new Set(ids)
  const group = state.crew.filter(item => selectedIds.has(item.id) && item.hp)
  const spread = Math.ceil(Math.sqrt(group.length))
  let forward = { x: 0, y: 1 }
  if (!target && group.length > 1) {
    const sum = group.reduce((total, unit) => ({ x: total.x + unit.x, y: total.y + unit.y }), { x: 0, y: 0 })
    const dx = point.x + .5 - sum.x / group.length
    const dy = point.y + .5 - sum.y / group.length
    forward = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) || 1 }
    const depth = (unit: Crew) => unit.x * forward.x + unit.y * forward.y
    const lateral = (unit: Crew) => unit.x * forward.y - unit.y * forward.x
    group.sort((a, b) => depth(b) - depth(a))
    for (let start = 0; start < group.length; start += spread) {
      const row = group.slice(start, start + spread).sort((a, b) => lateral(a) - lateral(b))
      group.splice(start, row.length, ...row)
    }
  }
  const batches = new Map<boolean[], { unit: Crew; start: Position; goal: Position }[]>()
  const reserved = new Set<number>()
  for (const [index, unit] of group.entries()) {
    const row = Math.floor(index / spread)
    const width = Math.min(spread, group.length - row * spread)
    const across = index % spread - Math.floor(width / 2)
    const along = Math.floor(Math.ceil(group.length / spread) / 2) - row
    const slot = { x: point.x + across * forward.y + along * forward.x, y: point.y - across * forward.x + along * forward.y }
    const walk = walkFor(state, unit)
    let goal = point
    if (!target && group.length > 1) {
      const options = [slot, point, ...accessCells({ x: slot.x, y: slot.y, width: 1, height: 1 })]
      goal = options.find(cell => inside(cell) && walk[tileIndex(cell.x, cell.y)] && !reserved.has(tileIndex(cell.x, cell.y))) ?? point
      reserved.add(tileIndex(goal.x, goal.y))
    }
    if (queued && (unit.task || unit.retreat || unit.orders?.length)) {
      unit.orders ??= []
      if (unit.orders.length >= 12) continue
      unit.orders.push(target ? { point, target: target.id } : attackMove ? { point: goal, action: 'advance' } : { point: goal })
      waiting = true
      continue
    }
    if (!target && group.length > 1 && !unit.retreat && !carryingPatient(unit)) {
      const batch = batches.get(walk)
      const entry = { unit, start: unit, goal }
      if (batch) batch.push(entry)
      else batches.set(walk, [entry])
      continue
    }
    if (carryingPatient(unit) || !assign(state, unit, goal, target)) continue
    if (attackMove && !target && unit.task) unit.task.kind = 'advance'
    unit.guardPost = undefined
    unit.pendingShot = undefined
    unit.workCue = undefined
    unit.orders = undefined
    assigned = true
  }
  for (const [walk, batch] of batches) {
    const paths = batchMovementPaths(walk, batch, point, state.terrain)
    for (const [index, { unit }] of batch.entries()) {
      const path = paths[index]
      if (!path) continue
      unit.path = path
      unit.task = { kind: attackMove ? 'advance' : 'move', elapsed: 0 }
      unit.workCue = undefined
      unit.guardPost = undefined
      unit.pendingShot = undefined
      unit.orders = undefined
      assigned = true
    }
  }
  state.message = waiting ? 'Order queued.' : assigned ? attackMove ? 'Attack-move ordered.' : 'Order assigned.' : 'No selected crew can reach that position or accept a new order.'
}

function beginFieldDuty(state: Operation, unit: Crew, command: Command) {
  if (unit.role !== 'rifleman' || !canAttack(state, unit)) return false
  if (command.action === 'scout') {
    if (!route(state, unit, [command.point], { kind: 'scout', elapsed: 0 })) return false
    revealCrewPosition(state, unit)
    return true
  }
  if (command.action === 'patrol') {
    const from = { x: Math.floor(unit.x), y: Math.floor(unit.y) }
    if (from.x === command.point.x && from.y === command.point.y) return false
    return route(state, unit, [command.point], { kind: 'patrol', patrol: { from, to: command.point }, elapsed: 0 })
  }
  const ally = state.crew.find(other => other.id === command.target && other !== unit && other.hp > 0)
  if (!ally) return false
  unit.path = []
  unit.pendingShot = undefined
  unit.task = { kind: 'escort', target: ally.id, elapsed: .5 }
  return true
}

export function assignFieldDuty(state: Operation, ids: string[], action: FieldDuty, point: Position, target?: string, queued = false) {
  if (operationEnded(state)) return false
  const cell = { x: Math.floor(point.x), y: Math.floor(point.y) }
  if (!inside(cell)) return false
  let accepted = false
  for (const unit of state.crew) {
    if (!ids.includes(unit.id) || unit.role !== 'rifleman' || !canAttack(state, unit)) continue
    if (action === 'escort' && !state.crew.some(other => other.id === target && other !== unit && other.hp > 0)) continue
    const command = { point: cell, action, target }
    if (queued && (unit.task || unit.orders?.length)) {
      unit.orders ??= []
      if (unit.orders.length >= 12) continue
      unit.orders.push(command)
    } else {
      if (!beginFieldDuty(state, unit, command)) continue
      unit.guardPost = undefined
      unit.orders = undefined
    }
    accepted = true
  }
  const labels = { patrol: 'Patrol', scout: 'Scout', escort: 'Escort' }
  state.message = accepted ? labels[action] + (queued ? ' order queued.' : ' ordered.')
    : action === 'escort' ? 'Choose another living ally to escort.' : 'Choose reachable ground.'
  return accepted
}

function advanceFieldDuty(state: Operation, unit: Crew, task: Task, delta: number) {
  const profile = defenseProfile(state, unit)
  if (task.kind === 'escort') {
    const ally = state.crew.find(other => other.id === task.target && other.hp > 0)
    if (!ally || unit.orders?.length) { unit.task = undefined; unit.path = []; return }
    if (within(unit, ally, 2)) { unit.path = []; task.elapsed = .5; return }
    task.elapsed += delta
    if (task.elapsed >= .5) {
      task.elapsed = 0
      const footprint = { x: Math.floor(ally.x), y: Math.floor(ally.y), width: 1, height: 1 }
      const goals = accessCells(footprint)
      const path = movementPath(walkFor(state, unit), unit, goals, state.terrain)
      unit.path = path ?? []
    }
  }
  if (unit.stance !== 'passive' && nearestThreat(state, unit, profile.range)) return
  if (unit.path.length) { travel(state, unit, delta); return }
  if (task.kind === 'patrol') {
    const patrol = task.patrol
    if (!patrol || unit.orders?.length ||
      !route(state, unit, [patrol.from], { ...task, patrol: { from: patrol.to, to: patrol.from } })) unit.task = undefined
  }
}

export function stopOrders(state: Operation, ids: string[]) {
  if (operationEnded(state)) return
  let protectedWork = false
  for (const unit of state.crew.filter(item => ids.includes(item.id))) {
    unit.orders = undefined
    unit.pendingShot = undefined
    if (unit.retreat || carryingPatient(unit)) { protectedWork = true; continue }
    if (unit.task?.automaticCare || unit.task?.kitClinic) unit.ward = Math.max(unit.ward, state.time + 10)
    unit.path = []
    unit.task = undefined
    unit.workCue = undefined
    unit.guardPost = undefined
  }
  state.message = protectedWork ? 'Queued orders cleared. Active evacuation and transport continue.' : 'Selected crews stopped.'
}

export function formDefense(state: Operation, ids: string[]) {
  const territory = baseTerritory(state)
  if (!territory || operationEnded(state)) return
  const units = state.crew.filter(unit => ids.includes(unit.id) && canAttack(state, unit))
    .sort((a, b) => defenseProfile(state, b).damage - defenseProfile(state, a).damage)
  const shelter = threatenedShelter(state)
  const anchor = shelter ? center(shelter) : territory.center
  const clinic = protectedClinic(state)
  const front = clinic ? Math.max(clinic.x + clinic.width + 2, Math.floor(territory.center.x) + 9)
    : Math.floor(anchor.x) + (shelter ? 3 : 5)
  const middle = clinic ? state.terrain.raidEntry.y + 2 : Math.floor(anchor.y) + (shelter ? 0 : 2)
  const slots = Array.from({ length: 18 }, (_, index) => ({
    x: front - Math.floor(index / 6) * 2,
    y: middle + (index % 6) - 2,
  }))
  let assigned = 0
  for (const unit of units) {
    const index = slots.findIndex(point => route(state, unit, [point], { kind: 'move', elapsed: 0 }))
    if (index < 0) continue
    slots.splice(index, 1)
    unit.orders = undefined
    unit.stance = 'hold'
    unit.guardPost = undefined
    assigned++
  }
  state.message = assigned ? 'Defensive line ordered.' : 'No selected crew can reach the defensive line.'
}

export function setRally(state: Operation, item: Building, point: Position, target?: Site | Building, queued = false) {
  const routes = buildings[item.kind].trains
  if (operationEnded(state) || !complete(item) || !routes.length || !inside(point)) return false
  const destination = target ? serviceCells(target) : [point]
  const reachable = routes.some(role => {
    const walk = walkFor(state, { role })
    return accessCells(item).some(exit => walk[tileIndex(exit.x, exit.y)] && findPath(walk, exit, destination, state.terrain))
  })
  if (!reachable) { state.message = 'The rally target has no reachable route from this facility.'; return false }
  const waypoint = { point, target: target?.id }
  if (queued && item.rally) {
    const extra = item.rallyOrders ??= []
    if (extra.length >= 12) { state.message = 'The rally route is full.'; return false }
    extra.push(waypoint)
  } else {
    item.rally = point
    item.rallyTarget = target?.id
    item.rallyOrders = undefined
  }
  state.message = 'Rally set for ' + facilityName(item) + '.'
  return true
}

export function clearRally(item: Building) {
  item.rally = undefined
  item.rallyTarget = undefined
  item.rallyOrders = undefined
}

export function productionAvailability(state: Operation, item: Building, key: Recipe) {
  const recipe = recipes[key]
  if (operationEnded(state) || !complete(item) || item.kind !== recipe.facility) return 'Complete the facility first'
  if (key === 'protection' && !item.hospital) return 'Requires a Hospital'
  if ((item.production?.length ?? 0) >= 4) return 'Production queue is full'
  if (key === 'kits' && state.materialStock.timber < recipe.cost[0]) return 'Insufficient timber'
  if (!affordable(state, recipe.cost) || state.herbs < recipe.herbs) return 'Insufficient stock'
}

export function productionWaitingForStaff(state: Operation, item: Building) {
  const job = item.production?.[0]
  return !!job && recipes[job.recipe].facility === 'clinic' && !clinicStaffed(state, item)
}

export function produce(state: Operation, item: Building, key: Recipe) {
  if (!state.structures.includes(item)) return
  const error = productionAvailability(state, item, key)
  if (error) { state.message = error + '.'; return }
  const recipe = recipes[key]
  const materialsPaid = spend(state, recipe.cost, key === 'kits' ? 'timber' : undefined)
  state.herbs -= recipe.herbs
  item.production ??= []
  item.production.push({ id: 'production-' + state.nextId++, recipe: key, remaining: recipe.seconds, materialsPaid })
}

export function cancelProduction(state: Operation, item: Building, jobId: string) {
  if (operationEnded(state) || !state.structures.includes(item) || !item.production) return
  const index = item.production.findIndex(job => job.id === jobId)
  if (index === -1) return
  const job = item.production[index]
  const recipe = recipes[job.recipe]
  const refund = job.remaining === recipe.seconds ? 1 : .75 * job.remaining / recipe.seconds
  refundStock(state, recipe.cost, refund, job.materialsPaid)
  state.herbs += Math.floor(recipe.herbs * refund)
  item.production.splice(index, 1)
}

function atClinic(clinic: Building, unit: Crew) {
  return unit.hp > 0 && !unit.retreat && !unit.path.length && nearService(clinic, unit)
}

export function clinicStaffed(state: Operation, clinic: Building) {
  return state.crew.some(unit => unit.role === 'nurse' && atClinic(clinic, unit))
}

export const vaccinationRadius = 5
export const protectionSeconds = 60

export function isProtected(state: Operation, unit: Crew) {
  return (unit.protectedUntil ?? 0) > state.time
}

function vaccinationEligible(state: Operation, item: Building, unit: Crew) {
  return unit.hp > 0 && !unit.retreat && !unit.path.length
    && !isProtected(state, unit) && within(unit, center(item), vaccinationRadius)
}

function vaccinationNurse(state: Operation, item: Building, advancing = false) {
  return state.crew.find(unit => unit.role === 'nurse' && !unit.task && atClinic(item, unit)
    && (!advancing || unit.workCue?.at !== state.time))
}

export function vaccinationWaitingForStaff(state: Operation, item: Building) {
  return !vaccinationNurse(state, item)
}

export function vaccinationPreview(state: Operation, item: Building) {
  if (!item.hospital || !complete(item) || operationEnded(state)) return { eligible: [], unavailable: 'Requires an operational Hospital' }
  const pending = new Set(state.structures.flatMap(building => building.vaccinations?.map(job => job.patient) ?? []))
  const eligible = state.crew.filter(unit => !pending.has(unit.id) && vaccinationEligible(state, item, unit))
  const unavailable = !eligible.length ? 'No eligible crew in range'
    : vaccinationWaitingForStaff(state, item) ? 'Needs an idle Nurse on duty'
      : state.protectionDoses < eligible.length ? 'Insufficient Protection Doses' : undefined
  return { eligible, unavailable }
}

export function queueVaccinations(state: Operation, item: Building) {
  if (!state.structures.includes(item)) return false
  const { eligible, unavailable } = vaccinationPreview(state, item)
  if (unavailable) return false
  state.protectionDoses -= eligible.length
  item.vaccinations ??= []
  for (const unit of eligible) item.vaccinations.push({
    id: 'vaccination-' + state.nextId++, patient: unit.id, remaining: nurseProtection.seconds,
  })
  fieldEvent(state, 'Queued protection for ' + eligible.length + ' crew.')
  return true
}

export function cancelVaccinations(state: Operation, item: Building) {
  if (operationEnded(state) || !item.vaccinations?.length) return
  state.protectionDoses += item.vaccinations.length
  item.vaccinations = []
}

function advanceVaccinations(state: Operation, item: Building, delta: number) {
  if (!item.vaccinations?.length) return
  const patients = new Map(state.crew.map(unit => [unit.id, unit]))
  item.vaccinations = item.vaccinations.filter(job => {
    const unit = patients.get(job.patient)
    if (unit && vaccinationEligible(state, item, unit)) return true
    state.protectionDoses++
    return false
  })
  const job = item.vaccinations[0]
  if (!job || !complete(item)) return
  const nurse = vaccinationNurse(state, item, true)
  if (!nurse) return
  const patient = patients.get(job.patient)!
  job.remaining = Math.max(0, job.remaining - delta)
  const contact = job.remaining <= 1e-6
  workCue(state, nurse, nurseProtection.clip, patient, 1 - job.remaining / nurseProtection.seconds, contact)
  if (!contact) return
  patient.protectedUntil = state.time + protectionSeconds
  item.vaccinations.shift()
  fieldEvent(state, roles[patient.role].name + ' received a Protection Dose.', false)
}

export function hasAche(state: Operation, unit: Crew) {
  return (unit.acheUntil ?? 0) > state.time && (unit.reliefUntil ?? 0) <= state.time
}

export function clinicReliefPatient(state: Operation, clinic: Building) {
  if (operationEnded(state) || !careFacility(clinic) || !state.reliefPacks || !clinicStaffed(state, clinic)) return
  return state.crew.find(unit => atClinic(clinic, unit) && hasAche(state, unit))
}

export function useReliefPack(state: Operation, clinic: Building) {
  const patient = clinicReliefPatient(state, clinic)
  if (!patient) return false
  state.reliefPacks--
  patient.reliefUntil = state.time + 30
  fieldEvent(state, roles[patient.role].name + ' received a Relief Pack.')
  return true
}

const treatmentSeconds = workCycles.treat.seconds

export function clinicKitTreatment(state: Operation, clinic: Building) {
  return state.crew.find(unit => unit.hp > 0 && !unit.retreat && unit.task?.kitClinic === clinic.id)?.task
}

function clinicKitNurse(state: Operation, clinic: Building) {
  return state.crew.find(unit => unit.role === 'nurse' && !unit.orders?.length && (!unit.task || unit.task.automaticCare) && atClinic(clinic, unit))
}

export function clinicKitPatient(state: Operation, clinic: Building) {
  if (operationEnded(state) || !careFacility(clinic) || availableKits(state) <= 0
    || clinicKitTreatment(state, clinic) || !clinicKitNurse(state, clinic)) return
  return state.crew.filter(unit => unit.hp < maxHealth(state, unit.role) && atClinic(clinic, unit))
    .sort((a, b) => a.hp / maxHealth(state, a.role) - b.hp / maxHealth(state, b.role))[0]
}

export function useClinicKit(state: Operation, clinic: Building) {
  const patient = clinicKitPatient(state, clinic)
  if (!patient) return false
  const nurse = clinicKitNurse(state, clinic)!
  nurse.task = { kind: 'heal', target: patient.id, kitClinic: clinic.id, careEvent: 'care-' + state.nextId++, elapsed: 0 }
  return true
}

export function cancelClinicKit(state: Operation, clinic: Building) {
  if (operationEnded(state)) return
  const nurse = state.crew.find(unit => unit.task?.kitClinic === clinic.id)
  if (nurse) stopOrders(state, [nurse.id])
}

const trainingDuration = (job: Training) => job.duration ?? roles[job.role].seconds

export function canMoveTrainingUp(item: Building, index: number) {
  const previous = item.queue[index - 1]
  return Boolean(item.queue[index] && previous && previous.remaining >= trainingDuration(previous))
}

export function moveTrainingUp(state: Operation, item: Building, jobId: string) {
  if (operationEnded(state) || !state.structures.includes(item)) return
  const index = item.queue.findIndex(job => job.id === jobId)
  if (!canMoveTrainingUp(item, index)) return
  const previous = item.queue[index - 1]
  item.queue[index - 1] = item.queue[index]
  item.queue[index] = previous
}

export function trainingAvailability(state: Operation, item: Building, role: Role) {
  if (operationEnded(state)) return 'This deployment has ended'
  if (!complete(item) || !(buildings[item.kind].trains as readonly Role[]).includes(role)) return 'Training unavailable'
  const reserved = state.structures.reduce((sum, building) => sum + building.queue.length, 0)
  if (item.queue.length + Number(Boolean(item.research)) >= 5) return 'Training queue is full'
  if (state.crew.length + reserved >= capacity(state)) return 'Crew capacity is full'
  if (!affordable(state, roles[role].cost)) return 'Insufficient stock'
}

export function train(state: Operation, item: Building, role: Role) {
  if (!state.structures.includes(item)) return
  const unavailable = trainingAvailability(state, item, role)
  if (unavailable) {
    if (!operationEnded(state)) state.message = unavailable + '.'
    return
  }
  const materialsPaid = spend(state, roles[role].cost)
  item.queue.push({ id: 'training-' + state.nextId++, role, remaining: roles[role].seconds, materialsPaid })
  state.message = roles[role].name + ' queued.'
}

export function cancelTraining(state: Operation, item: Building, jobId: string) {
  if (operationEnded(state) || !state.structures.includes(item)) return
  const index = item.queue.findIndex(job => job.id === jobId)
  if (index === -1) return
  const job = item.queue[index]
  const duration = trainingDuration(job)
  const paid = job.paid ?? roles[job.role].cost
  refundStock(state, paid, job.remaining >= duration ? 1 : .75 * job.remaining / duration, job.materialsPaid)
  item.queue.splice(index, 1)
}

export const hospitalCareMultiplier = 1.5

export function facilityName(item: Building) {
  return item.hospital ? 'Hospital' : buildings[item.kind].name
}

export function facilityArt(item: Building) {
  return item.hospital ? 'field-hospital' : buildings[item.kind].art
}

export function researchCompleteOrQueued(state: Operation, item: Building, key: Upgrade) {
  if (key === 'hospital') return item.hospital || item.research?.upgrade === key
  return hasUpgrade(state, key) || state.structures.some(building => building.research?.upgrade === key)
}

export function researchWaitingForStaff(state: Operation, item: Building) {
  return item.research?.upgrade === 'hospital' && !clinicStaffed(state, item)
}

export function researchAvailability(state: Operation, item: Building, key: Upgrade) {
  const research = upgrades[key]
  if (operationEnded(state) || research.facility !== item.kind || !complete(item)) return 'Complete the facility first'
  if (researchCompleteOrQueued(state, item, key)) return 'Already researched or queued'
  if (item.queue.length || item.research) return 'Needs an idle facility'
  if (!affordable(state, research.cost)) return 'Insufficient stock'
  if (research.technical && !state.confirmed.length) return 'Needs a lab finding'
}

export function upgrade(state: Operation, item: Building, key: Upgrade) {
  if (!state.structures.includes(item)) return
  const unavailable = researchAvailability(state, item, key)
  if (unavailable) { state.message = unavailable + '.'; return }
  const research = upgrades[key]
  const materialsPaid = spend(state, research.cost)
  item.research = { id: 'research-' + state.nextId++, upgrade: key, remaining: research.seconds, materialsPaid }
  state.message = key === 'hospital' ? 'Hospital conversion queued.' : research.name + ' research started.'
}

const hasUpgrade = (state: Operation, key: Upgrade) => state.upgrades.includes(key) || key === 'harness' && state.upgraded
export const maxHealth = (state: Operation, role: Role) => roles[role].hp + (role === 'rifleman' && hasUpgrade(state, 'lantern') ? 15 : 0)

export function cancelResearch(state: Operation, item: Building, jobId: string) {
  if (operationEnded(state) || !state.structures.includes(item) || item.research?.id !== jobId) return
  const { upgrade, remaining } = item.research
  const research = upgrades[upgrade]
  refundStock(state, research.cost, remaining === research.seconds ? 1 : .75 * remaining / research.seconds, item.research.materialsPaid)
  item.research = undefined
}

function travel(state: Operation, unit: Crew, delta: number) {
  const next = unit.path[0]
  if (!next) return
  const walk = walkFor(state, unit)
  if (!unit.retreat && !canTravelStraight(walk, unit, next, state.terrain)) {
    if (unit.task?.kind === 'attack') { unit.path = []; return }
    const destination = unit.path.at(-1)!
    const path = movementPath(walk, unit, [{ x: Math.floor(destination.x), y: Math.floor(destination.y) }], state.terrain)
    unit.path = path ?? []
    if (!path && unit.task) {
      if (unit.load && unit.task.depot) sendToDepot(state, unit, unit.task)
      else if (unit.task.kind !== 'referral' && unit.task.kind !== 'specimen') unit.task = undefined
    }
    return
  }
  const cell = tileIndex(Math.floor(unit.x), Math.floor(unit.y))
  const ground = state.terrain.tiles[cell]
  const speed = unit.role === 'gatherer' && ground === 'road' ? 3.1 : roles[unit.role].speed
  const slowed = ground === 'marsh' || ground === 'slope' || state.terrain.grades[cell] > 3 ? .65 : 1
  let remaining = speed * .8 * slowed * (unit.morale < 65 ? .85 : 1) * (hasAche(state, unit) ? .85 : 1) * delta
  const fromX = unit.x
  const fromY = unit.y
  while (remaining > 0 && unit.path.length) {
    const waypoint = unit.path[0]
    if (!unit.retreat && !canTravelStraight(walk, unit, waypoint, state.terrain)) break
    const distance = Math.hypot(waypoint.x - unit.x, waypoint.y - unit.y)
    if (distance <= remaining) {
      unit.x = waypoint.x
      unit.y = waypoint.y
      unit.path.shift()
      remaining -= distance
    } else {
      unit.x += (waypoint.x - unit.x) * remaining / distance
      unit.y += (waypoint.y - unit.y) * remaining / distance
      break
    }
  }
  const displacement = Math.hypot(unit.x - fromX, unit.y - fromY)
  if (displacement > .001) {
    revealCrewPosition(state, unit)
    unit.stride = ((unit.stride ?? 0) + displacement) % walkCycle.distance
    unit.movedAt = state.time
    unit.facingLeft = unit.x - fromX < unit.y - fromY
    unit.facing = spriteFacing({ x: fromX, y: fromY }, unit)
    if (unit.task?.kind === 'referral') {
      const patient = unit.task.patient ?? { x: fromX, y: fromY, facing: unit.facing, stride: 0 }
      const distance = Math.hypot(unit.x - patient.x, unit.y - patient.y)
      if (distance > .65) {
        const step = Math.min(displacement, distance - .65) / distance
        const nextPatient = { x: patient.x + (unit.x - patient.x) * step, y: patient.y + (unit.y - patient.y) * step }
        const next = canTravelStraight(walk, patient, nextPatient, state.terrain) ? nextPatient : { x: fromX, y: fromY }
        unit.task.patient = { ...next, facing: spriteFacing(patient, next),
          stride: (patient.stride + Math.hypot(next.x - patient.x, next.y - patient.y)) % .9 }
      } else unit.task.patient = patient
    }
  }
  if (!unit.path.length && unit.retreat) {
    unit.retreat = undefined
    const destination = unit.resume
    unit.resume = undefined
    if (destination && unit.task && route(state, unit, [destination], unit.task)) return
    if (unit.task?.kind === 'escort') return
    if (unit.task?.kind !== 'referral' && unit.task?.kind !== 'specimen') unit.task = undefined
  }
}

function depotReady(item: Site | Building) {
  return item.kind === 'drop' || item.kind === 'depot' && complete(item)
}

function depotsFor(state: Operation) {
  return [state.terrain.sites[0], ...state.structures.filter(depotReady)]
}

function serviceCells(item: Site | Building) {
  return item.kind === 'cargo' ? [item, ...accessCells(item)] : accessCells(item)
}

function nearService(item: Site | Building, unit: Crew) {
  return serviceCells(item).some(cell => occupies({ ...cell, width: 1, height: 1 }, unit))
}

function depotSlots(item: Site | Building) {
  return item.kind === 'depot' ? 3 : 2
}

function sendToDepot(state: Operation, unit: Crew, task: Task, preferred?: Site | Building) {
  if (unit.retreat || !unit.hp) return false
  const candidates = (preferred && depotReady(preferred) ? [preferred] : depotsFor(state)).flatMap(depot => {
    const path = movementPath(walkFor(state, unit), unit, accessCells(depot), state.terrain)
    if (!path) return []
    const demand = state.crew.filter(other => other !== unit && other.hp && other.task?.depot === depot.id).length
    let length = 0
    let previous: Position = unit
    for (const point of path) { length += Math.hypot(point.x - previous.x, point.y - previous.y); previous = point }
    return [{ depot, path, length, busy: demand >= depotSlots(depot) }]
  }).sort((a, b) => Number(a.busy) - Number(b.busy) || a.length - b.length)
  const chosen = candidates[0]
  if (!chosen) return false
  unit.path = chosen.path
  unit.task = { ...task, elapsed: 0, arrived: undefined, waiting: undefined, retryPickupAt: undefined, depot: chosen.depot.id }
  return true
}

function serviceTurn(state: Operation, unit: Crew, slots: number, sameStop: (other: Task) => boolean) {
  const task = unit.task!
  task.arrived ??= state.time
  const earlier = state.crew.filter(other => other !== unit && other.hp && !other.path.length && other.task
    && sameStop(other.task) && other.task.arrived !== undefined
    && (other.task.arrived < task.arrived! || other.task.arrived === task.arrived && state.crew.indexOf(other) < state.crew.indexOf(unit)))
  task.waiting = earlier.length >= slots || undefined
  if (task.waiting) task.elapsed = 0
  return !task.waiting
}

export function timberRemaining(state: Operation, site: Site) {
  return state.timber[site.id] ?? 48
}

function nextTimber(state: Operation, unit: Crew, origin: Position) {
  const trees = sitesNear(state.terrain, origin.x - 8, origin.y - 8, origin.x + 8, origin.y + 8)
    .filter(site => site.kind === 'tree' && within(site, origin, 8))
    .sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y))
  return trees.some(tree => route(state, unit, serviceCells(tree), { kind: 'haul', target: tree.id, elapsed: 0 }))
}

function workCue(state: Operation, unit: Crew, kind: WorkKind, target: Position, phase: number, contact = false, cargo?: Cargo) {
  unit.facing = spriteFacing(unit, target)
  unit.workCue = { kind, target: { x: target.x, y: target.y }, at: state.time, phase: Math.min(1, phase), contact, ...(cargo && { cargo }) }
}

export function activeWorkCue(state: Operation, unit: Crew) {
  const cue = unit.workCue
  if (!cue || !unit.hp || unit.retreat) return
  const age = state.time - cue.at
  if (age < 0 || unit.path.length && age > .001 && !(cue.kind === 'unload' && cue.contact)) return
  if (cue.contact ? age <= .2 : age <= .001 && (unit.task || cue.kind === 'protect') && !unit.path.length) return cue
}

function finishDelivery(state: Operation, unit: Crew, task: Task, source?: Site) {
  const depot = task.depot && entity(state, task.depot)
  if (!depot || !depotReady(depot) || !nearService(depot, unit)) {
    if (!task.waiting || task.elapsed >= 1) {
      if (sendToDepot(state, unit, task)) return
      task.waiting = true
      task.elapsed = 0
      task.arrived = undefined
      state.message = 'No reachable dropsite. The worker is holding its cargo.'
    }
    return
  }
  if (task.waiting && task.arrived === undefined) {
    task.elapsed = 0
    task.waiting = undefined
  }
  if (!serviceTurn(state, unit, depotSlots(depot), other => other.depot === depot.id)) return
  const load = unit.load!
  const contact = task.elapsed + 1e-9 >= workCycles.unload.seconds
  workCue(state, unit, 'unload', center(depot), task.elapsed / workCycles.unload.seconds, contact, contact ? load : undefined)
  if (!contact) return
  if (load.resource === 3) state.herbs += load.amount
  else state.stock[load.resource] += load.amount
  if (load.material) state.materialStock[load.material] += load.amount
  unit.load = undefined
  if (!unit.orders?.length && !source && task.target?.startsWith('tree-')) {
    const cell = Number(task.target.slice(5))
    if (nextTimber(state, unit, { x: cell % mapSize, y: Math.floor(cell / mapSize) })) return
  }
  const remaining = source?.kind === 'tree' ? timberRemaining(state, source) : source?.kind === 'cargo' ? state.cargo.find(crate => crate.id === source.id)?.amount : source && state.caches[source.id]
  if (unit.orders?.length || !source || !remaining || !route(state, unit, serviceCells(source), { kind: 'haul', target: source.id, elapsed: 0 })) {
    unit.task = undefined
  }
}

export const gathererLoadMultiplier = { standard: 2, reinforced: 2.5 } as const

function haul(state: Operation, unit: Crew, site: Site, task: Task) {
  const crate = site.kind === 'cargo' ? state.cargo.find(item => item.id === site.id) : undefined
  if (cacheDepleted(state, site)) { unit.task = undefined; return }
  const resource = site.kind === 'tree' || site.deposit ? 0 : crate?.resource ?? cargoNames.findIndex(name => name === site.id)
  if (resource < 0) { unit.task = undefined; return }
  if (!nearService(site, unit)) {
    if (!route(state, unit, serviceCells(site), { kind: 'haul', target: site.id, elapsed: 0 })) unit.task = undefined
    return
  }
  if (!serviceTurn(state, unit, crate ? 1 : 2, other => other.kind === 'haul' && !other.depot && other.target === site.id)) return
  const duration = crate ? 2 : site.deposit === 'stone' ? 8 : 6
  const motion = site.kind === 'tree' ? 'chop' : site.deposit === 'stone' ? 'mine' : site.id === 'herbs' ? 'harvest' : 'collect'
  if (task.elapsed + 1e-9 < duration) {
    workCue(state, unit, motion, center(site), task.elapsed / duration)
    return
  }
  // A completed swing holds before pickup until a dropsite can accept the load.
  task.elapsed = duration
  if ((task.retryPickupAt ?? 0) > state.time) {
    workCue(state, unit, motion, center(site), 1)
    return
  }
  const load = [12, 10, 6, 6][resource]
  const multiplier = gathererLoadMultiplier[hasUpgrade(state, 'axle') ? 'reinforced' : 'standard']
  const loadCapacity = unit.role === 'gatherer' ? Math.floor(load * multiplier) : load + (hasUpgrade(state, 'harness') ? 4 : 0)
  const amount = Math.min(site.kind === 'tree' ? timberRemaining(state, site) : crate?.amount ?? state.caches[site.id], loadCapacity)
  if (!amount) { unit.task = undefined; return }
  if (!sendToDepot(state, unit, task)) {
    task.retryPickupAt = state.time + 1
    workCue(state, unit, motion, center(site), 1)
    state.message = 'No reachable dropsite. The resource remains at the site.'
    return
  }
  if (crate) {
    crate.amount -= amount
    if (!crate.amount) state.cargo = state.cargo.filter(item => item !== crate)
  } else if (site.kind === 'tree') {
    state.timber[site.id] = timberRemaining(state, site) - amount
  } else state.caches[site.id] -= amount
  if (site.kind === 'tree' && !state.timber[site.id] || site.deposit === 'stone' && cacheDepleted(state, site)) {
    state.terrain = { ...state.terrain, sites: state.terrain.sites.filter(item => item !== site) }
    state.walk = fieldWalkMask(state)
    if (site.deposit === 'stone') {
      state.message = site.name + ' depleted. The last load is on its way to a dropsite.'
      for (const worker of state.crew) {
        worker.orders = worker.orders?.filter(order => order.target !== site.id)
        if (worker.task?.kind !== 'haul' || worker.task.target !== site.id || worker.load || worker === unit) continue
        worker.task = undefined
        worker.path = []
        worker.workCue = undefined
      }
    }
  }
  const material = crate?.material ?? (site.kind === 'tree' || site.id === 'materials' ? 'timber'
    : site.deposit === 'stone' ? 'stone' : site.deposit === 'salvage' ? 'metal' : undefined)
  unit.load = material ? { resource, amount, material } : { resource, amount }
  workCue(state, unit, motion, center(site), 1, true)
}

function dropCargo(state: Operation, unit: Crew) {
  if (!unit.load) return
  state.cargo.push({ ...unit.load, id: 'cargo-' + state.nextId++, name: 'Dropped field cargo', kind: 'cargo',
    art: 'supplies', x: Math.floor(unit.x), y: Math.floor(unit.y), width: 1, height: 1 })
  unit.load = undefined
}

const within = (a: Position, b: Position, range: number) => Math.hypot(a.x - b.x, a.y - b.y) <= range
const center = (box: Footprint) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 })

export type ClinicPatient = { stage: 'admit' | 'waiting' | 'resting' | 'discharge'; anchor: Position; facing: number; frame: number }

function patientAdmissionAge(state: Operation, item: Building) {
  return item.admission ? Math.round((state.time - item.admission.at) * 1000) : Infinity
}

export function shelterPatient(state: Operation): ClinicPatient | undefined {
  if (!isCareExercise(state) || !state.districts.some(district => district.id === healAndProtect.patientDistrict && district.referrals > 0)) return
  const home = entity(state, healAndProtect.patientDistrict)
  const step = home && accessCells(home).find(point => inside(point) && state.walk[tileIndex(point.x, point.y)])
  if (step) return { stage: 'waiting', anchor: { x: step.x + .5, y: step.y + .5 }, facing: 0, frame: Math.floor(state.time * 1000 / patientCare.frameMs) % patientCare.frames }
}

export function clinicPatientScenes(state: Operation, item: Building): ClinicPatient[] {
  if (!careFacility(item) || (!item.patients && state.time - (item.dischargedAt ?? -Infinity) >= patientCare.dischargeSeconds)) return []
  const entrance = [...entranceCells(item), ...accessCells(item)].find(cell => state.walk[tileIndex(cell.x, cell.y)])
  if (!entrance) return []
  const bedside = item.admission?.to ?? { x: entrance.x + .5, y: entrance.y + .5 }
  const sinceDischarge = state.time - (item.dischargedAt ?? -Infinity)
  const room = center(item)
  const exit = sinceDischarge < patientCare.dischargeSeconds ? accessCells({ x: Math.floor(bedside.x), y: Math.floor(bedside.y), width: 1, height: 1 })
    .filter(cell => state.walk[tileIndex(cell.x, cell.y)])
    .map(cell => ({ x: cell.x + .5, y: cell.y + .5 }))
    .sort((a, b) => Math.hypot(b.x - room.x, b.y - room.y) - Math.hypot(a.x - room.x, a.y - room.y))
    .find(point => canTravelStraight(state.walk, bedside, point, state.terrain)) ?? bedside : bedside
  const discharge = (from: Position, to: Position, progress: number): ClinicPatient => ({
    stage: 'discharge', anchor: { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress },
    facing: spriteFacing(from, to), frame: Math.min(7, Math.floor(progress * 8)),
  })
  const scenes: ClinicPatient[] = []
  const admission = item.admission
  const admissionAgeMs = patientAdmissionAge(state, item)
  if (item.patients) {
    if (admission && admissionAgeMs >= 0 && admissionAgeMs < patientAdmission.durationMs) {
      const progress = Math.min(1, admissionAgeMs / patientAdmission.approachMs)
      const from = admission.from
      scenes.push({
        stage: 'admit',
        anchor: { x: from.x + (bedside.x - from.x) * progress, y: from.y + (bedside.y - from.y) * progress },
        facing: spriteFacing(from, bedside),
        frame: Math.floor(admissionAgeMs * patientAdmission.frames / patientAdmission.durationMs),
      })
    }
    else if (item.care > 0) scenes.push({ stage: 'resting', anchor: bedside, facing: 0, frame: Math.floor(item.care * 1000 / patientCare.frameMs) % patientCare.frames })
    else scenes.push({ stage: 'waiting', anchor: bedside, facing: 0, frame: Math.floor(state.time * 1000 / patientCare.frameMs) % patientCare.frames })
  }
  if (sinceDischarge < patientCare.dischargeSeconds) scenes.push(discharge(bedside, exit, sinceDischarge / patientCare.dischargeSeconds))
  return scenes
}

function careFacility(item: Building) {
  return complete(item) && (item.kind === 'clinic' || item.kind === 'annex' && item.active)
}

export function canAttack(_state: Operation, unit: Crew) {
  return unit.hp > 0 && !unit.retreat && !carryingPatient(unit)
}

export function setStance(state: Operation, ids: string[], stance: Stance) {
  for (const unit of state.crew) {
    if (!ids.includes(unit.id) || !unit.hp) continue
    unit.stance = stance
    if (stance !== 'pursue' && unit.guardPost) finishPursuit(state, unit)
  }
}

function finishPursuit(state: Operation, unit: Crew) {
  const post = unit.guardPost
  const advanceGoal = unit.task?.resumeAdvance
  unit.guardPost = undefined
  unit.task = undefined
  unit.path = []
  if (advanceGoal && route(state, unit, [advanceGoal], { kind: 'advance', elapsed: 0 })) return
  if (post && !unit.orders?.length) route(state, unit, [post], { kind: 'move', elapsed: 0 })
}

export function isAirborneTarget(state: Operation, targetId?: string) {
  return targetId !== hostileOutpost.id && (state.field.threat.art === 'mosquito' || state.field.threat.art === 'tsetse')
}

export function combatProfile(state: Operation, role: Role, target?: CombatTarget) {
  if (target?.id === hostileOutpost.id && role === 'engineer' && hasUpgrade(state, 'breach')) return { range: 1.8, damage: 18, cooldown: 2.8 }
  const airborne = isAirborneTarget(state, target?.id)
  if (role === 'rifleman') {
    const calibrated = hasUpgrade(state, 'sight')
    return airborne
      ? { range: calibrated ? 7 : 6, damage: 5, cooldown: 2.1 }
      : { range: calibrated || hasUpgrade(state, 'lantern') ? 9 : 8, damage: 8, cooldown: 2.9 }
  }
  return { range: 2.5, damage: role === 'crew' || role === 'engineer' ? 2 : 1, cooldown: 2.6 }
}

function defenseProfile(state: Operation, unit: Crew, target?: CombatTarget) {
  return combatProfile(state, unit.role, target)
}

function attackApproach(state: Operation, unit: Crew, target: CombatTarget, range: number) {
  const walk = walkFor(state, unit)
  const distance = Math.hypot(target.x - unit.x, target.y - unit.y)
  const fraction = (distance - range + .12) / distance
  const edge = { x: unit.x + (target.x - unit.x) * fraction, y: unit.y + (target.y - unit.y) * fraction }
  if (canTravelStraight(walk, unit, edge, state.terrain)) return [edge]
  const goals = attackGoals(state, target, range, walk)
  const path = movementPath(walk, unit, goals, state.terrain)
  if (path?.length) return path
  // The search may already be in a goal cell while the unit is outside firing range.
  if (path) {
    const center = { x: Math.floor(unit.x) + .5, y: Math.floor(unit.y) + .5 }
    if (within(center, target, range) && canTravelStraight(walk, unit, center, state.terrain)) return [center]
  }
}

function engage(state: Operation, unit: Crew, target: CombatTarget) {
  if (!canAttack(state, unit)) return false
  const { range } = defenseProfile(state, unit, target)
  const path = within(unit, target, range) ? [] : attackApproach(state, unit, target, range)
  if (!path) return false
  unit.path = path
  unit.pendingShot = undefined
  unit.workCue = undefined
  unit.task = { kind: 'attack', target: target.id, elapsed: 0 }
  return true
}

export function attack(state: Operation, ids: string[], point: Position & { id?: string }, queued = false) {
  if (operationEnded(state)) return
  const target = point.id !== undefined
    ? hostileTarget(state, point.id)
    : nearestThreat(state, point, 2)
  const eligible = state.crew.filter(unit => ids.includes(unit.id) && canAttack(state, unit))
  const assigned = target && eligible.filter(unit => {
    if (queued && (unit.task || unit.orders?.length)) {
      unit.orders ??= []
      if (unit.orders.length >= 12) return false
      unit.orders.push({ point: { x: Math.floor(target.x), y: Math.floor(target.y) }, target: target.id, action: 'attack' })
      return true
    }
    if (!engage(state, unit, target)) return false
    unit.orders = undefined
    unit.guardPost = undefined
    return true
  })
  state.message = assigned?.length ? queued ? 'Attack queued.' : 'Attack ordered.'
    : target && !eligible.length ? 'No available attackers.' : 'Choose a reachable enemy.'
}

export function canTreat(state: Operation, ids: string[], patient: Crew) {
  return patient.hp < maxHealth(state, patient.role) && state.crew.some(unit =>
    ids.includes(unit.id) && unit.id !== patient.id && unit.role === 'nurse' && unit.hp > 0 && !unit.retreat && !carryingPatient(unit)
    && (availableSupplies(state) > 0 || unit.task?.kind === 'heal' && unit.task.careReserved && !unit.task.kitClinic && unit.task.target === patient.id))
}

function treatmentEligible(state: Operation, nurse: Crew, patient: Crew, task: Task, clinic?: Building) {
  if (task.kitClinic) return clinic && careFacility(clinic) && atClinic(clinic, nurse) && atClinic(clinic, patient)
  if (task.automaticCare) return within(nurse, patient, 2) && (task.careReserved || availableSupplies(state) > 0)
  return canTreat(state, [nurse.id], patient)
}

function sendNurse(state: Operation, unit: Crew, patient: Crew) {
  const task = { kind: 'heal' as const, target: patient.id, elapsed: 0 }
  if (within(unit, patient, 1.75)) { unit.task = task; unit.path = []; return true }
  const tile = { x: Math.floor(patient.x), y: Math.floor(patient.y) }
  return route(state, unit, accessCells({ ...tile, width: 1, height: 1 }), task)
}

export function treat(state: Operation, ids: string[], patient: Crew, queued = false) {
  if (operationEnded(state) || !canTreat(state, ids, patient)) return
  for (const nurse of state.crew) {
    if (!ids.includes(nurse.id) || !canTreat(state, [nurse.id], patient)) continue
    if (queued && (nurse.task || nurse.orders?.length)) {
      nurse.orders ??= []
      if (nurse.orders.length >= 12) continue
      nurse.orders.push({ point: { x: Math.floor(patient.x), y: Math.floor(patient.y) }, target: patient.id, action: 'heal' })
      state.message = 'Treatment queued.'
      return
    }
    if (!sendNurse(state, nurse, patient)) continue
    nurse.orders = undefined
    nurse.guardPost = undefined
    state.message = 'Treatment ordered.'
    return
  }
  state.message = 'No selected nurse can reach that unit.'
}

function attackGoals(state: Operation, target: CombatTarget, range: number, walk = state.walk) {
  const goals: Position[] = []
  for (let y = Math.floor(target.y - range); y <= Math.floor(target.y + range); y++) {
    for (let x = Math.floor(target.x - range); x <= Math.floor(target.x + range); x++) {
      if (inside({ x, y }) && walk[tileIndex(x, y)] && within({ x: x + .5, y: y + .5 }, target, range)) goals.push({ x, y })
    }
  }
  return goals
}

export function hostileTarget(state: Operation, id: string) {
  if (id === hostileOutpost.id) return state.outpost && state.outpost.hp > 0 ? state.outpost : undefined
  return state.wraiths.find(unit => unit.id === id && unit.hp > 0)
}

function nearestThreat(state: Operation, point: Position, range: number, id?: string) {
  if (id === hostileOutpost.id) {
    const outpost = hostileTarget(state, id)
    return outpost && within(point, outpost, range) ? outpost : undefined
  }
  let distanceSquared = range * range
  let nearest: Wraith | undefined
  for (const threat of state.wraiths) {
    if (threat.hp <= 0 || id !== undefined && threat.id !== id) continue
    const dx = threat.x - point.x
    const dy = threat.y - point.y
    const squared = dx * dx + dy * dy
    if (squared > distanceSquared || squared === distanceSquared && nearest) continue
    distanceSquared = squared
    nearest = threat
  }
  return nearest
}

function advanceThreat(state: Operation, unit: Crew, extraRange = 0) {
  const mobile = nearestThreat(state, unit, defenseProfile(state, unit).range + extraRange)
  const outpost = hostileTarget(state, hostileOutpost.id)
  if (!outpost || !within(unit, outpost, defenseProfile(state, unit, outpost).range + extraRange)) return mobile
  if (!mobile || within(unit, outpost, Math.hypot(mobile.x - unit.x, mobile.y - unit.y))) return outpost
  return mobile
}

function resolveShots(state: Operation) {
  if (!state.shots.length) return
  state.shots = state.shots.filter(shot => {
    if (shot.impactAt > state.time) return true
    if (shot.hostile) {
      const unit = state.crew.find(item => item.id === shot.target && item.hp > 0)
      if (unit) {
        hurtCrew(state, unit, shot.damage)
        state.shotImpacts.push({ x: unit.x, y: unit.y, at: state.time, target: 'crew', hostile: true })
      }
    } else {
      const target = hostileTarget(state, shot.target)
      if (target) {
        damageHostile(state, target, shot.damage)
        state.shotImpacts.push({
          x: target.x, y: target.y, at: state.time, hostile: false,
          target: target.id === hostileOutpost.id ? 'outpost' : (shot.airborne ?? isAirborneTarget(state, target.id)) ? 'air' : 'ground',
        })
      }
    }
    return false
  })
}

function damageHostile(state: Operation, target: CombatTarget, damage: number) {
  target.hp = Math.max(0, target.hp - damage)
  if (target.id !== hostileOutpost.id || target.hp > 0) return
  state.walk = fieldWalkMask(state)
  fieldEvent(state, 'Raid Outpost destroyed. No further raids will spawn.')
}

function hurtCrew(state: Operation, unit: Crew, damage: number) {
  unit.hp = Math.max(0, unit.hp - damage)
  unit.hitAt = state.time
  unit.morale = Math.max(0, unit.morale - 2)
  if (unit.hp) return
  const interrupted = unit.task?.kind === 'referral' && state.districts.find(district => district.id === unit.task?.district)
  if (interrupted) interrupted.referrals++
  dropCargo(state, unit)
  unit.task = undefined
  unit.path = []
  unit.guardPost = undefined
  unit.pendingShot = undefined
  state.message = roles[unit.role].name + ' is down. Send a Field Nurse.'
}

function fireOutpost(state: Operation) {
  const outpost = state.outpost
  if (!outpost || !outpost.hp || state.time < outpost.nextShotAt) return
  const target = state.crew.filter(unit => unit.hp > 0 && within(outpost, unit, hostileOutpost.range))
    .sort((a, b) => Math.hypot(a.x - outpost.x, a.y - outpost.y) - Math.hypot(b.x - outpost.x, b.y - outpost.y))[0]
  if (!target) return
  state.shots.push({
    id: 'shot-' + state.nextId++, hostile: true, target: target.id, damage: hostileOutpost.damage,
    launchedAt: state.time, impactAt: Math.round((state.time + .4) * 1_000_000) / 1_000_000,
    from: { x: outpost.x, y: outpost.y }, to: { x: target.x, y: target.y },
  })
  outpost.nextShotAt = state.time + hostileOutpost.cooldown
}

export function crewReaction(state: Operation, unit: Crew) {
  const { hit, downed } = reactionCycle
  const elapsed = unit.hitAt === undefined ? Infinity : Math.round((state.time - unit.hitAt) * 1000)
  if (!unit.hp) return { clip: 'downed' as const, frame: Math.min(downed.frames - 1, Math.floor(Math.max(0, elapsed) / downed.frameMs)) }
  if (elapsed >= 0 && elapsed < hit.frames * hit.frameMs) return { clip: 'hit' as const, frame: Math.floor(elapsed / hit.frameMs) }
}

export function riflemanRecovery(state: Operation, unit: Crew) {
  if (unit.role !== 'rifleman' || !unit.hp || (unit.path.length && unit.movedAt === state.time) || unit.pendingShot || unit.strikeAt === undefined || !unit.strikeTarget) return
  const age = Math.round((state.time - unit.strikeAt) * 1000)
  if (age < 0 || state.time >= (unit.guardUntil ?? 0)) return
  const facing = spriteFacing(unit, unit.strikeTarget)
  const fireDuration = riflemanShot.fireFrames * riflemanShot.fireFrameMs
  const reloadAge = age - fireDuration
  if (age < fireDuration) return { clip: 'fire' as const, facing, frame: Math.floor(age / riflemanShot.fireFrameMs) }
  if (reloadAge < riflemanShot.reloadFrames * riflemanShot.reloadFrameMs) {
    return { clip: 'reload' as const, facing, frame: Math.floor(reloadAge / riflemanShot.reloadFrameMs) }
  }
}

function wardThreats(state: Operation, delta: number, airborne: boolean) {
  resolveShots(state)
  for (const unit of state.crew) {
    const pending = unit.pendingShot
    const fieldDuty = unit.task?.kind === 'patrol' || unit.task?.kind === 'escort'
    const combatOrder = unit.task?.kind === 'attack' || unit.task?.kind === 'advance'
    const cue = unit.role === 'nurse' ? activeWorkCue(state, unit) : undefined
    if (cue?.kind === 'heal' || cue?.kind === 'protect') continue
    if (!canAttack(state, unit) || unit.stance === 'passive' && !combatOrder || unit.path.length && !combatOrder && !fieldDuty) {
      unit.pendingShot = undefined
      continue
    }
    const explicit = unit.task?.kind === 'attack' && unit.task.target ? hostileTarget(state, unit.task.target) : undefined
    if (pending) {
      const target = hostileTarget(state, pending.target)
      const { range, damage, cooldown } = defenseProfile(state, unit, target)
      if (!target || !within(unit, target, range) || unit.task?.kind === 'attack' && unit.task.target !== pending.target) {
        unit.pendingShot = undefined
      } else {
        if (unit.role === 'engineer' && target.id === hostileOutpost.id) {
          const contact = state.time >= pending.releaseAt
          workCue(state, unit, 'siege', target, Math.max(0, 1 - (pending.releaseAt - state.time) / engineerSiege.windupSeconds), contact)
          if (contact) {
            damageHostile(state, target, damage)
            unit.pendingShot = undefined
            unit.guardUntil = state.time + cooldown
          }
          continue
        }
        if (state.time < pending.releaseAt) continue
        const distance = Math.hypot(target.x - unit.x, target.y - unit.y)
        const flightMs = Math.max(simulationStepMs, Math.ceil(distance / 20 * 1000 / simulationStepMs) * simulationStepMs)
        const impactAt = Math.round((state.time + flightMs / 1000) * 1_000_000) / 1_000_000
        const airborne = isAirborneTarget(state, target.id)
        state.shots.push({ airborne, id: pending.id ?? 'shot-' + state.nextId++, target: target.id, impactAt, launchedAt: state.time, damage,
          from: { x: unit.x, y: unit.y }, to: { x: target.x, y: target.y } })
        unit.pendingShot = undefined
        unit.guardUntil = state.time + cooldown
        unit.strikeAt = state.time
        unit.strikeAirborne = airborne
        unit.strikeTarget = { x: target.x, y: target.y }
        unit.facing = spriteFacing(unit, target)
        continue
      }
    }
    const advancing = unit.task?.kind === 'advance'
    if ((!state.wraiths.length && !explicit && !(advancing && state.outpost?.hp)) || (unit.guardUntil ?? 0) > state.time) continue
    if (unit.stance === 'pursue' && (!unit.task && !unit.path.length && !unit.orders?.length
      || unit.task?.kind === 'advance')) {
      const target = advancing ? advanceThreat(state, unit) ?? advanceThreat(state, unit, 4) : nearestThreat(state, unit, defenseProfile(state, unit).range + 4)
      const destination = advancing ? unit.path.at(-1) : undefined
      if (target && !within(target, unit, defenseProfile(state, unit, target).range) && engage(state, unit, target)) {
        unit.guardPost = { x: Math.floor(unit.x), y: Math.floor(unit.y) }
        if (destination && unit.task) unit.task.resumeAdvance = { x: Math.floor(destination.x), y: Math.floor(destination.y) }
        continue
      }
    }
    if (unit.path.length && !combatOrder && !fieldDuty) continue
    const threat = unit.task?.kind === 'attack'
      ? explicit && within(unit, explicit, defenseProfile(state, unit, explicit).range) ? explicit : undefined
      : advancing ? advanceThreat(state, unit) : nearestThreat(state, unit, defenseProfile(state, unit).range)
    const { damage, cooldown } = defenseProfile(state, unit, threat)
    const breaching = threat?.id === hostileOutpost.id && unit.role === 'engineer' && hasUpgrade(state, 'breach')
    if (threat && (unit.role === 'rifleman' || breaching)) {
      const windup = breaching ? engineerSiege.windupSeconds : riflemanShot.aimSeconds
      unit.pendingShot = { id: 'shot-' + state.nextId++, target: threat.id, releaseAt: Math.round((state.time + windup) * 1000) / 1000 }
      if (breaching) workCue(state, unit, engineerSiege.clip, threat, 0)
    } else if (threat) {
      damageHostile(state, threat, damage)
      unit.guardUntil = state.time + cooldown
      unit.strikeAt = state.time
      unit.strikeTarget = { x: threat.x, y: threat.y }
      unit.facing = spriteFacing(unit, threat)
    }
  }
  for (const tower of state.structures) {
    const profile = turretProfile(tower.kind)
    if (!profile || !complete(tower) || profile.airborne !== airborne) continue
    tower.ward = Math.max(0, tower.ward - delta)
    if (tower.ward) continue
    const threat = nearestThreat(state, center(tower), profile.range)
    if (!threat) continue
    threat.hp -= profile.damage
    tower.ward = profile.cooldown
    tower.shotAt = state.time
    tower.shotTarget = { x: threat.x, y: threat.y }
  }
}

export const practiceRaidDelay = { min: 5, max: 600 } as const

function raidWaveIndex(time: number, first: number, interval: number) {
  return Math.floor(Math.round((time - first) * 1_000_000) / (interval * 1_000_000))
}

export function swarmSchedule(state: Operation) {
  const { pathway, duration } = state.prevention
  if (!duration || pathway === 'food' || pathway === 'contact' || pathway === 'immunization') return
  const { escalation, waveInterval: interval } = difficulties[state.difficulty]
  const defaultFirst = isCareExercise(state) ? healAndProtect.firstRaidAt[state.difficulty] : escalation
  const first = state.field.trainingMap ? state.practiceRaidAt ?? defaultFirst : defaultFirst
  const next = first + Math.max(0, raidWaveIndex(state.time, first, interval) + 1) * interval
  const exposed = state.outpost?.hp === 0 ? [] : state.districts.filter(district => !district.coverage)
  return { first, next, interval, exposed, source: state.terrain.raidEntry }
}

export function setPracticeRaidDelay(state: Operation, seconds?: number) {
  if (!state.field.trainingMap || operationEnded(state) || !swarmSchedule(state)) return false
  if (seconds !== undefined && (!Number.isInteger(seconds) || seconds < practiceRaidDelay.min || seconds > practiceRaidDelay.max)) return false
  state.practiceRaidAt = seconds === undefined ? undefined : Math.round((state.time + seconds) * 1_000_000) / 1_000_000
  return true
}

export function threatenedShelter(state: Operation) {
  if (!state.territorial || state.field.diseaseId !== 'plague') return
  return state.terrain.sites.find(site => site.id === 'west-home')
}

function interceptsSwarm(barrier: Footprint, threat: Position, goal: Position) {
  const dx = goal.x - threat.x
  const dy = goal.y - threat.y
  const distance = Math.hypot(dx, dy)
  if (!distance) return false
  for (let row = barrier.y; row < barrier.y + barrier.height; row++) {
    for (let column = barrier.x; column < barrier.x + barrier.width; column++) {
      const x = column + .5 - threat.x
      const y = row + .5 - threat.y
      const ahead = (x * dx + y * dy) / distance
      if (ahead >= 0 && ahead <= Math.min(1.2, distance) && Math.abs(x * dy - y * dx) / distance < .65) return true
    }
  }
  return false
}

const hostileMasks = new WeakMap<boolean[], boolean[]>()

function hostileWalkMask(state: Operation) {
  let mask = hostileMasks.get(state.walk)
  if (!mask) {
    mask = state.walk.slice()
    for (const item of state.structures) {
      if (item.kind === 'gate' && complete(item)) mask[tileIndex(item.x, item.y)] = false
    }
    hostileMasks.set(state.walk, mask)
  }
  return mask
}

function advanceThreats(state: Operation, previous: number, delta: number) {
  if (!state.prevention.duration) return
  const airborne = state.field.threat.art === 'mosquito' || state.field.threat.art === 'tsetse'
  const swarm = swarmSchedule(state)
  if (swarm && state.time >= swarm.first && raidWaveIndex(previous, swarm.first, swarm.interval) !== raidWaveIndex(state.time, swarm.first, swarm.interval)) {
    const countBefore = state.wraiths.length
    const entry = swarm.source
    const gates = [{ x: entry.x, y: entry.y }, { x: entry.x + 1, y: entry.y }, { x: entry.x, y: entry.y - 1 }, { x: entry.x, y: entry.y + 1 }]
      .filter(cell => state.walk[tileIndex(cell.x, cell.y)])
    for (const [index, district] of swarm.exposed.entries()) {
      if (state.wraiths.length >= 10) break
      const spawn = gates[index % gates.length] ?? (airborne ? entry : undefined)
      if (spawn) state.wraiths.push({ x: spawn.x + .5, y: spawn.y + .5, id: 'wraith-' + state.nextId++,
        hp: airborne ? 14 : 24, ward: 0, path: [], district: district.id })
    }
    if (state.wraiths.length > countBefore) fieldEvent(state, airborne ? 'Swarm inbound.' : 'Wraiths inbound.', false)
  }
  wardThreats(state, delta, airborne)
  fireOutpost(state)
  if (!state.wraiths.length) return
  const shelter = threatenedShelter(state)
  const shelterDistrict = shelter && state.districts.find(item => item.id === shelter.id)
  const post = state.structures.find(item => item.kind === 'command' && complete(item))
  const defenseTarget = protectedClinic(state) ?? post
  const destination = accessCells(shelter ?? defenseTarget ?? state.terrain.sites[0])
  const barriers = state.structures.filter(item => (item.kind === 'barrier' || item.kind === 'gate') && complete(item))
    .map(item => ({ item, approach: airborne ? [] : accessCells(item) }))
  const defenseApproach = defenseTarget ? accessCells(defenseTarget) : []
  const airGoal = { x: destination[0].x + .5, y: destination[0].y + .5 }
  for (const threat of state.wraiths) {
    if (threat.hp <= 0) continue
    threat.ward = Math.max(0, threat.ward - delta)
    const nearby = state.crew.find(unit => unit.hp > 0 && within(unit, threat, 1.25))
    const barrier = barriers.find(({ item, approach }) => item.integrity > 0 && (airborne
      ? interceptsSwarm(item, threat, airGoal)
      : approach.some(cell => within({ x: cell.x + .5, y: cell.y + .5 }, threat, .7))))
    const obstruction = barrier?.item ?? (defenseTarget && defenseApproach.some(cell =>
      within({ x: cell.x + .5, y: cell.y + .5 }, threat, .65)) ? defenseTarget : undefined)
    const threatensResidents = shelterDistrict && destination.some(cell => within({ x: cell.x + .5, y: cell.y + .5 }, threat, .65))
    if (obstruction || nearby || threatensResidents) {
      if (threat.ward > 0) continue
      threat.ward = 3
      if (obstruction) {
        const damage = obstruction.kind === 'command' ? 2 : airborne ? 4 : 6
        const scale = obstruction.kind === 'barrier' ? wallLength(obstruction) : 1
        obstruction.integrity = Math.max(0, Math.round((obstruction.integrity - damage / scale) * 100) / 100)
        if (!obstruction.integrity) {
          if (obstruction.kind !== 'command') {
            state.walk = fieldWalkMask(state)
            for (const enemy of state.wraiths) enemy.nextRouteAt = undefined
          }
          fieldEvent(state, obstruction.kind === 'command' ? 'Command Post disabled.' : facilityName(obstruction) + ' breached.')
        }
      } else if (nearby) {
        const protectedCrew = isProtected(state, nearby)
        if (!protectedCrew) nearby.acheUntil = state.time + 12
        hurtCrew(state, nearby, protectedCrew ? 1 : 2)
      } else if (shelterDistrict) {
        const reinforced = state.upgrades.includes('shelters')
        shelterDistrict.pressure = Math.min(100, shelterDistrict.pressure + (reinforced ? 1 : 4))
        shelterDistrict.trust = Math.max(0, shelterDistrict.trust - (reinforced ? 0 : 2))
      }
      continue
    }
    if (airborne) {
      threat.path = [airGoal]
    } else if (state.time >= (threat.nextRouteAt ?? 0)) {
      threat.path = movementPath(hostileWalkMask(state), threat, destination, state.terrain) ?? []
      threat.nextRouteAt = state.time + 3
    }
    const next = threat.path[0]
    if (!next) continue
    if (!airborne && !canTravelStraight(hostileWalkMask(state), threat, next, state.terrain)) { threat.path = []; continue }
    const distance = Math.hypot(next.x - threat.x, next.y - threat.y)
    if (distance < .05) {
      threat.path.shift()
      continue
    }
    const speed = Math.min(distance, delta * (airborne ? 1.65 : 1.3))
    threat.x += (next.x - threat.x) * speed / distance
    threat.y += (next.y - threat.y) * speed / distance
  }
  state.wraiths = state.wraiths.filter(threat => {
    if (threat.hp > 0) return true
    const district = state.districts.find(item => item.id === threat.district)
    if (district) district.pressure = Math.max(0, district.pressure - 4)
    return false
  })
}

function scheduleImmunization(state: Operation, district: District, dwelling: Site) {
  const response = state.prevention
  if (district.immunizationDue !== undefined || state.structures.some(item => item.appointments?.some(job => job.district === district.id))) {
    state.message = 'This district already has an immunization appointment.'
    return
  }
  const post = state.structures.find(item => item.kind === 'immunization' && complete(item)
    && accessCells(dwelling).some(start => state.walk[tileIndex(start.x, start.y)]
      && findPath(state.walk, start, accessCells(item), state.terrain)))
  if (!post || state.surveyed.length < state.districts.length || availableKits(state) < response.kits) {
    state.message = 'Survey all district sites, reserve Kits, and open a reachable Immunization Post.'
    return
  }
  state.stock[2] -= response.kits
  post.appointments ??= []
  post.appointments.push({ district: district.id, remaining: 20 })
  fieldEvent(state, 'A district immunization appointment was booked.')
}

export function districtProtected(state: Operation, district: District) {
  if (state.prevention.pathway === 'food') return !!district.lotHeld && !!district.replacementDelivered
  if (!district.coverage) return false
  if (state.prevention.pathway === 'container') return (district.outreach ?? 0) > 0
  if (state.prevention.pathway === 'contact') return state.structures.some(item => item.kind === 'annex' && item.active && complete(item))
  return true
}

function continueConstruction(state: Operation, unit: Crew, finished: Building) {
  unit.task = undefined
  if (unit.orders?.length || !canBuild(unit)) return
  const candidates = state.structures.filter(item => item !== finished && item.integrity > 0 && canBuild(unit, item.kind)
    && item.work < constructionWork(item) && within(center(item), center(finished), 7))
    .sort((a, b) => Math.hypot(a.x - unit.x, a.y - unit.y) - Math.hypot(b.x - unit.x, b.y - unit.y))
  candidates.some(item => assign(state, unit, item, item))
}

function recoverMissionDelivery(state: Operation, unit: Crew, task: Task, delta: number) {
  const accepts = (item: Building) => task.kind === 'referral' ? careFacility(item) : item.kind === 'lab' && complete(item)
  const current = state.structures.find(item => item.id === task.target && accepts(item))
  if (current && (unit.path.length || nearService(current, unit))) return false

  unit.path = []
  task.elapsed += delta
  if (!task.waiting || task.elapsed >= 1) {
    task.waiting = true
    task.elapsed = 0
    const destinations = state.structures.filter(accepts)
    if (current) destinations.sort((a, b) => Number(b === current) - Number(a === current))
    for (const item of destinations) {
      if (route(state, unit, accessCells(item), { ...task, target: item.id, waiting: undefined })) break
    }
  }
  return true
}

export function advance(state: Operation, delta: number) {
  if (operationEnded(state)) return
  const previous = state.time
  state.time = Math.round((state.time + delta) * 1_000_000) / 1_000_000
  if (state.shotImpacts.length) state.shotImpacts = state.shotImpacts.filter(impact => state.time - impact.at < shotImpactSeconds - 1e-9)
  const difficulty = difficulties[state.difficulty]
  const warningAt = difficulty.escalation - difficulty.warning
  if (!isCareExercise(state) && state.prevention.duration && previous < warningAt && state.time >= warningAt) {
    fieldEvent(state, 'Exposure pressure rises in ' + difficulty.warning + ' seconds. Check protection and referral routes in every district.')
  }
  if (state.terrain.floodable) {
    const warning = difficulties[state.difficulty].warning
    if (previous < floodAt - warning && state.time >= floodAt - warning) {
      fieldEvent(state, 'Rising water will close the low crossing in ' + warning + ' seconds. The north bridge remains open.')
    }
    if (previous < floodAt && state.time >= floodAt) {
      state.terrain = floodLowCrossing(state.terrain)
      state.walk = fieldWalkMask(state)
      for (const unit of state.crew) {
        const cell = { x: Math.floor(unit.x), y: Math.floor(unit.y) }
        if (state.walk[tileIndex(cell.x, cell.y)]) continue
        const exits = [-1, 1].map(direction => {
          const exit: Position[] = []
          for (let x = cell.x + direction; inside({ x, y: cell.y }); x += direction) {
            exit.push({ x: x + .5, y: cell.y + .5 })
            if (state.walk[tileIndex(x, cell.y)]) return exit
          }
          return undefined
        }).filter((path): path is Position[] => !!path)
        const retreat = exits.sort((a, b) => a.length - b.length)[0]
        if (!retreat) continue
        const destination = unit.path.at(-1)
        unit.resume = destination && { x: Math.floor(destination.x), y: Math.floor(destination.y) }
        unit.path = retreat
        unit.retreat = true
      }
      fieldEvent(state, 'The low crossing flooded. Crews rerouted to the north bridge.')
    }
  }
  const working = new Map<string, number>()
  for (const unit of state.crew) {
    if (!unit.hp) continue
    if (unit.role === 'nurse' && !unit.task && !unit.path.length && !unit.orders?.length && !unit.retreat
      && unit.ward <= state.time && availableSupplies(state) > 0) {
      const patient = state.crew.find(other => other.hp < maxHealth(state, other.role) && within(other, unit, 2))
      if (patient) unit.task = { kind: 'heal', target: patient.id, automaticCare: true, elapsed: 0 }
    }
    if (state.crew.some(other => other.role === 'nurse' && Math.hypot(other.x - unit.x, other.y - unit.y) < 5)) unit.morale = Math.min(85, unit.morale + delta * .5)
    if (unit.task?.kind === 'attack' && !unit.retreat) {
      const task = unit.task
      const target = task.target && hostileTarget(state, task.target)
      const { range } = defenseProfile(state, unit, target || undefined)
      if (!target || unit.guardPost && !within(unit.guardPost, target, range + 5)) { finishPursuit(state, unit); continue }
      if (within(unit, target, range)) {
        unit.path = []
        task.elapsed = .35
        task.failedApproaches = undefined
        continue
      }
      task.elapsed += delta
      const end = unit.path.at(-1)
      if ((!end || !within(end, target, range)) && task.elapsed >= .35) {
        task.elapsed = 0
        const path = attackApproach(state, unit, target, range)
        if (path) {
          unit.path = path
          task.failedApproaches = undefined
        } else if (!end) {
          task.failedApproaches = (task.failedApproaches ?? 0) + 1
          if (task.failedApproaches >= 3) {
            if (!unit.guardPost) state.message = roles[unit.role].name + ' could not reach the attack target.'
            finishPursuit(state, unit)
          }
        }
      }
      if (unit.path.length) travel(state, unit, delta)
      continue
    }
    if (unit.task?.kind === 'heal' && !unit.retreat) {
      const task = unit.task
      const patient = state.crew.find(item => item.id === task.target)
      const clinic = task.kitClinic && state.structures.find(item => item.id === task.kitClinic)
      const eligible = patient && patient.hp < maxHealth(state, patient.role)
        && treatmentEligible(state, unit, patient, task, clinic || undefined)
      if (!patient || !eligible) {
        unit.task = undefined
        unit.path = []
        continue
      }
      if (!task.kitClinic && !task.automaticCare && !within(unit, patient, 1.75)) {
        if (task.careReserved) {
          task.careReserved = undefined
          task.careEvent = undefined
          task.elapsed = 0
        }
        task.elapsed += delta
        if ((!unit.path.length || task.elapsed >= .5) && !sendNurse(state, unit, patient)) { unit.task = undefined; unit.path = []; continue }
        if (unit.path.length) travel(state, unit, delta)
        continue
      }
      unit.path = []
      if (!task.kitClinic && !task.careReserved) {
        task.careReserved = true
        task.elapsed = 0
      }
      task.careEvent ??= 'care-' + state.nextId++
      task.elapsed += delta
      const contact = task.elapsed + 1e-9 >= treatmentSeconds
      workCue(state, unit, 'heal', patient, task.elapsed / treatmentSeconds, contact)
      if (contact) {
        state.stock[task.kitClinic ? 2 : 1]--
        if (!patient.hp) patient.hitAt = undefined
        const care = task.kitClinic ? 24 : task.automaticCare && hasUpgrade(state, 'satchel') ? 20 : 15
        patient.hp = Math.min(maxHealth(state, patient.role), patient.hp + care)
        unit.task = undefined
        unit.ward = state.time + 10
        if (clinic) fieldEvent(state, facilityName(clinic) + ' treated ' + roles[patient.role].name + ' with a Care Kit.')
      }
      continue
    }
    if ((unit.task?.kind === 'patrol' || unit.task?.kind === 'escort') && !unit.retreat) {
      advanceFieldDuty(state, unit, unit.task, delta)
      continue
    }
    if (unit.task?.kind === 'advance' && !unit.retreat
      && advanceThreat(state, unit)) continue
    const delivery = unit.task
    if (delivery && (delivery.kind === 'referral' || delivery.kind === 'specimen') && !unit.retreat
      && recoverMissionDelivery(state, unit, delivery, delta)) continue
    if (unit.path.length) { travel(state, unit, delta); continue }
    const task = unit.task
    if (!task) {
      const next = unit.orders?.shift()
      if (next) {
        if (next.action === 'patrol' || next.action === 'escort' || next.action === 'scout') {
          beginFieldDuty(state, unit, next)
        } else if (next.action === 'attack') {
          const threat = next.target && hostileTarget(state, next.target)
          if (threat) engage(state, unit, threat)
        } else if (next.action === 'heal') {
          const patient = state.crew.find(item => item.id === next.target)
          if (patient && canTreat(state, [unit.id], patient)) sendNurse(state, unit, patient)
        } else {
          const target = next.target ? entity(state, next.target) : undefined
          if (next.target && !target) continue
          if (next.action === 'construct' && (!target || !('work' in target) || complete(target))) continue
          if (!assign(state, unit, next.point, target)) state.message = roles[unit.role].name + ' could not reach a queued order.'
          else if (next.action === 'advance' && unit.task) unit.task.kind = 'advance'
        }
      }
      continue
    }
    task.elapsed += delta
    const target = task.target && entity(state, task.target)
    if (unit.load && (task.kind === 'deliver' || task.kind === 'haul')) {
      finishDelivery(state, unit, task, task.kind === 'haul' && target && 'name' in target ? target : undefined)
      continue
    }
    if (!target && task.kind === 'haul' && !unit.orders?.length && task.target?.startsWith('tree-')) {
      const cell = Number(task.target.slice(5))
      if (nextTimber(state, unit, { x: cell % mapSize, y: Math.floor(cell / mapSize) })) continue
    }
    if (!target || task.kind === 'move' || task.kind === 'advance') { unit.task = undefined; continue }
    if (task.kind === 'haul' && (target.kind === 'cache' || target.kind === 'cargo' || target.kind === 'tree')) haul(state, unit, target, task)
    if (task.kind === 'build' && 'work' in target) {
      if (complete(target)) { continueConstruction(state, unit, target); continue }
      if (!canBuild(unit, target.kind) || !nearService(target, unit)) { unit.task = undefined; continue }
      const count = working.get(target.id) ?? 0
      const medical = unit.role === nurseBuild.actor
      const cycle = medical ? nurseBuild.cycleSeconds : workCycles.build.seconds
      const contactOffset = medical ? cycle * nurseBuild.contactFrame / nurseBuild.frames : 0
      const beat = (elapsed: number) => Math.floor((elapsed - contactOffset + 1e-9) / cycle)
      const phase = task.elapsed % cycle / cycle
      workCue(state, unit, 'build', center(target), phase, beat(task.elapsed) > beat(task.elapsed - delta))
      target.work += (count < 2 ? [1, .6][count] : .35 * .6 ** (count - 2)) * builderRate(unit.role) * delta
      working.set(target.id, count + 1)
      if (complete(target) && target.kind !== 'barrier') {
        if (target.kind === 'gate') state.walk = fieldWalkMask(state)
        fieldEvent(state, buildings[target.kind].name + ' opened.')
      }
    }
    if (task.kind === 'survey' && task.elapsed >= (hasUpgrade(state, 'optics') ? 5 : 8)) {
      if (!state.surveyed.includes(target.id)) {
        state.surveyed.push(target.id)
        if (!state.prevention.duration && state.surveyed.length === 1) {
          const district = state.districts.find(item => item.id === districtForSite(target.id))
          if (district) district.referrals = Math.max(1, district.referrals)
        }
        fieldEvent(state, ('name' in target ? target.name : 'Field site') + ' surveyed.')
      }
      unit.task = undefined
    }
    if (task.kind === 'habitat' && task.elapsed >= 12) {
      const district = state.districts.find(item => item.id === 'west-home')
      if (district && state.surveyed.includes(target.id) && availableKits(state) >= 2) {
        state.stock[2] -= 2
        district.habitat = 150
        state.message = 'The surveyed shallow pool is being managed. Household nets still protect against night exposure.'
      } else state.message = 'Survey the shallow pool and reserve two Kits before habitat work.'
      unit.task = undefined
    }
    if (task.kind === 'activate' && 'active' in target) {
      if (target.active || !complete(target) || !nearService(target, unit)) { unit.task = undefined; continue }
      const contact = task.elapsed + 1e-9 >= workCycles.activate.seconds
      workCue(state, unit, 'activate', center(target), task.elapsed / workCycles.activate.seconds, contact)
      if (!contact) continue
      target.active = true
      state.message = buildings[target.kind].name + ' is ready to serve the district.'
      unit.task = undefined
    }
    if (task.kind === 'sample' && task.elapsed >= 8) {
      const alreadyCollected = state.confirmed.includes(target.id) || state.structures.some(item => item.samples.includes(target.id))
        || state.crew.some(other => other !== unit && other.task?.kind === 'specimen' && other.task.district === target.id)
      if (!alreadyCollected && state.surveyed.includes(target.id)) {
        const lab = state.structures.find(item => item.kind === 'lab' && complete(item) && route(state, unit, accessCells(item),
          { kind: 'specimen', target: item.id, district: target.id, elapsed: 0 }))
        if (lab) continue
        state.message = 'Build a reachable Field Lab to process the sample.'
      } else state.message = alreadyCollected ? 'This site already has a sample.' : 'Survey this site before collecting a sample.'
      unit.task = undefined
    }
    if (task.kind === 'specimen' && 'samples' in target && task.district && complete(target)) {
      const district = task.district
      if (!state.confirmed.includes(district) && !state.structures.some(item => item.samples.includes(district))) target.samples.push(district)
      unit.task = undefined
    }
    if (task.kind === 'repair' && 'integrity' in target) {
      if (!nearService(target, unit) || !state.stock[0] || target.integrity >= 100) { unit.task = undefined; continue }
      if (task.elapsed + 1e-9 < workCycles.repair.seconds) {
        workCue(state, unit, 'repair', center(target), task.elapsed / workCycles.repair.seconds)
        continue
      }
      if (!target.integrity && target.kind === 'barrier' && state.crew.some(crew => occupies(target, crew))) continue
      const reopening = !target.integrity && (target.kind === 'barrier' || target.kind === 'gate')
      spend(state, [1, 0, 0])
      const scale = target.kind === 'barrier' ? wallLength(target) : 1
      target.integrity = Math.min(100, Math.round((target.integrity + 8 / scale) * 100) / 100)
      task.elapsed = 0
      workCue(state, unit, 'repair', center(target), 1, true)
      if (reopening) state.walk = fieldWalkMask(state)
    }
    if (task.kind === 'recover' && 'integrity' in target && task.elapsed >= 6) {
      if (availableSupplies(state) > 0 && unit.hp < maxHealth(state, unit.role)) {
        state.stock[1]--
        unit.hp = Math.min(maxHealth(state, unit.role), unit.hp + 15)
        task.elapsed = 0
      } else unit.task = undefined
    }
    if (task.kind === 'referral' && 'patients' in target) {
      if (!careFacility(target)) continue
      if (!target.patients) {
        const patient = task.patient ?? unit
        const from = { x: patient.x, y: patient.y }
        const to = accessCells(target).map(cell => ({ x: cell.x + .5, y: cell.y + .5 }))
          .find(point => within(unit, point, 1.5) && !within(unit, point, .6)
            && canTravelStraight(state.walk, from, point, state.terrain))
          ?? { x: unit.x, y: unit.y }
        target.admission = { at: state.time, from: canTravelStraight(state.walk, from, to, state.terrain) ? from : to, to }
      }
      target.patients++
      unit.task = undefined
    }
    if (task.kind === 'food-pickup' && 'work' in target && task.elapsed >= 4) {
      const dwelling = task.district && entity(state, task.district)
      const district = state.districts.find(item => item.id === task.district)
      if (dwelling && district && !district.replacementDelivered && complete(target) && foodDepotConnected(state, target)
        && route(state, unit, accessCells(dwelling), { kind: 'food-deliver', target: dwelling.id, district: district.id, elapsed: 0 })) continue
      unit.task = undefined
      state.message = 'Replacement food needs an open supply route to the depot and dwelling.'
    }
    if (task.kind === 'food-deliver' && task.elapsed >= 4) {
      const district = state.districts.find(item => item.id === task.district)
      if (district && !district.replacementDelivered) {
        district.replacementDelivered = true
        fieldEvent(state, 'Replacement food delivered to the ' + districtName(district.id) + ' district.')
      }
      unit.task = undefined
    }
    if (task.kind === 'visit' && task.elapsed >= (unit.role === 'engineer' ? 12 : 8)) {
      const districtId = districtForSite(target.id)
      const district = state.districts.find(item => item.id === districtId)
      if (district) {
        if (unit.role === 'nurse') {
          district.trust = Math.min(100, district.trust + 8)
          if (state.prevention.pathway === 'container' && target.kind === 'home') {
            district.outreach = state.field.diseaseId === 'chikungunya' ? 160 : 210
            fieldEvent(state, 'Household daytime protection reviewed in the ' + districtName(district.id) + ' district.')
          }
        }
        const response = state.prevention
        if (state.field.diseaseId === 'plague' && unit.role === 'crew') {
          if (target.kind === 'survey') {
            if (district.fleaControlled) state.message = 'Flea control is already complete here.'
            else if (!state.surveyed.includes(target.id) || availableKits(state) < 2) state.message = 'Survey the flea site and reserve two Kits.'
            else {
              state.stock[2] -= 2
              district.fleaControlled = true
              state.message = 'Flea control complete. Send Field Crew to the dwelling for rodent exclusion.'
            }
            unit.task = undefined
            continue
          }
          if (!district.fleaControlled) {
            state.message = 'Complete flea control at the survey site before rodent exclusion.'
            unit.task = undefined
            continue
          }
        }
        if (!isCareExercise(state) && target.kind === response.site && unit.role === response.lead && response.duration > 0) {
          if (response.pathway === 'immunization' && target.kind === 'home') scheduleImmunization(state, district, target)
          else if (response.facility && !state.structures.some(item => item.kind === response.facility && complete(item)
            && (item.kind !== 'water' && item.kind !== 'annex' || item.active))) {
            state.message = 'Make the ' + buildings[response.facility].name + ' operational first.'
          } else if (state.surveyed.length >= state.districts.length && (!response.evidence || state.confirmed.includes(target.id)) && availableKits(state) >= response.kits) {
            if (response.pathway === 'food') district.lotHeld = true
            else district.coverage = response.duration + (unit.role === 'engineer' && hasUpgrade(state, 'fittings') ? 40 : 0)
            state.stock[2] -= response.kits
            fieldEvent(state, response.action + ' completed in the ' + districtName(district.id) + ' district.')
          } else {
            state.message = 'Check the required surveys, laboratory findings and Kits.'
          }
        }
      }
      if (unit.role === 'nurse' && district?.referrals) {
        const clinic = [...state.structures].filter(careFacility)
          .sort((a, b) => a.patients - b.patients || Math.hypot(unit.x - a.x, unit.y - a.y) - Math.hypot(unit.x - b.x, unit.y - b.y))
          .find(item => route(state, unit, accessCells(item), { kind: 'referral', target: item.id, district: district.id, elapsed: 0 }))
        if (clinic) {
          district.referrals--
          continue
        }
        state.message = 'Build a reachable Clinic to receive referrals.'
      }
      unit.task = undefined
    }
  }

  advanceThreats(state, previous, delta)
  for (const item of state.structures) {
    advanceVaccinations(state, item, delta)
    const production = item.production?.[0]
    if (production && complete(item) && !productionWaitingForStaff(state, item)) {
      production.remaining = Math.max(0, Math.round((production.remaining - delta) * 1_000_000) / 1_000_000)
      if (!production.remaining) {
        const recipe = recipes[production.recipe]
        if (production.recipe === 'protection') state.protectionDoses += recipe.output
        else if (recipe.resource === null) state.reliefPacks += recipe.output
        else state.stock[recipe.resource] += recipe.output
        item.production?.shift()
        fieldEvent(state, 'Produced ' + recipe.output + ' ' + recipe.outputName + '.', false)
      }
    }
    const appointment = item.appointments?.[0]
    if (appointment && complete(item) && state.crew.some(unit =>
      unit.role === 'nurse' && unit.hp && !unit.path.length && nearService(item, unit))) {
      appointment.remaining = Math.max(0, appointment.remaining - delta)
      if (!appointment.remaining) {
        const district = state.districts.find(entry => entry.id === appointment.district)
        if (district) district.immunizationDue = state.time + (state.prevention.maturity ?? 30)
        item.appointments?.shift()
        fieldEvent(state, 'A district completed its immunization appointment. Coverage is developing.')
      }
    }
    if (item.kind === 'lab' && complete(item) && item.samples.length && state.crew.some(unit =>
      unit.role === 'engineer' && unit.hp && !unit.path.length && within(unit, center(item), 4))) {
      item.care += delta * (hasUpgrade(state, 'bench') && item.samples.length > 1 ? 2 : 1)
      if (item.care >= 20) {
        const result = item.samples.shift()!
        if (!state.confirmed.includes(result)) state.confirmed.push(result)
        item.care = 0
        fieldEvent(state, 'Field Lab processed an independent sample.')
      }
    }
    if (careFacility(item) && item.patients && patientAdmissionAge(state, item) >= patientAdmission.durationMs && availableSupplies(state) >= 2) {
      const staff = state.crew.filter(unit => unit.role === 'nurse' && unit.hp && !unit.path.length && within(unit, center(item), 4)).length
      item.care += delta * Math.min(staff, item.patients, hasUpgrade(state, 'workflow') ? 3 : 2) * (item.hospital ? hospitalCareMultiplier : 1)
      if (item.care >= 18) {
        item.patients--
        item.dischargedAt = state.time
        item.care = 0
        state.stock[1] -= 2
        state.served++
        fieldEvent(state, 'A civilian referral completed care.')
      }
    }
    if (item.research) {
      if (!complete(item) || researchWaitingForStaff(state, item)) continue
      const job = item.research
      job.remaining = Math.max(0, Math.round((job.remaining - delta) * 1_000_000) / 1_000_000)
      if (job.remaining) continue
      const key = job.upgrade
      item.research = undefined
      if (key === 'hospital' ? item.hospital : hasUpgrade(state, key)) continue
      if (key === 'hospital') item.hospital = true
      else state.upgrades.push(key)
      if (key === 'optics') for (const unit of state.crew) if (unit.role === 'rifleman') revealCrewPosition(state, unit)
      if (key === 'lantern') for (const unit of state.crew) if (unit.role === 'rifleman' && unit.hp) unit.hp += 15
      state.message = key === 'hospital' ? 'Hospital conversion completed.' : upgrades[key].name + ' research completed.'
      continue
    }
    const job = item.queue[0]
    if (!job || !complete(item) || state.crew.length >= capacity(state)) continue
    job.remaining = Math.max(0, Math.round((job.remaining - delta) * 1_000_000) / 1_000_000)
    if (job.remaining > 0) continue
    const exit = accessCells(item).find(point => walkFor(state, job)[tileIndex(point.x, point.y)])
    if (!exit) { job.remaining = 0; state.message = facilityName(item) + ' exit is blocked.'; continue }
    const unit: Crew = { x: exit.x + .5, y: exit.y + .5, role: job.role, id: 'crew-' + state.nextId++, path: [], morale: 75, hp: maxHealth(state, job.role), ward: 0 }
    state.crew.push(unit)
    revealCrewPosition(state, unit)
    item.queue.shift()
    if (item.rally) {
      const target = item.rallyTarget ? entity(state, item.rallyTarget) : undefined
      if (!assign(state, unit, item.rally, target)) state.message = roles[unit.role].name + ' arrived, but its rally is blocked.'
      if (item.rallyOrders?.length) unit.orders = item.rallyOrders.slice()
    }
  }

  if (isCareExercise(state)) {
    const clinic = protectedClinic(state)
    const underCare = clinic && (clinic.patients > 0 || state.served > 0)
    state.hold = underCare ? Math.min(healAndProtect.defenseSeconds, Math.round((state.hold + delta) * 1_000_000) / 1_000_000) : 0
    const raidResolved = !state.wraiths.length && (state.outpost?.hp === 0 || state.time >= (swarmSchedule(state)?.first ?? Infinity))
    state.outcome = state.hold >= healAndProtect.defenseSeconds && state.served > 0 && raidResolved
      && state.structures.every(item => item.dischargedAt === undefined || state.time - item.dischargedAt >= patientCare.dischargeSeconds)
    if (state.outcome) fieldEvent(state, 'The patient was discharged and the Clinic held.')
    checkRelief(state, previous)
    return
  }

  for (const district of state.districts) {
    district.coverage = Math.max(0, district.coverage - delta)
    if (district.outreach !== undefined) district.outreach = Math.max(0, district.outreach - delta)
    if (district.immunizationDue !== undefined && state.time >= district.immunizationDue) {
      district.immunizationDue = undefined
      district.coverage = state.prevention.duration
      fieldEvent(state, 'District immunization coverage is now active.')
    }
    district.habitat = Math.max(0, district.habitat - delta)
    if (Math.floor(previous / 5) !== Math.floor(state.time / 5)) {
      const exposed = state.prevention.duration > 0 && (state.prevention.pathway !== 'food' || !district.lotHeld) && state.time >= difficulties[state.difficulty].escalation
      const change = districtProtected(state, district) ? -3
        : state.prevention.pathway === 'food' && district.lotHeld ? -1 : state.prevention.pathway === 'container' && district.coverage > 0 ? -1 : exposed ? 3 : 0
      district.pressure = Math.min(100, Math.max(0, district.pressure + change - (district.habitat > 0 ? 1 : 0)))
    }
    if (district.referrals < 6 && district.pressure > 40 && Math.floor(previous / 20) !== Math.floor(state.time / 20)) district.referrals++
  }
  checkRelief(state, previous)
  const ready = state.surveyed.length >= state.districts.length && state.structures.some(careFacility)
    && !state.structures.some(item => item.patients > 0) && !state.crew.some(unit => unit.task?.kind === 'referral')
  const stable = state.districts.every(item => districtProtected(state, item) && item.pressure <= 25 && !item.referrals)
  const investigated = state.confirmed.length >= state.districts.length && state.districts.every(item => item.trust >= 68 && !item.referrals)
  const holding = ready && (state.prevention.duration ? stable : investigated) && serviceRoutesOpen(state)
  state.hold = holding ? state.hold + delta : 0
  state.outcome = holding && (!state.prevention.duration || state.hold >= 90)
  if (state.outcome) fieldEvent(state, 'The operation met its handover requirements.')
}

const deliveryEdge = { x: 49, y: 81 }
const routeCache = new WeakMap<boolean[], Map<string, boolean>>()

function serviceRoutesOpen(state: Operation) {
  const clinics = state.structures.filter(careFacility)
  const key = clinics.map(item => item.id).join(',')
  let routes = routeCache.get(state.walk)
  if (!routes) { routes = new Map(); routeCache.set(state.walk, routes) }
  const previous = routes.get(key)
  if (previous !== undefined) return previous
  const destinations = clinics.flatMap(accessCells)
  const open = state.districts.every(district => {
    const dwelling = state.terrain.sites.find(site => site.id === district.id)!
    return accessCells(dwelling).some(exit => state.walk[tileIndex(exit.x, exit.y)] && findPath(state.walk, exit, destinations, state.terrain))
  })
  routes.set(key, open)
  return open
}

function checkRelief(state: Operation, previous: number) {
  if (state.time >= 360 && Math.floor((previous - 360) / 240) !== Math.floor((state.time - 360) / 240)) {
    const cart = walkFor(state, { role: 'gatherer' })
    if (cart[tileIndex(deliveryEdge.x, deliveryEdge.y)] && findPath(cart, deliveryEdge, accessCells(state.terrain.sites[0]), state.terrain)) {
      state.stock[0] += 45
      state.stock[1] += 35
      state.stock[2] += 20
      state.deliveries++
      fieldEvent(state, 'A field supply delivery arrived.')
    } else fieldEvent(state, 'The delivery route is blocked. Reopen access before the next scheduled drop.')
  }
  const post = state.structures.find(item => item.kind === 'command')
  const shortage = !post && !affordable(state, buildings.command.cost)
    || state.stock[2] < state.prevention.kits && !state.caches.kits
  if (!shortage) state.shortageSince = undefined
  else if (!state.emergencyDrop) {
    state.shortageSince ??= state.time
    if (state.time - state.shortageSince >= 60) {
      state.stock[0] += 35
      state.stock[1] += 25
      state.stock[2] += 10
      state.emergencyDrop = true
      fieldEvent(state, 'A one-time emergency foot drop reached the staging point.')
    }
  }
  if (!state.crew.some(unit => unit.hp > 0)) {
    const exit = accessCells(state.terrain.sites[0]).find(point => state.walk[tileIndex(point.x, point.y)])
    if (!state.relief && exit && state.crew.length < 42) {
      state.relief = true
      const nurse: Crew = { x: exit.x + .5, y: exit.y + .5, id: 'crew-' + state.nextId++, role: 'nurse', path: [],
        morale: 75, hp: maxHealth(state, 'nurse'), ward: 0 }
      state.crew.push(nurse)
      revealCrewPosition(state, nurse)
      state.stock[1] = Math.max(state.stock[1], 5)
      fieldEvent(state, 'A relief nurse arrived at the emergency drop point.')
    } else {
      state.ending = 'crew-down'
      fieldEvent(state, 'All responders are down. The operation has ended.')
    }
  }
}
