import type { KeyboardEvent, MouseEvent } from 'react'
import type { Outbreak } from '../../lib/outbreaks'
import type { MotionPoint } from '../ui/genieGeometry'
import { mapCountries } from './outbreakFeatures'
import styles from './BasicOutbreakMap.module.css'

const width = 720
const height = 340
const project = ([longitude, latitude]: number[]) => [360 + longitude * 2, 170 - latitude * 2]

function ringPath(ring: number[][]) {
  return 'M' + ring.map(point => project(point).join(',')).join('L') + 'Z'
}

const countries = mapCountries.features.flatMap(({ id, geometry, properties }) => {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
  if (!polygons.length) return []
  return [{ id: String(id), name: String(properties && 'name' in properties ? properties.name : id), path: polygons.map(polygon => polygon.map(ringPath).join('')).join('') }]
})

function activate(event: MouseEvent<SVGElement> | KeyboardEvent<SVGElement>, action: (point: MotionPoint) => void) {
  if ('key' in event && event.key !== 'Enter' && event.key !== ' ') return
  if ('clientX' in event && event.detail) {
    action({ x: event.clientX, y: event.clientY })
  } else {
    const box = event.currentTarget.getBoundingClientRect()
    action({ x: box.x + box.width / 2, y: box.y + box.height / 2 })
  }
  event.preventDefault()
}

export function BasicOutbreakMap({ reports, selected, onCountry, onReport }: {
  reports: Outbreak[]
  selected?: Outbreak
  onCountry: (id: string, point: MotionPoint) => void
  onReport: (id: string, point: MotionPoint) => void
}) {
  const active = new Set(reports.flatMap(report => report.point ? [] : report.countries.map(country => country.id)))
  const selectedCountries = new Set(selected?.countries.map(country => country.id))

  return (
    <svg className={styles.map} viewBox={`0 0 ${width} ${height}`} aria-label="Basic outbreak map">
      <g className={styles.land}>
        {countries.map(country => active.has(country.id)
          ? <path key={country.id + country.name} d={country.path} role="button" tabIndex={0} aria-label={country.name}
              aria-pressed={selectedCountries.has(country.id)}
              onClick={event => activate(event, point => onCountry(country.id, point))}
              onKeyDown={event => activate(event, point => onCountry(country.id, point))} />
          : <path key={country.id + country.name} d={country.path} />)}
      </g>
      {reports.flatMap(report => {
        if (!report.point) return []
        const [cx, cy] = project([report.point.longitude, report.point.latitude])
        return <circle key={report.id} className={styles.marker} cx={cx} cy={cy} r={6} role="button" tabIndex={0}
          aria-label={report.title} aria-pressed={report.id === selected?.id}
          onClick={event => activate(event, point => onReport(report.id, point))}
          onKeyDown={event => activate(event, point => onReport(report.id, point))} />
      })}
    </svg>
  )
}
