import { sectors, type Battlefield, type Position, type Sector } from './battlefield'

type Ally = Position & {
  id: number
  post: Position
  slot: number
  route: Position[]
  sector: Sector
  health: number
  nextShot: number
  lastShot: number
  facing: number
  state: 'active' | 'wounded' | 'fallen' | 'evacuated'
}
type Hostile = Position & { id: number; health: number; nextHit: number; flash: number; sector: Sector; facing: number }
type Shot = { from: Position; to: Position; at: number; hostile: boolean }
type Dispatch = { sector: Sector; deployAt: number; troops?: Ally[] }
export type BattleUpdate = { id: number; at: number; message: string }
export const totalWaves = 4

export function createBattle(field: Battlefield) {
  const posts = sectors[field.threat.biome]
  const allies: Ally[] = []
  const hostiles: Hostile[] = []
  const updates: BattleUpdate[] = []
  const dispatches: Dispatch[] = []
  const shots: Shot[] = []
  return {
    field, posts, allies, hostiles, updates, dispatches, shots,
    elapsed: 0, wave: 0, nextWave: 0, reserve: 2, serial: 0, wounds: 0, fallen: 0, rescued: 0,
    rallyDeadline: undefined as number | undefined,
    outcome: undefined as 'secured' | 'overrun' | undefined,
  }
}

export type Battle = ReturnType<typeof createBattle>

function update(battle: Battle, message: string) {
  battle.updates.unshift({ id: ++battle.serial, at: Math.floor(battle.elapsed), message })
  if (battle.updates.length > 12) battle.updates.pop()
}

function addAllies(battle: Battle, sector: Sector, count: number, reserve = false) {
  const post = battle.posts[sector].position
  const camp = battle.posts.camp.position
  const occupied = new Set(battle.allies.filter(ally => ally.sector === sector && ally.state === 'active').map(ally => ally.slot))
  const squad: Ally[] = []
  let place = 0
  for (let index = 0; index < count; index++) {
    while (occupied.has(place)) place++
    const offset = { x: (place % 3 - 1) * 45, y: Math.floor(place / 3) * 39 + (place % 2) * 17 }
    const end = { x: post.x + offset.x - 23, y: post.y + offset.y + 22 }
    const start = reserve ? { x: camp.x + index * 22, y: camp.y + 75 + index * 8 } : end
    const route = reserve && sector !== 'camp' ? [{ x: camp.x + 125 + index * 16, y: camp.y + index * 11 }] : []
    squad.push({ ...start, post: end, route, slot: place++, id: ++battle.serial, sector, health: 4,
      nextShot: battle.elapsed + index * .35, lastShot: -1, facing: 1, state: 'active' })
  }
  battle.allies.push(...squad)
  return squad
}

export function startBattle(field: Battlefield) {
  const battle = createBattle(field)
  addAllies(battle, 'crossing', 3)
  addAllies(battle, 'center', 3)
  addAllies(battle, 'camp', 2)
  update(battle, 'Patrol took up positions')
  advanceBattle(battle, 0)
  return battle
}

export function sendHelp(battle: Battle, sector: Sector) {
  if (!battle.reserve || battle.outcome) return false
  battle.reserve--
  battle.dispatches.push({ sector, deployAt: battle.elapsed + 1.8 })
  update(battle, `Squad dispatched to ${battle.posts[sector].name.toLowerCase()}`)
  return true
}

function nearest<T extends Position>(origin: Position, units: T[], eligible: (unit: T) => boolean, range = Infinity) {
  let best: T | undefined
  let shortest = range ** 2
  for (const unit of units) {
    if (!eligible(unit)) continue
    const distance = (unit.x - origin.x) ** 2 + (unit.y - origin.y) ** 2
    if (distance < shortest) { shortest = distance; best = unit }
  }
  return best
}

function travel(unit: Position, target: Position, distance: number) {
  const x = target.x - unit.x
  const y = target.y - unit.y
  const length = Math.hypot(x, y)
  if (length <= distance) {
    unit.x = target.x
    unit.y = target.y
    return true
  }
  unit.x += x * distance / length
  unit.y += y * distance / length
  return false
}

function spread(hostile: Hostile, hostiles: Hostile[], delta: number) {
  for (const other of hostiles) {
    if (other === hostile || other.health <= 0) continue
    const x = hostile.x - other.x
    const y = hostile.y - other.y
    const distance = Math.hypot(x, y)
    if (distance <= .01 || distance >= 25) continue
    const displacement = (25 - distance) * delta * 1.8 / distance
    hostile.x += x * displacement
    hostile.y += y * displacement
  }
}

function wave(battle: Battle) {
  battle.wave++
  const lane: Sector = battle.wave === 1 || battle.wave === 3 ? 'crossing' : battle.wave === 2 ? 'center' : 'camp'
  const count = battle.field.threat.swarm + (battle.wave - 1) * 2
  const groundedRiver = battle.field.threat.biome === 'river' && battle.field.threat.art !== 'mosquito'
  const deployed = { crossing: 0, center: 0, camp: 0 }
  for (let index = 0; index < count; index++) {
    const sector: Sector = battle.wave !== 1 || index < Math.ceil(count / 2) ? lane : index % 2 ? 'center' : 'camp'
    const position = battle.posts[sector].position
    const order = deployed[sector]++
    const x = Math.min(920, position.x + 135 + order % 4 * 48 + (order % 2) * 10)
    const y = Math.max(34, position.y + (groundedRiver && sector === 'crossing' ? 60 : -115) + Math.floor(order / 4) * 53 + order % 4 * 17)
    battle.hostiles.push({ id: ++battle.serial, x, y, health: battle.field.threat.health + Math.floor(battle.wave / 2),
      nextHit: battle.elapsed + index * .2, flash: -1, sector, facing: -1 })
  }
  battle.nextWave = Infinity
  update(battle, `${battle.field.threat.name} at ${battle.posts[lane].name.toLowerCase()}`)
}

export function advanceBattle(battle: Battle, delta: number) {
  if (battle.outcome) return
  const time = battle.elapsed += delta
  const { allies, dispatches, hostiles, shots } = battle
  for (let index = dispatches.length - 1; index >= 0; index--) {
    const dispatch = dispatches[index]
    if (time < dispatch.deployAt) continue
    dispatch.troops ??= addAllies(battle, dispatch.sector, 3, true)
    if (dispatch.troops.some(ally => ally.state === 'active' && Math.hypot(ally.x - ally.post.x, ally.y - ally.post.y) > 2)) continue
    dispatches.splice(index, 1)
    update(battle, dispatch.troops.some(ally => ally.state === 'active')
      ? `Squad reached ${battle.posts[dispatch.sector].name.toLowerCase()}`
      : 'Reinforcements lost en route')
  }
  if (time >= battle.nextWave) wave(battle)
  for (const ally of allies) {
    if (ally.state === 'wounded') {
      if (travel(ally, battle.posts.camp.position, delta * 39)) {
        ally.state = 'evacuated'
        battle.rescued++
        update(battle, 'Medic evacuated a wounded scout')
      }
    }
    if (ally.state !== 'active') continue
    if (travel(ally, ally.route[0] ?? ally.post, delta * 92) && ally.route.length) ally.route.shift()
    const target = nearest(ally, hostiles, hostile => hostile.health > 0, 198)
    if (!target) continue
    ally.facing = target.x < ally.x ? -1 : 1
    if (time < ally.nextShot) continue
    ally.lastShot = time
    ally.nextShot = time + 1.12 + (ally.id % 4) * .15
    shots.push({ from: { x: ally.x + ally.facing * 25, y: ally.y - 35 }, to: { x: target.x, y: target.y - 29 }, at: time, hostile: false })
    target.health--
    target.flash = time
  }
  for (const hostile of hostiles) {
    if (hostile.health <= 0) continue
    const defender = nearest(hostile, allies, ally => ally.state === 'active')
    const target = defender ?? battle.posts.camp.position
    hostile.facing = target.x < hostile.x ? -1 : 1
    if (Math.hypot(target.x - hostile.x, target.y - hostile.y) > 34) {
      travel(hostile, target, delta * battle.field.threat.speed)
      spread(hostile, hostiles, delta)
    } else if (defender && time >= hostile.nextHit) {
      hostile.nextHit = time + 1.65 + (hostile.id % 4) * .16
      shots.push({ from: { x: hostile.x, y: hostile.y - 25 }, to: { x: target.x, y: target.y - 22 }, at: time, hostile: true })
      defender.health -= battle.field.threat.damage
      if (defender.health > 0) continue
      const wounded = hostile.id % 3 !== 0
      defender.state = wounded ? 'wounded' : 'fallen'
      if (wounded) battle.wounds++
      else battle.fallen++
      update(battle, wounded ? 'Scout wounded · medic responding' : `Scout fell at ${battle.posts[defender.sector].name.toLowerCase()}`)
    }
  }
  for (let index = hostiles.length - 1; index >= 0; index--) {
    if (hostiles[index].health <= 0 && time - hostiles[index].flash > .23) hostiles.splice(index, 1)
  }
  while (shots.length && time - shots[0].at > .43) shots.shift()
  if (!hostiles.length && battle.nextWave === Infinity && battle.wave < totalWaves) {
    battle.nextWave = time + 3.5
    update(battle, 'Sector clear · regrouping')
  } else if (!hostiles.length && battle.wave === totalWaves) {
    battle.outcome = 'secured'
    update(battle, 'Patrol secured the battlefield')
  } else if (allies.some(ally => ally.state === 'active') || dispatches.length) {
    battle.rallyDeadline = undefined
  } else {
    if (battle.reserve && battle.rallyDeadline === undefined) {
      battle.rallyDeadline = time + 10
      update(battle, 'Positions exposed · send a reserve squad')
    }
    if (!battle.reserve || time >= (battle.rallyDeadline ?? Infinity)) {
      battle.outcome = 'overrun'
      update(battle, 'Patrol positions overrun')
    }
  }
}

export function battleSnapshot(battle: Battle) {
  return {
    time: Math.floor(battle.elapsed), wave: battle.wave, reserve: battle.reserve,
    active: battle.allies.filter(ally => ally.state === 'active').length,
    wounded: battle.wounds - battle.rescued, fallen: battle.fallen, evacuated: battle.rescued,
    updates: [...battle.updates], dispatching: battle.dispatches.length, outcome: battle.outcome,
  }
}
