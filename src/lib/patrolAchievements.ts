import type { PatrolProgress } from './patrolProgress'

type Metric = keyof PatrolProgress['counts']

const families = [
  { metric: 'report', targets: [1, 5, 15, 30], names: ['First Dispatch', 'Paper Trail', 'Night Desk', 'Outbreak Archivist'], singular: 'report opened', plural: 'reports opened' },
  { metric: 'location', targets: [1, 4, 8, 12], names: ['First Coordinates', 'Beyond the Gate', 'Across Borders', 'World Watch'], singular: 'country covered by reports', plural: 'countries covered by reports' },
  { metric: 'disease', targets: [1, 3, 6, 10], names: ['First Dossier', 'Casebook', 'Pathogen Watch', 'Grand Index'], singular: 'disease covered by reports', plural: 'diseases covered by reports' },
  { metric: 'publisher', targets: [1, 2, 3, 4], names: ['Clear Signal', 'Second Channel', 'Signal Keeper', 'Wideband'], singular: 'publisher read', plural: 'publishers read' },
  { metric: 'pin', targets: [1, 3, 7, 15], names: ['Marked for Later', 'Clipping File', 'Pinned Ledger', 'Archive Wall'], singular: 'report pinned', plural: 'reports pinned' },
  { metric: 'follow', targets: [1, 3, 6, 10], names: ['Light the Watch', 'Three Lanterns', 'Night Watch', 'Keeper of the Watch'], singular: 'disease followed', plural: 'diseases followed' },
  { metric: 'class', targets: [1, 2, 4, 6], names: ['Take the Oath', 'Second Calling', 'Many Mantles', 'Full Roster'], singular: 'class equipped', plural: 'classes equipped' },
  { metric: 'battle', targets: [1, 5, 15, 30], names: ['Into the Fog', 'Holding the Line', 'Night Veteran', 'Midnight Vanguard'], singular: 'battle entered', plural: 'battles entered' },
] as const satisfies ReadonlyArray<{ metric: Metric; targets: readonly number[]; names: readonly string[]; singular: string; plural: string }>

export const patrolAchievements = families.flatMap(family => family.targets.map((target, index) => ({
  id: `${family.metric}-${index + 1}`,
  metric: family.metric,
  target,
  name: family.names[index],
  requirement: target === 1 ? family.singular : family.plural,
})))

export type PatrolAchievement = typeof patrolAchievements[number]
