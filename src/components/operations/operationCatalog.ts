import type { BuildingKind, Role } from './operation'

export const buildingDetails = {
  command: ['Headquarters', 'Anchors the build perimeter, adds capacity, and researches field upgrades.'],
  barracks: ['Defense · Training', 'Trains Patrol Riflemen for ground and air defense.'],
  quarters: ['Support · Housing', 'Raises the crew limit by six.'],
  depot: ['Logistics · Training', 'Receives carried stock and dispatches Resource Gatherers.'],
  clinic: ['Medical · Training', 'Receives referrals and provides a recovery point for injured crew.'],
  outreach: ['Community · Training', 'Supports household outreach and district coordination.'],
  workshop: ['Engineering · Training', 'Trains Engineers and researches field equipment.'],
  lab: ['Research · Training', 'Processes independent samples delivered by Engineers.'],
  vector: ['Vector response · Training', 'Supports Field Crew habitat work.'],
  water: ['Infrastructure', 'Provides safe-water service after a WASH Technician activates it.'],
  annex: ['Medical · Protected care', 'Adds a protected referral site when commissioned by an IPC Specialist.'],
  environmental: ['Infrastructure', 'Provides a service point for environmental response missions.'],
  immunization: ['Medical · Appointments', 'Hosts district immunization appointments when staffed by a Field Nurse.'],
  lantern: ['Defense · Ground ward', 'Automatically wards ground threats within range.'],
  gate: ['Defense · Passage', 'Crew can pass. Hostiles must breach it or go around. Build on a dry road.'],
  sentry: ['Defense · Ground', 'Automatically fires on ground threats. Longer reach than a Lantern Tower.'],
  skyward: ['Defense · Air', 'Projects a ward pulse at flying swarms.'],
  garden: ['Logistics · Production', 'Harvests provisions into the Supplies stockpile.'],
  barrier: ['Defense · Obstruction', 'Blocks ground movement and stalls flying swarms that cross it. Builders can repair breaches.'],
} satisfies Record<BuildingKind, readonly [string, string]>

export const roleDetails = {
  crew: ['Builder', 'Spade', 'Builds, repairs, gathers stock, surveys sites, and services habitats.'],
  gatherer: ['Economy', 'Delivery satchel', 'Harvests and delivers bulk stock, with a road bonus.'],
  engineer: ['Engineering', 'Engineering hammer', 'Builds faster, repairs structures, commissions utilities, and runs evidence work.'],
  nurse: ['Medical', 'Medical satchel', 'Builds medical facilities, treats crew, transports referrals, and visits households.'],
  rifleman: ['Infantry', 'Ward rifle', 'Scouts, surveys, and fires on ground enemies and flying swarms.'],
} satisfies Record<Role, readonly [string, string, string]>
