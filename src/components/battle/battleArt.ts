import type { Battlefield, Biome, Position } from './battlefield'

export const fieldWidth = 960
export const fieldHeight = 720

type Prop = Position & { art: string; height: number; flip?: boolean }
type Patch = Position & { art: string; width: number; height: number }
type Scene = { props: Prop[]; patches: Patch[] }

const scenes: Record<Biome, Scene> = {
  river: {
    props: [
      { art: 'reeds', x: 786, y: 244, height: 74 },
      { art: 'barricade', x: 567, y: 322, height: 39 },
      { art: 'supplies', x: 252, y: 523, height: 48 },
      { art: 'grass', x: 549, y: 620, height: 28 },
      { art: 'lantern', x: 733, y: 516, height: 69 },
      { art: 'willow', x: 852, y: 652, height: 126 },
    ],
    patches: [
      { art: 'dirt', x: 505, y: 440, width: 475, height: 400 },
      { art: 'water', x: 754, y: 78, width: 530, height: 166 },
      { art: 'marsh', x: 847, y: 446, width: 205, height: 430 },
    ],
  },
  forest: {
    props: [
      { art: 'timber-house', x: 143, y: 312, height: 89 },
      { art: 'reeds', x: 597, y: 185, height: 44 },
      { art: 'barricade', x: 617, y: 307, height: 40 },
      { art: 'tent', x: 153, y: 582, height: 84 },
      { art: 'supplies', x: 263, y: 530, height: 43 },
      { art: 'fence', x: 735, y: 615, height: 45, flip: true },
      { art: 'boulder', x: 529, y: 624, height: 41 },
    ],
    patches: [
      { art: 'clay', x: 510, y: 418, width: 510, height: 430 },
      { art: 'grassland', x: 701, y: 654, width: 400, height: 180 },
    ],
  },
  town: {
    props: [
      { art: 'stone-house', x: 868, y: 273, height: 124 },
      { art: 'lantern', x: 779, y: 304, height: 64 },
      { art: 'barricade', x: 625, y: 350, height: 35, flip: true },
      { art: 'supplies', x: 267, y: 493, height: 44 },
      { art: 'fence', x: 301, y: 590, height: 51 },
      { art: 'boulder', x: 781, y: 590, height: 35 },
    ],
    patches: [{ art: 'cobbles', x: 509, y: 439, width: 595, height: 455 }],
  },
  dry: {
    props: [
      { art: 'mudbrick-house', x: 759, y: 258, height: 104 },
      { art: 'date-palm', x: 825, y: 297, height: 112 },
      { art: 'barricade', x: 520, y: 328, height: 36 },
      { art: 'dry-scrub', x: 728, y: 477, height: 30 },
      { art: 'supplies', x: 220, y: 522, height: 39 },
      { art: 'sandstone', x: 761, y: 617, height: 66 },
      { art: 'dry-scrub', x: 468, y: 644, height: 34, flip: true },
    ],
    patches: [
      { art: 'clay', x: 563, y: 431, width: 640, height: 495 },
      { art: 'dirt', x: 376, y: 567, width: 350, height: 210 },
    ],
  },
}

const urls = import.meta.glob<string>('./assets/*.webp', { eager: true, query: '?url', import: 'default' })
const pending = new Map<string, Promise<HTMLImageElement>>()

export function battleImage(name: string) {
  return urls[`./assets/${name}.webp`]
}

function load(name: string) {
  const existing = pending.get(name)
  if (existing) return existing
  const image = new Image()
  image.src = battleImage(name)
  const promise = image.decode().then(() => image).catch(error => {
    pending.delete(name)
    throw error
  })
  pending.set(name, promise)
  return promise
}

export function loadBattlefieldArt(field: Battlefield) {
  const { art, biome } = field.threat
  const scene = scenes[biome]
  const names = new Set([biome, art, 'scout', 'scout-fire', 'scout-run', 'medic', 'casualty', 'treatment',
    ...scene.props.map(prop => prop.art), ...scene.patches.map(patch => patch.art)])
  if (art === 'mosquito') names.add('mosquito-wing')
  return Promise.all([...names].map(async name => [name, await load(name)] as const)).then(entries => ({
    scene, images: Object.fromEntries(entries) as Record<string, HTMLImageElement>,
  }))
}

export function preloadBattlefield(field: Battlefield) {
  void loadBattlefieldArt(field).catch(() => { /* The battlefield exposes Retry if the second attempt fails. */ })
}

export type BattlefieldArt = Awaited<ReturnType<typeof loadBattlefieldArt>>
