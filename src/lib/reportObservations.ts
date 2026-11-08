import type { Outbreak } from './outbreaks'

interface ObservationGroup {
  revision: string
  asOf: string
  scope: string
  metrics: { label: string; value: number }[]
}

// Values are transcribed from the linked WHO report and apply to this source revision.
const reviewed = new Map<string, ObservationGroup>([
  ['2026-DON625', {
    revision: '2026-11-06T20:54:21Z',
    asOf: '2026-11-03',
    scope: 'Democratic Republic of the Congo',
    metrics: [
      { label: 'Cumulative confirmed cases', value: 10_668 },
      { label: 'Cumulative deaths', value: 5_198 },
    ],
  }],
  ['2026-DON609', {
    revision: '2026-06-25T16:23:05Z',
    asOf: '2026-06-18',
    scope: 'Kozhikode district, India',
    metrics: [
      { label: 'Contacts under monitoring', value: 104 },
      { label: 'Reported secondary cases', value: 0 },
    ],
  }],
])

export function reportObservations(report: Pick<Outbreak, 'id' | 'updatedAt'>) {
  const group = reviewed.get(report.id)
  if (group && Date.parse(group.revision) === Date.parse(report.updatedAt)) return group
}
