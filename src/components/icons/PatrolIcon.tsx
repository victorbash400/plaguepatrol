import styles from './PatrolIcon.module.css'

export type PatrolGlyph = 'outpost' | 'spyglass' | 'watchtower' | 'pathogen' | 'flag' | 'radio' | 'responder'

export function PatrolIcon({ name, className }: { name: PatrolGlyph; className?: string }) {
  return <span className={[styles.icon, styles[name], className].filter(Boolean).join(' ')} aria-hidden="true" />
}
