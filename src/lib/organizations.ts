import type { ChatMessage } from './outbreaks'

export const organizations = [
  { name: 'World Health Organization', acronym: 'WHO', area: 'Global', url: 'https://www.who.int/emergencies/disease-outbreak-news/' },
  { name: 'International Federation of Red Cross and Red Crescent Societies', acronym: 'IFRC', area: 'Global', url: 'https://go.ifrc.org/' },
  { name: 'Africa Centres for Disease Control and Prevention', acronym: 'Africa CDC', area: 'Africa', url: 'https://africacdc.org/' },
  { name: 'Pan American Health Organization', acronym: 'PAHO', area: 'Americas', url: 'https://www.paho.org/en/who-we-are' },
  { name: 'European Centre for Disease Prevention and Control', acronym: 'ECDC', area: 'EU/EEA', url: 'https://www.ecdc.europa.eu/en/about-us' },
  { name: 'U.S. Centers for Disease Control and Prevention', acronym: 'U.S. CDC', area: 'United States and global', url: 'https://www.cdc.gov/global-health/about/' },
]

export function searchOrganizations(query: string) {
  const search = query.trim().toLowerCase()
  return organizations.filter(item => (item.name + ' ' + item.area).toLowerCase().includes(search) ||
    item.acronym.toLowerCase().includes(search))
}

const bundibugyoReports = new Set([
  '2026-DON625', '2026-DON622', '2026-DON621', '2026-DON619', '2026-DON617',
  '2026-DON616', '2026-DON615', '2026-DON614', '2026-DON613', '2026-DON612',
])

const bundibugyoResponseLinks = [
  {
    label: 'WHO Africa · Response updates',
    url: 'https://www.afro.who.int/health-topics/ebola-disease/outbreak-drc-26',
    reviewedAt: '2026-11-09T00:00:00Z',
    reviewDue: '2027-02-07T00:00:00Z',
  },
  {
    label: 'IFRC · Emergency response',
    url: 'https://go.ifrc.org/emergencies/7937/overview',
    reviewedAt: '2026-11-09T00:00:00Z',
    reviewDue: '2027-02-07T00:00:00Z',
  },
]

export function responseLinks(reportId: string, now = Date.now()) {
  if (!bundibugyoReports.has(reportId)) return []

  return bundibugyoResponseLinks.filter(link =>
    now >= Date.parse(link.reviewedAt) && now < Date.parse(link.reviewDue),
  )
}

export function reviewedChatResources(message: ChatMessage, now = Date.now()) {
  const titles = new Map(organizations.map(item => [item.url, item.name]))
  for (const source of message.sources ?? []) {
    for (const link of responseLinks(source.id, now)) titles.set(link.url, link.label)
  }
  return (message.resources ?? []).flatMap(({ url }) => {
    const title = titles.get(url)
    return title ? [{ title, url }] : []
  })
}
