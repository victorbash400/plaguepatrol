import type { Battlefield, Biome } from '../battle/battlefield'

export const layouts = {
  legacy: { name: 'Original field layout', biome: 'town' },
  lakeshore: { name: 'Lake Victoria shore exercise', biome: 'river',
    source: 'https://www.kisumu.go.ke/wp-content/uploads/2022/02/4TH-ANNUAL-STATE-OF-THE-COUNTY-REPORT-low-ress_211203_202127_220131_134830.pdf' },
  forest: { name: 'Forest-edge settlement', biome: 'forest' },
  foothills: { name: 'Dry foothills outpost', biome: 'dry' },
  courtyard: { name: 'Town courtyard district', biome: 'town' },
  port: { name: 'Harbor and market district', biome: 'town' },
} as const satisfies Record<string, { name: string; biome: Biome; source?: string }>

export type Layout = keyof typeof layouts

export function layoutForField(field: Battlefield): Layout {
  if (field.trainingMap === 'lakeshore') return 'lakeshore'
  if (field.trainingMap === 'courtyard') return 'courtyard'
  if (field.precision === 'point' && field.location.toLowerCase() === 'kisumu' && field.coordinates) {
    const [longitude, latitude] = field.coordinates
    if (Math.abs(longitude - 34.75) < .15 && Math.abs(latitude + .1) < .15) return 'lakeshore'
  }
  if (field.countryId === '180' || field.countryId === '800') return 'forest'
  if (field.countryId === '682') return 'foothills'
  if (field.countryId === '840' && field.sourceId === 'cdc-salmonella-oysters-2026-10') return 'port'
  return 'courtyard'
}

export function scopeLabel(field: Battlefield) {
  if (field.trainingMap) return 'Training exercise'
  if (field.precision === 'point') return 'Reported point · illustrative terrain'
  if (field.precision === 'country') return 'Country-level report · representative terrain'
  if (field.precision === 'regional') return 'Regional report · representative terrain'
  if (field.precision === 'global') return 'Global report · representative terrain'
  return 'Illustrative training terrain'
}

export const trainingFields: Battlefield[] = [
  { id: 'training:malaria-lake', title: 'Malaria training', location: 'Kisumu area, Kenya', coordinates: [34.75, -.1], zoom: 8,
    diseaseId: 'malaria', trainingMap: 'lakeshore', threat: { art: 'mosquito', name: 'Mosquito swarm', biome: 'river', health: 2, speed: 38, damage: 1, swarm: 8 } },
  { id: 'training:cholera-town', title: 'Cholera training', location: 'Illustrative river town', zoom: 5.7,
    diseaseId: 'cholera', trainingMap: 'courtyard', threat: { art: 'bacterium', name: 'Bacterial wraith', biome: 'town', health: 3, speed: 25, damage: 1, swarm: 6 } },
  { id: 'training:plague-town', title: 'Plague training', location: 'Illustrative market town', zoom: 5.7,
    diseaseId: 'plague', trainingMap: 'courtyard', threat: { art: 'flea', name: 'Flea wraith', biome: 'town', health: 3, speed: 30, damage: 1, swarm: 6 } },
  { id: 'training:heal-and-protect', title: 'Heal & Protect', location: 'West district aid exercise', zoom: 5.7,
    trainingMap: 'courtyard', exercise: 'heal-and-protect',
    threat: { art: 'bacterium', name: 'Bacterial wraith', biome: 'town', health: 3, speed: 25, damage: 1, swarm: 6 } },
]
