import type { StyleSpecification } from 'maplibre-gl'

export const basemapUrl = 'https://tiles.openfreemap.org/styles/liberty'

export function outbreakMapStyle(style: StyleSpecification): StyleSpecification {
  return {
    ...style,
    projection: { type: 'globe' },
    layers: style.layers.filter(layer => layer.type !== 'raster').map(layer => {
      const source = 'source-layer' in layer ? layer['source-layer'] : undefined
      if (layer.type === 'background') {
        return { ...layer, paint: { ...layer.paint, 'background-color': '#e9ede8' } }
      }
      if (layer.type === 'fill') {
        const color = source === 'water' ? '#9fbfcf' :
          source === 'park' || source === 'landcover' ? '#d8e3d5' : '#e9ede8'
        return { ...layer, paint: { ...layer.paint, 'fill-color': color } }
      }
      if (layer.type === 'symbol' && layer.layout?.['text-field']) {
        return { ...layer, paint: { ...layer.paint, 'text-color': '#394c54', 'text-halo-color': '#f5f7f2', 'text-halo-width': 1.2 } }
      }
      return layer
    }),
  }
}
