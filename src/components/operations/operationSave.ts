import { encodeExploration, explorationSaveLength, restoreExploration } from './reconnaissance'
import { z } from 'zod'
import type { Battlefield } from '../battle/battlefield'
import { activeWorkCue, workKinds, createOperation, difficulties, floodAt, fieldWalkMask, hostileOutpost, type Difficulty, roles, revealCrewPosition, legacyRoles, buildings, upgrades, maxHealth, type Operation } from './operation'
import { nurseProtection, walkCycle } from './spriteAtlas'
import { layouts, type Layout } from './geography'
import { floodLowCrossing, mapSize, occupies, tileIndex } from './terrain'

const coordinate = z.number().min(0).lt(mapSize)
const point = z.object({ x: coordinate, y: coordinate })
const cell = z.object({ x: coordinate.int(), y: coordinate.int() })
const role = z.enum(Object.keys(roles) as (keyof typeof roles)[])
const legacyRole = z.enum(Object.keys(legacyRoles) as (keyof typeof legacyRoles)[])
const savedRole = z.union([role, legacyRole])
const isLegacyRole = (value: z.infer<typeof savedRole>): value is keyof typeof legacyRoles => Object.hasOwn(legacyRoles, value)
const upgrade = z.enum(Object.keys(upgrades) as (keyof typeof upgrades)[])
const quantity = z.number().int().nonnegative()
const seconds = z.number().nonnegative()
const id = z.string().min(1)
const stock = z.tuple([quantity, quantity, quantity])
const material = z.enum(['timber', 'stone', 'metal'])
const materialReceipt = z.object({ timber: quantity.optional(), stone: quantity.optional(), metal: quantity.optional() })
const cargo = z.object({ resource: quantity.max(3), material: material.optional(), amount: quantity })
const workCue = z.object({
  kind: z.enum(workKinds), target: point, at: seconds, phase: z.number().min(0).max(1),
  contact: z.boolean(), cargo: cargo.optional(),
})
const crew = point.extend({
  id, role: savedRole, retreat: z.boolean().optional(), resume: cell.optional(), path: z.array(point).max(mapSize ** 2), morale: z.number().min(0).max(100), hp: seconds.max(125).optional(), ward: seconds.default(0), guardUntil: seconds.optional(),
  facing: quantity.max(7).optional(), stride: seconds.max(walkCycle.distance).optional(), movedAt: seconds.optional(), hitAt: seconds.optional(), strikeAt: seconds.optional(), strikeAirborne: z.boolean().optional(), strikeTarget: point.optional(),
  pendingShot: z.object({ id: id.optional(), target: id, releaseAt: seconds }).optional(),
  stance: z.enum(['hold', 'pursue', 'passive']).optional(), guardPost: cell.optional(),
  task: z.object({ patrol: z.object({ from: cell, to: cell }).optional(), kind: z.enum(['move', 'scout', 'patrol', 'escort', 'advance', 'attack', 'heal', 'haul', 'deliver', 'food-pickup', 'food-deliver', 'build', 'survey', 'visit', 'referral', 'recover', 'repair', 'sample', 'specimen', 'activate', 'habitat']), target: id.optional(), district: id.optional(), depot: id.optional(), arrived: seconds.optional(), waiting: z.boolean().optional(), retryPickupAt: seconds.optional(), failedApproaches: quantity.max(3).optional(), careReserved: z.boolean().optional(), careEvent: id.optional(), automaticCare: z.literal(true).optional(), kitClinic: id.optional(), patient: point.extend({ facing: quantity.max(7), stride: seconds.max(.9) }).optional(), resumeAdvance: cell.optional(), elapsed: seconds }).optional(),
  orders: z.array(z.object({ point: cell, target: id.optional(), action: z.enum(['attack', 'heal', 'advance', 'construct', 'scout', 'patrol', 'escort']).optional() })).max(12).optional(),
  protectedUntil: seconds.optional(), acheUntil: seconds.optional(), reliefUntil: seconds.optional(),
  load: cargo.optional(), workCue: workCue.optional().catch(undefined),
})
const structures = cell.extend({
  id, materialsPaid: materialReceipt.optional(), kind: z.enum(Object.keys(buildings) as (keyof typeof buildings)[]),
  width: quantity.min(1).max(4), height: quantity.min(1).max(4), barrierAxis: z.enum(['x', 'y', 'diagonal', 'antidiagonal']).optional(), facing: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(), work: seconds,
  integrity: seconds.max(100).default(100), ward: seconds.default(0), patients: quantity.default(0), care: seconds.default(0), admission: z.object({ at: seconds, from: point, to: point }).optional(), dischargedAt: seconds.optional(),
  vaccinations: z.array(z.object({ id, patient: id, remaining: seconds.max(nurseProtection.seconds) })).max(42).optional(),
  hospital: z.literal(true).optional(), active: z.boolean().default(false), appointments: z.array(z.object({ district: id, remaining: seconds.max(20) })).max(3).optional(), samples: z.array(id).max(3).default([]), research: z.object({ id: id.optional(), upgrade, remaining: seconds, materialsPaid: materialReceipt.optional() }).optional(),
  queue: z.array(z.object({ id: id.optional(), role: savedRole, remaining: seconds, materialsPaid: materialReceipt.optional(), paid: stock.optional(), duration: seconds.positive().optional() })).max(5), rally: cell.optional(), rallyTarget: id.optional(),
  production: z.array(z.object({ id: id.optional(), recipe: z.enum(['provisions', 'kits', 'relief', 'protection']), remaining: seconds.max(35), materialsPaid: materialReceipt.optional() })).max(4).optional(),
  rallyOrders: z.array(z.object({ point: cell, target: id.optional() })).max(12).optional(),
}).refine(item => item.x + item.width <= mapSize && item.y + item.height <= mapSize
  && (!item.hospital || item.kind === 'clinic'))

const checkpoint = z.object({
  version: z.union([z.literal(1), z.literal(2)]),
  difficulty: z.enum(Object.keys(difficulties) as Difficulty[]).default('standard'),
  layout: z.enum(Object.keys(layouts) as Layout[]).default('legacy'),
  state: z.object({
    stock, materialStock: z.object({ timber: quantity, stone: quantity, metal: quantity }).default({ timber: 0, stone: 0, metal: 0 }), herbs: quantity.default(0), reliefPacks: quantity.default(0), protectionDoses: quantity.default(0), crew: z.array(crew).max(42), structures: z.array(structures).max(mapSize ** 2),
    caches: z.object({ materials: quantity, supplies: quantity, kits: quantity, stone: quantity.default(96), salvage: quantity.default(64), herbs: quantity.default(36) }), timber: z.record(z.string(), quantity.max(48)).default({}),
    clearedResourceSites: z.array(id).max(mapSize ** 2).optional(),
    exploration: z.string().length(explorationSaveLength).regex(/^[A-Za-z0-9+/]+$/).optional().catch(undefined),
    surveyed: z.array(id).max(3), confirmed: z.array(id).max(3).default([]), upgrades: z.array(upgrade).default([]), nextId: quantity.min(5), time: seconds, practiceRaidAt: seconds.optional(), hold: seconds, outcome: z.boolean(), ending: z.enum(['evacuated', 'crew-down']).optional(),
    timeline: z.array(z.object({ at: quantity, text: z.string().max(500) })).max(40).default([]),
    served: quantity.default(0), deliveries: quantity.default(0), relief: z.boolean().default(false),
    emergencyDrop: z.boolean().default(false), shortageSince: seconds.optional(), upgraded: z.boolean(),
    districts: z.array(z.object({ id, fleaControlled: z.boolean().default(false), lotHeld: z.boolean().optional(), replacementDelivered: z.boolean().optional(), outreach: seconds.max(210).optional(), immunizationDue: seconds.optional(), habitat: seconds.max(150).default(0), pressure: seconds.max(100), coverage: seconds.max(240), trust: seconds.max(100), referrals: quantity })).min(2).max(3),
    cargo: z.array(cell.extend({
      id, name: z.literal('Dropped field cargo'), kind: z.literal('cargo'), art: z.literal('supplies'),
      width: z.literal(1), height: z.literal(1), resource: quantity.max(3), material: material.optional(), amount: quantity.min(1),
    })).default([]),
    outpost: cell.extend({ id: z.literal(hostileOutpost.id), hp: seconds.max(hostileOutpost.hp), nextShotAt: seconds }).optional(),
    shotImpacts: z.array(point.extend({
      at: seconds, target: z.enum(['crew', 'ground', 'air', 'outpost']), hostile: z.boolean(),
    })).default([]).catch([]),
    shots: z.array(z.object({ airborne: z.boolean().optional(), hostile: z.literal(true).optional(), id: id.optional(), target: id, impactAt: seconds, launchedAt: seconds, from: point, to: point, damage: seconds })).default([]),
    wraiths: z.array(point.extend({ id, hp: seconds.max(24), ward: seconds, path: z.array(point).max(mapSize ** 2), district: id, nextRouteAt: seconds.optional() })).max(10).default([]),
    message: z.string().max(500),
  }),
})

function key(account: string, field: Battlefield) {
  return 'plaguepatrol:operation:' + JSON.stringify([account, field.id])
}

export function restoreOperation(account: string, field: Battlefield): Operation {
  try {
    const raw = localStorage.getItem(key(account, field))
    if (!raw) return createOperation(field)
    const saved = checkpoint.safeParse(JSON.parse(raw))
    if (!saved.success) return createOperation(field)
    const initial = createOperation(field, saved.data.layout, saved.data.difficulty)
    if (initial.districts.length !== saved.data.state.districts.length || initial.districts.some(district =>
      !saved.data.state.districts.some(savedDistrict => savedDistrict.id === district.id))) return initial
    const terrain = saved.data.state.time >= floodAt ? floodLowCrossing(initial.terrain) : initial.terrain
    const { clearedResourceSites: savedClearing, exploration, ...progress } = saved.data.state
    const clearedResourceSites = new Set(savedClearing)
    if (!savedClearing || terrain.layout === 'legacy') {
      // Older maps may have gained trees or herbs where a saved unit or building already stood.
      const occupied = new Set<number>()
      const targeted = new Set<string>()
      const reserve = (point: { x: number; y: number }) => occupied.add(tileIndex(Math.floor(point.x), Math.floor(point.y)))
      for (const unit of progress.crew) {
        reserve(unit)
        if (unit.resume) reserve(unit.resume)
        for (const point of unit.path) reserve(point)
        if (unit.task?.target) targeted.add(unit.task.target)
        for (const order of unit.orders ?? []) {
          if (order.target) targeted.add(order.target)
          else reserve(order.point)
        }
      }
      for (const item of progress.structures) {
        if (item.rallyTarget) targeted.add(item.rallyTarget)
        else if (item.rally) reserve(item.rally)
        for (const order of item.rallyOrders ?? []) {
          if (order.target) targeted.add(order.target)
          else reserve(order.point)
        }
      }
      for (const site of terrain.sites) {
        if (terrain.layout === 'legacy' && site.deposit === 'stone') {
          const cells = Array.from({ length: site.width * site.height }, (_, index) => ({
            x: site.x + index % site.width, y: site.y + Math.floor(index / site.width),
          }))
          if (cells.some(cell => progress.structures.some(item => occupies(item, cell))
            || !targeted.has(site.id) && occupied.has(tileIndex(cell.x, cell.y)))) clearedResourceSites.add(site.id)
          continue
        }
        if (savedClearing || site.kind !== 'tree' && site.id !== 'herbs') continue
        if (progress.structures.some(item => occupies(item, site))
          || site.kind === 'tree' && !targeted.has(site.id) && occupied.has(tileIndex(site.x, site.y))) {
          clearedResourceSites.add(site.id)
        }
      }
    }
    terrain.sites = terrain.sites.filter(site => {
      if (site.kind === 'tree') return !clearedResourceSites.has(site.id) && progress.timber[site.id] !== 0
      if (site.deposit === 'stone') return !clearedResourceSites.has(site.id) && progress.caches.stone > 0
      return site.id !== 'herbs' || !clearedResourceSites.has(site.id)
    })
    const structures = saved.data.state.structures.map(({ production, research, ...item }) => ({
      ...item,
      ...(research && { research: { ...research, id: research.id ?? `legacy-research-${item.id}-${research.upgrade}` } }),
      ...(production && {
        production: production.map((job, index) => ({ ...job, id: job.id ?? `legacy-production-${item.id}-${index}` })),
      }),
      queue: item.queue.map((job, index) => {
        const id = job.id ?? `legacy-training-${item.id}-${index}`
        if (!isLegacyRole(job.role)) return { ...job, id, role: job.role }
        const previous = legacyRoles[job.role]
        return { ...job, id, role: previous.role, duration: job.duration ?? previous.seconds,
          paid: job.paid ?? [...previous.cost] as [number, number, number] }
      }),
    }))
    const state: Operation = { ...initial, ...progress, clearedResourceSites: [...clearedResourceSites], explored: exploration ? restoreExploration(exploration) : initial.explored, structures, crew: [], terrain,
      walk: fieldWalkMask({ terrain, structures, outpost: saved.data.state.outpost }) }
    state.crew = saved.data.state.crew.map(unit => {
      if (!isLegacyRole(unit.role) && saved.data.version === 2) return { ...unit, role: unit.role, hp: unit.hp ?? maxHealth(state, unit.role) }
      const original = isLegacyRole(unit.role) ? legacyRoles[unit.role] : roles[unit.role]
      const next = isLegacyRole(unit.role) ? legacyRoles[unit.role].role : unit.role
      const oldMax = original.hp + (unit.role === 'escort' && state.upgrades.includes('lantern') ? 15 : 0)
      const nextMax = maxHealth(state, next)
      const oldHp = unit.hp ?? oldMax
      return { ...unit, role: next, hp: oldHp === 0 ? 0 : Math.max(1, Math.min(nextMax, Math.round(oldHp / oldMax * nextMax))) }
    })
    if (!exploration) for (const unit of state.crew) revealCrewPosition(state, unit)
    return state
  } catch {
    return createOperation(field)
  }
}

export function saveOperation(account: string, operation: Operation) {
  const { field, difficulty, terrain: _terrain, walk: _walk, prevention: _prevention, territorial: _territorial, explored, ...state } = operation
  try {
    const crew = state.crew.map(unit => ({ ...unit, workCue: activeWorkCue(operation, unit) }))
    localStorage.setItem(key(account, field), JSON.stringify({ version: 2, difficulty, layout: operation.terrain.layout, state: { ...state, crew, exploration: encodeExploration(explored) } }))
    return true
  } catch {
    return false
  }
}
