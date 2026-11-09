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

export function whoReportUrl(id: string) {
  return new URL('/emergencies/disease-outbreak-news/item/' + encodeURIComponent(id), 'https://www.who.int').href
}

export function reportDate(value: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
}
