import { whoReportUrl, type Country, type Outbreak } from '../src/lib/outbreaks'

const who = 'https://www.who.int'
const country = (id: string, name: string): Country => ({ id, name })
const congo = country('180', 'Democratic Republic of the Congo')
const uganda = country('800', 'Uganda')
const kenya = country('404', 'Kenya')
const nigeria = country('566', 'Nigeria')

// Reviewed country scope from the original WHO reports. Unreviewed geography stays in the list.
const geography: Record<string, Country[]> = {
  '2026-DON625': [congo, kenya, nigeria],
  '2026-DON623': [country('250', 'France')],
  '2026-DON622': [congo, kenya, nigeria],
  '2026-DON620': [country('643', 'Russian Federation')],
  '2026-DON618': [country('682', 'Saudi Arabia')],
  '2026-DON621': [congo],
  '2026-DON619': [congo, kenya],
  '2026-DON617': [congo],
  '2026-DON616': [congo],
  '2026-DON615': [congo],
  '2026-DON614': [congo],
  '2026-DON613': [congo, uganda],
  '2026-DON612': [congo, uganda],
  '2026-DON609': [country('356', 'India')],
  '2026-DON608': [congo, uganda],
  '2026-DON607': [congo, uganda],
  '2026-DON606': [congo, uganda],
  '2026-DON605': [congo, uganda],
  '2026-DON603': [congo],
  '2026-DON602': [congo, uganda],
  '2026-DON598': [country('050', 'Bangladesh')],
  '2026-DON597': [country('380', 'Italy')],
  '2026-DON594': [country('050', 'Bangladesh')],
  '2026-DON593': [country('356', 'India')],
  '2026-DON592': [country('231', 'Ethiopia')],
  '2025-DON590': [country('840', 'United States of America')],
  '2025-DON589': [congo],
}

export function withReviewedCountries(report: Outbreak): Outbreak {
  return Object.hasOwn(geography, report.id) ? { ...report, countries: geography[report.id] } : report
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export async function readWho(): Promise<Outbreak[]> {
  const url = new URL('/api/news/diseaseoutbreaknews', who)
  url.search = new URLSearchParams({
    '$top': '40',
    '$orderby': 'PublicationDate desc',
    '$select': 'DonId,Title,PublicationDateAndTime,PublicationDate,LastModified',
  }).toString()
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) })
  if (!response.ok) throw new Error(`WHO returned HTTP ${response.status}`)
  const result = await response.json() as { value?: unknown }
  if (!Array.isArray(result.value)) throw new Error('Invalid WHO report response')
  const reports = new Map<string, Outbreak>()
  for (const raw of result.value) {
    if (!raw || typeof raw !== 'object') throw new Error('Invalid WHO report')
    const { DonId, Title, PublicationDateAndTime, PublicationDate, LastModified } = raw
    const publishedAt = PublicationDateAndTime ?? PublicationDate
    if (typeof DonId !== 'string' || !DonId || typeof Title !== 'string' || !Title.trim() ||
        !validDate(publishedAt) || !validDate(LastModified)) {
      throw new Error('Invalid WHO report fields')
    }
    reports.set(DonId, withReviewedCountries({
      id: DonId,
      title: Title.trim(),
      publishedAt,
      updatedAt: LastModified,
      url: whoReportUrl(DonId),
      countries: [],
    }))
  }
  return [...reports.values()].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}
