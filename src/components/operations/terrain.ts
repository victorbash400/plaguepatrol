import type { Biome, Position } from '../battle/battlefield'
import { layouts, type Layout } from './geography'

export const mapSize = 144
export const origin = { x: 62, y: 77 }
export type Ground = 'earth' | 'road' | 'water' | 'bridge' | 'marsh' | 'slope' | 'shore'
export type Site = Position & { id: string; name: string; kind: 'home' | 'tree' | 'cache' | 'survey' | 'drop' | 'landmark' | 'prop' | 'cargo'; art: string; width: number; height: number; habitat?: 'surveyed-pool'; deposit?: 'stone' | 'salvage' }
export type Terrain = { biome: Biome; layout: Layout; elevation: Float32Array; grades: Float32Array; decks: Map<number, Deck>; tiles: Ground[]; sites: Site[]; woodland: Set<number>; raidEntry: Position; crossings: { north: number; low: number }; floodable: boolean }

export function tileIndex(x: number, y: number) {
  return y * mapSize + x
}

export function inside({ x, y }: Position) {
  return x >= 0 && y >= 0 && x < mapSize && y < mapSize
}

type Deck = { west: number; east: number }
const deckHeight = 8
const vertexStride = mapSize + 1
const vertexIndex = (x: number, y: number) => y * vertexStride + x

export function elevationAt(terrain: Terrain, { x, y }: Position) {
  const column = Math.max(0, Math.min(mapSize - 1, Math.floor(x)))
  const row = Math.max(0, Math.min(mapSize - 1, Math.floor(y)))
  const u = Math.max(0, Math.min(1, x - column))
  const v = Math.max(0, Math.min(1, y - row))
  const a = terrain.elevation[vertexIndex(column, row)]
  const b = terrain.elevation[vertexIndex(column + 1, row)]
  const c = terrain.elevation[vertexIndex(column, row + 1)]
  const d = terrain.elevation[vertexIndex(column + 1, row + 1)]
  // The rendered mesh splits each cell along the b–c edge.
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)
}

export function projectBase({ x, y }: Position, terrain?: Terrain): Position {
  return { x: (x - y) * 24, y: (x + y) * 12 - (terrain ? elevationAt(terrain, { x, y }) : 0) }
}

// Rows in a character atlas run clockwise from screen south.
export function spriteFacing(from: Position, to: Position) {
  const { x, y } = projectBase({ x: to.x - from.x, y: to.y - from.y })
  return (Math.round(Math.atan2(-x, y) / (Math.PI / 4)) + 8) % 8
}

export function projectDeck(terrain: Terrain, tile: Position, point: Position) {
  const surface = terrain.decks.get(tileIndex(tile.x, tile.y))
  const flat = projectBase(point, terrain)
  if (!surface) return flat
  const u = point.x - tile.x
  return { ...flat, y: flat.y - (surface.west + (surface.east - surface.west) * u) }
}

export function project(point: Position, terrain?: Terrain): Position {
  if (!terrain || !inside(point)) return projectBase(point, terrain)
  return projectDeck(terrain, { x: Math.floor(point.x), y: Math.floor(point.y) }, point)
}

export function unproject({ x, y }: Position, terrain?: Terrain): Position {
  const flat = { x: (x / 24 + y / 12) / 2, y: (y / 12 - x / 24) / 2 }
  if (!terrain) return flat
  const solve = (heightAt: (point: Position) => number) => {
    let near = -4
    let far = 4
    for (let step = 0; step < 22; step++) {
      const offset = (near + far) / 2
      const point = { x: flat.x + offset, y: flat.y + offset }
      if (heightAt(point) < y) near = offset
      else far = offset
    }
    const offset = (near + far) / 2
    const snap = (value: number) => Math.abs(value - Math.round(value)) < .00001 ? Math.round(value) : value
    return { x: snap(flat.x + offset), y: snap(flat.y + offset) }
  }
  const base = terrain.layout === 'legacy' ? flat : solve(point => projectBase(point, terrain).y)
  // Decks can overlap the underlying water in screen space. Resolve the
  // elevated surface first, then fall back to the continuous ground mesh.
  for (let offset = 0; offset <= 1; offset++) {
    const tile = { x: Math.floor(base.x) + offset, y: Math.floor(base.y) + offset }
    // A ray can cross either tile boundary first.
    const candidates = offset ? [tile, { x: tile.x - 1, y: tile.y }, { x: tile.x, y: tile.y - 1 }] : [tile]
    for (const cell of candidates) {
      if (!inside(cell) || !terrain.decks.has(tileIndex(cell.x, cell.y))) continue
      const point = solve(point => projectDeck(terrain, cell, point).y)
      if (occupies({ ...cell, width: 1, height: 1 }, point)) return point
    }
  }
  return base
}

function bridgeSurfaces(tiles: Ground[]) {
  const decks = new Map<number, Deck>()
  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      const index = tileIndex(x, y)
      if (tiles[index] !== 'bridge') continue
      decks.set(index, { west: deckHeight, east: deckHeight })
      for (const direction of [-1, 1]) {
        for (let step = 1; step <= 2; step++) {
          const approach = { x: x + direction * step, y }
          if (!inside(approach) || tiles[tileIndex(approach.x, y)] !== 'road') break
          const upper = deckHeight - (step - 1) * deckHeight / 2
          const lower = upper - deckHeight / 2
          decks.set(tileIndex(approach.x, y), direction < 0 ? { west: lower, east: upper } : { west: upper, east: lower })
        }
      }
    }
  }
  return decks
}

function heightField(layout: Layout) {
  const elevation = new Float32Array(vertexStride ** 2)
  const grades = new Float32Array(mapSize ** 2)
  const hills: Partial<Record<Layout, { x: number; y: number; radius: number; peak: number }[]>> = {
    foothills: [{ x: 89, y: 86, radius: 15, peak: 56 }, { x: 78, y: 54, radius: 12, peak: 42 }],
    lakeshore: [{ x: 63, y: 65, radius: 17, peak: 32 }],
    forest: [{ x: 96, y: 86, radius: 10, peak: 30 }, { x: 70, y: 58, radius: 12, peak: 26 }],
    courtyard: [{ x: 87, y: 85, radius: 10, peak: 18 }],
  }
  for (const hill of hills[layout] ?? []) {
    for (let y = hill.y - hill.radius; y <= hill.y + hill.radius; y++) {
      for (let x = hill.x - hill.radius; x <= hill.x + hill.radius; x++) {
        const falloff = Math.max(0, 1 - Math.hypot(x - hill.x, y - hill.y) / hill.radius)
        elevation[vertexIndex(x, y)] = Math.max(elevation[vertexIndex(x, y)], hill.peak * falloff)
      }
    }
  }
  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      const a = elevation[vertexIndex(x, y)]
      const b = elevation[vertexIndex(x + 1, y)]
      const c = elevation[vertexIndex(x, y + 1)]
      const d = elevation[vertexIndex(x + 1, y + 1)]
      grades[tileIndex(x, y)] = Math.max(Math.hypot(b - a, c - a), Math.hypot(d - c, d - b))
    }
  }
  return { elevation, grades }
}

type Grove = [x: number, y: number, width: number, depth: number]
const outerGroves: Grove[] = [[27, 32, 10, 8], [63, 29, 12, 7], [107, 30, 11, 9], [32, 69, 9, 15], [119, 79, 10, 14], [44, 112, 12, 8], [75, 114, 10, 9], [109, 116, 11, 8]]
const fieldGroves: Record<Layout, Grove[]> = {
  lakeshore: [[66, 66, 8, 4], [59, 89, 9, 5], [92, 68, 5, 3], [96, 87, 6, 5]],
  forest: [[72, 63, 11, 5], [59, 88, 9, 5], [96, 69, 6, 5], [101, 89, 7, 6]],
  courtyard: [[67, 63, 6, 4], [65, 89, 6, 4], [98, 86, 6, 5]],
  foothills: [[57, 70, 6, 4], [65, 91, 6, 4], [95, 75, 4, 5]],
  port: [[65, 64, 5, 4], [72, 90, 7, 4]],
  legacy: [[66, 67, 6, 4], [62, 88, 7, 4], [97, 89, 6, 4]],
}

function groveClearance(tiles: Ground[], sites: Site[]) {
  const blocked = new Uint8Array(mapSize ** 2)
  function reserve(left: number, top: number, right: number, bottom: number) {
    for (let y = Math.max(0, top); y <= Math.min(mapSize - 1, bottom); y++) {
      blocked.fill(1, tileIndex(Math.max(0, left), y), tileIndex(Math.min(mapSize - 1, right), y) + 1)
    }
  }
  reserve(56, 71, 69, 84)
  for (const site of sites) {
    if (site.kind !== 'tree') reserve(site.x - 2, site.y - 2, site.x + site.width + 1, site.y + site.height + 1)
  }
  for (let index = 0; index < tiles.length; index++) {
    if (tiles[index] === 'earth') continue
    const x = index % mapSize
    const y = Math.floor(index / mapSize)
    blocked[index] = 1
    if (x > 0) blocked[index - 1] = 1
    if (x < mapSize - 1) blocked[index + 1] = 1
    if (y > 0) blocked[index - mapSize] = 1
    if (y < mapSize - 1) blocked[index + mapSize] = 1
  }
  return blocked
}

function plantGroves(tiles: Ground[], sites: Site[], biome: Biome, layout: Layout) {
  const woodland = new Set<number>()
  const blocked = groveClearance(tiles, sites)
  const trunks = new Uint8Array(tiles.length)
  const reserveTrunk = (x: number, y: number) => {
    for (let row = y - 1; row <= y + 1; row++) {
      for (let column = x - 1; column <= x + 1; column++) {
        if (inside({ x: column, y: row })) trunks[tileIndex(column, row)] = 1
      }
    }
  }
  for (const site of sites) if (site.kind === 'tree') reserveTrunk(site.x, site.y)
  const art = biome === 'dry' ? 'date-palm' : 'forest-canopy'
  const name = biome === 'dry' ? 'Date palm' : 'Woodland canopy'
  for (const [cx, cy, rx, ry] of [...fieldGroves[layout], ...outerGroves]) {
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        const index = tileIndex(x, y)
        const seed = (x * 53 + y * 41 + x * y * 37) % 101
        const radius = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
        if (radius > .79 + seed / 360 || blocked[index]) continue
        woodland.add(index)
        if (seed > (biome === 'dry' ? 25 : 72) || trunks[index]) continue
        reserveTrunk(x, y)
        sites.push({ x, y, id: 'tree-' + index, name, kind: 'tree', art: biome === 'river' && seed % 7 === 0 ? 'willow' : art, width: 1, height: 1 })
      }
    }
  }
  return woodland
}

export function makeTerrain(legacyBiome: Biome, layout: Layout = 'legacy', extraDistrict = false): Terrain {
  const biome = layout === 'legacy' ? legacyBiome : layouts[layout].biome
  const crossings = layout === 'forest' ? { north: 67, low: 84 } : { north: 63, low: 81 }
  const waterside = biome === 'river' || biome === 'forest'
  const sites: Site[] = [
    { ...origin, id: 'drop', kind: 'drop', name: 'Emergency drop', art: 'supplies', width: 2, height: 2 },
    { x: 53, y: 73, id: 'materials', kind: 'cache', name: 'Timber and materials', art: 'load-timber', width: 2, height: 2 },
    { x: 59, y: 68, id: 'supplies', kind: 'cache', name: 'Field supplies', art: 'load-provisions', width: 2, height: 2 },
    { x: 66, y: 72, id: 'kits', kind: 'cache', name: 'Equipment kits', art: 'load-kit', width: 2, height: 2 },
    { x: 75, y: 77, id: 'west-home', kind: 'home', name: 'West district dwelling', art: 'timber-house', width: 2, height: 2 },
    { x: waterside ? 96 : 85, y: 78, id: 'east-home', kind: 'home', name: 'East district dwelling', art: 'stone-house', width: 2, height: 2 },
    { x: 73, y: 73, id: 'survey-west', kind: 'survey', name: 'West district survey site', art: 'lantern', width: 1, height: 1 },
    { x: waterside ? 94 : 84, y: 74, id: 'survey-east', kind: 'survey', name: 'East district survey site', art: 'lantern', width: 1, height: 1 },
  ]
  const westHome = sites.find(site => site.id === 'west-home')!
  const eastHome = sites.find(site => site.id === 'east-home')!
  const westSurvey = sites.find(site => site.id === 'survey-west')!
  const eastSurvey = sites.find(site => site.id === 'survey-east')!
  const add = (id: string, name: string, x: number, y: number, art: string, kind: Site['kind'], size = 1) =>
    sites.push({ id, name, x, y, art, kind, width: size, height: size })
  if (biome === 'dry') {
    westHome.art = eastHome.art = layout === 'foothills' ? 'sandstone-dwelling' : 'mudbrick-house'
  }
  if (layout === 'lakeshore') {
    Object.assign(westSurvey, { x: 75, y: 70, name: 'Surveyed shallow pool', art: 'shore-papyrus', habitat: 'surveyed-pool' })
    Object.assign(eastSurvey, { x: 93, y: 75, name: 'East drainage ditch', art: 'reeds' })
    add('lake-view', 'Open water · navigation landmark', 105, 61, '', 'landmark')
    add('upper-bridge', 'North cart bridge', 82, crossings.north, '', 'landmark')
    add('lower-bridge', 'Low footbridge · flood-prone', 82, crossings.low, '', 'landmark')
    add('reed-bank', 'Reed margin', 100, 76, 'shore-papyrus', 'prop')
  }
  if (layout === 'forest') {
    Object.assign(eastHome, { x: 95, y: 86, name: 'Trailside dwelling', art: 'timber-house' })
    Object.assign(westSurvey, { x: 72, y: 69, name: 'West trail survey', art: 'lantern' })
    Object.assign(eastSurvey, { x: 91, y: 82, name: 'East trail survey', art: 'lantern' })
  }
  if (layout === 'foothills') {
    Object.assign(eastHome, { x: 86, y: 86, name: 'Ridge courtyard dwelling' })
    Object.assign(eastSurvey, { x: 84, y: 85, name: 'Ridge access survey' })
    add('ridge-rock', 'Sandstone outcrop', 79, 76, 'sandstone', 'prop', 2)
    add('slope-marker', 'Loose slope · foot access', 81, 79, '', 'landmark')
  }
  if (layout === 'courtyard') {
    Object.assign(westSurvey, { x: 73, y: 74, name: 'West courtyard survey' })
    Object.assign(eastSurvey, { x: 87, y: 80, name: 'East courtyard survey' })
    add('yard-west', 'West courtyard wall', 76, 75, 'fence', 'prop', 2)
    add('yard-east', 'East courtyard wall', 83, 83, 'fence', 'prop', 2)
    add('town-store', 'Neighborhood storehouse', 88, 76, 'stone-house', 'prop', 2)
  }
  if (layout === 'port') {
    Object.assign(westHome, { x: 78, y: 76, name: 'Market dwelling' })
    Object.assign(eastHome, { x: 87, y: 77, name: 'Harbor dwelling' })
    Object.assign(westSurvey, { x: 75, y: 72, name: 'Market lot records', art: 'supplies' })
    Object.assign(eastSurvey, { x: 88, y: 69, name: 'Cold-store lot records', art: 'supplies' })
    add('cold-store', 'Harbor cold store', 90, 70, 'harbor-cold-store', 'prop', 2)
    add('pier', 'Harbor pier', 94, 70, '', 'landmark')
  }
  if (extraDistrict) {
    add('south-home', 'South district dwelling', 74, 86, biome === 'dry' ? 'mudbrick-house' : 'timber-house', 'home', 2)
    add('survey-south', 'South district survey site', 71, 85, 'lantern', 'survey')
  }
  const tiles: Ground[] = []
  for (let y = 0; y < mapSize; y++) {
    for (let x = 0; x < mapSize; x++) {
      const bank = 81 + Math.floor(3 * Math.sin((y - 76) / 11))
      const channel = waterside && x >= bank && x < bank + (biome === 'river' ? 8 : 4)
      const lake = layout === 'lakeshore' && x >= 101 - Math.floor(4 * Math.cos(y / 11)) && y < 70 + Math.floor(3 * Math.sin(x / 11))
      const harbor = layout === 'port' && x >= 94 + Math.floor(2 * Math.sin(y / 8))
      const crossing = Math.abs(y - crossings.low) <= 1 || y === crossings.north
      const pier = harbor && x <= 100 && y >= 69 && y <= 70
      const pool = biome === 'river' && ((x - 75) / 2.5) ** 2 + ((y - 70) / 1.6) ** 2 < 1
      const oldRoad = crossing || (x === 55 && y >= crossings.north && y <= crossings.low)
      const lakeshoreRoad = (crossing && x >= 52 && x <= 101)
        || (x === 55 && y >= crossings.north && y <= crossings.low)
        || (y === 70 && x >= 55 && x <= 61)
        || (y === 74 && x >= 55 && x <= 68)
        || (x === 91 && y >= 73 && y <= crossings.low)
      const road = layout === 'courtyard' ? y === 81 || (x === 70 || x === 90) && y >= 61 && y <= 94
        : layout === 'foothills' ? y === 82 || x === 70 && y >= 64 && y <= 82
          : layout === 'port' ? y === 70 || y === 81 || x === 72 && y >= 70 && y <= 81
            : layout === 'lakeshore' ? lakeshoreRoad : oldRoad
      const slope = layout === 'foothills' && x >= 78 && x <= 82 && y >= 70 && y <= 85 && !road
      const shore = layout === 'lakeshore' && !channel && !lake && (x === bank - 1 || x === bank + 8) && !road
      const water = channel || lake || harbor
      tiles.push(water ? (channel && crossing || pier) ? 'bridge' : 'water'
        : pool ? 'marsh' : road ? 'road' : slope ? 'slope' : shore ? 'shore' : 'earth')
    }
  }
  sites.push({ x: 49, y: 79, id: 'stone', name: 'Stone outcrop', art: 'boulder', kind: 'cache', width: 2, height: 2, deposit: 'stone' })
  if (layout !== 'legacy') {
    sites.push({ x: 51, y: 86, id: 'salvage', name: 'Salvage pile', art: 'load-metal', kind: 'cache', width: 2, height: 2, deposit: 'salvage' })
  }
  if (layout === 'legacy') add('tree-' + tileIndex(69, 69), 'Woodland canopy', 69, 69, biome === 'dry' ? 'date-palm' : 'forest-canopy', 'tree')
  const woodland = plantGroves(tiles, sites, biome, layout)
  const herbCell = [{ x: 54, y: 83 }, { x: 55, y: 83 }, { x: 53, y: 82 }].find(point =>
    tiles[tileIndex(point.x, point.y)] === 'earth' && !sites.some(site => occupies(site, point)))
  if (herbCell && layout !== 'legacy') {
    sites.push({ ...herbCell, id: 'herbs', name: 'Field herb patch', art: 'shore-papyrus', kind: 'cache', width: 1, height: 1 })
  }
  const raidEntry = { x: layout === 'port' ? 91 : 98, y: layout === 'foothills' ? 82 : crossings.low }
  return { biome, layout, ...heightField(layout), decks: bridgeSurfaces(tiles), tiles, sites, woodland, raidEntry, crossings, floodable: biome === 'river' }
}

export function floodLowCrossing(terrain: Terrain) {
  if (!terrain.floodable) return terrain
  const tiles = terrain.tiles.map((tile, index): Ground =>
    tile === 'bridge' && Math.abs(Math.floor(index / mapSize) - terrain.crossings.low) <= 1 ? 'water' : tile)
  return { ...terrain, tiles, decks: bridgeSurfaces(tiles) }
}

export type Facing = 0 | 1 | 2 | 3
export const nextFacing = (facing: Facing): Facing => facing === 3 ? 0 : facing === 0 ? 1 : facing === 1 ? 2 : 3
export type Footprint = Position & { width: number; height: number; facing?: Facing; barrierAxis?: 'x' | 'y' | 'diagonal' | 'antidiagonal' }

export function entranceCells(box: Footprint) {
  if (box.facing === undefined) return []
  const sideways = box.facing % 2 === 1
  return Array.from({ length: sideways ? box.height : box.width }, (_, offset) => sideways
    ? { x: box.facing === 1 ? box.x + box.width : box.x - 1, y: box.y + offset }
    : { x: box.x + offset, y: box.facing === 0 ? box.y + box.height : box.y - 1 }).filter(inside)
}

export function occupies(box: Footprint, { x, y }: Position) {
  return x >= box.x && y >= box.y && x < box.x + box.width && y < box.y + box.height
}

const siteChunkSize = 8
const siteGrids = new WeakMap<Site[], { occupied: Uint8Array; chunks: Map<number, Site[]> }>()

function siteGrid(terrain: Terrain) {
  const existing = siteGrids.get(terrain.sites)
  if (existing) return existing
  const occupied = new Uint8Array(mapSize ** 2)
  const chunks = new Map<number, Site[]>()
  for (const site of terrain.sites) {
    for (let y = site.y; y < site.y + site.height; y++) {
      for (let x = site.x; x < site.x + site.width; x++) occupied[tileIndex(x, y)] = 1
    }
    const chunk = tileIndex(Math.floor(site.x / siteChunkSize), Math.floor(site.y / siteChunkSize))
    const list = chunks.get(chunk)
    if (list) list.push(site)
    else chunks.set(chunk, [site])
  }
  const grid = { occupied, chunks }
  siteGrids.set(terrain.sites, grid)
  return grid
}

export function siteOccupied(terrain: Terrain, x: number, y: number) {
  return siteGrid(terrain).occupied[tileIndex(x, y)] === 1
}

function queryChunks<T>(chunks: Map<number, T[]>, left: number, top: number, right: number, bottom: number) {
  const result: T[] = []
  for (let y = Math.max(0, Math.floor(top / siteChunkSize)); y <= Math.floor(bottom / siteChunkSize); y++) {
    for (let x = Math.max(0, Math.floor(left / siteChunkSize)); x <= Math.floor(right / siteChunkSize); x++) {
      const items = chunks.get(tileIndex(x, y))
      if (items) result.push(...items)
    }
  }
  return result
}

export function sitesNear(terrain: Terrain, left: number, top: number, right: number, bottom: number) {
  return queryChunks(siteGrid(terrain).chunks, left, top, right, bottom)
}

type Scenery = { id: string; anchor: Position; art: string; size: number }
const sceneryGrids = new WeakMap<Terrain['woodland'], Map<number, Scenery[]>>()

export function sceneryNear(terrain: Terrain, left: number, top: number, right: number, bottom: number) {
  let chunks = sceneryGrids.get(terrain.woodland)
  if (!chunks) {
    chunks = new Map()
    for (let y = 1; y < mapSize - 1; y++) {
      for (let x = 1; x < mapSize - 1; x++) {
        const index = tileIndex(x, y)
        const seed = (x * 101 + y * 313 + x * y * 47) % 97
        const reedBed = terrain.tiles[index] === 'shore' && Math.sin(y * .48 + x * .18) > -.12
        const understory = terrain.woodland.has(index) && seed < (terrain.biome === 'forest' ? 24 : 16)
        if (!reedBed && !understory) continue
        const chunk = tileIndex(Math.floor(x / siteChunkSize), Math.floor(y / siteChunkSize))
        const items = chunks.get(chunk) ?? []
        if (!items.length) chunks.set(chunk, items)
        items.push({ id: `scenery-${x}-${y}`, anchor: { x: x + .25 + seed % 4 / 9, y: y + .35 },
          size: 17 + seed % 19, art: reedBed ? (seed % 6 === 0 ? 'boulder' : 'shore-papyrus')
            : seed < 3 && terrain.biome === 'dry' ? 'sandstone' : 'dry-scrub' })
      }
    }
    sceneryGrids.set(terrain.woodland, chunks)
  }
  return queryChunks(chunks, left, top, right, bottom)
}

export function makeWalkMask(terrain: Terrain, structures: Footprint[]) {
  const walk = terrain.tiles.map(tile => tile !== 'water')
  for (const box of [...terrain.sites, ...structures]) {
    if ('kind' in box && (box.kind === 'survey' || box.kind === 'landmark')) continue
    for (let y = box.y; y < box.y + box.height; y++) {
      for (let x = box.x; x < box.x + box.width; x++) walk[tileIndex(x, y)] = false
    }
  }
  return walk
}

export function cartWalkMask(terrain: Terrain, walk: boolean[], reinforced = false) {
  return walk.map((passable, index) => {
    const tile = terrain.tiles[index]
    return passable && terrain.grades[index] <= 3.4 && tile !== 'slope' && (reinforced || tile !== 'marsh')
      && (tile !== 'bridge' || Math.floor(index / mapSize) === terrain.crossings.north || terrain.layout === 'port')
  })
}

export function accessCells(box: Footprint): Position[] {
  const cells: Position[] = []
  for (let x = box.x; x < box.x + box.width; x++) cells.push({ x, y: box.y - 1 }, { x, y: box.y + box.height })
  for (let y = box.y; y < box.y + box.height; y++) cells.push({ x: box.x - 1, y }, { x: box.x + box.width, y })
  return cells.filter(inside)
}

const traversalStorage = new Map<number, { parent: Int32Array; queue: Int32Array }>()

function walkTree(walk: boolean[], startIndex: number, terrain?: Terrain, stop?: (index: number) => boolean) {
  let storage = traversalStorage.get(walk.length)
  if (!storage) {
    storage = { parent: new Int32Array(walk.length), queue: new Int32Array(walk.length) }
    traversalStorage.set(walk.length, storage)
  }
  const { parent, queue } = storage
  parent.fill(-1)
  queue[0] = startIndex
  parent[startIndex] = startIndex
  let count = 1
  for (let cursor = 0; cursor < count; cursor++) {
    const index = queue[cursor]
    if (stop?.(index)) break
    const x = index % mapSize
    for (let direction = 0; direction < 4; direction++) {
      if (direction === 0 && x === mapSize - 1 || direction === 1 && x === 0) continue
      const next = index + (direction === 0 ? 1 : direction === 1 ? -1 : direction === 2 ? mapSize : -mapSize)
      if (next < 0 || next >= walk.length || !walk[next] || parent[next] !== -1) continue
      if (terrain && direction >= 2 && ((terrain.tiles[index] === 'bridge') !== (terrain.tiles[next] === 'bridge'))) continue
      parent[next] = index
      queue[count++] = next
    }
  }
  return parent
}

const cellCenter = (index: number) => ({ x: index % mapSize + .5, y: Math.floor(index / mapSize) + .5 })

export function canReachEvery(walk: boolean[], start: Position, destinations: Position[][], terrain?: Terrain) {
  if (!destinations.length) return true
  const byCell = new Map<number, number[]>()
  for (const [group, cells] of destinations.entries()) {
    for (const point of cells) {
      if (!inside(point)) continue
      const index = tileIndex(point.x, point.y)
      if (!walk[index]) continue
      const previous = byCell.get(index)
      if (previous) previous.push(group)
      else byCell.set(index, [group])
    }
  }
  const reached = new Set<number>()
  walkTree(walk, tileIndex(Math.floor(start.x), Math.floor(start.y)), terrain, index => {
    for (const group of byCell.get(index) ?? []) reached.add(group)
    return reached.size === destinations.length
  })
  return reached.size === destinations.length
}

export function findPath(walk: boolean[], start: Position, targets: Position[], terrain?: Terrain): Position[] | undefined {
  const from = { x: Math.floor(start.x), y: Math.floor(start.y) }
  if (!inside(from)) return
  const startIndex = tileIndex(from.x, from.y)
  const goals = new Set(targets.filter(inside).map(point => tileIndex(point.x, point.y)).filter(index => walk[index]))
  if (!goals.size) return
  let reached = -1
  const parent = walkTree(walk, startIndex, terrain, index => {
    if (!goals.has(index)) return false
    reached = index
    return true
  })
  if (reached < 0) return
  const path: Position[] = []
  for (let at = reached; at !== startIndex; at = parent[at]) path.push(cellCenter(at))
  return path.reverse()
}

export function canTravelStraight(walk: boolean[], start: Position, end: Position, terrain?: Terrain) {
  let x = Math.floor(start.x)
  let y = Math.floor(start.y)
  const targetX = Math.floor(end.x)
  const targetY = Math.floor(end.y)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  const stepX = sx ? Math.abs(1 / dx) : Infinity
  const stepY = sy ? Math.abs(1 / dy) : Infinity
  let tx = sx ? Math.abs((x + Number(sx > 0) - start.x) / dx) : Infinity
  let ty = sy ? Math.abs((y + Number(sy > 0) - start.y) / dy) : Infinity
  const passable = (a: number, b: number) => inside({ x: a, y: b }) && walk[tileIndex(a, b)]
  const crossesRail = (a: number, b: number) => terrain &&
    (terrain.tiles[tileIndex(a, b)] === 'bridge') !== (terrain.tiles[tileIndex(a, b + sy)] === 'bridge')
  while (x !== targetX || y !== targetY) {
    const crossX = x !== targetX && (y === targetY || tx <= ty + 1e-9)
    const crossY = y !== targetY && (x === targetX || ty <= tx + 1e-9)
    if (crossX && crossY && (!passable(x + sx, y) || !passable(x, y + sy) || crossesRail(x + sx, y))) return false
    if (crossY && crossesRail(x, y)) return false
    if (crossX) { x += sx; tx += stepX }
    if (crossY) { y += sy; ty += stepY }
    if (!passable(x, y)) return false
  }
  return passable(x, y)
}

export function movementPath(walk: boolean[], start: Position, targets: Position[], terrain?: Terrain) {
  if (targets.length === 1 && inside(targets[0])) {
    const end = { x: targets[0].x + .5, y: targets[0].y + .5 }
    if (canTravelStraight(walk, start, end, terrain)) return [end]
  }
  const route = findPath(walk, start, targets, terrain)
  return route?.length ? smoothPath(walk, start, route, terrain) : route
}

function smoothPath(walk: boolean[], start: Position, route: Position[], terrain?: Terrain) {
  const result: Position[] = []
  let anchor = start
  for (let index = 0; index < route.length;) {
    let next = route.length - 1
    while (next > index && !canTravelStraight(walk, anchor, route[next], terrain)) next--
    anchor = route[next]
    result.push(anchor)
    index = next + 1
  }
  return result
}


export function batchMovementPaths(walk: boolean[], requests: { start: Position; goal: Position }[], anchor: Position, terrain?: Terrain) {
  const paths: (Position[] | undefined)[] = new Array(requests.length)
  const unresolved: number[] = []
  const anchorIndex = tileIndex(anchor.x, anchor.y)
  const common = cellCenter(anchorIndex)
  const anchorOpen = inside(anchor) && walk[anchorIndex]
  const shared = new Set<number>()
  const starts = new Set<number>()
  for (const [index, { start, goal }] of requests.entries()) {
    const end = { x: goal.x + .5, y: goal.y + .5 }
    if (inside(goal) && canTravelStraight(walk, start, end, terrain)) {
      paths[index] = [end]
      continue
    }
    unresolved.push(index)
    if (anchorOpen && inside(start) && inside(goal) && canTravelStraight(walk, common, end, terrain)) {
      shared.add(index)
      starts.add(tileIndex(Math.floor(start.x), Math.floor(start.y)))
    }
  }
  const parent = shared.size > 1 ? walkTree(walk, anchorIndex, terrain, index => {
    starts.delete(index)
    return starts.size === 0
  }) : undefined
  const fallback: number[] = []
  for (const index of unresolved) {
    const { start, goal } = requests[index]
    const from = tileIndex(Math.floor(start.x), Math.floor(start.y))
    if (!parent || !shared.has(index) || parent[from] < 0) {
      fallback.push(index)
      continue
    }
    const route: Position[] = []
    for (let at = from; at !== anchorIndex;) {
      at = parent[at]
      route.push(cellCenter(at))
    }
    if (goal.x !== anchor.x || goal.y !== anchor.y) route.push({ x: goal.x + .5, y: goal.y + .5 })
    paths[index] = smoothPath(walk, start, route, terrain)
  }
  for (const index of fallback) {
    const { start, goal } = requests[index]
    paths[index] = movementPath(walk, start, [goal], terrain)
  }
  return paths
}
