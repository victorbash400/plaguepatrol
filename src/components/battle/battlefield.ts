import { diseaseForReport } from '../../lib/diseases'
import type { Outbreak } from '../../lib/outbreaks'
import { reportScope } from '../../lib/outbreaks'
import { mapCountries } from '../map/outbreakFeatures'

export type Biome = 'river' | 'forest' | 'town' | 'dry'
export type EnemyArt = 'flea' | 'mosquito' | 'filament' | 'virus-violet' | 'virus-orange' | 'bacterium' | 'tsetse' | 'midge' | 'mouse' | 'pox' | 'influenza' | 'diphtheria' | 'spore'
export type Sector = 'crossing' | 'center' | 'camp'
export type Position = { x: number; y: number }
type Threat = { art: EnemyArt; name: string; biome: Biome; health: number; speed: number; damage: number; swarm: number }

const virus: Threat = { art: 'virus-violet', name: 'Viral forms', biome: 'town', health: 3, speed: 27, damage: 1, swarm: 6 }
const mosquito: Threat = { art: 'mosquito', name: 'Mosquito swarm', biome: 'river', health: 2, speed: 38, damage: 1, swarm: 8 }
const filament: Threat = { art: 'filament', name: 'Filament forms', biome: 'forest', health: 5, speed: 23, damage: 2, swarm: 5 }
const threats: Record<string, Threat> = {
  'yellow-fever': mosquito,
  dengue: { ...mosquito, swarm: 10, speed: 42 },
  chikungunya: { ...mosquito, swarm: 9, speed: 45 },
  bundibugyo: filament,
  ebola: filament,
  marburg: { ...filament, health: 6 },
  shamonda: { ...mosquito, art: 'midge', name: 'Midge swarm', biome: 'forest' },
  'sleeping-sickness': { ...mosquito, art: 'tsetse', name: 'Tsetse swarm', biome: 'forest', health: 3, speed: 33, swarm: 7 },
  hantavirus: { ...virus, art: 'mouse', name: 'Rodent pack', biome: 'forest', speed: 34 },
  nipah: { ...virus, biome: 'forest', art: 'virus-orange', health: 4 },
  mers: { ...virus, art: 'virus-orange', biome: 'dry', health: 4 },
  measles: { ...virus, swarm: 9, speed: 32 },
  mpox: { ...virus, art: 'pox', name: 'Pox forms', health: 4 },
  'avian-influenza': { ...virus, art: 'influenza', name: 'Influenza forms', biome: 'river' },
  'seasonal-influenza': { ...virus, art: 'influenza', name: 'Influenza forms' },
  salmonella: { ...virus, art: 'bacterium', name: 'Bacterial forms', biome: 'river', speed: 35 },
  diphtheria: { ...virus, art: 'diphtheria', name: 'Bacterial forms', health: 4 },
}
const unidentified: Threat = { ...virus, art: 'spore', name: 'Unidentified forms' }
const regionalReports: Record<string, { name: string; coordinates?: [number, number] }> = {
  '2026-DON624': { name: 'WHO African Region', coordinates: [21, 2] },
  '2026-DON610': { name: 'Global' },
  '2026-DON595': { name: 'Global' },
  '2025-DON587': { name: 'Global' },
  '2025-DON591': { name: 'Global' },
  'paho-dengue-2026-02': { name: 'Americas', coordinates: [-84, 12] },
  'paho-chikungunya-2026-02': { name: 'Americas', coordinates: [-84, 12] },
}

export const sectors: Record<Biome, Record<Sector, { name: string; position: Position }>> = {
  river: {
    crossing: { name: 'River crossing', position: { x: 453, y: 240 } },
    center: { name: 'Riverbank', position: { x: 670, y: 421 } },
    camp: { name: 'Aid tent', position: { x: 250, y: 548 } },
  },
  forest: {
    crossing: { name: 'Forest trail', position: { x: 548, y: 253 } },
    center: { name: 'Clearing', position: { x: 651, y: 414 } },
    camp: { name: 'Field clinic', position: { x: 250, y: 535 } },
  },
  town: {
    crossing: { name: 'North road', position: { x: 670, y: 270 } },
    center: { name: 'Town square', position: { x: 619, y: 422 } },
    camp: { name: 'Aid station', position: { x: 276, y: 483 } },
  },
  dry: {
    crossing: { name: 'Canyon road', position: { x: 620, y: 265 } },
    center: { name: 'Outpost yard', position: { x: 650, y: 423 } },
    camp: { name: 'Aid tent', position: { x: 245, y: 548 } },
  },
}

export type Battlefield = {
  id: string
  title: string
  location: string
  coordinates?: [number, number]
  diseaseId?: string
  precision?: 'point' | 'country' | 'regional' | 'global' | 'unknown'
  countryId?: string
  sourceId?: string
  sourceUrl?: string
  publishedAt?: string
  trainingMap?: 'lakeshore' | 'courtyard'
  exercise?: 'heal-and-protect'
  zoom: number
  threat: Threat
}

function countryPoint(id: string): [number, number] | undefined {
  const geometry = mapCountries.features.find(feature => String(feature.id) === id)?.geometry
  if (geometry?.type !== 'Polygon' && geometry?.type !== 'MultiPolygon') return
  const rings = geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map(polygon => polygon[0])
  let best: { length: number; point: [number, number] } | undefined
  for (const ring of rings) {
    const latitudes = ring.map(point => point[1])
    const south = Math.min(...latitudes)
    const north = Math.max(...latitudes)
    for (const fraction of [.35, .5, .65]) {
      const latitude = south + (north - south) * fraction
      const crosses = []
      for (let index = 1; index < ring.length; index++) {
        const [a, b] = [ring[index - 1], ring[index]]
        if ((a[1] > latitude) !== (b[1] > latitude)) crosses.push(a[0] + (b[0] - a[0]) * (latitude - a[1]) / (b[1] - a[1]))
      }
      crosses.sort((a, b) => a - b)
      for (let index = 1; index < crosses.length; index += 2) {
        const width = crosses[index] - crosses[index - 1]
        const length = width * (north - south)
        if (!best || length > best.length) {
          const longitude = crosses[index - 1] + width / 2
          best = { length, point: [((longitude + 540) % 360) - 180, latitude] }
        }
      }
    }
  }
  return best?.point
}

export function battlefieldForReport(report: Outbreak, selectedCountry?: string): Battlefield {
  const disease = diseaseForReport(report.id)
  const country = report.countries.find(place => place.name === selectedCountry) ?? report.countries[0]
  const region = regionalReports[report.id]
  const scope = reportScope(report.id)
  const coordinates: [number, number] | undefined = report.point ? [report.point.longitude, report.point.latitude]
    : country ? countryPoint(country.id) : region?.coordinates
  return {
    id: report.id + ':' + (report.point?.name ?? country?.id ?? region?.name ?? scope ?? ''),
    title: disease?.name ?? report.title,
    location: report.point?.name ?? country?.name ?? region?.name ?? scope ?? 'Unmapped location',
    coordinates,
    diseaseId: disease?.id,
    precision: report.point ? 'point' : country ? 'country' : (region?.name ?? scope) === 'Global' ? 'global' : region || scope ? 'regional' : 'unknown',
    countryId: country?.id,
    sourceId: report.id,
    sourceUrl: report.url,
    publishedAt: report.publishedAt,
    zoom: report.point ? 8 : country ? 5.7 : 3.5,
    threat: (disease && threats[disease.id]) || unidentified,
  }
}
