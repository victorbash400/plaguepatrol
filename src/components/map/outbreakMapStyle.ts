import type { StyleSpecification } from 'maplibre-gl'

export const basemapUrl = 'https://tiles.openfreemap.org/styles/liberty'

export function outbreakMapStyle(style: StyleSpecification): StyleSpecification {
  return {
    ...style,
    projection: { type: 'globe' },
    sky: {
      'sky-color': '#e8eff4',
      'horizon-color': '#c2d9e6',
      'sky-horizon-blend': 0.65,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.75, 5, 0],
    },
    layers: style.layers.filter(layer => layer.type !== 'raster').map(layer => {
      const source = 'source-layer' in layer ? layer['source-layer'] : undefined
      if (layer.type === 'background') {
        return { ...layer, paint: { ...layer.paint, 'background-color': '#e9ede8' } }
      }
      if (layer.type === 'fill') {
        const color = source === 'water' ? '#9fbfcf' : source === 'park' || source === 'landcover' ? '#d8e3d5' : '#e9ede8'
        return { ...layer, paint: { ...layer.paint, 'fill-color': color } }
      }
      if (layer.type === 'fill-extrusion') {
        return { ...layer, paint: { ...layer.paint, 'fill-extrusion-color': '#cdd4d9', 'fill-extrusion-opacity': 1 } }
      }
      if (layer.type === 'line' && source === 'boundary') {
        return { ...layer, layout: { ...layer.layout, visibility: 'visible' }, paint: { ...layer.paint, 'line-color': '#83918f' } }
      }
      if (layer.type === 'line' && source === 'transportation') {
        const color = layer.id.endsWith('casing') ? '#b7c0c7' : '#ffffff'
        return { ...layer, paint: { ...layer.paint, 'line-color': color } }
      }
      if (layer.type === 'symbol') {
        const visibility = ['poi', 'transportation_name', 'water_name'].includes(source ?? '') ? 'none' : 'visible'
        const layout = { ...layer.layout, visibility } as const
        if (layer.layout?.['text-field']) {
          return {
            ...layer,
            layout: { ...layout, 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']] },
            paint: { ...layer.paint, 'text-color': '#394c54', 'text-halo-color': '#f5f7f2', 'text-halo-width': 1.2 },
          }
        }
        return { ...layer, layout }
      }
      return layer
    }),
  }
}
