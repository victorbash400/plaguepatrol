import { useEffect, useRef, useState } from 'react'
import { Map as MapLibre, setWorkerUrl, type CameraOptions, type GeoJSONSource } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { Outbreak } from '../../lib/outbreaks'
import { emptyFeatures, outbreakFeatures } from './outbreakFeatures'
import { basemapUrl, mapInk, outbreakMapStyle } from './outbreakMapStyle'
import { useGlobeRotation } from './useGlobeRotation'

setWorkerUrl(workerUrl)

const center: [number, number] = [27, 17]
const areasLayer = 'outbreak-areas'
const pointsLayer = 'outbreak-points'

function globeZoom(element: HTMLElement) {
  return Math.log2(Math.max(180, Math.min(element.clientWidth, element.clientHeight)) / 150)
}

function duration(milliseconds: number) {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : milliseconds
}

export function useOutbreakMap(reports: Outbreak[], selected: Outbreak | undefined, allowRotation: boolean, onCountry: (id: string) => void, onReport: (id: string) => void) {
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<MapLibre>()
  const retryCamera = useRef<CameraOptions>()
  const pick = useRef({ onCountry, onReport })
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [globe, setGlobe] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const rotation = useGlobeRotation(instance.current, ready && globe && allowRotation)
  useEffect(() => { pick.current = { onCountry, onReport } }, [onCountry, onReport])

  useEffect(() => {
    const element = host.current
    if (!element) return
    let map: MapLibre
    try {
      map = new MapLibre({
        container: element, maxZoom: 17,
        ...(retryCamera.current ?? { center, zoom: globeZoom(element) }),
        canvasContextAttributes: { antialias: true }, attributionControl: false,
      })
    } catch {
      setError(true)
      return
    }

    instance.current = map
    let loaded = false
    map.on('error', () => { if (!loaded) setError(true) })
    map.on('webglcontextlost', () => { setReady(false); setError(true) })
    map.once('load', () => {
      map.addSource(areasLayer, { type: 'geojson', data: emptyFeatures })
      map.addSource(pointsLayer, { type: 'geojson', data: emptyFeatures })
      const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')
      map.addLayer({
        id: areasLayer, type: 'fill', source: areasLayer,
        paint: {
          'fill-color': ['case', ['boolean', ['get', 'selected'], false], mapInk('#ffc46c', '#ae602e'), mapInk('#a33336', '#994832')],
          'fill-outline-color': mapInk('#f9a450', '#8a462a'), 'fill-opacity': .45,
        },
      }, labels?.id)
      map.addLayer({
        id: pointsLayer, type: 'circle', source: pointsLayer,
        paint: {
          'circle-radius': ['case', ['boolean', ['get', 'selected'], false], 8, 6],
          'circle-color': '#ab4126', 'circle-stroke-color': '#ffc66b', 'circle-stroke-width': 2,
        },
      })
      const layers = [pointsLayer, areasLayer]
      map.on('click', event => {
        const hit = map.queryRenderedFeatures(event.point, { layers })[0]
        if (hit?.layer.id === pointsLayer && typeof hit.properties.report === 'string') pick.current.onReport(hit.properties.report)
        else if (hit?.layer.id === areasLayer && typeof hit.properties.country === 'string') pick.current.onCountry(hit.properties.country)
      })
      map.on('mousemove', event => {
        map.getCanvas().style.cursor = map.queryRenderedFeatures(event.point, { layers }).length ? 'pointer' : ''
      })
      loaded = true
      setError(false)
      setReady(true)
    })
    map.setStyle(basemapUrl, { transformStyle: (_, style) => outbreakMapStyle(style) })

    let previous = Math.min(element.clientWidth, element.clientHeight)
    const observer = new ResizeObserver(() => {
      const size = Math.min(element.clientWidth, element.clientHeight)
      map.resize()
      if (size <= 0) return
      if (previous > 0 && size !== previous && map.getZoom() < 3) {
        map.setZoom(map.getZoom() + Math.log2(size / previous))
      }
      previous = size
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      instance.current = undefined
      map.remove()
    }
  }, [attempt])

  useEffect(() => {
    const map = instance.current
    if (!ready || !map) return
    const { areas, points } = outbreakFeatures(reports, selected)
    map.getSource<GeoJSONSource>(areasLayer)?.setData(areas)
    map.getSource<GeoJSONSource>(pointsLayer)?.setData(points)
  }, [ready, reports, selected])

  useEffect(() => {
    if (!ready) return
    instance.current?.setProjection({ type: globe ? 'globe' : 'mercator' })
    instance.current?.setGlobalStateProperty('patrol-flat', !globe)
  }, [ready, globe])

  function reset() {
    rotation.pause()
    if (host.current) {
      instance.current?.flyTo({ center, zoom: globeZoom(host.current), bearing: 0, pitch: 0, duration: duration(500) })
    }
  }

  function orient({ longitude = 0, latitude = 0, bearing = 0 }: { longitude?: number; latitude?: number; bearing?: number }) {
    rotation.pause()
    const map = instance.current
    if (!map) return
    const { lng, lat } = map.getCenter()
    map.easeTo({
      center: [lng + longitude, Math.max(-75, Math.min(75, lat + latitude))],
      bearing: map.getBearing() + bearing,
      duration: duration(350),
    })
  }

  return {
    host, ready, error, globe, reset, orient, rotation,
    projection: (next: boolean) => {
      if (next !== globe) rotation.pause()
      setGlobe(next)
    },
    zoom: (direction: number) => {
      rotation.pause()
      const map = instance.current
      if (map) map.easeTo({ zoom: map.getZoom() + direction, duration: duration(300) })
    },
    retry: () => {
      const map = instance.current
      if (map) {
        retryCamera.current = {
          center: map.getCenter(),
          zoom: map.getZoom(),
          bearing: map.getBearing(),
          pitch: map.getPitch(),
        }
      }
      setError(false)
      setReady(false)
      setAttempt(value => value + 1)
    },
  }
}
