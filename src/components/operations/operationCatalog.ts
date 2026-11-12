import type { BuildingKind, Role } from './operation'

export const buildingDetails = {
  command: ['Headquarters', 'Anchors the build perimeter, adds capacity, and researches field upgrades.'],
  barracks: ['Defense · Training', 'A dedicated training yard for Escorts and Patrol Riflemen.'],
  quarters: ['Support · Housing', 'Raises the crew limit by six.'],
  depot: ['Logistics · Training', 'Receives carried stock and dispatches Logistics Runners.'],
  clinic: ['Medical · Training', 'Receives referrals and provides a recovery point for injured crew.'],
  outreach: ['Community · Training', 'Trains personnel who brief households and support district outreach.'],
  workshop: ['Engineering · Training', 'Trains Site Engineers and WASH Technicians and researches field equipment.'],
  lab: ['Research · Training', 'Processes independent samples and trains field specialists.'],
  vector: ['Vector response · Training', 'Trains Vector Technicians for habitat work and defense against swarms.'],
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
  crew: ['Builder', 'Spade', 'Builds and repairs structures and gathers stock.'],
  engineer: ['Builder', 'Engineering hammer', 'Builds faster, repairs structures, and gathers stock.'],
  scout: ['Recon', 'Scout staff', 'Moves quickly and surveys districts.'],
  nurse: ['Medical', 'Medical satchel', 'Treats wounded crew and transports referrals.'],
  liaison: ['Community', 'Field kit', 'Briefs households and supports crew morale.'],
  technician: ['Anti-swarm specialist', 'Mist ward', 'Services habitats and excels against flying swarms.'],
  runner: ['Logistics', 'Delivery satchel', 'Moves supplies efficiently along roads.'],
  wash: ['Infrastructure', 'Water service kit', 'Commissions safe-water facilities.'],
  ipc: ['Protected care', 'Protective field kit', 'Commissions protected referral annexes.'],
  lab: ['Research', 'Specimen case', 'Collects and delivers samples for analysis.'],
  animal: ['Research', 'Animal care kit', 'Collects samples for veterinary investigation.'],
  escort: ['Frontline fighter', 'Ward carbine', 'Durable defender with a faster attack against ground threats.'],
  rifleman: ['Ranged fighter', 'Long ward rifle', 'Longer reach and a heavier ground hit. Position behind Escorts.'],
} satisfies Record<Role, readonly [string, string, string]>
