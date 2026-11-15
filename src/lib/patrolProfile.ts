export const patrolClasses = [
  { id: 'herald', name: 'Herald', action: 'Share verified outbreak updates with your audience.', link: 'WHO outbreak reports', url: 'https://www.who.int/emergencies/disease-outbreak-news/' },
  { id: 'patron', name: 'Patron', action: 'Support outbreak response through official relief appeals.', link: 'IFRC emergency appeals', url: 'https://www.ifrc.org/emergencies/all' },
  { id: 'lantern-keeper', name: 'Lantern Keeper', action: 'Join a local volunteer team and help neighbors find trustworthy guidance.', link: 'IFRC volunteer training', url: 'https://epidemics.ifrc.org/volunteer/training-manual/session-12-volunteers-and-epidemic-control' },
  { id: 'field-medic', name: 'Field Medic', action: 'If you are trained in healthcare, support coordinated response through your clinical team.', link: 'WHO emergency medical teams', url: 'https://www.who.int/emergencies/partners/emergency-medical-teams' },
  { id: 'pathfinder', name: 'Pathfinder', action: 'Follow published outbreak updates and point your community to the original reports.', link: 'WHO outbreak reporting', url: 'https://www.who.int/emergencies/disease-outbreak-news/' },
  { id: 'quartermaster', name: 'Quartermaster', action: 'Help a local response organization sort, pack, or distribute the supplies it requests.', link: 'Find your Red Cross or Red Crescent', url: 'https://www.ifrc.org/national-societies-directory' },
] as const

export type PatrolClass = typeof patrolClasses[number]
export type PatrolVariant = 'male' | 'female'
export type PatrolProfile = { role: PatrolClass['id'] | ''; variant: PatrolVariant; callSign?: string }
export const defaultProfile: PatrolProfile = { role: '', variant: 'male' }

export function profileKey(accountId: string) {
  return `plaguepatrol:profile:${accountId}`
}

export function loadPatrolProfile(storage: Pick<Storage, 'getItem'>, accountId: string): PatrolProfile {
  const saved = storage.getItem(profileKey(accountId))
  if (saved === null) return defaultProfile
  const value = JSON.parse(saved)
  const role = patrolClasses.find(option => option.id === value?.role)
  if (!role && value?.role !== '') throw new Error('Invalid patrol class')

  // Older profiles stored an independent glyph and no character variant.
  const variant = value.variant ?? (typeof value.icon === 'string' ? 'male' : undefined)
  if (variant !== 'male' && variant !== 'female') throw new Error('Invalid character variant')
  const callSign = typeof value.callSign === 'string' ? value.callSign.trim().slice(0, 40) : undefined
  return { role: role?.id ?? '', variant, ...(callSign && { callSign }) }
}
