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

export const reactionCycle = {
  hit: { frames: 4, frameMs: 50, firstColumn: 0 },
  downed: { frames: 4, frameMs: 100, firstColumn: 4 },
} as const

export const patientCare = {
  frames: 4, frameMs: 500, recoveryColumn: 4, dischargeSeconds: 1.5,
} as const

export const workCycles = {
  build: { frames: 8, seconds: .6 },
  repair: { seconds: 2 },
  activate: { frames: 6, seconds: 12, repeats: 3 },
  gather: { frames: 8, repeats: 3 },
  unload: { frames: 4, seconds: 2 },
  treat: { frames: 8, seconds: 1.5 },
} as const

type Point = Readonly<{ x: number; y: number }>
type AtlasTiming =
  | { basis: 'still' }
  | { basis: 'stride'; distance: number }
  | { basis: 'time'; frameMs: number }
  | { basis: 'event'; seconds?: number; contactFrame?: number; repeats?: number }

type AtlasTrack = {
  frames: number
  loop: boolean
  timing: AtlasTiming
  firstColumn?: number
}

type AttachmentKind = 'hand' | 'toolContact' | 'patientContact' | 'muzzle'
type AtlasAttachment = { frame: number; points: readonly Point[] }

function attachment(frame: number, pairs: readonly (readonly [number, number])[]): AtlasAttachment {
  return { frame, points: pairs.map(([x, y]) => ({ x, y })) }
}

// Each row lists the visible cargo center in successive frames. The north
// facing hides a front-carried load behind the body.
const cargoCenters = {
  crew: [
    [[63,65],[63,65],[63,66],[63,66],[63,66],[63,65],[63,66],[63,71]],
    [[55,68],[56,69],[56,70],[56,70],[55,69],[55,70],[55,69],[56,71]],
    [[53,69],[53,70],[53,68],[53,70],[54,69],[53,69],[54,69],[54,71]],
    [[49,67],[50,69],[49,68],[49,68],[49,66],[49,66],[50,66],[49,66]],
    [[64,57],[64,57],[64,57],[64,57],[64,57],[64,57],[64,57],[64,57]],
    [[78,63],[78,63],[77,63],[78,62],[78,62],[78,62],[78,63],[78,63]],
    [[77,68],[77,68],[76,67],[77,68],[77,68],[77,68],[77,68],[76,68]],
    [[72,68],[72,69],[73,69],[73,69],[72,68],[72,68],[73,68],[72,69]],
  ],
  gatherer: [
    [[63,61],[64,62],[64,63],[64,63],[64,63],[64,63],[63,63],[64,62]],
    [[58,66],[57,67],[57,67],[57,67],[57,68],[57,67],[57,67],[57,66]],
    [[56,68],[56,69],[56,68],[56,69],[56,69],[56,68],[56,69],[56,69]],
    [[56,68],[56,68],[56,67],[56,67],[56,67],[56,67],[56,67],[56,66]],
    [[64,60],[64,60],[64,60],[64,60],[64,60],[64,60],[64,60],[64,60]],
    [[72,62],[72,62],[72,62],[72,62],[72,62],[72,62],[72,62],[72,62]],
    [[72,69],[72,69],[72,69],[72,70],[72,70],[72,70],[72,69],[72,69]],
    [[70,67],[70,67],[70,67],[70,67],[70,68],[70,67],[70,68],[70,68]],
  ],
  unload: [
    [[63,64],[63,83]], [[57,65],[53,81]],
    [[53,62],[53,80]], [[55,62],[53,82]],
    [[64,60],[64,74]], [[76,64],[76,81]],
    [[55,62],[53,81]], [[73,66],[76,83]],
  ],
} as const

export function cargoAttachment(actor: 'crew' | 'gatherer', clip: 'carry' | 'unload', facing: number, frame: number) {
  const pair = (clip === 'unload' ? cargoCenters.unload : cargoCenters[actor])[facing]?.[frame]
  if (!pair || facing === 4 || actor === 'gatherer' && facing === 5 && clip === 'carry') return
  return { x: pair[0], y: pair[1] }
}

type AtlasSheet = {
  frames: number
  rows: number
  anchor: Point
  tracks: Readonly<Record<string, AtlasTrack>>
  attachments?: Readonly<Partial<Record<AttachmentKind, AtlasAttachment>>>
}

function sheet(frames: number, loop: boolean, timing: AtlasTiming): AtlasSheet {
  return { frames, rows: spriteAtlas.facings.length, anchor: spriteAtlas.anchor, tracks: { default: { frames, loop, timing } } }
}

const walkSheet = sheet(walkCycle.frames, true, { basis: 'stride', distance: walkCycle.distance })
const idleSheet = sheet(idleCycle.frames, idleCycle.loop, { basis: 'time', frameMs: idleCycle.frameMs })
const neutralSheet = sheet(1, false, { basis: 'still' })
const reactionSheet: AtlasSheet = {
  ...sheet(spriteAtlas.columns, false, { basis: 'still' }),
  tracks: {
    hit: { ...reactionCycle.hit, loop: false, timing: { basis: 'time', frameMs: reactionCycle.hit.frameMs } },
    downed: { ...reactionCycle.downed, loop: false, timing: { basis: 'time', frameMs: reactionCycle.downed.frameMs } },
  },
}

const baseCrewSheets = { neutral: neutralSheet, idle: idleSheet, walk: walkSheet, reaction: reactionSheet }
const buildSheet = sheet(workCycles.build.frames, true, { basis: 'event', seconds: workCycles.build.seconds, contactFrame: 7 })
const harvestSheet = sheet(workCycles.gather.frames, true, { basis: 'event', contactFrame: 7, repeats: workCycles.gather.repeats })
const fireSheet = (airborne: boolean): AtlasSheet => ({
  ...sheet(riflemanShot.fireFrames, false, { basis: 'time', frameMs: riflemanShot.fireFrameMs }),
  attachments: { muzzle: attachment(0, riflemanShot.muzzles[Number(airborne)]) },
})

const atlasSheets = {
  crew: {
    ...baseCrewSheets,
    build: { ...buildSheet, attachments: { toolContact: attachment(7, [[64, 80], [48, 85], [48, 76], [50, 73], [65, 68], [78, 73], [76, 75], [72, 80]]) } },
    collect: { ...harvestSheet, attachments: { hand: attachment(7, [[64, 66], [55, 71], [49, 62], [49, 64], [63, 59], [77, 64], [77, 65], [72, 68]]) } },
    carry: walkSheet,
  },
  gatherer: {
    ...baseCrewSheets,
    chop: { ...harvestSheet, attachments: { toolContact: attachment(7, [[64, 94], [45, 88], [41, 90], [43, 86], [56, 86], [81, 86], [75, 93], [74, 94]]) } },
    mine: { ...harvestSheet, attachments: { toolContact: attachment(7, [[61, 94], [49, 90], [44, 93], [48, 85], [60, 86], [73, 82], [76, 96], [77, 98]]) } },
    harvest: { ...harvestSheet, attachments: { hand: attachment(7, [[64, 59], [56, 65], [45, 65], [49, 64], [60, 59], [75, 62], [76, 65], [73, 62]]) } },
    carry: walkSheet,
    unload: sheet(workCycles.unload.frames, false, { basis: 'event', seconds: workCycles.unload.seconds, contactFrame: 3 }),
  },
  engineer: {
    ...baseCrewSheets,
    build: { ...buildSheet, attachments: { toolContact: attachment(7, [[64, 71], [54, 75], [48, 70], [49, 69], [63, 64], [78, 70], [82, 73], [72, 77]]) } },
    activate: sheet(workCycles.activate.frames, true, { basis: 'event', seconds: workCycles.activate.seconds, repeats: workCycles.activate.repeats, contactFrame: 5 }),
    siege: {
      ...sheet(engineerSiege.frames, engineerSiege.loop, { basis: 'event', seconds: engineerSiege.windupSeconds, contactFrame: engineerSiege.impactFrame }),
      attachments: { toolContact: { frame: engineerSiege.impactFrame, points: engineerSiege.contactPoints } },
    },
  },
  nurse: {
    ...baseCrewSheets,
    build: {
      ...sheet(nurseBuild.frames, nurseBuild.loop, { basis: 'event', seconds: nurseBuild.cycleSeconds, contactFrame: nurseBuild.contactFrame }),
      attachments: { toolContact: attachment(nurseBuild.contactFrame, [[62, 77], [48, 80], [46, 75], [47, 70], [62, 67], [77, 67], [76, 73], [67, 74]]) },
    },
    harvest: sheet(workCycles.gather.frames, true, { basis: 'event', contactFrame: 6, repeats: workCycles.gather.repeats }),
    treat: {
      ...sheet(workCycles.treat.frames, false, { basis: 'event', seconds: workCycles.treat.seconds, contactFrame: 7 }),
      attachments: { patientContact: attachment(7, [[63, 77], [43, 76], [35, 67], [34, 69], [61, 57], [81, 62], [88, 64], [70, 69]]) },
    },
    protect: sheet(nurseProtection.frames, nurseProtection.loop, { basis: 'event', seconds: nurseProtection.seconds, contactFrame: nurseProtection.contactFrame }),
  },
  rifleman: {
    ...baseCrewSheets,
    aim: {
      ...sheet(2, false, { basis: 'still' }),
      tracks: {
        ground: { frames: 1, loop: false, timing: { basis: 'still' } },
        air: { frames: 1, firstColumn: 1, loop: false, timing: { basis: 'still' } },
      },
    },
    ready: {
      ...sheet(2 * riflemanShot.aimFrames, false, { basis: 'still' }),
      tracks: {
        ground: { frames: riflemanShot.aimFrames, loop: false, timing: { basis: 'event', seconds: riflemanShot.aimSeconds } },
        air: { frames: riflemanShot.aimFrames, firstColumn: riflemanShot.aimFrames, loop: false, timing: { basis: 'event', seconds: riflemanShot.aimSeconds } },
      },
    },
    fire: fireSheet(false), 'fire-air': fireSheet(true),
    reload: sheet(riflemanShot.reloadFrames, false, { basis: 'time', frameMs: riflemanShot.reloadFrameMs }),
  },
  patient: {
    walk: walkSheet,
    admit: {
      ...sheet(patientAdmission.frames, patientAdmission.loop, { basis: 'time', frameMs: patientAdmission.durationMs / patientAdmission.frames }),
      attachments: { patientContact: attachment(3, [[65, 77], [44, 74], [44, 69], [51, 68], [62, 66], [78, 67], [79, 67], [77, 71]]) },
    },
    care: {
      ...sheet(patientCare.frames * 2, true, { basis: 'time', frameMs: patientCare.frameMs }),
      rows: 1, anchor: patientBedAnchor,
      tracks: {
        waiting: { frames: patientCare.frames, loop: true, timing: { basis: 'time', frameMs: patientCare.frameMs } },
        resting: { frames: patientCare.frames, firstColumn: patientCare.recoveryColumn, loop: true, timing: { basis: 'time', frameMs: patientCare.frameMs } },
      },
    },
  },
} satisfies Record<string, Record<string, AtlasSheet>>

export type AtlasActor = keyof typeof atlasSheets
export type AtlasClip = { [Actor in AtlasActor]: keyof (typeof atlasSheets)[Actor] }[AtlasActor]
export const characterSheets: Readonly<Record<AtlasActor, Readonly<Partial<Record<AtlasClip, AtlasSheet>>>>> = atlasSheets

export function atlasCell(actor: AtlasActor, clip: AtlasClip, row: number, column: number) {
  const sheet = characterSheets[actor][clip]
  if (!sheet || row < 0 || row >= sheet.rows || column < 0 || column >= sheet.frames) return
  return {
    anchor: sheet.anchor,
    x: column * spriteAtlas.tile,
    y: row * spriteAtlas.tile,
    width: spriteAtlas.tile,
    height: spriteAtlas.tile,
  }
}

export function atlasAttachment(actor: AtlasActor, clip: AtlasClip, kind: AttachmentKind, facing: number, frame = 0) {
  const attachment = characterSheets[actor][clip]?.attachments?.[kind]
  return attachment?.frame === frame ? attachment.points[facing] : undefined
}
