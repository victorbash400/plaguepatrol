export const organizations = [
  { name: 'World Health Organization', area: 'Global', url: 'https://www.who.int/emergencies/disease-outbreak-news/' },
  { name: 'Africa Centres for Disease Control and Prevention', area: 'Africa', url: 'https://africacdc.org/' },
]

export function searchOrganizations(query: string) {
  const search = query.trim().toLowerCase()
  return organizations.filter(item => (item.name + ' ' + item.area).toLowerCase().includes(search))
}

const bundibugyoReports = new Set([
  '2026-DON625', '2026-DON622', '2026-DON621', '2026-DON619', '2026-DON617',
  '2026-DON616', '2026-DON615', '2026-DON614', '2026-DON613', '2026-DON612',
])

export function responseLinks(reportId: string) {
  if (!bundibugyoReports.has(reportId)) return []

  return [
    { label: 'WHO response updates', url: 'https://www.afro.who.int/health-topics/ebola-disease/outbreak-drc-26' },
  ]
}
