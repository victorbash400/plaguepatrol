import { useEffect, useRef, useState } from 'react'
import { Map as MapLibre, NavigationControl, setWorkerUrl, type GeoJSONSource, type MapGeoJSONFeature } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { feature } from 'topojson-client'
import topology from 'world-atlas/countries-110m.json'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Outbreak } from '../../lib/outbreaks'
import 'maplibre-gl/dist/maplibre-gl.css'
import { basemapUrl, outbreakMapStyle } from './outbreakMapStyle'
import styles from './OutbreakMap.module.css'

setWorkerUrl(workerUrl)

const countries = feature(topology as unknown as Topology, topology.objects.countries as unknown as GeometryCollection)
const center: [number, number] = [28, 18]

function unwrapRing(ring: number[][]) {
  let previous = ring[0]?.[0] ?? 0
  return ring.map(([longitude, latitude]) => {
    const adjusted = longitude + 360 * Math.round((previous - longitude) / 360)
    previous = adjusted
    return [adjusted, latitude]
  })
}

for (const country of countries.features) {
  if (String(country.id) === '010') continue
  if (country.geometry.type === 'Polygon') country.geometry.coordinates = country.geometry.coordinates.map(unwrapRing)
  if (country.geometry.type === 'MultiPolygon') {
    country.geometry.coordinates = country.geometry.coordinates.map(polygon => polygon.map(unwrapRing))
  }
}

export function OutbreakMap({ reports, selected, onCountry }: {
  reports: Outbreak[]
  selected?: Outbreak
  onCountry: (country: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<MapLibre | undefined>(undefined)
  const select = useRef(onCountry)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => { select.current = onCountry }, [onCountry])

  useEffect(() => {
    if (!host.current) return
    let map: MapLibre
    try {
      map = new MapLibre({
        container: host.current,
        center,
        zoom: Math.log2(Math.max(180, Math.min(host.current.clientWidth, host.current.clientHeight)) / 150),
        minZoom: 0.6,
        maxZoom: 17,
        canvasContextAttributes: { antialias: true },
        attributionControl: false,
      })
    } catch {
      setError(true)
      return
    }
    instance.current = map
    map.setStyle(basemapUrl, { transformStyle: (_, style) => outbreakMapStyle(style) })
    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')
    map.once('load', () => {
      map.addSource('outbreaks', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')
      map.addLayer({
        id: 'outbreaks',
        type: 'fill',
        source: 'outbreaks',
        paint: { 'fill-color': ['case', ['boolean', ['get', 'selected'], false], '#385d70', '#6e96a3'], 'fill-opacity': 0.42 },
      }, labels?.id)
      map.on('click', 'outbreaks', event => {
        const country = (event.features?.[0] as MapGeoJSONFeature | undefined)?.properties?.country
        if (typeof country === 'string') select.current(country)
      })
      map.on('mouseenter', 'outbreaks', () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', 'outbreaks', () => { map.getCanvas().style.cursor = '' })
      setReady(true)
    })
    map.on('error', () => setError(true))
    const observer = new ResizeObserver(() => map.resize())
    observer.observe(host.current)
    return () => {
      observer.disconnect()
      instance.current = undefined
      map.remove()
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    const ids = new Set(reports.flatMap(report => report.countries.map(country => country.id)))
    const active = new Set(selected?.countries.map(country => country.id))
    const source = instance.current?.getSource<GeoJSONSource>('outbreaks')
    source?.setData({
      type: 'FeatureCollection',
      features: countries.features.flatMap(shape => {
        const country = String(shape.id)
        return ids.has(country) ? [{ ...shape, properties: { country, selected: active.has(country) } }] : []
      }),
    })
  }, [ready, reports, selected])

  return (
    <div className={styles.surface}>
      <div ref={host} className={styles.canvas} aria-label="World map of reviewed outbreak areas" />
      {error && <p className={styles.error} role="alert">Map unavailable</p>}
      <span className={styles.credit}><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></span>
    </div>
  )
}
