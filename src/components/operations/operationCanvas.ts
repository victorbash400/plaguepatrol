import timberLoad from './assets/hud/materials.webp?url'
import kitLoad from './assets/hud/kits.webp?url'
import provisionsLoad from './assets/hud/supplies.webp?url'
import { chartedRuns, isCharted } from './reconnaissance'
import { battleImage } from '../battle/battleArt'
import type { Position } from '../battle/battlefield'
import { activeWorkCue, crewReaction, riflemanRecovery, clinicPatientScenes, type ClinicPatient, baseTerritory, buildings, complete, constructionWork, districtForSite, districtProtected, entity, facilityArt, hostileOutpost, hostileTarget, isAirborneTarget, isProtected, maxHealth, roles, shelterPatient, shotImpactSeconds, swarmSchedule, turretProfile, vaccinationPreview, type BuildingKind, type Cargo, type Role, type Operation } from './operation'
import { entranceCells, mapSize, occupies, project, projectBase, projectDeck, sceneryNear, sitesNear, spriteFacing, tileIndex, unproject, type Footprint, type Ground, type Site, type Terrain } from './terrain'
import { atlasAttachment, atlasCell, cargoAttachment, type AtlasActor, type AtlasClip, crewCarry, engineerSiege, engineerSiegeFrame, idleCycle, idleFrame, nurseBuild, nurseBuildFrame, nurseProtection, nurseProtectionFrame, patientAdmission, patientCare, reactionCycle, riflemanAimFrame, riflemanShot, spriteAtlas, walkCycle, walkFrame, workCycles } from './spriteAtlas'

export type Camera = Position & { zoom: number }
export type Viewport = { width: number; height: number }
export function initialCamera(terrain: Terrain): Camera {
  return { ...project({ x: 72, y: 77 }, terrain), zoom: 1 }
}
export const groundColors = { earth: '#51413b', road: '#887062', water: '#26334b', bridge: '#8d6350', marsh: '#45534b', slope: '#694c46', shore: '#696051' }
const earth = { river: '#584842', forest: '#414839', town: '#514855', dry: '#695042' }

export function toWorld(point: Position, camera: Camera, size: Viewport, terrain: Terrain) {
  return unproject({ x: (point.x - size.width / 2) / camera.zoom + camera.x, y: (point.y - size.height / 2) / camera.zoom + camera.y }, terrain)
}

export function toScreen(point: Position, camera: Camera, size: Viewport, terrain: Terrain) {
  const projected = project(point, terrain)
  return { x: (projected.x - camera.x) * camera.zoom + size.width / 2, y: (projected.y - camera.y) * camera.zoom + size.height / 2 }
}

export function clampCamera(camera: Camera): Camera {
  return { x: Math.max(-mapSize * 24, Math.min(mapSize * 24, camera.x)), y: Math.max(0, Math.min(mapSize * 24, camera.y)),
    zoom: Math.max(.55, Math.min(1.8, camera.zoom)) }
}

const loadArtUrls: Record<string, string> = {
  'load-timber': timberLoad,
  'load-provisions': provisionsLoad,
  'load-kit': kitLoad,
}

function cargoArt(load: Cargo) {
  if (load.material === 'timber') return 'load-timber'
  if (load.material === 'stone') return 'boulder'
  if (load.material === 'metal') return 'load-metal'
  if (load.resource === 3) return 'shore-papyrus'
  if (load.resource === 2) return 'load-kit'
  return load.resource === 1 ? 'load-provisions' : 'supplies'
}

const images = new Map<string, HTMLImageElement>()
let terrainArtRevision = 0
function sprite(name: string) {
  if (!images.has(name)) {
    const image = new Image()
    const url = battleImage(name) ?? loadArtUrls[name]
    if (url) {
      if (name.startsWith('field-') || name === 'marsh') image.addEventListener('load', () => terrainArtRevision++)
      image.src = url
    }
    images.set(name, image)
  }
  return images.get(name)!
}

const materialImages: Record<Ground, string> = { earth: 'field-turf', road: 'field-track', water: 'field-current', bridge: 'field-track', marsh: 'marsh', slope: 'field-paving', shore: 'field-track' }
const tileArt = new Map<string, HTMLCanvasElement>()
const patchSize = 8
function materialFor(ground: Ground, biome: Terrain['biome']) {
  return sprite(ground === 'earth' && biome === 'dry' ? 'field-track'
    : ground === 'road' && biome === 'town' ? 'field-paving' : materialImages[ground])
}
function sampleMaterial(ctx: CanvasRenderingContext2D, material: HTMLImageElement, x: number, y: number) {
  const width = material.naturalWidth / patchSize
  const height = material.naturalHeight / patchSize
  const flipX = Math.floor(x / patchSize) % 2
  const flipY = Math.floor(y / patchSize) % 2
  const u = flipX ? patchSize - 1 - x % patchSize : x % patchSize
  const v = flipY ? patchSize - 1 - y % patchSize : y % patchSize
  ctx.save()
  ctx.translate(flipX, flipY)
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)
  ctx.drawImage(material, u * width, v * height, width, height, 0, 0, 1, 1)
  ctx.restore()
}
function groundTile(ground: Ground, biome: Operation['terrain']['biome'], x: number, y: number) {
  const key = biome + ':' + ground + ':' + x % (patchSize * 2) + ':' + y % (patchSize * 2)
  const existing = tileArt.get(key)
  if (existing) return existing
  const material = materialFor(ground, biome)
  if (!material.complete || !material.naturalWidth) return
  const tile = document.createElement('canvas')
  tile.width = 50
  tile.height = 26
  const ctx = tile.getContext('2d')
  if (!ctx) return
  ctx.setTransform(24, 12, -24, 12, 25, 1)
  ctx.fillStyle = ground === 'earth' ? earth[biome] : groundColors[ground]
  ctx.fillRect(-.015, -.015, 1.03, 1.03)
  ctx.globalAlpha = .86
  sampleMaterial(ctx, material, x, y)
  tileArt.set(key, tile)
  return tile
}

function outline(ctx: CanvasRenderingContext2D, points: Position[]) {
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
  ctx.closePath()
}

function footprint(ctx: CanvasRenderingContext2D, box: Footprint, terrain: Terrain) {
  const corners: Position[] = []
  for (let x = box.x; x < box.x + box.width; x++) corners.push({ x, y: box.y })
  for (let y = box.y; y < box.y + box.height; y++) corners.push({ x: box.x + box.width, y })
  for (let x = box.x + box.width; x > box.x; x--) corners.push({ x, y: box.y + box.height })
  for (let y = box.y + box.height; y > box.y; y--) corners.push({ x: box.x, y })
  outline(ctx, corners.map(point => project(point, terrain)))
}

function groundCircle(ctx: CanvasRenderingContext2D, center: Position, radius: number, terrain: Terrain) {
  outline(ctx, Array.from({ length: 64 }, (_, index) => {
    const angle = index * Math.PI / 32
    return project({ x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }, terrain)
  }))
}

function wardRange(ctx: CanvasRenderingContext2D, center: Position, terrain: Terrain, range: number) {
  groundCircle(ctx, center, range, terrain)
  ctx.fillStyle = '#a9dabc16'
  ctx.strokeStyle = '#c0ecb5b0'
  ctx.lineWidth = 1.5
  ctx.fill()
  ctx.stroke()
}

function drawBarrier(ctx: CanvasRenderingContext2D, box: Footprint, state: Operation, integrity: number, progress = 1, preview = false, marked = false, gate = false) {
  const connectsSouth = state.structures.some(item => item.kind === 'barrier' && item.x === box.x && Math.abs(item.y - box.y) === 1)
  const alongY = box.barrierAxis === 'y' || !box.barrierAxis && connectsSouth
  const diagonal = box.barrierAxis === 'diagonal' || box.barrierAxis === 'antidiagonal'
  const reverse = box.barrierAxis === 'antidiagonal'
  const a = project(diagonal ? { x: box.x, y: box.y + Number(reverse) }
    : { x: box.x + (alongY ? .5 : 0), y: box.y + (alongY ? 0 : .5) }, state.terrain)
  const b = project(diagonal ? { x: box.x + 1, y: box.y + Number(!reverse) }
    : { x: box.x + (alongY ? .5 : box.width), y: box.y + (alongY ? box.height : .5) }, state.terrain)
  const height = (integrity ? 17 + 7 * integrity / 100 : 5) * (.28 + .72 * progress)
  ctx.save()
  ctx.globalAlpha = preview ? .6 : 1
  ctx.strokeStyle = preview ? '#b4b1ae' : marked ? '#edc27d' : '#936439'
  ctx.lineWidth = 2.7
  for (const offset of gate && integrity ? [.92] : [.26, .66]) {
    ctx.beginPath()
    ctx.moveTo(a.x, a.y - height * offset)
    ctx.lineTo(b.x, b.y - height * offset)
    ctx.stroke()
  }
  const stakes = 5 * Math.max(box.width, box.height)
  for (let index = 0; index < stakes; index++) {
    if (gate && integrity && index > 0 && index < 4) continue
    const t = (index + .5) / stakes
    const x = a.x + (b.x - a.x) * t
    const y = a.y + (b.y - a.y) * t
    const peak = y - height + index % 2
    outline(ctx, [{ x: x - 2, y }, { x: x - 2, y: peak + 4 }, { x, y: peak }, { x: x + 2, y: peak + 4 }, { x: x + 2, y: y + 1 }])
    ctx.fillStyle = preview ? '#8d8a86' : index % 2 ? '#705036' : '#845c3c'
    ctx.fill()
    ctx.strokeStyle = preview ? '#c8c4bd' : '#b58a55'
    ctx.lineWidth = .8
    ctx.stroke()
  }
  ctx.restore()
}

function scaffold(ctx: CanvasRenderingContext2D, box: Footprint, terrain: Terrain, progress: number) {
  const corners = [
    { x: box.x + .12, y: box.y + .12 }, { x: box.x + box.width - .12, y: box.y + .12 },
    { x: box.x + box.width - .12, y: box.y + box.height - .12 }, { x: box.x + .12, y: box.y + box.height - .12 },
  ].map(point => project(point, terrain))
  const height = (box.width + box.height) * (2.5 + progress * 2)
  ctx.save()
  ctx.strokeStyle = '#b18b5c'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (const [index, a] of corners.entries()) {
    const b = corners[(index + 1) % corners.length]
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(a.x, a.y - height - 4)
    ctx.moveTo(a.x, a.y - height)
    ctx.lineTo(b.x, b.y - height)
    ctx.moveTo(a.x, a.y - 4)
    ctx.lineTo(b.x, b.y - height)
  }
  ctx.stroke()
  ctx.restore()
}

function drawGrade(ctx: CanvasRenderingContext2D, ground: Ground, terrain: Terrain, x: number, y: number) {
  const a = projectBase({ x, y }, terrain)
  const b = projectBase({ x: x + 1, y }, terrain)
  const c = projectBase({ x, y: y + 1 }, terrain)
  const d = projectBase({ x: x + 1, y: y + 1 }, terrain)
  outline(ctx, [a, b, d, c])
  ctx.fillStyle = ground === 'earth' ? earth[terrain.biome] : groundColors[ground]
  ctx.fill()
  const material = materialFor(ground, terrain.biome)
  if (!material.complete || !material.naturalWidth) return
  for (const [origin, east, south, flip] of [[a, b, c, false], [d, c, b, true]] as const) {
    ctx.save()
    outline(ctx, [origin, east, south])
    ctx.clip()
    ctx.transform(east.x - origin.x, east.y - origin.y, south.x - origin.x, south.y - origin.y, origin.x, origin.y)
    if (flip) ctx.transform(-1, 0, 0, -1, 1, 1)
    ctx.globalAlpha = .86
    sampleMaterial(ctx, material, x, y)
    ctx.restore()
  }
  const exposure = (b.y - a.y - 12) / 20
  if (Math.abs(exposure) > .02) {
    outline(ctx, [a, b, d, c])
    ctx.fillStyle = exposure > 0 ? `rgba(30, 15, 33, ${exposure})` : `rgba(255, 205, 136, ${-exposure})`
    ctx.fill()
  }
}

function drawBridge(ctx: CanvasRenderingContext2D, terrain: Terrain, x: number, y: number) {
  const tile = { x, y }
  const corners = [tile, { x: x + 1, y }, { x: x + 1, y: y + 1 }, { x, y: y + 1 }]
  const deck = corners.map(point => projectDeck(terrain, tile, point))
  const base = corners.map(point => projectBase(point, terrain))
  const isSpan = terrain.tiles[tileIndex(x, y)] === 'bridge'
  const side = !terrain.decks.has(tileIndex(x, y + 1))
  if (side) {
    outline(ctx, [deck[2], deck[3], base[3], base[2]])
    ctx.fillStyle = '#473038'
    ctx.fill()
  }
  outline(ctx, deck)
  ctx.fillStyle = isSpan ? '#89644f' : '#927461'
  ctx.fill()
  if (!isSpan) return
  ctx.lineWidth = 1
  ctx.strokeStyle = '#492f33'
  for (const offset of [.24, .55, .86]) {
    const start = projectDeck(terrain, tile, { x: x + offset, y })
    const end = projectDeck(terrain, tile, { x: x + offset, y: y + 1 })
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  }
  for (const [exposed, a, b] of [[side, deck[3], deck[2]], [!terrain.decks.has(tileIndex(x, y - 1)), deck[0], deck[1]]] as const) {
    if (!exposed) continue
    ctx.beginPath()
    ctx.moveTo(a.x, a.y + 1)
    ctx.lineTo(a.x, a.y - 9)
    ctx.lineTo(b.x, b.y - 9)
    ctx.lineTo(b.x, b.y + 1)
    ctx.strokeStyle = '#a37854'
    ctx.lineWidth = 2
    ctx.stroke()
  }
}

function drawShore(ctx: CanvasRenderingContext2D, terrain: Terrain, x: number, y: number) {
  const hasWater = (x: number, y: number) => terrain.tiles[tileIndex(x, y)] === 'water'
  const sides = [
    { land: !hasWater(x - 1, y), x1: x, y1: y, x2: x, y2: y + 1 },
    { land: !hasWater(x + 1, y), x1: x + 1, y1: y, x2: x + 1, y2: y + 1 },
    { land: !hasWater(x, y - 1), x1: x, y1: y, x2: x + 1, y2: y },
    { land: !hasWater(x, y + 1), x1: x, y1: y + 1, x2: x + 1, y2: y + 1 },
  ]
  for (const edge of sides) {
    if (!edge.land) continue
    const a = projectBase({ x: edge.x1, y: edge.y1 }, terrain)
    const b = projectBase({ x: edge.x2, y: edge.y2 }, terrain)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + ((x * 29 + y * 31) % 12 - 6), b.x, b.y)
    ctx.lineCap = 'round'
    ctx.lineWidth = 9
    ctx.strokeStyle = '#445747aa'
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#8b9c7560'
    ctx.stroke()
  }
}

const specialtyMarks: Partial<Record<Role, string>> = {
  gatherer: '↔', nurse: '⊕', engineer: '◇', rifleman: '◈',
}

export const crewHeight = 40
const outpostHeight = 89
const buildingHeights: Partial<Record<BuildingKind, number>> = {
  command: 124, quarters: 86, depot: 57, clinic: 91, outreach: 68, workshop: 88,
  lab: 88, vector: 88, water: 60, lantern: 94, sentry: 104, skyward: 112, barrier: 25, barracks: 100,
}

function buildingHeight(kind: BuildingKind) {
  return buildingHeights[kind] ?? 84
}

function sceneActors(state: Operation, visible: (point: Position) => boolean, sites: Site[], positions?: ReadonlyMap<string, Position>) {
  const props = [
    ...[...sites, ...state.cargo.map(item => ({ ...item, art: cargoArt(item) }))].filter(site => site.art && visible(site) && (site.kind !== 'cache' || isCharted(state.explored, site))).map(site => ({
      ...site, heightPx: site.kind === 'tree' ? 126 + (site.x * 13 + site.y * 7) % 31 : site.kind === 'home' ? 80 : site.art === 'harbor-cold-store' ? 96
        : site.deposit === 'stone' ? 56 : site.kind === 'cache' || site.kind === 'drop' ? 33 : site.kind === 'cargo' ? 24 : 43,
      active: site.kind !== 'cache' || state.caches[site.id] > 0,
    })),
    ...state.structures.filter(visible).map(item => ({ ...item, art: facilityArt(item), heightPx: item.hospital ? 103 : buildingHeight(item.kind), active: complete(item) })),
  ]
  const outpost = state.outpost
  const enemy = outpost && outpost.hp > 0 && visible(outpost)
    ? [{ id: outpost.id, anchor: outpost, art: hostileOutpost.art, size: outpostHeight, item: undefined, unit: undefined }]
    : []
  return [
    ...enemy,
    ...props.map(item => ({ id: item.id, anchor: { x: item.x + item.width / 2, y: item.y + item.height / 2 }, art: item.art, size: item.heightPx, item, unit: undefined })),
    ...state.crew.filter(unit => visible(positions?.get(unit.id) ?? unit)).map(unit => ({ id: unit.id, anchor: positions?.get(unit.id) ?? unit, art: unit.hp ? roles[unit.role].art : 'casualty', size: unit.hp ? crewHeight : 19, item: undefined, unit })),
  ].sort((a, b) => a.anchor.x + a.anchor.y - b.anchor.x - b.anchor.y)
}

const spritePixels = new WeakMap<HTMLImageElement, ImageData>()
function spriteBounds(art: string, point: Position, height: number, flip = false, maxWidth = Infinity) {
  const image = sprite(art)
  if (!image.complete || !image.naturalWidth) return
  const width = Math.min(maxWidth, height * image.naturalWidth / image.naturalHeight)
  height = width * image.naturalHeight / image.naturalWidth
  return { image, x: point.x - width / 2, y: point.y - height + 3, width, height, flip }
}

function footprintWidth(item?: Footprint & { kind?: string }) {
  return item && item.kind !== 'tree' ? (item.width + item.height) * 24 : Infinity
}

function threatSize(state: Operation) {
  return state.field.threat.art === 'mosquito' || state.field.threat.art === 'tsetse' ? 28 : 35
}

export function pickThreat(state: Operation, point: Position, camera: Camera, viewport: Viewport, positions?: ReadonlyMap<string, Position>) {
  const height = threatSize(state)
  const width = height * 1.35
  const mobile = [...state.wraiths].reverse().find(threat => {
    if (threat.hp <= 0) return false
    const anchor = toScreen(positions?.get(threat.id) ?? threat, camera, viewport, state.terrain)
    return Math.abs(anchor.x - point.x) <= width * camera.zoom / 2 + 5
      && point.y >= anchor.y - height * camera.zoom - 5 && point.y <= anchor.y + 6
  })
  if (mobile) return mobile
  const outpost = state.outpost
  if (!outpost?.hp) return
  const anchor = project(outpost, state.terrain)
  const bounds = spriteBounds(hostileOutpost.art, anchor, outpostHeight)
  const world = { x: camera.x + (point.x - viewport.width / 2) / camera.zoom,
    y: camera.y + (point.y - viewport.height / 2) / camera.zoom }
  if (bounds && opaqueAt(bounds, world)) return outpost
}

type SpriteFrame = { x: number; y: number; width: number; height: number }

function opaqueAt(bounds: NonNullable<ReturnType<typeof spriteBounds>> & { source?: SpriteFrame }, point: Position) {
  const horizontal = (point.x - bounds.x) / bounds.width
  const u = bounds.flip ? 1 - horizontal : horizontal
  const v = (point.y - bounds.y) / bounds.height
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return false
  const { image } = bounds
  let pixels = spritePixels.get(image)
  if (!pixels) {
    const surface = document.createElement('canvas')
    surface.width = image.naturalWidth
    surface.height = image.naturalHeight
    const ctx = surface.getContext('2d', { willReadFrequently: true })
    if (!ctx) return false
    ctx.drawImage(image, 0, 0)
    pixels = ctx.getImageData(0, 0, surface.width, surface.height)
    spritePixels.set(image, pixels)
  }
  const source = bounds.source
  const x = (source?.x ?? 0) + Math.floor(u * (source?.width ?? pixels.width))
  const y = (source?.y ?? 0) + Math.floor(v * (source?.height ?? pixels.height))
  return pixels.data[(y * pixels.width + x) * 4 + 3] > 48
}

function facesLeft(actor: Pick<ReturnType<typeof sceneActors>[number], 'unit' | 'item'>) {
  const unit = actor.unit
  if (!unit && actor.item && 'work' in actor.item) {
    return actor.item.facing === 1 || actor.item.facing === 3
  }
  const next = unit?.path[0]
  return Boolean(unit?.hp && (next ? next.x - next.y < unit.x - unit.y : unit.facingLeft))
}

const atlasTile = spriteAtlas.tile
const atlasScale = crewHeight / spriteAtlas.standingHeight

function airborneStrike(state: Operation, unit: Operation['crew'][number]) {
  if (unit.strikeAirborne !== undefined) return unit.strikeAirborne
  const target = unit.strikeTarget
  const outpost = state.outpost
  return isAirborneTarget(state, target && outpost && target.x === outpost.x && target.y === outpost.y ? outpost.id : undefined)
}

function projectedAttachment(anchor: Position, attachment: Position) {
  return {
    x: anchor.x + (attachment.x - spriteAtlas.anchor.x) * atlasScale,
    y: anchor.y + (attachment.y - spriteAtlas.anchor.y) * atlasScale,
  }
}

function riflemanMuzzle(airborne: boolean, from: Position, to: Position, anchor: Position) {
  const muzzle = atlasAttachment('rifleman', riflemanShot.fireClips[Number(airborne)], 'muzzle', spriteFacing(from, to))
  return muzzle ? projectedAttachment(anchor, muzzle) : anchor
}

function characterAtlas(role: AtlasActor, clip: AtlasClip, point: Position, row: number, frame: number) {
  const cell = atlasCell(role, clip, row, frame)
  if (!cell) return
  const { anchor, ...source } = cell
  const image = sprite(`${role}-atlas-${clip}`)
  if (!image.complete || image.naturalWidth !== atlasTile * spriteAtlas.columns || image.naturalHeight !== atlasTile * spriteAtlas.facings.length) return
  return {
    image, x: point.x - anchor.x * atlasScale, y: point.y - anchor.y * atlasScale,
    width: atlasTile * atlasScale, height: atlasTile * atlasScale, flip: false, source, clip,
  }
}

function patientAnimation(patient: Pick<ClinicPatient, 'facing' | 'frame'> & { stage?: ClinicPatient['stage'] }, point: Position) {
  if (patient.stage === 'waiting' || patient.stage === 'resting') {
    return characterAtlas('patient', 'care', point, 0, patient.frame + (patient.stage === 'resting' ? patientCare.recoveryColumn : 0))
  }
  if (patient.stage === 'admit') {
    return characterAtlas(patientAdmission.actor, patientAdmission.clip, point, patient.facing, patient.frame)
      ?? characterAtlas('patient', 'walk', point, patient.facing, patient.frame)
  }
  return characterAtlas('patient', 'walk', point, patient.facing, patient.frame)
}

function gatheringPhase(phase: number) {
  return phase >= 1 ? 1 : (phase * workCycles.gather.repeats) % 1
}

function unitAnimation(unit: Operation['crew'][number], point: Position, state: Operation): (NonNullable<ReturnType<typeof spriteBounds>> & { source?: SpriteFrame; clip?: AtlasClip }) | undefined {
  const facing = unit.facing ?? (unit.facingLeft ? 2 : 0)
  const cue = activeWorkCue(state, unit)
  if (unit.role === engineerSiege.actor) {
    sprite(`${engineerSiege.actor}-atlas-${engineerSiege.clip}`)
    if (cue?.kind === engineerSiege.clip) {
      const pose = characterAtlas(engineerSiege.actor, engineerSiege.clip, point, facing, engineerSiegeFrame(cue.phase, cue.contact))
      if (pose) return pose
    }
  }
  if (unit.role === 'nurse') {
    sprite('nurse-atlas-protect')
    sprite('nurse-atlas-build')
    if (cue?.kind === nurseProtection.clip) {
      const pose = characterAtlas(nurseProtection.actor, nurseProtection.clip, point, facing, nurseProtectionFrame(cue.phase, cue.contact))
      if (pose) return pose
    }
    if (cue?.kind === nurseBuild.clip || cue?.kind === 'repair') {
      const pose = characterAtlas(nurseBuild.actor, nurseBuild.clip, point, facing, nurseBuildFrame(cue.phase, cue.contact, cue.kind === 'repair'))
      if (pose) return pose
    }
  }
  if (battleImage(`${unit.role}-atlas-reaction`)) {
    // Warm the image during idle so the first short hit reaction can render.
    sprite(`${unit.role}-atlas-reaction`)
    const reaction = crewReaction(state, unit)
    if (reaction) {
      const frame = reaction.frame + reactionCycle[reaction.clip].firstColumn
      const pose = characterAtlas(unit.role, 'reaction', point, facing, frame)
      if (pose) return pose
    }
  }
  if (!unit.hp) return
  const moving = unit.movedAt !== undefined && state.time - unit.movedAt < .09 && unit.path.length > 0
  if (unit.role === riflemanShot.actor) {
    sprite('rifleman-atlas-ready')
    sprite('rifleman-atlas-fire')
    sprite('rifleman-atlas-fire-air')
    const recovery = riflemanRecovery(state, unit)
    if (recovery) {
      const clip = recovery.clip === 'reload' ? recovery.clip : riflemanShot.fireClips[Number(airborneStrike(state, unit))]
      const pose = characterAtlas(riflemanShot.actor, clip, point, recovery.facing, recovery.frame)
      if (pose) return pose
    }
    const pending = unit.pendingShot
    const target = pending && hostileTarget(state, pending.target)
    if (pending && target) {
      const airborne = isAirborneTarget(state, target.id)
      const facing = spriteFacing(unit, target)
      const pose = characterAtlas(riflemanShot.actor, riflemanShot.aimClip, point, facing, riflemanAimFrame(state.time, pending.releaseAt, airborne))
        ?? characterAtlas(riflemanShot.actor, 'aim', point, facing, Number(airborne))
      if (pose) return pose
    }
  }
  if (unit.role === 'nurse' && (cue?.kind === 'heal' || cue?.kind === 'harvest')) {
    const treating = cue.kind !== 'harvest'
    const phase = treating ? cue.phase : gatheringPhase(cue.phase)
    const frame = cue.contact ? (treating ? 7 : 6) : Math.min(treating ? 6 : 7, Math.floor(phase * (treating ? 7 : 8)))
    const pose = characterAtlas('nurse', treating ? 'treat' : 'harvest', point, spriteFacing(unit, cue.target), frame)
    if (pose) return pose
  }
  if (unit.role === 'engineer' && (cue?.kind === 'build' || cue?.kind === 'repair' || cue?.kind === 'activate')) {
    const activating = cue.kind === 'activate'
    const phase = activating ? (cue.phase * workCycles.activate.repeats) % 1 : cue.phase
    const frames = activating ? workCycles.activate.frames : workCycles.build.frames
    const frame = cue.contact ? frames - 1 : Math.min(frames - 2, Math.floor(phase * (frames - 1)))
    const pose = characterAtlas('engineer', activating ? 'activate' : 'build', point, facing, frame)
    if (pose) return pose
  }
  if (unit.role === 'gatherer') {
    if (cue?.kind === 'unload') {
      const last = workCycles.unload.frames - 1
      const frame = cue.contact ? last : Math.min(last - 1, Math.floor(cue.phase * last))
      const pose = characterAtlas('gatherer', 'unload', point, facing, frame)
      if (pose) return pose
    } else if (cue?.kind === 'chop' || cue?.kind === 'mine' || cue?.kind === 'harvest') {
      const phase = gatheringPhase(cue.phase)
      const frame = cue.contact ? 7 : Math.min(6, Math.floor(phase * 7))
      const pose = characterAtlas('gatherer', cue.kind, point, facing, frame)
      if (pose) return pose
    } else if (cue?.kind === 'collect') {
      // Picking up a sack uses the same contact pose as setting one down.
      const last = workCycles.unload.frames - 1
      const frame = cue.contact ? 0 : last - Math.min(last - 1, Math.floor(cue.phase * last))
      const pose = characterAtlas('gatherer', 'unload', point, facing, frame)
      if (pose) return pose
    }
  }
  if (cue && (unit.role === 'crew' || unit.role === 'engineer')) {
    const gathering = cue.kind === 'collect' || cue.kind === 'chop' || cue.kind === 'mine'
    if (gathering || unit.role === 'crew' && (cue.kind === 'build' || cue.kind === 'repair')) {
      const clip = cue.kind === 'collect' && unit.role === 'crew' ? 'collect' : 'build'
      const phase = gathering && cue.kind !== 'collect' ? gatheringPhase(cue.phase) : cue.phase
      const last = workCycles.build.frames - 1
      const frame = cue.contact ? last : Math.min(last - 1, Math.floor(phase * last))
      const pose = characterAtlas(unit.role, clip, point, facing, frame)
      if (pose) return pose
    }
  }
  if (unit.role === crewCarry.actor || unit.role === 'gatherer') {
    if (unit.task?.kind === 'haul') sprite(`${unit.role}-atlas-carry`)
    if (unit.load) {
      const pose = characterAtlas(unit.role, 'carry', point, facing, moving ? walkFrame(unit.stride) : 0)
      if (pose) return pose
    }
  }
  const row = cue ? spriteFacing(unit, cue.target) : facing
  const pose = moving ? characterAtlas(unit.role, 'walk', point, row, walkFrame(unit.stride))
    : !cue ? characterAtlas(unit.role, idleCycle.clip, point, row, idleFrame(state.time, unit.id)) : undefined
  return pose ?? characterAtlas(unit.role, 'neutral', point, row, 0)
}

function drawCargo(ctx: CanvasRenderingContext2D, image: HTMLImageElement, center: Position, width: number) {
  if (!image.complete || !image.naturalWidth) return
  const height = width * image.naturalHeight / image.naturalWidth
  ctx.drawImage(image, center.x - width / 2, center.y - height / 2, width, height)
}

function drawWorkCue(ctx: CanvasRenderingContext2D, state: Operation, point: Position, cue: NonNullable<ReturnType<typeof activeWorkCue>>, unit: Operation['crew'][number], pose?: { clip?: AtlasClip; source?: SpriteFrame }) {
  const target = project(cue.target, state.terrain)
  const direction = target.x < point.x ? -1 : 1
  const tool = cue.kind === 'chop' || cue.kind === 'mine'
  const { clip, source } = pose ?? {}
  const paintedTool = tool && clip === cue.kind
  const attachmentKind = clip === 'treat' ? 'patientContact' : clip === 'collect' || clip === 'harvest' ? 'hand' : 'toolContact'
  const contact = cue.contact && clip && source
    ? atlasAttachment(unit.role, clip, attachmentKind, source.y / atlasTile, source.x / atlasTile) : undefined
  const hand = contact ? projectedAttachment(point, contact) : { x: point.x + direction * 12, y: point.y - 10 }
  const age = state.time - cue.at
  const phase = cue.contact ? Math.min(1, age / .2) : (cue.phase * 4) % 1
  if (cue.kind === engineerSiege.clip && cue.contact) {
    const { x, y } = hand
    ctx.strokeStyle = `rgba(255, 192, 121, ${1 - phase})`
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let index = 0; index < 4; index++) {
      const angle = Math.PI * (.18 + .22 * index)
      const distance = 4 + phase * 8
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(angle) * distance, y - Math.sin(angle) * distance)
    }
    ctx.stroke()
    return
  }
  if (cue.kind === nurseProtection.clip) {
    if (cue.contact) {
      ctx.fillStyle = `rgba(155, 236, 208, ${1 - phase})`
      for (const offset of [-5, 0, 5]) {
        const x = target.x + offset * (1 + phase)
        const y = target.y - 25 - 10 * phase - Math.abs(offset) / 2
        ctx.fillRect(x - 1, y - 2, 2, 4)
      }
    }
    return
  }
  if (clip === 'treat' && !cue.contact) return
  if ((clip === 'collect' || clip === 'harvest' || clip === 'unload' && cue.kind === 'collect') && !cue.contact) return
  const treating = cue.kind === 'heal'
  if (treating || cue.kind === 'harvest' || cue.kind === 'collect' || cue.kind === 'unload') {
    const load = cue.contact && unit.load
    const art = treating ? 'treatment' : load ? cargoArt(load) : cue.kind === 'harvest' ? 'shore-papyrus' : 'supplies'
    const image = sprite(art)
    const pickupMount = clip === 'unload' && cue.kind === 'collect' && source && unit.role === 'gatherer'
      ? cargoAttachment(unit.role, clip, source.y / atlasTile, source.x / atlasTile) : undefined
    if (pickupMount) {
      drawCargo(ctx, image, projectedAttachment(point, pickupMount), 10)
      return
    }
    if (clip === 'unload' && cue.kind === 'collect') return
    if (contact && !treating) {
      drawCargo(ctx, image, hand, 10)
      return
    }
    if (image.complete && image.naturalWidth) {
      const effect = contact ? hand : { x: target.x, y: target.y - 20 }
      const x = treating && cue.contact ? effect.x : hand.x
      const y = treating && cue.contact ? effect.y : point.y - 18 - 4 * Math.sin(phase * Math.PI)
      ctx.drawImage(image, x - 7, y - 7, 14, 14)
    }
    return
  }
  if (tool && !paintedTool) {
    const swing = (phase - .5) * 2
    ctx.save()
    ctx.translate(hand.x, point.y - 19)
    ctx.scale(direction, 1)
    ctx.rotate(swing)
    ctx.fillStyle = '#98704a'
    ctx.fillRect(-1, -11, 2, 13)
    ctx.fillStyle = '#d3c8ac'
    if (cue.kind === 'chop') ctx.fillRect(0, -13, 6, 6)
    else ctx.fillRect(-5, -12, 11, 2)
    ctx.restore()
  }
  if (cue.contact) {
    ctx.fillStyle = `rgba(235, 192, 132, ${(1 - phase) * .8})`
    for (let index = 0; index < 3; index++) {
      ctx.fillRect(hand.x + direction * index * 4, hand.y - phase * 9 - index * 2, 2, 2)
    }
  }
}

export function pickActor(state: Operation, ground: Position, targetOnly = false, point = project(ground, state.terrain), positions?: ReadonlyMap<string, Position>, selectableOnly = false) {
  const actors = sceneActors(state, actor => Math.abs(actor.x - ground.x) < 9 && Math.abs(actor.y - ground.y) < 9,
    sitesNear(state.terrain, ground.x - 9, ground.y - 9, ground.x + 9, ground.y + 9), positions)
  for (let index = actors.length - 1; index >= 0; index--) {
    const actor = actors[index]
    if (targetOnly && !actor.item || selectableOnly && actor.item?.kind === 'prop') continue
    if (actor.item?.kind === 'tree' && !isCharted(state.explored, actor.item)) continue
    const anchor = project(actor.anchor, state.terrain)
    const flip = facesLeft(actor)
    const animated = actor.unit && unitAnimation(actor.unit, anchor, state)
    const bounds = animated || spriteBounds(actor.art, anchor, actor.size, flip, footprintWidth(actor.item))
    const progress = actor.item && 'work' in actor.item ? Math.min(1, actor.item.work / constructionWork(actor.item)) : 1
    if (bounds && point.y >= bounds.y + bounds.height * (.88 - .88 * progress) && opaqueAt(bounds, point)) return actor
    if (actor.item && occupies(actor.item, ground)) return actor
  }
}

function visibleTerrain(terrain: Terrain, camera: Camera, width: number, height: number) {
  const corners = [{ x: -120, y: -150 }, { x: width + 120, y: -150 }, { x: -120, y: height + 150 }, { x: width + 120, y: height + 150 }]
    .map(point => toWorld(point, camera, { width, height }, terrain))
  return {
    left: Math.max(0, Math.floor(Math.min(...corners.map(point => point.x)))),
    right: Math.min(mapSize, Math.ceil(Math.max(...corners.map(point => point.x)))),
    top: Math.max(0, Math.floor(Math.min(...corners.map(point => point.y)))),
    bottom: Math.min(mapSize, Math.ceil(Math.max(...corners.map(point => point.y)))),
  }
}

const terrainMargin = 192
const terrainLayers = new WeakMap<HTMLCanvasElement, {
  surface: HTMLCanvasElement; terrain: Terrain; camera: Camera; width: number; height: number; ratio: number; revision: number
}>()

function drawTerrainLayer(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, terrain: Terrain, camera: Camera, width: number, height: number, pixelRatio: number) {
  let layer = terrainLayers.get(canvas)
  const ratio = Math.min(pixelRatio, 1.5, 4096 / Math.max(width + 2 * terrainMargin, height + 2 * terrainMargin))
  if (!layer || layer.terrain !== terrain || layer.revision !== terrainArtRevision || layer.width !== width || layer.height !== height
    || layer.ratio !== ratio || layer.camera.zoom !== camera.zoom || Math.abs(layer.camera.x - camera.x) * camera.zoom > terrainMargin - 4
    || Math.abs(layer.camera.y - camera.y) * camera.zoom > terrainMargin - 4) {
    const surface = layer?.surface ?? document.createElement('canvas')
    const paddedWidth = width + 2 * terrainMargin
    const paddedHeight = height + 2 * terrainMargin
    if (surface.width !== Math.ceil(paddedWidth * ratio) || surface.height !== Math.ceil(paddedHeight * ratio)) {
      surface.width = Math.ceil(paddedWidth * ratio)
      surface.height = Math.ceil(paddedHeight * ratio)
    }
    const ground = surface.getContext('2d')
    if (!ground) return
    ground.setTransform(ratio, 0, 0, ratio, 0, 0)
    ground.fillStyle = '#241d28'
    ground.fillRect(0, 0, paddedWidth, paddedHeight)
    ground.save()
    ground.translate(paddedWidth / 2, paddedHeight / 2)
    ground.scale(camera.zoom, camera.zoom)
    ground.translate(-camera.x, -camera.y)
    paintTerrain(ground, terrain, camera, paddedWidth, paddedHeight)
    ground.restore()
    ground.fillStyle = '#12274546'
    ground.fillRect(0, 0, paddedWidth, paddedHeight)
    layer = { surface, terrain, camera, width, height, ratio, revision: terrainArtRevision }
    terrainLayers.set(canvas, layer)
  }
  const sourceX = (terrainMargin + (camera.x - layer.camera.x) * camera.zoom) * ratio
  const sourceY = (terrainMargin + (camera.y - layer.camera.y) * camera.zoom) * ratio
  ctx.drawImage(layer.surface, sourceX, sourceY, width * ratio, height * ratio, 0, 0, width, height)
}

function paintTerrain(ctx: CanvasRenderingContext2D, terrain: Terrain, camera: Camera, width: number, height: number) {
  const { left, right, top, bottom } = visibleTerrain(terrain, camera, width, height)
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const surface = terrain.tiles[tileIndex(x, y)]
      const tile = surface === 'bridge' ? 'water' : surface
      const anchor = projectBase({ x, y }, terrain)
      const staged = terrain.layout === 'lakeshore' && tile === 'earth' && x >= 59 && x < 69 && y >= 76 && y < 83
      const art = groundTile(staged ? 'slope' : tile, terrain.biome, x, y)
      if (terrain.grades[tileIndex(x, y)] > .01) drawGrade(ctx, tile, terrain, x, y)
      else if (art) ctx.drawImage(art, anchor.x - 25, anchor.y - 1)
      else {
        outline(ctx, [{ x, y }, { x: x + 1, y }, { x: x + 1, y: y + 1 }, { x, y: y + 1 }].map(point => projectBase(point, terrain)))
        ctx.fillStyle = tile === 'earth' ? earth[terrain.biome] : groundColors[tile]
        ctx.fill()
        ctx.strokeStyle = ctx.fillStyle
        ctx.stroke()
      }
      if (terrain.woodland.has(tileIndex(x, y))) {
        outline(ctx, [{ x, y }, { x: x + 1, y }, { x: x + 1, y: y + 1 }, { x, y: y + 1 }].map(point => projectBase(point, terrain)))
        ctx.fillStyle = '#192d2858'
        ctx.fill()
      }
      const point = projectBase({ x: x + .5, y: y + .5 }, terrain)
      if (tile === 'slope' && (x + y) % 2 === 0) {
        ctx.beginPath()
        ctx.moveTo(point.x - 12, point.y + 4)
        ctx.lineTo(point.x, point.y - 4)
        ctx.lineTo(point.x + 10, point.y + 1)
        ctx.strokeStyle = '#bf9a6f55'
        ctx.stroke()
      }
    }
  }

  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      if (terrain.tiles[tileIndex(x, y)] === 'water') drawShore(ctx, terrain, x, y)
      if (terrain.decks.has(tileIndex(x, y))) drawBridge(ctx, terrain, x, y)
    }
  }

}

const explorationPaths = new WeakMap<ReadonlySet<number>, { size: number; terrain: Terrain; path: Path2D }>()

function drawExploration(ctx: CanvasRenderingContext2D, state: Operation) {
  let layer = explorationPaths.get(state.explored)
  if (!layer || layer.size !== state.explored.size || layer.terrain !== state.terrain) {
    const path = new Path2D()
    path.rect(-mapSize * 26, -200, mapSize * 52, mapSize * 26 + 400)
    // Follow elevated tile vertices so shared edges meet on ridges and slopes.
    for (const { x, y, width, height } of chartedRuns(state.explored)) {
      const start = projectBase({ x, y }, state.terrain)
      path.moveTo(start.x, start.y)
      const edge = (x: number, y: number) => {
        const point = projectBase({ x, y }, state.terrain)
        path.lineTo(point.x, point.y)
      }
      for (let offset = 1; offset <= width; offset++) edge(x + offset, y)
      for (let offset = 1; offset <= height; offset++) edge(x + width, y + offset)
      for (let offset = width - 1; offset >= 0; offset--) edge(x + offset, y + height)
      for (let offset = height - 1; offset > 0; offset--) edge(x, y + offset)
      path.closePath()
    }
    layer = { path, size: state.explored.size, terrain: state.terrain }
    explorationPaths.set(state.explored, layer)
  }
  ctx.fillStyle = '#10182794'
  ctx.fill(layer.path, 'evenodd')
}

export function drawOperation(canvas: HTMLCanvasElement, state: Operation, camera: Camera, selected: string[], selectedTarget: string | undefined,
  preview?: { boxes: Footprint[]; valid: boolean; kind: BuildingKind }, drag?: { from: Position; to: Position; candidates: string[] }, hoverTarget?: string, positions?: ReadonlyMap<string, Position>) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  if (!width || !height) return
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  const hospital = selectedTarget && state.structures.find(item => item.id === selectedTarget && item.hospital)
  const vaccineTargets = hospital ? new Set(vaccinationPreview(state, hospital).eligible.map(unit => unit.id)) : undefined
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  drawTerrainLayer(ctx, canvas, state.terrain, camera, width, height, ratio)
  const { left, right, top, bottom } = visibleTerrain(state.terrain, camera, width, height)
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(camera.zoom, camera.zoom)
  ctx.translate(-camera.x, -camera.y)
  drawExploration(ctx, state)
  const visible = (point: Position) => point.x >= left - 4 && point.x <= right && point.y >= top - 4 && point.y <= bottom
  const territory = baseTerritory(state)
  if (territory) {
    groundCircle(ctx, territory.center, territory.radius, state.terrain)
    ctx.fillStyle = '#d7b26812'
    ctx.fill()
    ctx.strokeStyle = preview ? '#f1cb7c' : '#d5ae658c'
    ctx.lineWidth = preview ? 2.5 : 1.6
    ctx.stroke()
  }
  // A broad pool of warm light grounds the staging area in the cooler terrain.
  const camp = project(state.terrain.sites[0], state.terrain)
  ctx.save()
  ctx.translate(camp.x, camp.y)
  ctx.scale(1, .58)
  const lanternLight = ctx.createRadialGradient(0, 0, 8, 0, 0, 245)
  lanternLight.addColorStop(0, '#f8bb6b75')
  lanternLight.addColorStop(.5, '#bc744132')
  lanternLight.addColorStop(1, '#bc744100')
  ctx.fillStyle = lanternLight
  ctx.fillRect(-245, -245, 490, 490)
  ctx.restore()
  const actors: (ReturnType<typeof sceneActors>[number] | { id: string; anchor: Position; size: number; art: string; item: undefined; unit: undefined; patient?: { facing: number; frame: number; stage?: ClinicPatient['stage'] } })[] =
    sceneActors(state, visible, sitesNear(state.terrain, left - 4, top - 4, right, bottom), positions)
  for (const unit of state.crew) {
    const patient = unit.task?.kind === 'referral' && unit.task.patient
    if (unit.hp && patient && visible(patient)) {
      sprite('patient-atlas-admit')
      actors.push({ id: unit.id + '-patient', anchor: patient, patient: { facing: patient.facing, frame: Math.floor(patient.stride / .1125) % 8 }, art: '', size: crewHeight, item: undefined, unit: undefined })
    }
  }
  const waitingPatient = shelterPatient(state)
  if (waitingPatient && visible(waitingPatient.anchor)) {
    actors.push({ id: 'shelter-patient', anchor: waitingPatient.anchor, patient: waitingPatient,
      art: '', size: crewHeight, item: undefined, unit: undefined })
  }
  for (const clinic of state.structures) {
    for (const patient of clinicPatientScenes(state, clinic)) {
      if (visible(patient.anchor)) actors.push({ id: clinic.id + '-' + patient.stage, anchor: patient.anchor, patient,
        art: '', size: crewHeight, item: undefined, unit: undefined })
    }
  }
  for (const prop of sceneryNear(state.terrain, left - 4, top - 4, right, bottom)) {
    if (visible(prop.anchor)) actors.push({ ...prop, item: undefined, unit: undefined })
  }
  actors.sort((a, b) => a.anchor.x + a.anchor.y - b.anchor.x - b.anchor.y)
  const selectedTower = state.structures.find(item => item.id === selectedTarget && turretProfile(item.kind))
  if (selectedTower && complete(selectedTower)) {
    wardRange(ctx, { x: selectedTower.x + selectedTower.width / 2, y: selectedTower.y + selectedTower.height / 2 }, state.terrain, turretProfile(selectedTower.kind)!.range)
  }
  for (const actor of actors) {
    const point = project(actor.anchor, state.terrain)
    if (actor.item?.kind === 'garden') {
      const bed = actor.item
      for (let row = 0; row < bed.height; row++) {
        footprint(ctx, { x: bed.x + .2, y: bed.y + row + .12, width: bed.width - .4, height: .65 }, state.terrain)
        ctx.fillStyle = '#4e3827'
        ctx.fill()
        for (let stem = 0; stem < bed.width * 3; stem++) {
          const plant = project({ x: bed.x + .3 + stem / 3, y: bed.y + row + .42 }, state.terrain)
          ctx.strokeStyle = stem % 2 ? '#b0a765' : '#7a9360'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(plant.x - 2, plant.y - 4)
          ctx.lineTo(plant.x, plant.y)
          ctx.lineTo(plant.x + 3, plant.y - 5)
          ctx.stroke()
        }
      }
    }
    if (actor.item?.kind === 'home' || actor.art === 'lantern' || actor.id === 'drop') {
      ctx.save()
      ctx.translate(point.x, point.y)
      ctx.scale(1, .53)
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 64)
      glow.addColorStop(0, '#ffc37d68')
      glow.addColorStop(1, '#ffad5600')
      ctx.fillStyle = glow
      ctx.fillRect(-64, -64, 128, 128)
      ctx.restore()
    }
    const marked = selected.includes(actor.id) || actor.id === selectedTarget
    const progress = actor.item && 'work' in actor.item && actor.item.work < constructionWork(actor.item)
      ? actor.item.work / constructionWork(actor.item) : undefined
    if (actor.item && !actor.item.active && 'queue' in actor.item) {
      footprint(ctx, actor.item, state.terrain)
      ctx.strokeStyle = marked ? '#ffe3a2' : '#bf9a6f'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    const patient = 'patient' in actor ? actor.patient : undefined
    if (actor.unit || patient) {
      ctx.beginPath()
      ctx.ellipse(point.x, point.y + 1, 8, 3, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#0e10116e'
      ctx.fill()
    }
    if ((marked || drag?.candidates.includes(actor.id) || !drag && actor.id === hoverTarget) && actor.unit) {
      ctx.beginPath()
      ctx.ellipse(point.x, point.y, 10, 5, 0, 0, Math.PI * 2)
      ctx.strokeStyle = marked ? '#ffda93' : '#bdedaa'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    const flip = facesLeft(actor)
    const animation = patient ? patientAnimation(patient, point) : actor.unit && unitAnimation(actor.unit, point, state)
    const bounds = animation || (actor.art ? spriteBounds(actor.art, point, actor.size, flip, footprintWidth(actor.item)) : undefined)
    if ((actor.item?.kind === 'barrier' || actor.item?.kind === 'gate') && 'integrity' in actor.item) {
      drawBarrier(ctx, actor.item, state, actor.item.integrity, progress, false, marked, actor.item.kind === 'gate')
    } else if (bounds) {
      const concealing = actor.item?.kind === 'tree' && state.crew.some(unit =>
        selected.includes(unit.id) && unit.x + unit.y < actor.anchor.x + actor.anchor.y
        && opaqueAt(bounds, project(unit, state.terrain)))
      ctx.save()
      ctx.globalAlpha = concealing ? .38 : actor.item && !actor.item.active && progress === undefined ? .35
        : actor.item?.kind === 'tree' && !isCharted(state.explored, actor.item) ? .54 : 1
      if (marked && actor.item || actor.id === hoverTarget) {
        ctx.shadowColor = actor.id === hoverTarget ? '#bce3a4' : '#ffe08c'
        ctx.shadowBlur = 10
      }
      if (progress !== undefined) {
        const revealed = bounds.height * (.12 + .88 * progress)
        ctx.beginPath()
        ctx.rect(bounds.x - 2, bounds.y + bounds.height - revealed, bounds.width + 4, revealed + 2)
        ctx.clip()
      }
      ctx.translate(bounds.flip ? bounds.x + bounds.width : bounds.x, bounds.y)
      if (bounds.flip) ctx.scale(-1, 1)
      if (animation?.source) {
        const { x, y, width, height } = animation.source
        ctx.drawImage(bounds.image, x, y, width, height, 0, 0, bounds.width, bounds.height)
      } else ctx.drawImage(bounds.image, 0, 0, bounds.width, bounds.height)
      ctx.restore()
    }
    if (actor.item && 'ward' in actor.item && turretProfile(actor.item.kind) && progress === undefined) {
      const tower = actor.item
      const muzzle = { x: point.x, y: point.y - actor.size * (tower.kind === 'lantern' ? .73 : .86) }
      const color = tower.kind === 'skyward' ? '#a7e6eb' : '#ffc77b'
      const elapsed = tower.shotAt === undefined ? Infinity : state.time - tower.shotAt
      if (tower.shotTarget && elapsed < .3) {
        const target = project(tower.shotTarget, state.terrain)
        const flight = Math.min(1, elapsed / .24)
        const x = muzzle.x + (target.x - muzzle.x) * flight
        const y = muzzle.y + (target.y - 15 - muzzle.y) * flight
        ctx.save()
        ctx.globalAlpha = 1 - elapsed / .3
        ctx.shadowColor = color
        ctx.shadowBlur = 9
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(x, y, tower.kind === 'skyward' ? 4 : 2.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    if (progress !== undefined && actor.item) {
      if (progress < .9 && actor.item.kind !== 'barrier' && actor.item.kind !== 'gate') scaffold(ctx, actor.item, state.terrain, progress)
      const barY = point.y - Math.max(18, actor.size * progress) - 7
      ctx.fillStyle = '#19151c'
      ctx.fillRect(point.x - 24, barY - 11, 48, 15)
      ctx.fillStyle = '#f4c779'
      ctx.fillRect(point.x - 22, barY + 1, 44 * progress, 2)
      ctx.font = '600 10px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(`${Math.floor(progress * 100)}%`, point.x, barY - 2)
    }
    if (progress === undefined && actor.item && 'integrity' in actor.item
      && actor.item.integrity > 0 && actor.item.integrity < 100) {
      const barY = point.y - (actor.item.kind === 'barrier' || actor.item.kind === 'gate' ? 29 : actor.size + 5)
      ctx.fillStyle = '#19151c'
      ctx.fillRect(point.x - 16, barY, 32, 4)
      ctx.fillStyle = actor.item.integrity > 35 ? '#e2ae58' : '#e26b55'
      ctx.fillRect(point.x - 15, barY + 1, 30 * actor.item.integrity / 100, 2)
    }
    if (actor.id === hostileOutpost.id && state.outpost) {
      const y = point.y - actor.size - 4
      ctx.fillStyle = '#2e1820'
      ctx.fillRect(point.x - 19, y, 38, 4)
      ctx.fillStyle = '#ed9b82'
      ctx.fillRect(point.x - 18, y + 1, 36 * state.outpost.hp / hostileOutpost.hp, 2)
      if (marked || actor.id === hoverTarget) {
        ctx.strokeStyle = '#ed9b82'
        ctx.lineWidth = 1.5
        ctx.strokeRect(point.x - 20, y - 1, 40, 6)
      }
    }
    const unit = actor.unit
    if (unit?.hp) {
      const flashTime = unit.role === 'rifleman' ? .1 : .24
      if (unit.strikeAt !== undefined && state.time - unit.strikeAt < flashTime) {
        const strength = 1 - (state.time - unit.strikeAt) / flashTime
        const target = unit.strikeTarget && project(unit.strikeTarget, state.terrain)
        const ranged = unit.role === 'rifleman'
        const { x, y } = ranged && unit.strikeTarget ? riflemanMuzzle(airborneStrike(state, unit), unit, unit.strikeTarget, point)
          : { x: point.x + (target && target.x < point.x ? -12 : 12), y: point.y - 23 }
        const radius = ranged ? 14 : 9
        const flare = ctx.createRadialGradient(x, y, 0, x, y, radius)
        flare.addColorStop(0, `rgba(255, 227, 155, ${strength})`)
        flare.addColorStop(1, '#ffc76500')
        ctx.fillStyle = flare
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)

      }
      const cue = activeWorkCue(state, unit)
      const load = unit.load ?? (cue?.kind === 'unload' ? cue.cargo : undefined)
      const unloading = cue?.kind === 'unload' && unit.role === 'gatherer' && animation?.image === sprite('gatherer-atlas-unload')
      const carrying = unit.load && (unit.role === crewCarry.actor || unit.role === 'gatherer')
        && animation?.image === sprite(`${unit.role}-atlas-carry`)
      const collecting = cue?.kind === 'collect' && (unit.role === 'crew' && animation?.image === sprite('crew-atlas-collect')
        || unit.role === 'gatherer' && animation?.image === sprite('gatherer-atlas-unload'))
      const gathering = cue && (cue.kind === 'chop' || cue.kind === 'mine' || cue.kind === 'harvest')
      if (cue && !(cue.kind === 'unload' && (load || unloading))) {
        drawWorkCue(ctx, state, point, cue, unit, animation || undefined)
      }
      const protectedCrew = isProtected(state, unit)
      if (protectedCrew || vaccineTargets?.has(unit.id)) {
        const y = point.y - actor.size - 17
        ctx.beginPath()
        ctx.moveTo(point.x, y - 4)
        ctx.lineTo(point.x + 4, y)
        ctx.lineTo(point.x, y + 4)
        ctx.lineTo(point.x - 4, y)
        ctx.closePath()
        ctx.strokeStyle = '#b4e7ce'
        ctx.lineWidth = 1.5
        if (protectedCrew) {
          ctx.fillStyle = '#b4e7ce'
          ctx.fill()
        } else ctx.stroke()
      }
      const mark = specialtyMarks[unit.role]
      if (mark) {
        ctx.fillStyle = '#ffe1a5'
        ctx.font = 'bold 14px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(mark, point.x, point.y - actor.size - 4)
      }
      const referralIcon = unit.task?.kind === 'referral' && (!unit.task.patient || !sprite('patient-atlas-walk').naturalWidth)
      if (load && !collecting && !gathering) {
        const cargo = sprite(cargoArt(load))
        const source = animation?.source
        const hasCarryPose = !!(source && (carrying || unloading))
        const attachment = source && hasCarryPose && (unit.role === 'crew' || unit.role === 'gatherer')
          ? cargoAttachment(unit.role, unloading ? 'unload' : 'carry', source.y / atlasTile, source.x / atlasTile) : undefined
        const facing = unit.facing ?? (unit.facingLeft ? 2 : 0)
        if (attachment) {
          const center = projectedAttachment(point, attachment)
          drawCargo(ctx, cargo, center, unit.role === 'crew' ? 12 : 10)
        } else if (!hasCarryPose && facing !== 4 && !(cue?.kind === 'unload' && cue.contact)) {
          const side = facing > 0 && facing < 4 ? -1 : facing > 4 ? 1 : 0
          const strideLift = unit.path.length ? Math.abs(Math.sin((unit.stride ?? 0) / walkCycle.distance * Math.PI * 2)) * 2 : 0
          drawCargo(ctx, cargo, { x: point.x + side * 7, y: point.y - 20 - strideLift }, 12)
        }
        if (cue?.kind === 'unload' && cue.contact && cue.cargo) {
          const depot = project(cue.target, state.terrain)
          const arrival = Math.min(1, Math.max(0, (state.time - cue.at) / .2))
          const destination = {
            x: point.x + (depot.x - point.x) * (.22 + arrival * .3),
            y: point.y + (depot.y - point.y) * (.22 + arrival * .3) - 5,
          }
          ctx.save()
          ctx.globalAlpha = 1 - arrival
          drawCargo(ctx, cargo, destination, 13)
          ctx.restore()
        }
      } else if (!load && (unit.task?.kind === 'specimen' || referralIcon || unit.task?.kind === 'food-deliver')) {
        const art = referralIcon ? 'treatment' : unit.task?.kind === 'food-deliver' ? 'load-provisions' : 'load-kit'
        drawCargo(ctx, sprite(art), { x: point.x + 8, y: point.y - 15 }, 15)
      }
      if (unit.hp < maxHealth(state, unit.role)) {
        ctx.fillStyle = '#f5b8da'
        ctx.fillRect(point.x - 11, point.y + 8, 22 * unit.hp / maxHealth(state, unit.role), 2)
      }
    }
    const district = state.districts.find(item => item.id === actor.id)
    if (district) {
      const protectedDistrict = districtProtected(state, district)
      ctx.fillStyle = protectedDistrict ? '#ffe1a5' : '#f5b8da'
      ctx.font = 'bold 15px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(protectedDistrict ? '✓' : district.immunizationDue !== undefined ? '◷' : '◇', point.x, point.y - actor.size - 7)
      if (!protectedDistrict && district.pressure > 40 && (state.prevention.pathway === 'contact' || state.prevention.pathway === 'immunization')) {
        ctx.fillText('!', point.x + 14, point.y - actor.size - 7)
      }
    } else if (state.prevention.pathway === 'container' && actor.id.startsWith('survey-')) {
      const covered = state.districts.find(item => item.id === districtForSite(actor.id))?.coverage
      ctx.fillStyle = '#ffe1a5'
      ctx.font = 'bold 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(covered ? '✓' : '◇', point.x, point.y - actor.size - 5)
    }
  }
  const raid = swarmSchedule(state)
  if (raid && state.outpost?.hp !== 0 && visible(raid.source)) {
    const gate = project({ x: raid.source.x + .5, y: raid.source.y + .5 }, state.terrain)
    ctx.fillStyle = '#2e1820'
    ctx.strokeStyle = '#ef9a7c'
    ctx.lineWidth = 1
    ctx.fillRect(gate.x - 47, gate.y - 48, 94, 21)
    ctx.strokeRect(gate.x - 47, gate.y - 48, 94, 21)
    ctx.font = '600 12px Georgia'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#f8c3a1'
    ctx.fillText('Enemy entry', gate.x, gate.y - 34)
  }
  for (const shot of state.shots) {
    if (!visible(shot.from) && !visible(shot.to)) continue
    const airborne = shot.airborne ?? isAirborneTarget(state, shot.target)
    const origin = project(shot.from, state.terrain)
    const from = shot.hostile ? { x: origin.x - 14, y: origin.y - outpostHeight * .55 }
      : riflemanMuzzle(airborne, shot.from, shot.to, origin)
    const to = project(shot.to, state.terrain)
    const progress = Math.max(0, Math.min(1, (state.time - shot.launchedAt) / (shot.impactAt - shot.launchedAt)))
    const x = from.x + (to.x - from.x) * progress
    const impactY = to.y - (shot.target === hostileOutpost.id ? 38 : !shot.hostile && airborne ? 21 : 15)
    const y = from.y + (impactY - from.y) * progress
    ctx.fillStyle = shot.hostile ? '#ee8778' : '#ffd594'
    ctx.fillRect(x - 2, y - 1, 4, 2)
  }
  for (const threat of state.wraiths) {
    const anchor = positions?.get(threat.id) ?? threat
    if (!visible(anchor)) continue
    const point = project(anchor, state.terrain)
    const image = sprite(state.field.threat.art)
    const size = threatSize(state)
    ctx.globalAlpha = .78
    if (image.complete && image.naturalWidth) {
      const width = size * image.naturalWidth / image.naturalHeight
      ctx.drawImage(image, point.x - width / 2, point.y - size, width, size)
    }
    ctx.globalAlpha = 1
    if (threat.id === hoverTarget || threat.id === selectedTarget) {
      ctx.strokeStyle = '#ff957d'
      ctx.lineWidth = 1.5
      ctx.strokeRect(point.x - 17, point.y - size - 2, 34, size + 3)
    }
    ctx.fillStyle = threat.id === hoverTarget ? '#ff957d' : '#f5b8da'
    ctx.fillRect(point.x - 13, point.y - size - 5, 26 * threat.hp / (size === 28 ? 14 : 24), 2)
  }
  for (const impact of state.shotImpacts) {
    if (!visible(impact)) continue
    const phase = (state.time - impact.at) / shotImpactSeconds
    if (phase < 0 || phase >= 1) continue
    const point = project(impact, state.terrain)
    const height = { crew: 20, ground: 15, air: 21, outpost: 38 }[impact.target]
    const y = point.y - height
    ctx.save()
    ctx.globalAlpha = 1 - phase
    ctx.fillStyle = impact.hostile ? '#ff9c83' : '#ffe6a5'
    ctx.fillRect(point.x - 2, y - 2, 4, 4)
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = 1.25
    ctx.beginPath()
    for (let ray = 0; ray < 5; ray++) {
      const angle = ray * Math.PI * .4 + .2
      const distance = 4 + phase * 9
      ctx.moveTo(point.x + Math.cos(angle) * (distance - 2), y + Math.sin(angle) * (distance - 2))
      ctx.lineTo(point.x + Math.cos(angle) * (distance + 2), y + Math.sin(angle) * (distance + 2))
    }
    ctx.stroke()
    ctx.restore()
  }
  const rallied = state.structures.find(item => item.id === selectedTarget && item.rally)
  if (rallied?.rally) {
    const waypoints = [{ point: rallied.rally, target: rallied.rallyTarget }, ...rallied.rallyOrders ?? []]
    for (const [index, waypoint] of waypoints.entries()) {
      const target = waypoint.target ? entity(state, waypoint.target) : undefined
      const flag = project(target ? { x: target.x + target.width / 2, y: target.y + target.height / 2 }
        : { x: waypoint.point.x + .5, y: waypoint.point.y + .5 }, state.terrain)
      ctx.strokeStyle = '#edc681'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(flag.x, flag.y + 2)
      ctx.lineTo(flag.x, flag.y - 25)
      ctx.stroke()
      outline(ctx, [{ x: flag.x, y: flag.y - 25 }, { x: flag.x + 22, y: flag.y - 25 },
        { x: flag.x + 17, y: flag.y - 19 }, { x: flag.x + 22, y: flag.y - 13 }, { x: flag.x, y: flag.y - 13 }])
      ctx.fillStyle = '#493621'
      ctx.fill()
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = '#fff0bd'
      ctx.font = 'bold 10px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(String(index + 1), flag.x + 9, flag.y - 15)
    }
  }
  if (preview) for (const box of preview.boxes) {
    const anchorPoint = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const turret = turretProfile(preview.kind)
    if (turret) wardRange(ctx, anchorPoint, state.terrain, turret.range)
    footprint(ctx, box, state.terrain)
    ctx.strokeStyle = preview.valid ? '#b5e889' : '#ff9eaa'
    ctx.fillStyle = preview.valid ? '#b5e88935' : '#ff9eaa28'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.strokeStyle = preview.valid ? '#b5e88955' : '#ff9eaa55'
    ctx.lineWidth = 1
    for (let x = box.x; x < box.x + box.width; x++) {
      for (let y = box.y; y < box.y + box.height; y++) {
        footprint(ctx, { x, y, width: 1, height: 1 }, state.terrain)
        ctx.stroke()
      }
    }
    const entrance = entranceCells(box)
    if (entrance.length) {
      const door = project({ x: (entrance[0].x + entrance[entrance.length - 1].x) / 2 + .5,
        y: (entrance[0].y + entrance[entrance.length - 1].y) / 2 + .5 }, state.terrain)
      ctx.beginPath()
      ctx.moveTo(door.x, door.y - 5)
      ctx.lineTo(door.x + 6, door.y)
      ctx.lineTo(door.x, door.y + 5)
      ctx.lineTo(door.x - 6, door.y)
      ctx.closePath()
      ctx.fillStyle = preview.valid ? '#e3f7b8' : '#ff9eaa'
      ctx.fill()
    }
    const anchor = project(anchorPoint, state.terrain)
    const ghost = spriteBounds(buildings[preview.kind].art, anchor, buildingHeight(preview.kind), box.facing === 1 || box.facing === 3, footprintWidth(box))
    if (preview.kind === 'barrier' || preview.kind === 'gate') drawBarrier(ctx, box, state, 100, 1, true, false, preview.kind === 'gate')
    else if (ghost) {
      ctx.save()
      ctx.globalAlpha = .65
      ctx.filter = preview.valid ? 'grayscale(1) brightness(1.2)' : 'grayscale(1) sepia(1) saturate(4) hue-rotate(305deg)'
      ctx.translate(ghost.flip ? ghost.x + ghost.width : ghost.x, ghost.y)
      if (ghost.flip) ctx.scale(-1, 1)
      ctx.drawImage(ghost.image, 0, 0, ghost.width, ghost.height)
      ctx.restore()
    }
  }
  ctx.restore()
  const shade = ctx.createRadialGradient(width / 2, height * .53, height * .25, width / 2, height * .53, Math.max(width, height) * .68)
  shade.addColorStop(0, '#080e1600')
  shade.addColorStop(1, '#080e16a0')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, width, height)
  if (drag) {
    ctx.strokeStyle = '#ffe1a5'
    ctx.setLineDash([4, 4])
    ctx.strokeRect(drag.from.x, drag.from.y, drag.to.x - drag.from.x, drag.to.y - drag.from.y)
    ctx.setLineDash([])
  }
}
