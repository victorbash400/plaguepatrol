import type { PatrolClass, PatrolVariant } from '../../lib/patrolProfile'

const images = import.meta.glob<string>('./assets/*-front*.webp', { eager: true, query: '?url', import: 'default' })

export function characterArt(role: PatrolClass['id'], variant: PatrolVariant, portrait = false) {
  return images[`./assets/${role}-${variant}-front${portrait ? '-icon' : ''}.webp`]
}
