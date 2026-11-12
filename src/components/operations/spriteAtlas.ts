export const spriteAtlas = {
  tile: 128,
  columns: 8,
  anchor: { x: 64, y: 106 },
  standingHeight: 78,
  facings: ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'],
} as const

export const engineerSiege = {
  actor: 'engineer',
  clip: 'siege',
  frames: 8,
  loop: false,
  windupSeconds: .8,
  impactFrame: 7,
  // The sledge head in the contact frame, in facing order and tile pixels.
  contactPoints: [
    { x: 53, y: 97 }, { x: 34, y: 98 }, { x: 22, y: 102 }, { x: 25, y: 96 },
    { x: 38, y: 96 }, { x: 96, y: 90 }, { x: 108, y: 97 }, { x: 103, y: 102 },
  ],
} as const

export function engineerSiegeFrame(phase: number, contact: boolean) {
  return contact ? engineerSiege.impactFrame
    : Math.min(engineerSiege.impactFrame - 1, Math.floor(phase * engineerSiege.impactFrame))
}

export const nurseProtection = {
  actor: 'nurse',
  clip: 'protect',
  frames: 6,
  loop: false,
  seconds: 2,
  contactFrame: 5,
} as const

export function nurseProtectionFrame(phase: number, contact: boolean) {
  return contact ? nurseProtection.contactFrame
    : Math.min(nurseProtection.contactFrame - 1, Math.floor(phase * nurseProtection.contactFrame))
}

export const nurseBuild = {
  actor: 'nurse',
  clip: 'build',
  frames: 8,
  loop: true,
  cycleSeconds: .8,
  contactFrame: 5,
} as const

export function nurseBuildFrame(phase: number, contact: boolean, repairing: boolean) {
  if (contact) return nurseBuild.contactFrame
  return Math.min(nurseBuild.frames - 1, Math.floor(phase * (repairing ? nurseBuild.contactFrame : nurseBuild.frames) + 1e-9))
}

export const crewCarry = { actor: 'crew', clip: 'carry', loop: true } as const
export const walkCycle = { frames: 8, distance: 1.2 } as const

export function walkFrame(stride = 0) {
  return Math.floor(stride * walkCycle.frames / walkCycle.distance) % walkCycle.frames
}
