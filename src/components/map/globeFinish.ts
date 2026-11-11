import type { Map } from 'maplibre-gl'

export function updateGlobeFinish(map: Map, host: HTMLElement, globe: boolean) {
  const zoom = map.getZoom()
  const opacity = globe && Math.abs(map.getPitch()) < 1
    ? Math.max(0, Math.min(1, (4.7 - zoom) / .85)) : 0
  const alpha = String(Math.round(opacity * 100) / 100)
  if (host.style.getPropertyValue('--globe-finish-opacity') !== alpha) host.style.setProperty('--globe-finish-opacity', alpha)
  if (!opacity || !host.clientHeight) return

  // At zero pitch the visible globe is the projected tangent circle of the sphere.
  const radians = Math.PI / 180
  const latitude = Math.min(85.051129, Math.abs(map.getCenter().lat))
  const radius = 512 * 2 ** zoom / (2 * Math.PI * Math.cos(latitude * radians))
  const focal = host.clientHeight / (2 * Math.tan(map.getVerticalFieldOfView() * radians / 2))
  const diameter = Math.round(2 * radius * Math.sqrt(focal / (focal + 2 * radius))) + 'px'
  if (host.style.getPropertyValue('--globe-diameter') !== diameter) host.style.setProperty('--globe-diameter', diameter)
}
