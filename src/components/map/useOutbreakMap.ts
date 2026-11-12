import type { MotionPoint } from '../ui/genieGeometry'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Map as MapLibre, setWorkerUrl, type CameraOptions, type StyleSpecification } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { Outbreak } from '../../lib/outbreaks'
import { installReportLayers, reportLayers, updateReportLayers } from './mapReportLayers'
import { basemapUrl, outbreakMapStyle } from './outbreakMapStyle'
import { updateGlobeFinish } from './globeFinish'
import { useGlobeScan } from './useGlobeScan'
import { useGlobeRotation } from './useGlobeRotation'

setWorkerUrl(workerUrl)

const center: [number, number] = [27, 17]

function globeZoom(element: HTMLElement) {
  return Math.log2(Math.max(180, Math.min(element.clientWidth, element.clientHeight)) / 150)
}

function duration(milliseconds: number) {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : milliseconds
}

export function useOutbreakMap(reports: Outbreak[], selected: Outbreak | undefined, allowRotation: boolean, onCountry: (id: string, point: MotionPoint) => void, onReport: (id: string, point: MotionPoint) => void, scanning: boolean, animationPaused: boolean, coveredByBattle = false) {
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<MapLibre>()
  const dimensions = useRef({ width: 0, height: 0 })
  const resize = useCallback(() => {
    const element = host.current
    const map = instance.current
    if (!element || !map) return 1
    const { clientWidth: width, clientHeight: height } = element
    const previous = dimensions.current
    if (!width || !height || (width === previous.width && height === previous.height)) return 1

    dimensions.current = { width, height }
    const zoom = map.getZoom()
    const before = Math.min(previous.width, previous.height)
    const after = Math.min(width, height)
    map.resize()
    if (before > 0 && before !== after && zoom < 3) map.setZoom(zoom + Math.log2(after / before))
    map.redraw()
    return 2 ** (map.getZoom() - zoom)
  }, [])
  const retryCamera = useRef<CameraOptions>()
  const returnCamera = useRef<CameraOptions>()
  const pick = useRef({ onCountry, onReport })
  const [ready, setReady] = useState(false)
  const [graphicsError, setGraphicsError] = useState(false)
  const [basicMap, setBasicMap] = useState(false)
  const retryDetail = useRef<() => void>()
  const applyPendingDetail = useRef<() => void>()
  const [globe, setGlobe] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const latest = useRef({ reports, selected, globe, coveredByBattle })
  latest.current = { reports, selected, globe, coveredByBattle }
  const rotation = useGlobeRotation(instance.current, ready && globe && allowRotation)
  useEffect(() => { pick.current = { onCountry, onReport } }, [onCountry, onReport])

  useEffect(() => {
    const element = host.current
    if (!element) return
    let map: MapLibre
    try {
      map = new MapLibre({
        container: element, maxZoom: 17, trackResize: false,
        ...(retryCamera.current ?? { center, zoom: globeZoom(element) }),
        canvasContextAttributes: { antialias: true }, pixelRatio: Math.min(window.devicePixelRatio, 2),
        attributionControl: false,
      })
    } catch {
      setGraphicsError(true)
      return
    }

    instance.current = map
    dimensions.current = { width: element.clientWidth, height: element.clientHeight }
    let styleReady = false
    let painted = false
    let contextLost = false
    let requestedDetail = false
    let detail: StyleSpecification | undefined
    let request: AbortController | undefined

    function showDetail() {
      if (!detail || !painted || !styleReady || contextLost || latest.current.coveredByBattle) return
      const retry = requestedDetail
      const live = map.getStyle()
      const layers = [...detail.layers]
      const label = layers.findIndex(layer => layer.type === 'symbol')
      layers.splice(label < 0 ? layers.length : label, 0, ...live.layers.filter(layer => reportLayers.includes(layer.id)))
      const sources = { ...detail.sources }
      for (const id of reportLayers) sources[id] = live.sources[id]
      requestedDetail = true
      styleReady = false
      map.setStyle({ ...detail, projection: live.projection, sources, layers }, { diff: !retry })
    }

    function loadDetail() {
      request?.abort()
      const controller = new AbortController()
      request = controller
      setBasicMap(false)
      void (async () => {
        try {
          const response = await fetch(basemapUrl, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]) })
          if (!response.ok) throw new Error('Basemap request failed')
          const style: StyleSpecification = await response.json()
          if (style?.version !== 8 || !Array.isArray(style.layers) || !style.sources) throw new Error('Invalid basemap style')
          if (controller.signal.aborted) return
          detail = outbreakMapStyle(style)
          showDetail()
        } catch {
          if (!controller.signal.aborted) setBasicMap(true)
        }
      })()
    }

    retryDetail.current = loadDetail
    applyPendingDetail.current = () => { if (!requestedDetail) showDetail() }
    map.on('error', event => {
      if (contextLost) return
      if (requestedDetail && !styleReady) {
        requestedDetail = false
        detail = undefined
        setBasicMap(true)
        map.setStyle(outbreakMapStyle(), { diff: false })
      } else if (!styleReady || !painted) {
        setGraphicsError(true)
      } else if (requestedDetail && 'sourceId' in event && typeof event.sourceId === 'string' && !event.sourceId.startsWith('patrol-') && !reportLayers.includes(event.sourceId)) {
        setBasicMap(true)
      }
    })
    map.on('webglcontextlost', () => {
      contextLost = true
      styleReady = false
      setReady(false)
      setGraphicsError(true)
    })
    map.on('webglcontextrestored', () => {
      contextLost = false
    })
    function finishGlobe() {
      if (styleReady && painted && element) updateGlobeFinish(map, element, latest.current.globe)
    }
    map.on('move', finishGlobe)
    map.on('resize', finishGlobe)
    map.on('style.load', () => {
      contextLost = false
      styleReady = true
      installReportLayers(map)
      const state = latest.current
      updateReportLayers(map, state.reports, state.selected)
      map.setProjection({ type: state.globe ? 'globe' : 'mercator' })
      map.setGlobalStateProperty('patrol-flat', !state.globe)
      finishGlobe()
      if (painted) {
        setGraphicsError(false)
        setReady(true)
        if (!requestedDetail) showDetail()
      }
    })
    const initialPaintDeadline = window.setTimeout(() => {
      if (!painted) setGraphicsError(true)
    }, 4000)
    map.once('load', () => {
      window.clearTimeout(initialPaintDeadline)
      painted = true
      finishGlobe()
      setGraphicsError(false)
      setReady(true)
      showDetail()
    })
    map.on('click', event => {
      if (!styleReady) return
      const point = { x: event.originalEvent.clientX, y: event.originalEvent.clientY }
      const hit = map.queryRenderedFeatures(event.point, { layers: reportLayers })[0]
      if (hit?.layer.id === reportLayers[0] && typeof hit.properties.report === 'string') pick.current.onReport(hit.properties.report, point)
      else if (hit?.layer.id === reportLayers[1] && typeof hit.properties.country === 'string') pick.current.onCountry(hit.properties.country, point)
    })
    map.on('mousemove', event => {
      if (!styleReady) return
      map.getCanvas().style.cursor = map.queryRenderedFeatures(event.point, { layers: reportLayers }).length ? 'pointer' : ''
    })
    map.setStyle(outbreakMapStyle())
    loadDetail()

    const observer = new ResizeObserver(resize)
    observer.observe(element)
    return () => {
      window.clearTimeout(initialPaintDeadline)
      observer.disconnect()
      request?.abort()
      retryDetail.current = undefined
      applyPendingDetail.current = undefined
      instance.current = undefined
      map.remove()
    }
  }, [attempt, resize])

  useEffect(() => {
    if (!coveredByBattle) applyPendingDetail.current?.()
  }, [coveredByBattle])

  useEffect(() => {
    const map = instance.current
    if (!ready || !map) return
    updateReportLayers(map, reports, selected)
  }, [ready, reports, selected])

  useEffect(() => {
    const map = instance.current
    if (!ready || !map?.getSource(reportLayers[1])) return
    map.setProjection({ type: globe ? 'globe' : 'mercator' })
    map.setGlobalStateProperty('patrol-flat', !globe)
    if (host.current) updateGlobeFinish(map, host.current, globe)
  }, [ready, globe])

  useGlobeScan(instance, ready && globe && !graphicsError && scanning, animationPaused)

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

  const pauseRotation = rotation.pause
  const approach = useCallback((coordinates: [number, number] | undefined, zoom: number, animated: boolean, arrived: () => void) => {
    const map = instance.current
    if (!map || !ready || !coordinates) {
      arrived()
      return
    }
    pauseRotation()
    returnCamera.current ??= { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }
    resize()
    const travel = animated ? duration(950) : 0
    if (!travel) {
      map.jumpTo({ center: coordinates, zoom, bearing: 0, pitch: 0 })
      arrived()
      return
    }
    const finish = () => {
      window.clearTimeout(deadline)
      map.off('moveend', finish)
      arrived()
    }
    const deadline = window.setTimeout(finish, travel + 250)
    map.on('moveend', finish)
    map.flyTo({ center: coordinates, zoom, bearing: 0, pitch: 0, duration: travel })
    return () => {
      window.clearTimeout(deadline)
      map.off('moveend', finish)
    }
  }, [pauseRotation, ready, resize])

  const returnFromBattle = useCallback((animated: boolean) => {
    const camera = returnCamera.current
    returnCamera.current = undefined
    if (!camera) return
    const map = instance.current
    resize()
    map?.easeTo({ ...camera, duration: animated ? duration(600) : 0 })
  }, [resize])

  return {
    host, ready, graphicsError, basicMap, retryDetail: () => retryDetail.current?.(), globe, resize, reset, orient, rotation, approach, returnFromBattle,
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
      setGraphicsError(false)
      setReady(false)
      setAttempt(value => value + 1)
    },
  }
}
