import { feature } from 'topojson-client'
import topology from 'world-atlas/countries-110m.json'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { GeoJSONSourceSpecification } from 'maplibre-gl'
import type { Outbreak } from '../../lib/outbreaks'

export const mapCountries = feature(topology as unknown as Topology, topology.objects.countries as unknown as GeometryCollection)

export function unwrapRing(ring: number[][], near = ring[0]?.[0] ?? 0) {
  let previous = near
  return ring.map(([longitude, latitude]) => {
    const adjusted = longitude + 360 * Math.round((previous - longitude) / 360)
    previous = adjusted
    return [adjusted, latitude]
  })
}

for (const country of mapCountries.features) {
  if (String(country.id) === '010') continue
  if (country.geometry.type === 'Polygon') country.geometry.coordinates = country.geometry.coordinates.map(unwrapRing)
  if (country.geometry.type === 'MultiPolygon') {
    country.geometry.coordinates = country.geometry.coordinates.map(polygon => polygon.map(unwrapRing))
  }
}

type Collection = Extract<GeoJSONSourceSpecification['data'], { type: 'FeatureCollection' }>
export const emptyFeatures: Collection = { type: 'FeatureCollection', features: [] }

export function outbreakFeatures(reports: Outbreak[], selected?: Outbreak) {
  const areaIds = new Set(reports.flatMap(report => report.point ? [] : report.countries.map(country => country.id)))
  const activeAreas = new Set(selected?.point ? [] : selected?.countries.map(country => country.id))
  const areas: Collection = {
    type: 'FeatureCollection',
    features: mapCountries.features.flatMap(shape => {
      const country = String(shape.id)
      return areaIds.has(country) ? [{ ...shape, properties: { country, selected: activeAreas.has(country) } }] : []
    }),
  }
  const points: Collection = {
    type: 'FeatureCollection',
    features: reports.flatMap(report => report.point ? [{
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [report.point.longitude, report.point.latitude] },
      properties: { report: report.id, selected: report.id === selected?.id },
    }] : []),
  }
  return { areas, points }
}
