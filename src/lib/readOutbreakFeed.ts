import { matchesReportUrl, normalizeReportSource, type Country, type Outbreak, type OutbreakFeed, type ReportPoint } from './outbreaks'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function date(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function country(value: unknown): value is Country {
  return record(value) && typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.name === 'string' && value.name.trim().length > 0
}

function point(value: unknown): value is ReportPoint {
  return record(value) && typeof value.name === 'string' && value.name.trim().length > 0 &&
    typeof value.longitude === 'number' && Math.abs(value.longitude) <= 180 &&
    typeof value.latitude === 'number' && Math.abs(value.latitude) <= 90
}

function report(value: unknown): value is Outbreak {
  return record(value) && typeof value.id === 'string' && value.id.trim().length > 0 &&
    typeof value.title === 'string' && value.title.trim().length > 0 &&
    date(value.publishedAt) && date(value.updatedAt) &&
    matchesReportUrl(value.id, value.url) &&
    Array.isArray(value.countries) && value.countries.every(country) &&
    (value.point === undefined || point(value.point))
}

export function readOutbreakFeed(value: unknown): OutbreakFeed {
  if (!record(value) || !date(value.fetchedAt) || typeof value.stale !== 'boolean' ||
      !Array.isArray(value.reports) || !value.reports.every(report) ||
      new Set(value.reports.map(item => item.id)).size !== value.reports.length) {
    throw new Error('Invalid WHO report feed')
  }
  return { fetchedAt: value.fetchedAt, stale: value.stale, reports: value.reports.map(normalizeReportSource) }
}
