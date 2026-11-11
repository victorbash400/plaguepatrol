import type { PatrolClass, PatrolVariant } from '../../lib/patrolProfile'

type Point = readonly [x: number, y: number]
type PropZone = readonly [x: number, y: number, width: number, height: number]
type Motion = {
  prop: PropZone
  femaleProp?: PropZone
  idle: Point
  equip: Point
  turn: Point
  fabric: number
  nod: number
  glint: number
  cadence: number
  duration: number
}

const motions: Record<PatrolClass['id'], Motion> = {
  herald: {
    prop: [.27, .60, .15, .23], idle: [.003, .003], equip: [.024, -.038], turn: [.02, -.05],
    fabric: 1, nod: -.005, glint: .03, cadence: 1, duration: 1.08,
  },
  patron: {
    prop: [.50, .40, .19, .16], idle: [.002, .005], equip: [0, -.032], turn: [.017, .025],
    fabric: .58, nod: .013, glint: .07, cadence: .78, duration: 1.28,
  },
  'lantern-keeper': {
    prop: [.69, .61, .12, .23], femaleProp: [.31, .66, .12, .22],
    idle: [.018, .003], equip: [.018, -.049], turn: [.14, .17],
    fabric: 1.15, nod: -.004, glint: .16, cadence: .95, duration: 1.38,
  },
  'field-medic': {
    prop: [.34, .52, .17, .19], idle: [.004, .006], equip: [.019, -.030], turn: [.037, -.06],
    fabric: .82, nod: .015, glint: .02, cadence: .9, duration: 1.02,
  },
  pathfinder: {
    prop: [.50, .41, .19, .17], idle: [.004, .004], equip: [.009, -.026], turn: [.05, .11],
    fabric: .85, nod: .009, glint: .05, cadence: 1.08, duration: 1.26,
  },
  quartermaster: {
    prop: [.50, .46, .23, .21], idle: [.002, .004], equip: [0, -.055], turn: [.012, -.025],
    fabric: .72, nod: -.01, glint: .025, cadence: .68, duration: 1.46,
  },
}

export function characterMotion(role: PatrolClass['id'], variant: PatrolVariant) {
  const motion = motions[role]
  if (variant === 'female' && motion.femaleProp) {
    return {
      ...motion, prop: motion.femaleProp,
      equip: [-motion.equip[0], motion.equip[1]] as Point,
      turn: [-motion.turn[0], -motion.turn[1]] as Point,
    }
  }
  return motion
}
