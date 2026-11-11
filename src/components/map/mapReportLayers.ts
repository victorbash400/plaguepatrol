import type { GeoJSONSource, Map } from 'maplibre-gl'
import type { Outbreak } from '../../lib/outbreaks'
import { emptyFeatures, outbreakFeatures } from './outbreakFeatures'
import { mapInk } from './outbreakMapStyle'

const areasLayer = 'outbreak-areas'
const pointsLayer = 'outbreak-points'
export const reportLayers = [pointsLayer, areasLayer]

export function installReportLayers(map: Map) {
  if (!map.getSource(areasLayer)) map.addSource(areasLayer, { type: 'geojson', data: emptyFeatures })
  if (!map.getSource(pointsLayer)) map.addSource(pointsLayer, { type: 'geojson', data: emptyFeatures })
  const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')
  if (!map.getLayer(areasLayer)) map.addLayer({
    id: areasLayer, type: 'fill', source: areasLayer,
    paint: {
      'fill-color': ['case', ['boolean', ['get', 'selected'], false], mapInk('#ffc46c', '#ae602e'), mapInk('#a33336', '#994832')],
      'fill-outline-color': mapInk('#f9a450', '#8a462a'), 'fill-opacity': .45,
    },
  }, labels?.id)
  if (!map.getLayer(pointsLayer)) map.addLayer({
    id: pointsLayer, type: 'circle', source: pointsLayer,
    paint: {
      'circle-radius': ['case', ['boolean', ['get', 'selected'], false], 8, 6],
      'circle-color': '#ab4126', 'circle-stroke-color': '#ffc66b', 'circle-stroke-width': 2,
    },
  }, labels?.id)
}

export function updateReportLayers(map: Map, reports: Outbreak[], selected?: Outbreak) {
  const areaSource = map.getSource<GeoJSONSource>(areasLayer)
  const pointSource = map.getSource<GeoJSONSource>(pointsLayer)
  if (!areaSource || !pointSource) return
  const { areas, points } = outbreakFeatures(reports, selected)
  areaSource.setData(areas)
  pointSource.setData(points)
}
