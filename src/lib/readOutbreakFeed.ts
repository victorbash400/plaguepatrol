import { whoReportUrl, type Country, type Outbreak, type OutbreakFeed } from './outbreaks'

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

function report(value: unknown): value is Outbreak {
  return record(value) && typeof value.id === 'string' && value.id.trim().length > 0 &&
    typeof value.title === 'string' && value.title.trim().length > 0 &&
    date(value.publishedAt) && date(value.updatedAt) &&
    typeof value.url === 'string' && value.url === whoReportUrl(value.id) &&
    Array.isArray(value.countries) && value.countries.every(country)
}

export function readOutbreakFeed(value: unknown): OutbreakFeed {
  if (!record(value) || !date(value.fetchedAt) || typeof value.stale !== 'boolean' ||
      !Array.isArray(value.reports) || !value.reports.every(report) ||
      new Set(value.reports.map(item => item.id)).size !== value.reports.length) {
    throw new Error('Invalid WHO report feed')
  }
  return { fetchedAt: value.fetchedAt, stale: value.stale, reports: value.reports }
}
