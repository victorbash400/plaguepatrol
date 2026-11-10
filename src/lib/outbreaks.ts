import { reviewedReportById } from './reviewedReports'
import type { ChatPart } from './chatParts'

export interface Country {
  id: string
  name: string
}

export interface ReportPoint {
  name: string
  longitude: number
  latitude: number
}

export interface Outbreak {
  id: string
  title: string
  publishedAt: string
  updatedAt: string
  url: string
  countries: Country[]
  point?: ReportPoint
}

export interface OutbreakFeed {
  reports: Outbreak[]
  fetchedAt: string
  stale: boolean
}

export interface ChatMessage {
  parts?: ChatPart[]
  role: 'user' | 'assistant'
  content: string
  sources?: Pick<Outbreak, 'id' | 'title' | 'url'>[]
  resources?: { title: string; url: string }[]
}

const mersReportId = '2026-DON618'
const mersReportSlug = 'middle-east-respiratory-syndrome-coronavirus---kingdom-of-saudi-arabia'

function whoReportItemUrl(id: string) {
  return new URL('/emergencies/disease-outbreak-news/item/' + encodeURIComponent(id), 'https://www.who.int').href
}

export function whoReportUrl(id: string) {
  // WHO redirects this ID route to a different report. Its published article slug still resolves correctly.
  return whoReportItemUrl(id === mersReportId ? mersReportSlug : id)
}

export function matchesWhoReportUrl(id: string, url: unknown) {
  return url === whoReportUrl(id) || (id === mersReportId && url === whoReportItemUrl(id))
}

export function normalizeWhoSource<T extends { id: string; url: string }>(source: T): T {
  const url = whoReportUrl(source.id)
  return source.url === url ? source : { ...source, url }
}

export function matchesReportUrl(id: string, url: unknown) {
  const reviewed = reviewedReportById.get(id)
  return reviewed ? url === reviewed.url : matchesWhoReportUrl(id, url)
}

export function normalizeReportSource<T extends { id: string; url: string }>(source: T): T {
  return reviewedReportById.has(source.id) ? source : normalizeWhoSource(source)
}

export function reportPublisher(id: string) {
  return reviewedReportById.get(id)?.publisher ?? 'WHO'
}

export function reportScope(id: string) {
  return reviewedReportById.get(id)?.scope
}

export function reportDate(value: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
}
