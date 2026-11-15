import type { PatrolClass, PatrolVariant } from '../../lib/patrolProfile'

const images = import.meta.glob<string>('./assets/*-front*.webp', { eager: true, query: '?url', import: 'default' })

export function characterArt(role: PatrolClass['id'], variant: PatrolVariant, portrait = false) {
  return images[`./assets/${role}-${variant}-front${portrait ? '-icon' : ''}.webp`]
}

const stanceSheets = import.meta.glob<string>('./assets/*-stance.webp', { eager: true, query: '?url', import: 'default' })
export function characterStance(role: PatrolClass['id'], variant: PatrolVariant) {
  const individual = stanceSheets[`./assets/${role}-${variant}-stance.webp`]
  if (individual) return { sheet: individual, frames: 'four' as const }
  const shared = stanceSheets[`./assets/${role}-stance.webp`]
  if (shared) return { sheet: shared, frames: 'two' as const, row: variant === 'male' ? 'top' as const : 'bottom' as const }
}
