export const organizations = [
  { name: 'World Health Organization', area: 'Global', url: 'https://www.who.int/emergencies/disease-outbreak-news/' },
  { name: 'Africa Centres for Disease Control and Prevention', area: 'Africa', url: 'https://africacdc.org/' },
]

export function searchOrganizations(query: string) {
  const search = query.trim().toLowerCase()
  return organizations.filter(item => (item.name + ' ' + item.area).toLowerCase().includes(search))
}
