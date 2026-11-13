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

export const riflemanShot = {
  actor: 'rifleman',
  aimClip: 'ready',
  aimFrames: 4,
  aimSeconds: .35,
  fireClips: ['fire', 'fire-air'],
  fireFrames: 8,
  fireFrameMs: 50,
  reloadFrames: 6,
  reloadFrameMs: 100,
  loop: false,
  // Muzzle location in the release pose, in facing order, for each angle.
  muzzles: [
    [[69, 52], [37, 58], [23, 46], [26, 41], [63, 33], [96, 42], [103, 46], [94, 62]],
    [[84, 39], [38, 44], [26, 39], [35, 35], [61, 28], [84, 34], [92, 41], [92, 42]],
  ],
} as const

export function riflemanAimFrame(time: number, releaseAt: number, airborne: boolean) {
  const phase = Math.max(0, 1 - (releaseAt - time) / riflemanShot.aimSeconds)
  const frame = Math.min(riflemanShot.aimFrames - 1, Math.floor(phase * riflemanShot.aimFrames))
  return frame + (airborne ? riflemanShot.aimFrames : 0)
}

export const patientAdmission = {
  actor: 'patient',
  clip: 'admit',
  frames: 6,
  loop: false,
  durationMs: 900,
  approachMs: 450,
} as const

export const patientBedAnchor = { x: 64, y: 106 } as const

export const idleCycle = { clip: 'idle', frames: 4, frameMs: 350, loop: true } as const

export function idleFrame(time: number, unitId: string) {
  const offset = Array.from(unitId).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return (Math.floor(Math.round(time * 1000) / idleCycle.frameMs) + offset) % idleCycle.frames
}
