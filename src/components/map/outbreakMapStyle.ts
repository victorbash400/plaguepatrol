import type { GeoJSONSourceSpecification, StyleSpecification } from 'maplibre-gl'
import { feature } from 'topojson-client'
import topology from 'world-atlas/land-110m.json'
import type { GeometryCollection, Topology } from 'topojson-specification'

export const basemapUrl = 'https://tiles.openfreemap.org/styles/liberty'

const land = feature(topology as unknown as Topology, topology.objects.land as unknown as GeometryCollection)
type Features = Extract<GeoJSONSourceSpecification['data'], { type: 'FeatureCollection' }>

const graticule: Features = {
  type: 'FeatureCollection',
  features: [
    ...Array.from({ length: 24 }, (_, index) => ({
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates: Array.from({ length: 57 }, (_, step) => [index * 15 - 180, step * 3 - 84]),
      },
    })),
    ...Array.from({ length: 11 }, (_, index) => ({
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates: Array.from({ length: 121 }, (_, step) => [step * 3 - 180, index * 15 - 75]),
      },
    })),
  ],
}

export function outbreakMapStyle(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map(layer => {
    const source = 'source-layer' in layer ? layer['source-layer'] : undefined
    if (layer.type === 'background') {
      return { ...layer, paint: { ...layer.paint, 'background-color': '#a96540' } }
    }
    if (layer.type === 'raster') {
      return {
        ...layer,
        paint: { ...layer.paint, 'raster-saturation': -1, 'raster-contrast': .72, 'raster-brightness-max': .88, 'raster-opacity': .94 },
      }
    }
    if (layer.type === 'fill') {
      const color = source === 'water' ? '#351823' : source === 'park' || source === 'landcover' ? '#ba783f' : '#c78a54'
      return { ...layer, paint: { ...layer.paint, 'fill-color': color } }
    }
    if (layer.type === 'fill-extrusion') {
      return { ...layer, paint: { ...layer.paint, 'fill-extrusion-color': '#a76547', 'fill-extrusion-opacity': 1 } }
    }
    if (layer.type === 'line' && source === 'boundary') {
      return { ...layer, layout: { ...layer.layout, visibility: 'visible' as const }, paint: { ...layer.paint, 'line-color': '#56301f' } }
    }
    if (layer.type === 'line' && (source === 'transportation' || source === 'waterway')) {
      const color = source === 'waterway' ? '#654151' : layer.id.endsWith('casing') ? '#986347' : '#edbd7f'
      return { ...layer, paint: { ...layer.paint, 'line-color': color } }
    }
    if (layer.type === 'symbol') {
      const visibility = ['poi', 'transportation_name', 'water_name'].includes(source ?? '') ? 'none' : 'visible'
      const layout = { ...layer.layout, visibility } as const
      if (layer.layout?.['text-field']) {
        const country = layer.id.startsWith('label_country')
        return {
          ...layer,
          ...(layer.id === 'label_country_3' ? { minzoom: 3.5 } : {}),
          layout: {
            ...layout,
            'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']] as const,
            ...(country ? { 'text-padding': 10, 'text-size': ['interpolate', ['linear'], ['zoom'], 0, 11, 3, 16, 8, 23] as const } : {}),
          },
          paint: { ...layer.paint, 'text-color': '#ffebc1', 'text-halo-color': '#42221c', 'text-halo-width': 1.3 },
        }
      }
      return { ...layer, layout }
    }
    return layer
  }) as StyleSpecification['layers']

  const relief = layers.findIndex(layer => layer.type === 'raster')
  layers.splice(relief < 0 ? 1 : relief + 1, 0, {
    id: 'patrol-land-tint', type: 'fill', source: 'patrol-land', maxzoom: 7,
    paint: { 'fill-color': '#e68a38', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 0, .62, 5, .66, 7, .35] },
  })
  const labels = layers.findIndex(layer => layer.type === 'symbol')
  layers.splice(labels < 0 ? layers.length : labels, 0, {
    id: 'patrol-graticule', type: 'line', source: 'patrol-graticule', maxzoom: 5,
    paint: { 'line-color': '#cd7848', 'line-width': .55, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 0, .26, 3, .32, 5, 0] },
  })

  return {
    ...style,
    projection: { type: 'globe' },
    sky: { 'sky-color': 'transparent', 'horizon-color': 'transparent', 'atmosphere-blend': 0 },
    sources: {
      ...style.sources,
      'patrol-land': { type: 'geojson', data: land },
      'patrol-graticule': { type: 'geojson', data: graticule },
    },
    layers,
  }
}
