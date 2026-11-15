import battleTrack from '../../../sounds/helamangile-sirens-song-ambience-270426.mp3'
import { Volume2, VolumeX } from '../icons'
import { Ambience } from '../ui/Ambience'
import { createFieldSound, type FieldSound } from './fieldSound'
import { workCycles } from './spriteAtlas'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { reportDate } from '../../lib/outbreaks'
import { layouts, scopeLabel } from './geography'
import { fieldArt } from './fieldArt'
import { battleImage } from '../battle/battleArt'
import type { Position } from '../battle/battlefield'
import { advance, assignFieldDuty, attack, availableKits, availableSupplies, baseTerritory, buildAvailability, builderRate, buildings, canAttack, canBuild, canGather, cargoName, cargoNames, cacheDepleted, canSurvey, canTreat, canMoveTrainingUp, cancelClinicKit, cancelFoundation, cancelResearch, cancelTraining, cancelProduction, cancelVaccinations, capacity, clearRally, clinicKitPatient, clinicKitTreatment, clinicReliefPatient, clinicStaffed, hasAche, isProtected, combatProfile, complete, constructionCost, constructionWork, previewConstructionError, difficulties, districtName, districtProtected, entity, evacuate, facilityArt, facilityName, formDefense, foundation, gathererLoadMultiplier, healAndProtect, hospitalCareMultiplier, hostileOutpost, hostileTarget, lanternRange, operationEnded, order, place, placeWall, placementError, practiceRaidDelay, produce, protectedClinic, protectionSeconds, queueVaccinations, productionAvailability, productionWaitingForStaff, recipes, researchAvailability, researchCompleteOrQueued, researchWaitingForStaff, maxHealth, mixedMaterials, moveTrainingUp, roles, salvage, salvageValue, setPracticeRaidDelay, setRally, setStance, stopOrders, swarmSchedule, targetOrder, threatenedShelter, timberRemaining, train, trainingAvailability, treat, turretProfile, upgrade, upgrades, useClinicKit, useReliefPack, vaccinationPreview, vaccinationRadius, vaccinationWaitingForStaff, wallEndpoint, wallFootprints, type BuildingKind, type Difficulty, type Operation, type Role, type Stance } from './operation'
import { clampCamera, crewHeight, drawOperation, initialCamera, pickActor, pickThreat, toScreen, toWorld } from './operationCanvas'
import { createOperationClock, renderStepMs } from './operationClock'
import { buildingDetails, roleDetails } from './operationCatalog'
import { chartedRuns, isCharted } from './reconnaissance'
import { saveOperation } from './operationSave'
import { nextFacing, type Facing, mapSize, occupies, origin, project } from './terrain'
import styles from './FieldOperations.module.css'

type SelectionHit = { unit: string } | { asset: string }
type Gesture = { hit?: SelectionHit; attackTarget?: string; boxed?: boolean; militaryOnly?: boolean; id: number; from: Position; to: Position; kind: 'pan' | 'right' | 'select'; x: number; y: number }
const entranceLabels = ['South entrance', 'East entrance', 'North entrance', 'West entrance'] as const
const dragThreshold = 4
const rightDragThreshold = 9
const stances = [
  { value: 'hold', label: 'Hold ground', icon: 'stop', detail: 'Defend in range and stay in position' },
  { value: 'pursue', label: 'Pursue', icon: 'attack', detail: 'Idle crew chase nearby threats, then return' },
  { value: 'passive', label: 'Hold fire', icon: 'select', detail: 'Attack only on command' },
] as const satisfies readonly { value: Stance; label: string; icon: string; detail: string }[]

const portraits = import.meta.glob<string>('./assets/portraits/*.webp', { eager: true, query: '?url', import: 'default' })

function crewPortrait(role: keyof typeof roles) {
  const name = role === 'gatherer' ? 'runner' : role
  return portraits[`./assets/portraits/${role}-atlas.webp`] ?? portraits[`./assets/portraits/${name}.webp`] ?? battleImage(roles[role].art)
}

const hudImages = import.meta.glob<string>('./assets/hud/*.webp', { eager: true, query: '?url', import: 'default' })

function FieldGlyph({ name }: { name: string }) {
  const file = name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())
  return <img className={styles.hudArt} src={hudImages[`./assets/hud/${file}.webp`]} alt="" draggable={false} />
}

function InventoryItem({ icon, label, value, detail, incoming }: {
  icon: string; label: string; value: number | string; detail?: string; incoming?: number
}) {
  const tooltip = useId()
  return <div className={styles.inventoryItem} tabIndex={0} role="group" aria-label={label + ' ' + value} aria-describedby={tooltip}>
    {icon === 'boulder' ? <img className={styles.hudArt} src={battleImage(icon)} alt="" draggable={false} /> : <FieldGlyph name={icon} />}
    <strong>{value}</strong>
    {!!incoming && <small>+{incoming}</small>}
    <div id={tooltip} role="tooltip" className={styles.inventoryTooltip}>
      <b>{label}</b>
      {detail && <small>{detail}</small>}
    </div>
  </div>
}

const toolSounds: Partial<Record<NonNullable<Operation['crew'][number]['workCue']>['kind'], FieldSound>> = {
  build: 'hammer', repair: 'hammer', siege: 'hammer', mine: 'pick', chop: 'chop',
  collect: 'rustle', harvest: 'rustle', unload: 'unload',
}

const battleAudioKey = 'plaguepatrol:battle-audio'

const edges = [
  { side: 'left', x: -1, y: 0 }, { side: 'right', x: 1, y: 0 },
  { side: 'top', x: 0, y: -1 }, { side: 'bottom', x: 0, y: 1 },
] as const

function CatalogCost({ cost, seconds }: { cost: readonly number[]; seconds: number }) {
  return <div className={styles.catalogCost}>
    {(['materials', 'supplies', 'kits'] as const).map((name, index) => cost[index] > 0 && <span key={name} aria-label={cost[index] + ' ' + name}><FieldGlyph name={name} />{cost[index]}</span>)}
    <span aria-label={seconds + ' seconds'}><FieldGlyph name="clock" />{seconds}s</span>
  </div>
}

type CatalogEntry = { kind: 'building'; id: BuildingKind } | { kind: 'crew' | 'training'; id: Role }

export function FieldOperations({ state, accountId, reducedMotion, onClose, onRestart, onComplete }: {
  state: Operation
  accountId: string
  reducedMotion: boolean
  onClose: () => void
  onRestart: (difficulty: Difficulty) => void
  onComplete: (id: string) => void
}) {
  const { field, outcome } = state
  const careExercise = field.exercise === 'heal-and-protect'
  const ended = operationEnded(state)
  const cleanDeployment = state.time < 15 && !ended && state.structures.every(item => ['command', 'barrier', 'gate'].includes(item.kind) && complete(item)) && !state.crew.some(unit => unit.task || unit.orders?.length)
  const [nextDifficulty, setNextDifficulty] = useState(state.difficulty)
  const [, refresh] = useState(0)
  const [paused, setPaused] = useState(true)
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(battleAudioKey) === 'off' }
    catch { return false }
  })
  const [fieldSound] = useState(createFieldSound)
  const [pauseAction, setPauseAction] = useState<'restart' | 'stop'>()
  const deploymentStarted = useRef(state.time > 0)
  const [speed, setSpeed] = useState(1)
  const [selected, setSelected] = useState<string[]>(() => {
    const first = state.crew.find(unit => unit.hp > 0)
    return first ? [first.id] : []
  })
  const [targetId, setTargetId] = useState<string>()
  const [blueprint, setBlueprint] = useState<{ kind: BuildingKind; facing: Facing; point: Position; wallAnchor?: Position }>()
  const [mode, setMode] = useState<'select' | 'pan' | 'order' | 'queue' | 'attack' | 'repair' | 'patrol' | 'escort' | 'scout'>('select')
  const recentClick = useRef<{ hit: SelectionHit; at: number; point: Position; count: number }>()
  const [multi, setMulti] = useState(false)
  const [groundMoves, setGroundMoves] = useState(false)
  const [query, setQuery] = useState('')
  const buildCatalog = useRef<HTMLDivElement>(null)
  const [card, setCard] = useState<{ entry: CatalogEntry; left: number; bottom: number; unavailable?: string }>()
  const [actionOpen, setActionOpen] = useState<string>()
  const [edgePan, setEdgePan] = useState(true)
  const aim = useRef<{ point: Position; attackMove: boolean }>()
  const pendingCamera = useRef<ReturnType<typeof initialCamera>>()
  const cursorOrder = useRef<HTMLDivElement>(null)
  const hoverKey = useRef('')
  const [hover, setHover] = useState<{ label: string; icon: string }>()
  const sampleAim = useRef<() => void>(() => undefined)
  const hoveredTarget = useRef<string>()
  const [hoveredEdges, setHoveredEdges] = useState('')
  const edgeDirection = useRef<Position>()
  const lastGroup = useRef<{ key: string; time: number }>()
  const [camera, setCamera] = useState(() => initialCamera(state.terrain))
  const [saveFailed, setSaveFailed] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [raidDelayDraft, setRaidDelayDraft] = useState('')
  const [raidDelaySaved, setRaidDelaySaved] = useState(false)
  const [indexOpen, setIndexOpen] = useState(false)
  const settings = useRef<HTMLDialogElement>(null)
  const settingsButton = useRef<HTMLButtonElement>(null)
  const [briefing, setBriefing] = useState(false)
  const [confirmEvacuate, setConfirmEvacuate] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const gesture = useRef<Gesture>()
  const touches = useRef(new Map<number, Position>())
  const pinch = useRef<{ center: Position; distance: number }>()
  const groups = useRef(new Map<string, string[]>())
  const snapshot = useRef({ camera, selected, targetId, blueprint })
  snapshot.current = { camera, selected, targetId, blueprint }
  const previousPositions = useRef(new Map<string, Position>())
  const renderPhase = useRef<(timestamp: number) => number>(() => 1)
  const syncSimulationSpeed = useRef<(speed: number) => void>(() => undefined)
  const presentedPositions = useRef(new Map<string, Position>())
  const timing = useRef({ running: false, speed, mode, edgePan, settingsOpen })
  timing.current = { running: !paused && !settingsOpen && !ended, speed, mode, edgePan, settingsOpen }

  useEffect(() => {
    if (!ended) return
    setSaveFailed(!saveOperation(accountId, state))
    if (outcome) onComplete(field.id)
  }, [accountId, ended, field.id, onComplete, outcome, state])
  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => {
    if (settingsOpen) settings.current?.showModal()
    else settings.current?.close()
  }, [settingsOpen])
  useEffect(() => {
    const save = () => { setSaveFailed(!saveOperation(accountId, state)) }
    const flush = () => { saveOperation(accountId, state) }
    const interval = window.setInterval(save, 15_000)
    window.addEventListener('pagehide', flush)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [accountId, state])
  useEffect(() => {
    if (paused) setSaveFailed(!saveOperation(accountId, state))
  }, [accountId, paused, state])
  const soundRunning = useRef(false)
  soundRunning.current = timing.current.running && !muted
  useEffect(() => {
    if (!soundRunning.current) fieldSound.silence()
  }, [ended, fieldSound, muted, paused, settingsOpen])
  useEffect(() => () => fieldSound.silence(), [fieldSound])

  useLayoutEffect(() => {
    const clock = createOperationClock(performance.now())
    previousPositions.current.clear()
    presentedPositions.current.clear()
    const gatherBeats = new Map<string, number>()
    let nextUi = 0
    let speed = 0
    renderPhase.current = timestamp => speed ? clock.renderPhase(timestamp, speed) : 1

    function tick(step: number) {
      if (operationEnded(state)) return
      const previous = previousPositions.current
      previous.clear()
      for (const unit of [...state.crew, ...state.wraiths]) previous.set(unit.id, { x: unit.x, y: unit.y })
      advance(state, step)
      if (!soundRunning.current || document.hidden) return
      function playAt(sound: FieldSound, point: Position) {
        const view = snapshot.current.camera
        const grounded = project(point, state.terrain)
        const distance = Math.hypot(grounded.x - view.x, grounded.y - view.y)
        if (distance < 1000) fieldSound.play(sound, Math.max(.2, 1 - distance / 1000))
      }
      for (const shot of state.shots) {
        if (shot.launchedAt === state.time) playAt('rifle', shot.from)
      }
      for (const unit of state.crew) {
        const cue = unit.workCue
        const sound = cue && toolSounds[cue.kind]
        if (!sound || cue.at !== state.time) {
          gatherBeats.delete(unit.id)
          continue
        }
        const repeats = cue.kind === 'mine' || cue.kind === 'chop' || cue.kind === 'harvest'
        const beat = repeats ? Math.floor(cue.phase * workCycles.gather.repeats + .12) : 0
        const previousBeat = gatherBeats.get(unit.id) ?? 0
        if (cue.contact || beat > previousBeat && beat < workCycles.gather.repeats) playAt(sound, cue.target)
        if (repeats && !cue.contact) gatherBeats.set(unit.id, beat)
        else gatherBeats.delete(unit.id)
      }
      for (const impact of state.shotImpacts) {
        if (impact.at === state.time) playAt('impact', impact)
      }
    }

    syncSimulationSpeed.current = nextSpeed => {
      const activeSpeed = document.hidden || operationEnded(state) ? 0 : nextSpeed
      if (activeSpeed === speed) return
      clock.pump(performance.now(), speed, tick)
      if (activeSpeed === 0) previousPositions.current.clear()
      speed = activeSpeed
    }

    function pump() {
      const now = performance.now()
      clock.pump(now, speed, tick)
      if (now >= nextUi && !document.hidden) {
        nextUi = now + 200
        refresh(tick => tick + 1)
      }
    }

    const onVisibility = () => {
      if (document.hidden) fieldSound.silence()
      const controls = timing.current
      syncSimulationSpeed.current(controls.running ? controls.speed : 0)
      pump()
    }
    const timer = window.setInterval(pump, 16)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [state, fieldSound])

  useLayoutEffect(() => {
    syncSimulationSpeed.current(!paused && !settingsOpen && !ended ? speed : 0)
  }, [state, paused, settingsOpen, ended, speed])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let frame: number
    let last = performance.now()
    let nextRender = 0
    function run(now: number) {
      frame = requestAnimationFrame(run)
      if (now + .5 < nextRender) return
      const delta = Math.min(.1, Math.max(0, now - last) / 1000)
      last = now
      nextRender = nextRender ? Math.max(nextRender + renderStepMs, now + 1) : now + renderStepMs
      const controls = timing.current
      if (!controls.settingsOpen && controls.edgePan && edgeDirection.current && !gesture.current && !snapshot.current.blueprint) {
        const { x, y } = edgeDirection.current
        setCamera(current => clampCamera({ ...current, x: current.x + x * delta * 360 / current.zoom,
          y: current.y + y * delta * 360 / current.zoom }))
      }
      let view = snapshot.current
      if (pendingCamera.current) {
        const nextCamera = pendingCamera.current
        pendingCamera.current = undefined
        view = { ...view, camera: nextCamera }
        snapshot.current = view
        setCamera(nextCamera)
      }
      const phase = renderPhase.current(now)
      const positions = presentedPositions.current
      positions.clear()
      if (phase < 1) for (const unit of [...state.crew, ...state.wraiths]) {
        const previous = previousPositions.current.get(unit.id)
        if (previous && Math.hypot(unit.x - previous.x, unit.y - previous.y) < 1) {
          positions.set(unit.id, { x: previous.x + (unit.x - previous.x) * phase,
            y: previous.y + (unit.y - previous.y) * phase })
        }
      }
      sampleAim.current()
      const selection = gesture.current
      const preview = view.blueprint
      const dragAnchor = preview?.kind === 'barrier' && selection?.kind === 'select'
        && Math.hypot(selection.to.x - selection.from.x, selection.to.y - selection.from.y) > dragThreshold
        ? toWorld(selection.from, view.camera, { width: element!.clientWidth, height: element!.clientHeight }, state.terrain) : undefined
      const anchor = preview?.wallAnchor ?? dragAnchor
      const boxes = preview && (anchor ? wallFootprints(state, anchor, preview.point) : [foundation(preview.kind, preview.point, preview.facing)])
      drawOperation(element!, state, view.camera, view.selected, view.targetId,
        boxes && preview ? { boxes, kind: preview.kind, valid: !previewConstructionError(state, boxes, preview.kind) } : undefined,
        selection?.kind === 'select' && selection.boxed && !preview && controls.mode === 'select'
          ? { ...selection, candidates: boxedCrew(selection.from, selection.to, selection.militaryOnly) } : undefined, hoveredTarget.current, positions)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [state])

  useEffect(() => {
    function updateModifiers(event: globalThis.KeyboardEvent) {
      if (aim.current) aim.current.attackMove = event.ctrlKey || event.metaKey
    }
    window.addEventListener('keydown', updateModifiers)
    window.addEventListener('keyup', updateModifiers)
    return () => {
      window.removeEventListener('keydown', updateModifiers)
      window.removeEventListener('keyup', updateModifiers)
    }
  }, [])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    function wheel(event: WheelEvent) {
      event.preventDefault()
      const bounds = element!.getBoundingClientRect()
      zoomAt(Math.exp(-event.deltaY * .0015), { x: event.clientX - bounds.left, y: event.clientY - bounds.top })
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [])

  const size = () => ({ width: canvas.current?.clientWidth ?? 0, height: canvas.current?.clientHeight ?? 0 })

  function zoomAt(factor: number, point?: Position, previousPoint = point) {
    const viewport = size()
    const anchor = point ?? { x: viewport.width / 2, y: viewport.height / 2 }
    const before = previousPoint ?? anchor
    setCamera(current => {
      const zoom = clampCamera({ ...current, zoom: current.zoom * factor }).zoom
      const x = (before.x - viewport.width / 2) / current.zoom - (anchor.x - viewport.width / 2) / zoom
      const y = (before.y - viewport.height / 2) / current.zoom - (anchor.y - viewport.height / 2) / zoom
      return clampCamera({ x: current.x + x, y: current.y + y, zoom })
    })
  }

  const relative = (event: { clientX: number; clientY: number }) => {
    const bounds = canvas.current?.getBoundingClientRect()
    return { x: event.clientX - (bounds?.left ?? 0), y: event.clientY - (bounds?.top ?? 0) }
  }
  const worldAt = (point: Position) => toWorld(point, camera, size(), state.terrain)

  function targetAt(point: Position) {
    const hit = pickActor(state, point, true)
    return hit?.item ? entity(state, hit.id) : state.terrain.sites.find(item => item.kind === 'landmark' && occupies(item, point))
  }

  function actorAt(point: Position) {
    const viewport = size()
    return pickActor(state, worldAt(point), false, {
      x: camera.x + (point.x - viewport.width / 2) / camera.zoom,
      y: camera.y + (point.y - viewport.height / 2) / camera.zoom,
    }, presentedPositions.current)
  }

  function nearbyUnit(point: Position) {
    const viewport = size()
    let closest = Infinity
    let unit: Operation['crew'][number] | undefined
    for (const candidate of state.crew) {
      const anchor = toScreen(presentedPositions.current.get(candidate.id) ?? candidate, camera, viewport, state.terrain)
      const height = (candidate.hp ? crewHeight : 19) * camera.zoom
      const dx = point.x - anchor.x
      const dy = point.y - (anchor.y - height / 2)
      if (Math.abs(dx) > Math.max(11, 10 * camera.zoom) || Math.abs(dy) > height / 2 + 4) continue
      const distance = dx * dx + dy * dy
      if (distance >= closest) continue
      closest = distance
      unit = candidate
    }
    return unit
  }

  function selectionAt(point: Position): SelectionHit | undefined {
    const unit = nearbyUnit(point)
    if (unit) return { unit: unit.id }
    const viewport = size()
    const threat = pickThreat(state, point, camera, viewport, presentedPositions.current)
    if (threat) return { asset: threat.id }
    const ground = worldAt(point)
    const actor = pickActor(state, ground, true, {
      x: camera.x + (point.x - viewport.width / 2) / camera.zoom,
      y: camera.y + (point.y - viewport.height / 2) / camera.zoom,
    }, presentedPositions.current, true)
    if (actor) return { asset: actor.id }

  }

  function boxedCrew(from: Position, to: Position, militaryOnly = false) {
    const viewport = size()
    return state.crew.filter(unit => {
      if (!unit.hp || militaryOnly && unit.role !== 'rifleman') return false
      const point = toScreen(presentedPositions.current.get(unit.id) ?? unit, camera, viewport, state.terrain)
      const y = point.y - crewHeight * camera.zoom / 2
      return point.x >= Math.min(from.x, to.x) && point.x <= Math.max(from.x, to.x)
        && y >= Math.min(from.y, to.y) && y <= Math.max(from.y, to.y)
    }).map(unit => unit.id)
  }

  function applySelection(ids: string[], event: Pick<PointerEvent, 'shiftKey' | 'ctrlKey' | 'metaKey'>) {
    setSelected(current => event.shiftKey ? [...new Set([...current, ...ids])]
      : event.ctrlKey || event.metaKey ? current.filter(id => !ids.includes(id))
        : multi && ids.length ? [...new Set([...current, ...ids])] : ids)
    if (ids.length || !event.shiftKey && !event.ctrlKey && !event.metaKey) setTargetId(undefined)
  }

  function contextualAction(point: Position, attackMove = false) {
    const world = worldAt(point)
    const threat = pickThreat(state, point, camera, size(), presentedPositions.current)
    const attackers = threat && state.crew.filter(unit => selected.includes(unit.id) && canAttack(state, unit)).map(unit => unit.id)
    if (threat) {
      return attackers?.length
        ? { kind: 'attack' as const, icon: 'attack', label: 'Attack', id: threat.id, threat, ids: attackers }
        : { kind: 'unavailable' as const, icon: 'attack', label: 'No available attackers', id: threat.id }
    }
    const actor = actorAt(point)
    const patient = actor?.unit ?? (!actor ? nearbyUnit(point) : undefined)
    const nurses = patient && selected.filter(id => canTreat(state, [id], patient))
    if (patient && nurses?.length) {
      return { kind: 'heal' as const, icon: 'kits', label: 'Treat', id: patient.id, patient, ids: nurses }
    }
    const target = actor?.item ? entity(state, actor.id) : targetAt(world)
    if (target?.kind === 'cache' && selected.length && cacheDepleted(state, target)) {
      return { kind: 'unavailable' as const, icon: 'supplies', label: target.name + ' is depleted', id: target.id }
    }
    const interaction = target && targetOrder(state, selected, target)
    if (interaction && target) {
      const labels: Partial<Record<typeof interaction.kind, [string, string]>> = {
        repair: ['Repair', 'repair'], build: ['Build', 'build'], haul: ['Gather', 'supplies'], deliver: ['Deliver', 'supplies'],
        survey: ['Survey', 'inspect'], sample: ['Collect sample', 'kits'], visit: careExercise && target.id === healAndProtect.patientDistrict ? ['Escort patient', 'kits'] : ['Visit', 'home'],
        habitat: ['Service habitat', 'inspect'], recover: ['Recover', 'kits'], activate: ['Activate', 'settings'], 'food-pickup': ['Deliver food', 'supplies'],
      }
      const [label, icon] = labels[interaction.kind] ?? ['Interact', 'order']
      return { kind: 'interact' as const, icon, label, id: target.id, target, interaction }
    }
    if (attackMove && selected.length) return { kind: 'advance' as const, icon: 'attack', label: 'Attack-move', id: undefined }
  }

  function resumeOperation() {
    if (!muted) fieldSound.unlock()
    setPauseAction(undefined)
    deploymentStarted.current = true
    setPaused(false)
  }

  function startOnOrder() {
    if (!pauseAction && !deploymentStarted.current && state.time === 0 && !ended) resumeOperation()
  }

  function issueAt(point: Position, queued = false, attackMove = false, single = false, attackTarget?: string) {
    const action = contextualAction(point, attackMove)
    const world = worldAt(point)
    const choose = (ids: string[]) => single ? ids.slice(0, 1) : ids
    if (mode === 'patrol' || mode === 'escort' || mode === 'scout') {
      const ally = mode === 'escort' ? nearbyUnit(point) : undefined
      if (assignFieldDuty(state, choose(selected), mode, world, ally?.id, queued)) {
        setMode('select')
        startOnOrder()
      }
      refresh(tick => tick + 1)
      return
    }
    if (action?.kind === 'unavailable' && !attackTarget && mode !== 'repair') {
      state.message = action.label + '.'
    } else if (attackTarget) {
      const eligible = selected.filter(id => state.crew.some(unit => unit.id === id && canAttack(state, unit)))
      attack(state, choose(eligible), { ...world, id: attackTarget }, queued)
    } else if (mode === 'attack') {
      if (action?.kind === 'attack') attack(state, choose(action.ids), action.threat, queued)
      else order(state, choose(selected), { x: Math.floor(world.x), y: Math.floor(world.y) }, undefined, queued, true)
    } else if (mode === 'repair' && (action?.kind !== 'interact' || action.interaction.kind !== 'repair' && action.interaction.kind !== 'build')) {
      state.message = 'Choose a damaged structure or foundation.'
    } else if (action?.kind === 'attack') attack(state, choose(action.ids), action.threat, queued)
    else if (action?.kind === 'heal') treat(state, choose(action.ids), action.patient, queued)
    else if (action?.kind === 'interact') {
      order(state, choose(action.interaction.ids), { x: Math.floor(world.x), y: Math.floor(world.y) }, action.target, queued)
      if (action.interaction.kind === 'repair' && state.message === 'Order assigned.') state.message = 'Repair ordered.'
      if (action.interaction.kind === 'repair' && state.message === 'Order queued.') state.message = 'Repair queued.'
    }
    else if (selected.length) order(state, choose(selected), { x: Math.floor(world.x), y: Math.floor(world.y) }, undefined, queued, action?.kind === 'advance')
    else command(world, undefined, queued)
    if (/ordered\.$|assigned\.$/i.test(state.message)) startOnOrder()
    refresh(tick => tick + 1)
  }

  function command(point: Position, target = targetAt(point), queued = mode === 'queue') {
    const tile = { x: Math.floor(point.x), y: Math.floor(point.y) }
    if (selected.length) {
      order(state, selected, tile, target, queued)
      if (state.message === 'Order assigned.') startOnOrder()
    }
    else {
      const facility = state.structures.find(item => item.id === targetId && complete(item))
      if (facility) setRally(state, facility, tile, target, queued)
    }
    refresh(tick => tick + 1)
  }

  function updateBlueprintPoint(point: Position) {
    const snapped = { x: Math.floor(point.x), y: Math.floor(point.y) }
    setBlueprint(current => current && (current.point.x !== snapped.x || current.point.y !== snapped.y)
      ? { ...current, point: snapped } : current)
  }

  function confirm(point: Position, queued = false, dragAnchor?: Position) {
    if (!blueprint) return
    const snapped = { x: Math.floor(point.x), y: Math.floor(point.y) }
    const anchor = blueprint.wallAnchor ?? dragAnchor
    if (blueprint.kind === 'barrier' && !anchor) {
      setBlueprint({ ...blueprint, point: snapped, wallAnchor: snapped })
      return
    }
    const error = anchor && blueprint.kind === 'barrier'
      ? placeWall(state, anchor, snapped, selected, queued)
      : place(state, blueprint.kind, foundation(blueprint.kind, snapped, blueprint.facing), selected, queued)
    state.message = error || 'Foundation placed. Builders are on their way.'
    if (!error) {
      const end = anchor && blueprint.kind === 'barrier' ? wallEndpoint(anchor, snapped) : undefined
      setBlueprint(queued ? { ...blueprint, point: end ?? snapped, wallAnchor: end } : undefined)
      startOnOrder()
    }
    refresh(tick => tick + 1)
  }

  function begin(kind: BuildingKind) {
    if (buildAvailability(state, kind) || !state.crew.some(unit => selected.includes(unit.id) && canBuild(unit, kind) && !unit.retreat)) return
    setCard(undefined)
    setMode('select')
    const nearBase = baseTerritory(state)?.center ?? origin
    const candidates = [{ x: Math.floor(nearBase.x) - 8, y: Math.floor(nearBase.y) - 2 }]
    for (const distance of [5, 7, 9]) {
      for (let angle = 0; angle < 8; angle++) {
        candidates.push({ x: Math.floor(nearBase.x + Math.cos(angle * Math.PI / 4) * distance), y: Math.floor(nearBase.y + Math.sin(angle * Math.PI / 4) * distance) })
      }
    }
    const point = candidates.find(candidate => !placementError(state, foundation(kind, candidate, false), kind)) ?? candidates[0]
    setBlueprint({ kind, facing: 0, point })
  }

  function clearAim() {
    aim.current = undefined
    if (hoverKey.current) {
      hoverKey.current = ''
      setHover(undefined)
    }
  }

  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.pointerType === 'mouse' && event.button > 2) return
    if (event.button === 2 && gesture.current?.boxed) {
      gesture.current = undefined
      recentClick.current = undefined
      return
    }
    clearAim()
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = relative(event)
    if (event.pointerType === 'touch') {
      touches.current.set(event.pointerId, point)
      if (touches.current.size === 2) {
        gesture.current = undefined
        pinch.current = touchFrame()
        return
      }
    }
    const kind = event.button === 2 ? 'right' : event.button === 1 || mode === 'pan' ? 'pan' : 'select'
    gesture.current = { id: event.pointerId, from: point, to: point, kind, x: camera.x, y: camera.y,
      hit: kind === 'select' && mode === 'select' && !blueprint ? selectionAt(point) : undefined,
      attackTarget: kind === 'right' && !blueprint && mode !== 'repair' && selected.length > 0
        ? pickThreat(state, point, camera, size(), presentedPositions.current)?.id : undefined }
  }

  function touchFrame() {
    const [a, b] = [...touches.current.values()]
    if (!a || !b) return
    return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) }
  }

  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const point = relative(event)
    if (touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, point)
      const next = touchFrame()
      if (next && pinch.current) {
        zoomAt(next.distance / Math.max(1, pinch.current.distance), next.center, pinch.current.center)
        pinch.current = next
        return
      }
    }
    if (blueprint && (!gesture.current || gesture.current.kind === 'select')) updateBlueprintPoint(worldAt(point))
    const start = gesture.current
    if (!start || start.id !== event.pointerId) {
      if (event.pointerType === 'mouse' && !blueprint) aim.current = { point, attackMove: event.ctrlKey || event.metaKey }
      return
    }
    start.to = point
    start.militaryOnly = event.altKey
    if (start.kind === 'select' && !start.boxed && Math.hypot(point.x - start.from.x, point.y - start.from.y) >= dragThreshold) {
      start.boxed = true
      if (blueprint?.kind === 'barrier' && !blueprint.wallAnchor) {
        const anchor = worldAt(start.from)
        const wallAnchor = { x: Math.floor(anchor.x), y: Math.floor(anchor.y) }
        setBlueprint(current => current?.kind === 'barrier' && !current.wallAnchor ? { ...current, wallAnchor } : current)
      }
    }
    if (start.kind === 'right' && Math.hypot(point.x - start.from.x, point.y - start.from.y) > rightDragThreshold) start.kind = 'pan'
    if (start.kind === 'pan') pendingCamera.current = clampCamera({ ...camera,
      x: start.x - (point.x - start.from.x) / camera.zoom, y: start.y - (point.y - start.from.y) / camera.zoom })
  }

  function release(event: PointerEvent<HTMLCanvasElement>, canceled = false) {
    touches.current.delete(event.pointerId)
    if (touches.current.size < 2) pinch.current = undefined
    const start = gesture.current
    if (start?.id !== event.pointerId) return
    gesture.current = undefined
    if (canceled) { pendingCamera.current = undefined; return }
    if (start.kind === 'pan') {
      if (pendingCamera.current) setCamera(pendingCamera.current)
      pendingCamera.current = undefined
      return
    }
    const point = relative(event)
    const world = worldAt(point)
    if (start.kind === 'right') {
      if (blueprint) { setBlueprint(undefined); return }
      issueAt(start.from, event.shiftKey || mode === 'queue', event.ctrlKey || event.metaKey, event.altKey, start.attackTarget)
      if (mode === 'attack' || mode === 'repair') setMode('select')
      return
    }
    if (blueprint) {
      const dragAnchor = blueprint.kind === 'barrier' && Math.hypot(point.x - start.from.x, point.y - start.from.y) > dragThreshold
        ? worldAt(start.from) : undefined
      confirm(world, event.shiftKey, dragAnchor)
      return
    }
    if (mode === 'attack' || mode === 'order' || mode === 'queue' || mode === 'repair' || mode === 'patrol' || mode === 'escort' || mode === 'scout') {
      issueAt(point, mode === 'queue' || event.shiftKey, event.ctrlKey || event.metaKey, event.altKey)
      if (mode !== 'queue' && mode !== 'patrol' && mode !== 'escort' && mode !== 'scout') setMode('select')
      return
    }
    if (start.boxed || Math.hypot(point.x - start.from.x, point.y - start.from.y) >= dragThreshold) {
      recentClick.current = undefined
      const ids = boxedCrew(start.from, point, event.altKey)
      const viewport = size()
      const assets = state.structures.filter(item => {
        const p = toScreen({ x: item.x + item.width / 2, y: item.y + item.height / 2 }, camera, viewport, state.terrain)
        return p.x >= Math.min(point.x, start.from.x) && p.x <= Math.max(point.x, start.from.x)
          && p.y >= Math.min(point.y, start.from.y) && p.y <= Math.max(point.y, start.from.y)
      })
      applySelection(ids, event)
      if (!ids.length && !event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
        setTargetId((assets.find(item => item.kind === 'lantern' || item.kind === 'gate' || item.kind === 'barrier') ?? assets[0])?.id)
      }
      return
    }
    const lastClick = recentClick.current
    const repeat = lastClick && event.timeStamp - lastClick.at < 500
      && Math.hypot(point.x - lastClick.point.x, point.y - lastClick.point.y) < 8
    const hit = repeat ? lastClick.hit : start.hit ?? selectionAt(point)
    if (hit && 'unit' in hit) {
      const unit = state.crew.find(item => item.id === hit.unit)
      if (!unit) return
      const last = recentClick.current
      const now = event.timeStamp
      const repeated = last && 'unit' in last.hit && last.hit.unit === unit.id
        && now - last.at < 500 && Math.hypot(point.x - last.point.x, point.y - last.point.y) < 8
      const count = repeated ? last.count + 1 : 1
      recentClick.current = { hit, at: now, point, count }
      const viewport = size()
      const ids = count === 1 || !unit.hp ? [unit.id] : state.crew.filter(other => {
        if (!other.hp || other.role !== unit.role) return false
        if (event.altKey) return true
        const p = toScreen(presentedPositions.current.get(other.id) ?? other, camera, viewport, state.terrain)
        return p.x >= 0 && p.x <= viewport.width && p.y >= 0 && p.y <= viewport.height
      }).map(other => other.id)
      applySelection(ids, event)
      return
    }
    recentClick.current = undefined
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    if (!hit && selected.length && groundMoves) { issueAt(point, false, false, event.altKey); return }
    applySelection([], event)
    setTargetId(hit && 'asset' in hit ? hit.asset : undefined)
  }

  function focusPoint(point: Position) {
    setCamera(current => clampCamera({ ...project(point, state.terrain), zoom: current.zoom }))
  }

  function selectAll() {
    setSelected(state.crew.filter(unit => unit.hp > 0).map(unit => unit.id))
    setTargetId(undefined)
  }

  function chooseGroup(key: string, center = false) {
    const ids = groups.current.get(key) ?? []
    setSelected(ids)
    setTargetId(undefined)
    if (center) {
      const units = state.crew.filter(unit => ids.includes(unit.id))
      if (units.length) focusPoint({ x: units.reduce((sum, unit) => sum + unit.x, 0) / units.length,
        y: units.reduce((sum, unit) => sum + unit.y, 0) / units.length })
    }
  }

  function moveMinimap(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    focusPoint({ x: (event.clientX - bounds.left) * mapSize / bounds.width, y: (event.clientY - bounds.top) * mapSize / bounds.height })
  }

  function keyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    const key = event.key.toLowerCase()
    const directions: Record<string, Position> = {
      arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 }, arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
      arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 },
    }
    if ((event.ctrlKey || event.metaKey) && key === 'a' && !event.altKey) {
      selectAll()
      event.preventDefault()
      return
    }
    if ((event.ctrlKey || event.metaKey) && !/^[1-9]$/.test(key) || event.altKey) return
    const direction = directions[key]
    if (key === 'h' && selected.length && !blueprint) stopOrders(state, selected)
    else if (direction) {
      if (blueprint) setBlueprint({ ...blueprint, point: { x: blueprint.point.x + direction.x, y: blueprint.point.y + direction.y } })
      else setCamera(clampCamera({ ...camera, x: camera.x + direction.x * 55 / camera.zoom, y: camera.y + direction.y * 55 / camera.zoom }))
    } else if (key === ' ' && !event.repeat) { if (paused) resumeOperation(); else setPaused(true) }
    else if (key === 'home') focusPoint(origin)
    else if (key === 'f') {
      const focus = state.crew.find(unit => selected.includes(unit.id)) ?? (targetId && entity(state, targetId))
      if (focus) focusPoint(focus)
    } else if (key === '+' || key === '=') zoomAt(1.2)
    else if (key === '-') zoomAt(1 / 1.2)
    else if (key === 'b' && selected.some(id => state.crew.some(unit => unit.id === id && canBuild(unit)))) {
      focusBuildCatalog()
    } else if (key === 't' && !blueprint && state.crew.some(unit => selected.includes(unit.id) && canAttack(state, unit))) {
      setMode('attack')
    } else if (key === 'j' && !blueprint && state.crew.some(unit => selected.includes(unit.id) && canBuild(unit))) {
      setMode('repair')
    } else if (key === 'o' && !blueprint && (selected.length || targetId)) {
      setMode(event.shiftKey ? 'queue' : 'order')
    } else if (key === 'r' && blueprint) setBlueprint({ ...blueprint, facing: nextFacing(blueprint.facing) })
    else if (key === 'enter' && blueprint) confirm(blueprint.point, event.shiftKey)
    else if (key === 'enter' && (mode === 'order' || mode === 'queue' || mode === 'attack' || mode === 'repair' || mode === 'patrol' || mode === 'escort' || mode === 'scout')) {
      const viewport = size()
      const point = { x: viewport.width / 2, y: viewport.height / 2 }
      issueAt(point, mode === 'queue' || event.shiftKey)
      if (mode !== 'queue' && mode !== 'patrol' && mode !== 'escort' && mode !== 'scout') setMode('select')
    } else if (/^[1-9]$/.test(key)) {
      if (event.ctrlKey || event.metaKey) groups.current.set(key, selected)
      else if (!event.repeat) {
        const now = performance.now()
        chooseGroup(key, lastGroup.current?.key === key && now - lastGroup.current.time < 420)
        lastGroup.current = { key, time: now }
      }
    } else return
    event.preventDefault()
  }

  function clearSelection() {
    recentClick.current = undefined
    gesture.current = undefined
    clearAim()
    setSelected([])
    setTargetId(undefined)
    setActionOpen(undefined)
    setCard(undefined)
    setBlueprint(undefined)
    setMode('select')
  }

  function escapeField(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || settingsOpen) return
    if (pauseAction) setPauseAction(undefined)
    else if (indexOpen) setIndexOpen(false)
    else if (briefing) setBriefing(false)
    else if (blueprint) setBlueprint(undefined)
    else if (mode !== 'select') setMode('select')
    else if (gesture.current?.boxed) { gesture.current = undefined; recentClick.current = undefined }
    else clearSelection()
    event.preventDefault()
  }

  function focusBuildCatalog() {
    buildCatalog.current?.querySelector<HTMLButtonElement>('button[aria-disabled="false"]')?.focus()
  }

  function catalogControl(entry: CatalogEntry, unavailable?: string) {
    function show(button: HTMLButtonElement) {
      const rect = button.getBoundingClientRect()
      setCard({ entry, unavailable, left: Math.max(8, Math.min(rect.left, window.innerWidth - 303)), bottom: window.innerHeight - rect.top + 8 })
    }
    return {
      onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => show(event.currentTarget),
      onPointerLeave: (event: PointerEvent<HTMLButtonElement>) => { if (event.currentTarget !== document.activeElement) setCard(undefined) },
      onFocus: (event: { currentTarget: HTMLButtonElement }) => show(event.currentTarget),
      onBlur: () => setCard(undefined),
      'aria-describedby': card?.entry.kind === entry.kind && card.entry.id === entry.id ? 'field-catalog-tooltip' : undefined,
    }
  }

  const target = targetId ? entity(state, targetId) : undefined
  const selectedThreat = targetId && hostileTarget(state, targetId)
  const outpostSelected = selectedThreat && selectedThreat.id === hostileOutpost.id
  const outpost = state.outpost?.hp ? state.outpost : undefined
  const facility = target && 'queue' in target ? target : undefined
  const activeResearch = facility?.research
  const kitTreatment = facility && clinicKitTreatment(state, facility)
  const vaccination = facility?.hospital ? vaccinationPreview(state, facility) : undefined
  const salvageMaterials = facility ? salvageValue(state, facility) : 0
  const rosterQuery = query.trim().toLowerCase()
  const visibleCrew = state.crew.filter(unit => roles[unit.role].name.toLowerCase().includes(rosterQuery))
  const visibleFacilities = state.structures.filter(item => facilityName(item).toLowerCase().includes(rosterQuery))
  const selectedUnits = state.crew.filter(unit => selected.includes(unit.id))
  const builder = selectedUnits.some(unit => canBuild(unit) && !unit.retreat)
  const attacker = selectedUnits.some(unit => canAttack(state, unit))
  const sites = [...state.terrain.sites.filter(site => site.kind !== 'tree' && site.kind !== 'prop' && (site.kind !== 'cache' || isCharted(state.explored, site))), ...state.cargo]
  const materialBreakdown = `${state.materialStock.timber} Timber · ${state.materialStock.stone} Stone · ${state.materialStock.metal} Metal · ${mixedMaterials(state)} Mixed`
  const reserved = [0, state.stock[1] - availableSupplies(state), state.stock[2] - availableKits(state)]
  const incomingStone = state.crew.reduce((total, unit) => total + (unit.load?.material === 'stone' ? unit.load.amount : 0), 0)
  const incoming = state.crew.reduce((total, unit) => {
    if (unit.load) total[unit.load.resource] += unit.load.amount
    return total
  }, [0, 0, 0, 0])
  const layout = layouts[state.terrain.layout]
  const mapRelief = useMemo(() => state.terrain.tiles.map((tile, index) =>
    tile === 'marsh' || tile === 'shore' || tile === 'slope' || state.terrain.grades[index] > 2.4
      ? `M${index % mapSize} ${Math.floor(index / mapSize)}h1v1h-1z` : '').join(''), [state.terrain])
  const mapExploration = useMemo(() => {
    let path = `M0 0h${mapSize}v${mapSize}H0z`
    for (const { x, y, width, height } of chartedRuns(state.explored)) {
      path += `M${x} ${y}h${width}v${height}h-${width}z`
    }
    return path
  }, [state.explored, state.explored.size])
  const mapWoods = useMemo(() => Array.from(state.terrain.woodland, index =>
    `M${index % mapSize} ${Math.floor(index / mapSize)}h1v1h-1z`).join(''), [state.terrain])
  const unitActions = [
    { label: 'Gather supplies', glyph: 'supplies' as const, enabled: selectedUnits.some(canGather),
      matches: (site: (typeof sites)[number]) => site.kind === 'cache' || site.kind === 'cargo' },
    { label: 'Survey site', glyph: 'inspect' as const, enabled: selectedUnits.some(canSurvey),
      matches: (site: (typeof sites)[number]) => site.kind === 'survey' },
    { label: careExercise ? 'Escort patient' : 'Visit district', glyph: 'kits' as const,
      enabled: selectedUnits.some(unit => unit.hp && (unit.role === 'nurse' || !careExercise && unit.role === state.prevention.lead)),
      matches: (site: (typeof sites)[number]) => careExercise ? site.id === healAndProtect.patientDistrict : site.kind === 'home' || site.kind === state.prevention.site },
  ].filter(action => action.enabled)
  const mapRoutes = useMemo(() => state.terrain.tiles.map((tile, index) => tile === 'road' || tile === 'bridge' ? `M${index % mapSize} ${Math.floor(index / mapSize)}h1v1h-1z` : '').join(''), [state.terrain])
  const mapWater = useMemo(() => state.terrain.tiles.map((tile, index) =>
    tile === 'water' ? `M${index % mapSize} ${Math.floor(index / mapSize)}h1v1h-1z` : '').join(''), [state.terrain])
  const viewport = size()
  const mapView = [{ x: 0, y: 0 }, { x: viewport.width, y: 0 }, { x: viewport.width, y: viewport.height }, { x: 0, y: viewport.height }]
    .map(point => worldAt(point)).map(point => `${point.x},${point.y}`).join(' ')
  const time = Math.floor(state.time)
  const lead = selectedUnits[0]
  const surveyed = state.surveyed.length
  const surveyCount = sites.filter(site => site.kind === 'survey').length
  const protectedCount = state.districts.filter(district => districtProtected(state, district)).length
  const commandPost = state.structures.find(item => item.kind === 'command' && complete(item))
  const clinic = state.structures.find(item => (item.kind === 'clinic' || item.kind === 'annex' && item.active) && complete(item))
  const wave = swarmSchedule(state)
  const defenseClinic = protectedClinic(state)
  const patientHome = careExercise ? sites.find(site => site.id === healAndProtect.patientDistrict) : undefined
  const patientAtClinic = careExercise && (state.served > 0 || state.structures.some(item => item.patients > 0))
  const holdingSeconds = careExercise ? healAndProtect.defenseSeconds : 90
  const shelter = threatenedShelter(state)
  const flying = field.threat.art === 'mosquito' || field.threat.art === 'tsetse'
  const threatName = flying ? 'Swarm' : 'Wraiths'
  const threatActive = state.wraiths.length > 0
  const untilWave = wave ? Math.max(0, Math.ceil(wave.next - state.time)) : 0
  const editableRaid = !ended && Boolean(field.trainingMap && wave)
  const showRaid = !ended && wave && (wave.exposed.length > 0 || threatActive)
  const raidTime = `${Math.floor(untilWave / 60)}:${String(untilWave % 60).padStart(2, '0')}`
  function cursorPosition(point: Position) {
    return { left: Math.max(2, Math.min(point.x + 15, size().width - 112)), top: Math.max(4, point.y - 30) }
  }

  sampleAim.current = () => {
    const pointer = aim.current
    const ally = pointer && mode === 'escort' ? nearbyUnit(pointer.point) : undefined
    const duty = mode === 'patrol' ? { label: 'Patrol', icon: 'order', id: undefined }
      : mode === 'escort' ? { label: 'Escort', icon: 'crew', id: ally?.id }
        : mode === 'scout' ? { label: 'Scout', icon: 'inspect', id: undefined } : undefined
    const action = pointer && selected.length > 0 && !blueprint && mode !== 'pan'
      ? contextualAction(pointer.point, pointer.attackMove) : undefined
    const visible = duty ?? (mode === 'attack' && action?.kind !== 'attack'
      || mode === 'repair' && (action?.kind !== 'interact' || !['repair', 'build'].includes(action.interaction.kind))
      ? undefined : action)
    const underPointer = pointer && !visible && !gesture.current && mode === 'select' && !blueprint ? selectionAt(pointer.point) : undefined
    hoveredTarget.current = visible?.id ?? (underPointer && ('unit' in underPointer ? underPointer.unit : underPointer.asset))
      ?? state.crew.find(unit => selected.includes(unit.id) && unit.task?.kind === 'attack')?.task?.target
    const key = visible ? visible.label + ':' + (visible.id ?? '') : ''
    if (key !== hoverKey.current) {
      hoverKey.current = key
      setHover(visible ? { label: visible.label, icon: visible.icon } : undefined)
    }
    if (pointer && cursorOrder.current && visible) {
      const position = cursorPosition(pointer.point)
      cursorOrder.current.style.left = position.left + 'px'
      cursorOrder.current.style.top = position.top + 'px'
    }
  }
  const territory = baseTerritory(state)
  const buildBoxes = blueprint && (blueprint.wallAnchor
    ? wallFootprints(state, blueprint.wallAnchor, blueprint.point)
    : [foundation(blueprint.kind, blueprint.point, blueprint.facing)])
  const buildProblem = blueprint && buildBoxes && previewConstructionError(state, buildBoxes, blueprint.kind)
  const wallMaterials = blueprint?.wallAnchor ? constructionCost('barrier', buildBoxes ?? [])[0] : 0
  const focusObjective = (point: Position) => { focusPoint(point); canvas.current?.focus() }
  const objectives = careExercise ? [
    { icon: 'build', label: 'Open a Clinic', detail: clinic ? 'Ready for admission' : 'Build near the Command Post', done: !!clinic, point: clinic ?? origin },
    { icon: 'crew', label: 'Escort the patient', detail: patientAtClinic ? 'Admitted' : 'Send a Nurse to the west dwelling', done: patientAtClinic, point: patientAtClinic ? clinic : patientHome },
    { icon: 'kits', label: 'Complete care', detail: state.served ? 'Patient discharged' : 'Keep a Nurse near the Clinic', done: state.served > 0, point: clinic },
    { icon: 'attack', label: 'Defend the Clinic', detail: `${Math.floor(state.hold)}/${holdingSeconds}s`, done: state.hold >= holdingSeconds, point: defenseClinic },
  ] : [
    { icon: 'build', label: 'Command Post', detail: commandPost ? 'Base perimeter secured' : 'Restore the Command Post', done: !!commandPost, point: commandPost ?? origin },
    { icon: 'inspect', label: 'Survey the districts', detail: `${surveyed}/${surveyCount} sites mapped`, done: surveyed >= surveyCount, point: sites.find(site => site.kind === 'survey' && !state.surveyed.includes(site.id)) },
    ...(state.prevention.evidence ? [{ icon: 'kits', label: 'Collect evidence', detail: `${state.confirmed.length}/${surveyCount} samples analyzed`, done: state.confirmed.length >= surveyCount, point: sites.find(site => site.kind === 'survey' && !state.confirmed.includes(site.id)) }] : []),
    { icon: 'kits', label: 'Open a clinic', detail: clinic ? 'Referral care available' : 'Build a clinic for referrals', done: !!clinic, point: clinic ?? origin },
    { icon: 'home', label: 'Protect the districts', detail: `${protectedCount}/${state.districts.length} protected`, done: protectedCount === state.districts.length, point: sites.find(site => state.districts.some(district => district.id === site.id && !districtProtected(state, district))) },
  ]
  return <section className={styles.field} aria-labelledby="operation-heading" data-quiet={reducedMotion || undefined} onKeyDown={escapeField}>
    <header className={styles.header}>
      <button type="button" onClick={onClose} aria-label="Return to map" title="Return to map"><FieldGlyph name="back" /></button>
      <div className={styles.identity}>
        <h1 id="operation-heading" ref={heading} tabIndex={-1}>{field.title}</h1>
        <span>{field.location}</span>
      </div>
      <div className={styles.stock} aria-label="Field inventory">
        {(['Materials', 'Supplies', 'Kits'] as const).map((label, index) => {
          const detail = [
            index === 0 && materialBreakdown,
            incoming[index] > 0 && '+' + incoming[index] + ' carried',
            reserved[index] > 0 && reserved[index] + ' reserved for treatment',
          ].filter(Boolean).join(' · ')
          return <InventoryItem key={label} icon={label.toLowerCase()} label={label} value={state.stock[index]} detail={detail} incoming={incoming[index]} />
        })}
        <InventoryItem icon="boulder" label="Stone" value={state.materialStock.stone}
          detail={'Included in Materials' + (incomingStone ? ' · +' + incomingStone + ' carried' : '')} incoming={incomingStone} />
        <InventoryItem icon="inspect" label="Lab findings" value={state.confirmed.length} />
        <InventoryItem icon="crew" label="Crew capacity" value={state.crew.length + '/' + capacity(state)} />
      </div>
      {showRaid && <button type="button" className={styles.raidClock} data-active={threatActive}
        onClick={() => focusObjective(wave.source)} title="View enemy entry"
        aria-label={(wave.exposed.length ? 'Next raid in ' + raidTime : threatName + ' active') + ' · View enemy entry'}>
        <FieldGlyph name="attack" /><span><small>{paused || settingsOpen ? 'Raid paused' : threatActive ? state.wraiths.length + ' hostile · next' : 'Next raid'}</small>
          <strong>{wave.exposed.length ? raidTime : state.wraiths.length + ' hostile'}</strong></span>
      </button>}
      <time className={styles.clock} aria-label="Operation time"><FieldGlyph name="clock" />{Math.floor(time / 60)}:{String(time % 60).padStart(2, '0')}</time>
      <button type="button" onClick={() => { if (paused) resumeOperation(); else setPaused(true) }} disabled={ended} aria-label={paused ? !deploymentStarted.current ? 'Begin operation' : 'Resume operation' : 'Pause operation'}
        title={paused ? !deploymentStarted.current ? 'Begin operation (Space)' : 'Resume operation (Space)' : 'Pause operation (Space)'}>
        <FieldGlyph name={paused ? 'play' : 'pause'} />
      </button>
      <button type="button" aria-label="Change simulation speed" title="Change simulation speed" onClick={() => setSpeed(speed === 1 ? .75 : speed === .75 ? .5 : speed === .5 ? 1 : .75)}>{speed}×</button>
      <button type="button" aria-label="Briefing" title={field.title + ' · Briefing'} aria-expanded={briefing} onClick={() => { setIndexOpen(false); setBriefing(!briefing) }}><FieldGlyph name="briefing" /></button>
      <button type="button" aria-label="Field index" title="Field index" aria-expanded={indexOpen}
        onClick={() => { setBriefing(false); setIndexOpen(!indexOpen) }}><FieldGlyph name="inspect" /></button>
      <button type="button" aria-label="Clear selection" title="Clear selection (Esc)" disabled={!selected.length && !targetId && !blueprint}
        onClick={clearSelection}>×</button>
      <button type="button" aria-label="Settings" title="Settings" aria-haspopup="dialog" ref={settingsButton}
        onClick={() => {
          setRaidDelayDraft(String(Math.max(untilWave, practiceRaidDelay.min)))
          setRaidDelaySaved(false)
          setSettingsOpen(true)
        }}><FieldGlyph name="settings" /></button>
    </header>
    <div className={styles.fieldAudio} role="group" aria-label="Battle audio">
      <Ambience track={battleTrack} scope="battle" suspended={muted || paused || settingsOpen || ended} />
      <button type="button" className={styles.masterAudio} aria-label="Mute all battle audio" aria-pressed={muted}
        title={muted ? 'Unmute all battle audio' : 'Mute all battle audio'} onClick={() => {
          const next = !muted
          setMuted(next)
          if (next) fieldSound.silence()
          else fieldSound.unlock()
          try { localStorage.setItem(battleAudioKey, next ? 'off' : 'on') }
          catch { /* The current operation can still use the preference. */ }
        }}>
        {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
        <span>All audio</span>
      </button>
    </div>
    <div className={styles.layout}>
      <div className={styles.stage} data-action={hover?.label} data-mode={mode} data-building={!!blueprint} data-edges={hoveredEdges}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse') return
          const bounds = event.currentTarget.getBoundingClientRect()
          const x = event.clientX - bounds.left
          const y = event.clientY - bounds.top
          const horizontal = x < 28 ? 'left' : x > bounds.width - 28 ? 'right' : ''
          const vertical = y < 28 ? 'top' : y > bounds.height - 28 ? 'bottom' : ''
          setHoveredEdges([horizontal, vertical].filter(Boolean).join(' '))
          const direction = {
            x: horizontal === 'left' ? -1 : horizontal === 'right' ? 1 : 0,
            y: vertical === 'top' ? -1 : vertical === 'bottom' ? 1 : 0,
          }
          edgeDirection.current = edgePan && event.target === canvas.current && (direction.x || direction.y) ? direction : undefined
        }}
        onPointerLeave={() => { edgeDirection.current = undefined; setHoveredEdges(''); clearAim() }}>
        <canvas ref={canvas} tabIndex={0} aria-label="Field terrain. Use the crew and site lists to issue orders with the keyboard."
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerLeave={() => clearAim()} onPointerUp={event => release(event)}
          onPointerCancel={event => release(event, true)} onLostPointerCapture={event => release(event, true)}
          onContextMenu={event => {
            event.preventDefault()
            if (gesture.current?.boxed) { gesture.current = undefined; recentClick.current = undefined }
          }}
          onDragOver={event => { if (blueprint) { event.preventDefault(); updateBlueprintPoint(worldAt(relative(event))) } }}
          onDrop={event => { event.preventDefault(); confirm(worldAt(relative(event)), event.shiftKey) }}
          onKeyDown={keyDown} />
        {edges.map(({ side, x, y }) => <button type="button" key={side} className={styles.edgeArrow}
          data-side={side} aria-label={`Pan camera ${side}`} title={`Pan ${side}`}
          onPointerEnter={() => { edgeDirection.current = undefined }}
          onClick={() => setCamera(current => clampCamera({ ...current, x: current.x + x * 260 / current.zoom, y: current.y + y * 260 / current.zoom }))}>
          <FieldGlyph name="edge" />
        </button>)}
        <section className={styles.objectives} aria-label="Primary objectives">
          <h2><FieldGlyph name="inspect" /> Primary objectives</h2>
          {objectives.map(objective => <button type="button" key={objective.label}
            onClick={() => {
              if (objective.point) focusObjective(objective.point)
              if (objective.label === 'Command Post' && commandPost) { setSelected([]); setTargetId(commandPost.id) }
            }} disabled={!objective.point}
            className={styles.objective} data-complete={objective.done}>
            <span className={styles.check} aria-label={objective.done ? 'Complete' : 'Incomplete'}>{objective.done ? '✓' : ''}</span>
            <FieldGlyph name={objective.icon} />
            <span><strong>{objective.label}</strong><small>{objective.detail}</small></span>
          </button>)}
          {!careExercise && state.hold > 0 && <p className={styles.hold}>Hold stability <progress max={90} value={state.hold} /> {Math.floor(state.hold)}/90s</p>}
        </section>
        {showRaid && threatActive && <button type="button" className={styles.warning}
          data-active={threatActive} onClick={() => focusObjective(wave.source)}>
          <FieldGlyph name="attack" />
          <span><strong>{threatName + ' inbound'}</strong>
            <small>Defend {defenseClinic ? 'the Clinic' : shelter ? 'the west district shelter' : commandPost ? 'the Command Post' : 'the staging area'}{threatActive ? ' · ' + state.wraiths.length + ' active' : ''}</small>
            <small>East approach · View enemy entry</small></span>
        </button>}
        {!ended && paused && !settingsOpen && <section className={styles.deployment} aria-labelledby="field-pause-title">
          <header className={styles.pauseHeading}>
            <FieldGlyph name="pause" />
            <h2 id="field-pause-title">Game paused</h2>
          </header>
          {pauseAction ? <>
            <p>{pauseAction === 'restart' ? 'Start this deployment over at the current difficulty?' : 'End this deployment and open the evacuation report?'}</p>
            <div className={styles.pauseConfirm}>
              <button type="button" className={styles.pauseButton} onClick={() => setPauseAction(undefined)}><FieldGlyph name="back" />Cancel</button>
              <button type="button" className={styles.pauseButton} data-tone={pauseAction === 'stop' ? 'danger' : 'primary'} onClick={() => {
                if (pauseAction === 'restart') onRestart(state.difficulty)
                else {
                  evacuate(state)
                  setPauseAction(undefined)
                  setBriefing(false)
                  setIndexOpen(false)
                  clearSelection()
                }
              }}>{pauseAction === 'restart' ? <span className={styles.restartGlyph} aria-hidden="true" /> : <FieldGlyph name="stop" />}
                {pauseAction === 'restart' ? 'Confirm restart' : 'Confirm stop'}</button>
            </div>
          </> : <>
            <button type="button" className={`${styles.pauseButton} ${styles.pauseResume}`} data-tone="primary" onClick={resumeOperation}>
              <FieldGlyph name="play" /><span><strong>Resume</strong><small>Click to continue</small></span>
            </button>
            <div className={styles.pauseActions}>
              <button type="button" className={styles.pauseButton} onClick={() => setPauseAction('restart')}>
                <span className={styles.restartGlyph} aria-hidden="true" />Restart
              </button>
              <button type="button" className={styles.pauseButton} data-tone="danger" onClick={() => setPauseAction('stop')}>
                <FieldGlyph name="stop" />Stop
              </button>
              <button type="button" className={styles.pauseButton} onClick={onClose}>
                <FieldGlyph name="map" />Return to map
              </button>
            </div>
          </>}
        </section>}
        {hover && aim.current && <div ref={cursorOrder} className={styles.cursorOrder} data-action={hover.label}
          style={cursorPosition(aim.current.point)}>
          <FieldGlyph name={hover.icon} />{hover.label}
        </div>}
        <p role="status" data-raid-active={threatActive} className={/block|needs|could not|unreachable|flood|breached|destroyed|disabled|depleted|down|No selected|No builder|Choose|Insufficient/i.test(state.message) ? styles.feedback : styles.srOnly}>{state.message}</p>
        {blueprint && <div className={styles.placement} data-valid={!buildProblem}>
          <FieldGlyph name="build" /> <span><strong>{buildings[blueprint.kind].name}</strong>
          <small>{blueprint.wallAnchor ? `${buildBoxes?.length ?? 0} segments · ${wallMaterials} materials · ${wallMaterials > state.stock[0]
            ? `Need ${wallMaterials - state.stock[0]} more` : buildProblem ?? 'Click end · Shift continues'}`
            : buildProblem ?? (blueprint.kind === 'barrier' ? 'Click the start or drag a run'
              : blueprint.kind === 'gate' ? 'Dry road · Crew passage'
                : entranceLabels[blueprint.facing] + ' · R rotates')}</small></span>
        </div>}
        {(mode === 'order' || mode === 'queue' || mode === 'attack') && <div className={styles.reticle} aria-hidden="true">+</div>}
      </div>
      <div className={styles.dock} aria-label="Field command dock">
        <div className={styles.mapBay}>
        <div className={styles.mapTools} aria-label="Minimap controls">
          <button type="button" onClick={() => zoomAt(1 / 1.2)} aria-label="Zoom out"><FieldGlyph name="zoomOut" /></button>
          <button type="button" onClick={() => zoomAt(1.2)} aria-label="Zoom in"><FieldGlyph name="zoomIn" /></button>
          <button type="button" onClick={() => setCamera(initialCamera(state.terrain))} aria-label="Reset camera"><FieldGlyph name="home" /></button>
        </div>
        <div className={styles.minimapFrame} aria-hidden="true" />
        <svg className={styles.minimap} viewBox={`0 0 ${mapSize} ${mapSize}`} aria-label="Minimap" role="group"
          onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); moveMinimap(event) }}
          onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) moveMinimap(event) }}>
          <defs><radialGradient id="field-survey-paper"><stop stopColor="#6f7047" /><stop offset="1" stopColor="#343d30" /></radialGradient></defs>
          <rect width={mapSize} height={mapSize} fill="url(#field-survey-paper)" />
          <path d={mapRelief} fill="#9a8056" opacity=".6" />
          <path d={mapWoods} fill="#252f23" />
          <path d={mapWater} fill="#526f85" />
          <path d={mapRoutes} fill="#b29a6c" />
          <path aria-label="Uncharted terrain" d={mapExploration} fill="#101827c8" fillRule="evenodd" />
          {state.structures.map(item => <image key={item.id} x={item.x + item.width / 2 - 3.5} y={item.y + item.height / 2 - 3.5}
            width="7" height="7" href={hudImages['./assets/hud/build.webp']} />)}
          {sites.filter(site => site.kind !== 'landmark').map(site => <image key={site.id} x={site.x - 3} y={site.y - 3}
            width="6" height="6" href={hudImages[`./assets/hud/${site.kind === 'home' ? 'home' : site.kind === 'survey' ? 'map' : 'supplies'}.webp`]} />)}
          {state.wraiths.map(threat => <image key={threat.id} x={threat.x - 2.5} y={threat.y - 2.5}
            width="5" height="5" href={hudImages['./assets/hud/attack.webp']} />)}
          {state.crew.map(unit => <circle key={unit.id} cx={unit.x} cy={unit.y} r={selected.includes(unit.id) ? 2 : 1} fill={selected.includes(unit.id) ? "#fff2cc" : "#b6d7c4"} />)}
          {territory && <circle cx={territory.center.x} cy={territory.center.y} r={territory.radius} fill="none" stroke="#eec575" strokeWidth=".8" />}
          {outpost && <image x={outpost.x - 4} y={outpost.y - 4} width="8" height="8" href={battleImage(hostileOutpost.art)} />}
          {wave && state.outpost?.hp !== 0 && <image x={wave.source.x - 4} y={wave.source.y - 4} width="8" height="8" href={hudImages['./assets/hud/attack.webp']} />}
          <polygon points={mapView} fill="none" stroke="#ffe2a0" />
        </svg>
        </div>
        <div className={styles.inspector}>
          {lead && !facility ? <>
            <img className={styles.portrait} src={crewPortrait(lead.role)} alt="" />
            <div><h2>{roles[lead.role].name}</h2>
              <span>{selectedUnits.length} selected · {roleDetails[lead.role][0]}</span>
              <meter aria-label="Stamina" min={0} max={maxHealth(state, lead.role)} value={lead.hp} />
              <small>{Math.ceil(lead.hp)}/{maxHealth(state, lead.role)} stamina · {lead.task?.retryPickupAt ? 'No reachable drop-off' : lead.task?.waiting ? 'Waiting for a slot' : lead.task?.kind ?? 'Idle'}{hasAche(state, lead) ? ' · Ache' : ''}{isProtected(state, lead) ? ' · Protected' : ''}</small>
              {lead.load && <small>{lead.load.amount} {cargoName(lead.load)} carried</small>}
              {builderRate(lead.role) > 0 && <small>Build rate {builderRate(lead.role)} work/s</small>}</div>
          </> : facility ? <>
            <img className={styles.portrait} src={battleImage(facilityArt(facility))} alt="" />
            <div><h2>{facilityName(facility)}</h2>
              <span>{complete(facility) ? (facility.active ? 'Operational' : 'Built') : facility.integrity ? 'Under construction' : 'Disabled · needs repair'}</span>
              {facility.work < constructionWork(facility)
                ? <progress aria-label="Construction progress" max={constructionWork(facility)} value={facility.work} />
                : <meter aria-label="Facility integrity" min={0} max={100} value={facility.integrity} />}
              <small>{facility.work < constructionWork(facility)
                ? `${Math.floor(facility.work / constructionWork(facility) * 100)}% built`
                : `${Math.ceil(facility.integrity)}% integrity${buildings[facility.kind].trains.length ? ' · ' + facility.queue.length + ' training' : ''}`}</small>
              {facility.hospital && <small>{Math.round((hospitalCareMultiplier - 1) * 100)}% faster referral care</small>}
            </div>
          </> : selectedThreat ? <>
            <img className={styles.portrait} src={battleImage(outpostSelected ? hostileOutpost.art : field.threat.art)} alt="" />
            <div><h2>{outpostSelected ? hostileOutpost.name : field.threat.name}</h2>
              <span>{outpostSelected ? 'Hostile structure · Raid staging' : 'Hostile'}</span>
              {outpostSelected && <meter aria-label="Outpost integrity" max={hostileOutpost.hp} value={selectedThreat.hp} />}
              <small>{Math.ceil(selectedThreat.hp)} health{outpostSelected ? ' · ' + hostileOutpost.range + ' tile range' : ''}</small>
            </div>
          </> : target && 'name' in target && <>
            {target.art && <img className={styles.portrait} src={fieldArt(target.art)} alt="" />}
            <div><h2>{target.name}</h2>
              {target.kind === 'cache' && <span>{cacheDepleted(state, target) ? 'Depleted' : state.caches[target.id] + ' available'}</span>}
              {target.kind === 'tree' && <span>{timberRemaining(state, target)} Timber</span>}
              {target.kind === 'cargo' && 'amount' in target && typeof target.amount === 'number' && <span>{target.amount} available</span>}
            </div>
          </>}
        </div>
        <section className={styles.roster} aria-label="Crew selection">
          <div className={styles.unitTiles}>
            {selectedUnits.map(unit => <button key={unit.id} type="button" aria-label={roles[unit.role].name}
              aria-pressed={selected.includes(unit.id)} {...catalogControl({ kind: 'crew', id: unit.role })}
              onDoubleClick={() => focusPoint(unit)}
              onClick={event => {
                setSelected(event.ctrlKey || event.metaKey ? selected.filter(id => id !== unit.id)
                  : event.shiftKey ? [...new Set([...selected, unit.id])] : [unit.id])
                setTargetId(undefined)
              }}>
              <img src={crewPortrait(unit.role)} alt="" /><meter aria-label="Stamina" min={0} max={maxHealth(state, unit.role)} value={unit.hp} />
            </button>)}
            {facility?.queue.map(job => <button key={job.id} type="button" aria-label={`Cancel training ${roles[job.role].name}`}
              title={`${roles[job.role].name} · ${Math.ceil(job.remaining)}s · click to cancel`}
              onClick={() => { cancelTraining(state, facility, job.id); refresh(tick => tick + 1) }}>
              <img src={crewPortrait(job.role)} alt="" />
              <progress aria-label="Training progress" max={job.duration ?? roles[job.role].seconds} value={(job.duration ?? roles[job.role].seconds) - job.remaining} />
            </button>)}
          </div>
          {selectedUnits.length > 0 && <div className={styles.groups} aria-label="Control groups">
            {[1, 2, 3, 4, 5].map(index => <button key={index} type="button" title={'Group ' + index + ' · Shift-click to assign'}
              aria-label={'Control group ' + index} aria-pressed={groups.current.has(String(index))}
              onClick={event => { if (event.shiftKey && selected.length) { groups.current.set(String(index), selected); refresh(tick => tick + 1) } else chooseGroup(String(index)) }}>{index}</button>)}
            <button type="button" title="Select all (Ctrl+A)" onClick={selectAll}>Select all</button>
          </div>}
        </section>
        <aside className={styles.panel} aria-label="Field commands">
        {!ended && selectedUnits.length > 0 && <section className={styles.selectionTray} aria-label="Selected unit commands">
          <div className={styles.selectionBar}>
            <strong><FieldGlyph name="crew" /> {selectedUnits.length}<span className={styles.srOnly}> selected</span></strong>
            <button type="button" aria-label="Build" title={builder ? 'Focus the build palette (B)' : 'Select a builder'} disabled={!builder}
              onClick={focusBuildCatalog}><FieldGlyph name="build" />Build</button>
            <button type="button" aria-label="Attack" title={attacker ? 'Attack (T)' : 'Select an eligible defender'} disabled={!attacker} aria-pressed={mode === 'attack'}
              onClick={() => { setBlueprint(undefined); setMode(mode === 'attack' ? 'select' : 'attack'); canvas.current?.focus() }}><FieldGlyph name="attack" />Attack</button>
            {territory && attacker && <button type="button" title="Form a defensive line at the east approach" onClick={() => {
              setMode('select'); setBlueprint(undefined); formDefense(state, selected); if (state.message === 'Defensive line ordered.') startOnOrder(); refresh(tick => tick + 1)
            }}><FieldGlyph name="select" />{defenseClinic ? 'Defend Clinic' : 'Defend base'}</button>}
            {builder && <button type="button" aria-pressed={mode === 'repair'} title="Repair a damaged structure (J)"
              onClick={() => { setBlueprint(undefined); setMode(mode === 'repair' ? 'select' : 'repair'); canvas.current?.focus() }}>
              <FieldGlyph name="repair" />Repair
            </button>}
            <button type="button" aria-label="Stop" title="Stop (H)" onClick={() => { stopOrders(state, selected); refresh(tick => tick + 1) }}><FieldGlyph name="stop" />Stop</button>
            <button type="button" aria-label="Move or interact" title="Move or interact (O)" aria-pressed={mode === 'order'}
              onClick={() => { setBlueprint(undefined); setMode('order'); canvas.current?.focus() }}><FieldGlyph name="order" />Move</button>
            {selectedUnits.some(unit => unit.hp && unit.role === 'rifleman') && <>
              <button type="button" aria-pressed={mode === 'scout'} title="Send a Rifleman ahead to chart unfamiliar terrain"
                onClick={() => { setBlueprint(undefined); setMode(mode === 'scout' ? 'select' : 'scout'); canvas.current?.focus() }}>
                <FieldGlyph name="inspect" />Scout
              </button>
              <button type="button" aria-pressed={mode === 'patrol'} title="Choose a destination to patrol from the current position"
                onClick={() => { setBlueprint(undefined); setMode(mode === 'patrol' ? 'select' : 'patrol'); canvas.current?.focus() }}>
                <FieldGlyph name="order" />Patrol
              </button>
              <button type="button" aria-pressed={mode === 'escort'} title="Choose an ally to follow and defend"
                onClick={() => { setBlueprint(undefined); setMode(mode === 'escort' ? 'select' : 'escort'); canvas.current?.focus() }}>
                <FieldGlyph name="crew" />Escort
              </button>
            </>}
            <button type="button" aria-label="Queue order" title="Queue order (Shift+O)" aria-pressed={mode === 'queue'}
              onClick={() => { setBlueprint(undefined); setMode(mode === 'queue' ? 'select' : 'queue'); canvas.current?.focus() }}><FieldGlyph name="queue" />Queue</button>
          </div>
          {builder && <div ref={buildCatalog} className={styles.buildCatalog} role="group" aria-label="Buildable structures">
            {(Object.keys(buildings) as BuildingKind[]).map(kind => {
              const locked = buildAvailability(state, kind) ?? (!selectedUnits.some(unit => canBuild(unit, kind) && !unit.retreat) ? 'Select an eligible builder' : undefined)
              return <button key={kind} type="button" aria-label={buildings[kind].name} aria-disabled={Boolean(locked)}
                {...catalogControl({ kind: 'building', id: kind }, locked)} aria-pressed={blueprint?.kind === kind} draggable={!locked}
                onDragStart={event => { if (locked) { event.preventDefault(); return }; event.dataTransfer.setData('text/plain', kind); begin(kind) }}
                onClick={() => { if (!locked) { begin(kind); canvas.current?.focus() } }}>
                <img src={battleImage(buildings[kind].art)} alt="" draggable={false} />
              </button>
            })}
          </div>}
          <div className={styles.selectionBar}>
            {unitActions.map(action => <button key={action.label} type="button" title={action.label} aria-label={action.label}
              aria-expanded={actionOpen === action.label} onClick={() => { setActionOpen(actionOpen === action.label ? undefined : action.label) }}>
              <FieldGlyph name={action.glyph} />{action.label.split(' ')[0]}
            </button>)}
          </div>
          {unitActions.filter(action => action.label === actionOpen).map(action => <div key={action.label} className={styles.buildPalette}>
            {sites.filter(action.matches).map(site => <button key={site.id} type="button" aria-label={site.name} title={site.name}
              onClick={() => { command(site, site); focusPoint(site); setActionOpen(undefined) }}><img src={fieldArt(site.art)} alt="" /></button>)}
          </div>)}
          {!blueprint && <div className={styles.stances} aria-label="Unit stance" role="group">
            {stances.map(stance => <button key={stance.value} type="button"
              aria-pressed={selectedUnits.every(unit => (unit.stance ?? 'hold') === stance.value)}
              title={stance.detail} onClick={() => { setStance(state, selected, stance.value); refresh(tick => tick + 1) }}>
              <FieldGlyph name={stance.icon} />{stance.label}
            </button>)}
          </div>}
          {blueprint && <div className={styles.actions}>
            <button type="button" onClick={() => setBlueprint({ ...blueprint, facing: nextFacing(blueprint.facing) })}>Rotate</button>
            <button type="button" disabled={!!buildProblem} onClick={() => confirm(blueprint.point)}>Place {buildings[blueprint.kind].name}</button>
            <button type="button" onClick={() => setBlueprint(undefined)}>Cancel blueprint</button>
          </div>}
        </section>}
        {facility && facility.work < constructionWork(facility) && <button type="button" onClick={() => {
          cancelFoundation(state, facility); setTargetId(undefined)
        }}>Cancel {facilityName(facility)} foundation</button>}
        {facility && salvageMaterials > 0 && <button type="button" onClick={() => {
          salvage(state, facility); setTargetId(undefined)
        }}>Salvage {facilityName(facility)} · recover {salvageMaterials} Materials</button>}
        {facility && complete(facility) && <><div className={styles.buildPalette} aria-label="Training">{buildings[facility.kind].trains.map(role => {
          const locked = trainingAvailability(state, facility, role)
          return <button key={role} type="button" aria-label={'Train ' + roles[role].name} aria-disabled={Boolean(locked)}
            {...catalogControl({ kind: 'training', id: role }, locked)} onClick={event => {
              if (locked) return
              for (let count = 0; count < (event.shiftKey ? 5 : 1) && !trainingAvailability(state, facility, role); count++) train(state, facility, role)
              refresh(tick => tick + 1)
            }}><img src={crewPortrait(role)} alt="" />{roles[role].name}</button>
        })}</div><div className={styles.actions}>
          {buildings[facility.kind].trains.length > 0 && <button type="button" aria-pressed={mode === 'order'} onClick={() => { setMode('order'); canvas.current?.focus() }} title="Right-click sets the rally point. Shift adds waypoints."><FieldGlyph name="order" /> Set rally</button>}
          {facility.rally && <button type="button" onClick={() => { clearRally(facility); refresh(tick => tick + 1) }}>Clear rally</button>}
          {turretProfile(facility.kind) && (() => {
            const profile = turretProfile(facility.kind)!
            return <small>{profile.airborne ? 'Air' : 'Ground'} · {profile.range} range · {profile.damage} damage</small>
          })()}
          {(Object.keys(recipes) as (keyof typeof recipes)[]).filter(key => recipes[key].facility === facility.kind && (key !== 'protection' || facility.hospital)).map(key => {
            const recipe = recipes[key]
            const unavailable = productionAvailability(state, facility, key)
            const cost = recipe.cost.flatMap((amount, index) => amount ? [`${amount} ${key === 'kits' && index === 0 ? 'timber' : cargoNames[index]}`] : [])
            if (recipe.herbs) cost.unshift(`${recipe.herbs} herbs`)
            const output = `+${recipe.output} ${recipe.outputName} · ${recipe.seconds}s`
            const { target } = recipe
            return <button key={key} className={styles.facilityTile} type="button" disabled={Boolean(unavailable)}
              aria-label={`${recipe.name}, ${output}, ${cost.join(' and ') || 'no cost'}, ${target}${unavailable ? ', ' + unavailable : ''}`}
              onClick={() => { produce(state, facility, key); refresh(tick => tick + 1) }}>
              <span><FieldGlyph name={recipe.resource === 1 ? 'supplies' : 'kits'} /><strong>{recipe.name}</strong></span>
              <small>{output}</small>
              <small>{cost.join(' · ') || 'No inputs'} · {target}</small>
              {unavailable && <small>{unavailable}</small>}
            </button>
          })}
          {(facility.kind === 'clinic' || facility.kind === 'annex') && (kitTreatment
            ? <button type="button" className={styles.facilityTile} aria-label="Cancel Care Kit treatment"
              onClick={() => { cancelClinicKit(state, facility); refresh(tick => tick + 1) }}>
              <span><FieldGlyph name="stop" /><strong>Cancel Care Kit treatment</strong></span>
              <small>1 Kit reserved</small>
            </button>
            : <button type="button" className={styles.facilityTile} disabled={!clinicKitPatient(state, facility)}
              title="Treat wounded crew at the facility with a Nurse on duty"
              onClick={() => { useClinicKit(state, facility); refresh(tick => tick + 1) }}>
              <span><FieldGlyph name="kits" /><strong>Treat with kit</strong></span>
              <small>1 Kit · Restore up to 24 stamina</small>
            </button>)}
          {facility.kind === 'clinic' && <>
            <small>{clinicStaffed(state, facility) ? 'Nurse on duty' : 'Needs Nurse on duty'}</small>
            <small>{state.materialStock.timber} Timber · {state.herbs} Herbs{incoming[3] ? ` (+${incoming[3]} carried)` : ''} · {state.reliefPacks} Relief Packs</small>
            <button type="button" disabled={!clinicReliefPatient(state, facility)}
              title="Use one Relief Pack on a crew member with Ache at a staffed Clinic"
              onClick={() => { useReliefPack(state, facility); refresh(tick => tick + 1) }}>
              <FieldGlyph name="kits" />Use Relief Pack
            </button>
          </>}
          {facility && vaccination && <>
            <button type="button" className={styles.facilityTile} disabled={Boolean(vaccination.unavailable)}
              onClick={() => { queueVaccinations(state, facility); refresh(tick => tick + 1) }}>
              <span><FieldGlyph name="kits" /><strong>Vaccinate nearby crew</strong></span>
              <small>{vaccination.eligible.length} eligible · {vaccination.eligible.length} doses required · {state.protectionDoses} available</small>
              <small>{vaccinationRadius} tile radius · Half swarm damage and no Ache for {protectionSeconds}s</small>
              {vaccination.unavailable && <small>{vaccination.unavailable}</small>}
            </button>
            {!!facility.vaccinations?.length && <button type="button" onClick={() => {
              cancelVaccinations(state, facility); refresh(tick => tick + 1)
            }} aria-label="Cancel queued vaccinations">
              <FieldGlyph name="stop" />{facility.vaccinations.length} awaiting dose · {Math.ceil(facility.vaccinations[0].remaining)}s
              {vaccinationWaitingForStaff(state, facility) && ' · Needs an idle Nurse'} · Cancel
            </button>}
          </>}
          {facility.production?.map((job, index) => <button key={job.id} type="button"
            aria-label={`Cancel ${recipes[job.recipe].name}`}
            onClick={() => { cancelProduction(state, facility, job.id); refresh(tick => tick + 1) }}>
            {recipes[job.recipe].name} · {Math.ceil(job.remaining)}s{index > 0 ? ' · Queued' : productionWaitingForStaff(state, facility) ? ' · Needs Nurse' : ''} ×
          </button>)}
          {(Object.keys(upgrades) as (keyof typeof upgrades)[]).filter(key =>
            upgrades[key].facility === facility.kind && (key !== 'shelters' || shelter) && !researchCompleteOrQueued(state, facility, key)).map(key => {
            const research = upgrades[key]
            const unavailable = researchAvailability(state, facility, key)
            const cost = research.cost.flatMap((amount, index) => amount ? [`${amount} ${cargoNames[index]}`] : [])
            return <button key={key} className={styles.facilityTile} type="button" disabled={Boolean(unavailable)}
              onClick={() => { upgrade(state, facility, key); refresh(tick => tick + 1) }}>
              <span><FieldGlyph name="repair" /><strong>{research.name}</strong></span>
              <small>{cost.join(' · ')} · {research.seconds}s</small>
              {key === 'axle' && <small>Gatherer carts cross marsh · {Math.round((gathererLoadMultiplier.reinforced / gathererLoadMultiplier.standard - 1) * 100)}% larger loads</small>}
              {key === 'sight' && <small>Patrol Rifleman · 9 ground range · 7 air range</small>}
              {key === 'satchel' && <small>Automatic Nurse treatment restores 20 stamina</small>}
              {key === 'breach' && <small>Engineer · 18 damage against hostile structures</small>}
              {key === 'hospital' && <small>Requires a Nurse on duty · {Math.round((hospitalCareMultiplier - 1) * 100)}% faster referral care</small>}
              {unavailable && <small>{unavailable}</small>}
            </button>
          })}
          {activeResearch && <button key={activeResearch.id} type="button" onClick={() => { cancelResearch(state, facility, activeResearch.id); refresh(tick => tick + 1) }}>
            Cancel {activeResearch.upgrade === 'hospital' ? 'Hospital conversion' : upgrades[activeResearch.upgrade].name} · {Math.ceil(activeResearch.remaining)}s
            {researchWaitingForStaff(state, facility) && ' · Needs Nurse'}
          </button>}
          {facility.queue.map((job, index) => <div key={job.id} className={styles.actions}>
            <button type="button" onClick={() => { cancelTraining(state, facility, job.id); refresh(tick => tick + 1) }}>Cancel {roles[job.role].name} · {Math.ceil(job.remaining)}s</button>
            {index > 0 && <button type="button" disabled={!canMoveTrainingUp(facility, index)}
              onClick={() => { moveTrainingUp(state, facility, job.id); refresh(tick => tick + 1) }} aria-label={`Move ${roles[job.role].name} earlier`}>Move earlier</button>}
          </div>)}
        </div></>}
        </aside>
        {indexOpen && !ended && <aside className={styles.briefing} aria-label="Field index">
          <button type="button" className={styles.closeBriefing} aria-label="Close field index" onClick={() => setIndexOpen(false)}>×</button>
          <h2>Field index</h2>
          <small>{materialBreakdown}</small>
          <label className={styles.filter}>Filter crew and facilities <input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <h2>Crew</h2>
        <div className={styles.actions}>{visibleCrew.map(unit => <button key={unit.id} type="button" aria-pressed={selected.includes(unit.id)} title={unit.hp + ' / ' + maxHealth(state, unit.role) + ' stamina · ' + Math.floor(unit.morale) + ' morale'}
          onClick={event => {
            if (mode === 'escort') {
              if (!assignFieldDuty(state, selected, 'escort', unit, unit.id, event.shiftKey)) return
              setMode('select')
              startOnOrder()
            } else {
              setSelected(event.shiftKey || multi ? [...new Set([...selected, unit.id])] : [unit.id])
              setTargetId(undefined)
            }
            setIndexOpen(false)
          }}>
          {roles[unit.role].name} · {unit.hp ? unit.task?.retryPickupAt ? 'no reachable drop-off' : unit.task?.waiting ? 'waiting for slot' : unit.task?.kind ?? 'idle' : 'down'}{unit.hp < maxHealth(state, unit.role) && unit.hp > 0 ? ' · ' + Math.ceil(unit.hp) + ' HP' : ''}{unit.orders?.length ? ' · ' + unit.orders.length + ' queued' : ''}
        </button>)}</div>
        <h2>Sites</h2>
        <div className={styles.actions}>{sites.map(site => {
          const cargo = site.kind === 'cargo' ? state.cargo.find(item => item.id === site.id) : undefined
          return <button key={site.id} type="button" aria-pressed={targetId === site.id} onClick={event => {
          setIndexOpen(false)
          focusPoint(site)
          if (selected.length && site.kind !== 'landmark') command(site, site, event.shiftKey || mode === 'queue')
          else setTargetId(site.id)
        }}>{site.name}{site.kind === 'cache' ? ' · ' + (cacheDepleted(state, site) ? 'Depleted' : state.caches[site.id]) : cargo ? ` · ${cargo.amount} ${cargoName(cargo)}` : state.surveyed.includes(site.id) ? ' ✓' : ''}</button>
        })}</div>
        {outpost && <button type="button" onClick={event => {
          setIndexOpen(false)
          focusPoint(outpost)
          if (attacker) {
            attack(state, selected, outpost, event.shiftKey)
            startOnOrder()
          } else setTargetId(outpost.id)
        }}><FieldGlyph name="attack" />{attacker ? 'Attack Raid Outpost' : 'Raid Outpost'}</button>}
        {!!visibleFacilities.length && <><h2>Facilities</h2><div className={styles.actions}>{visibleFacilities.map(item => <button key={item.id} type="button"
          aria-pressed={targetId === item.id} onClick={() => { setIndexOpen(false); if ((!complete(item) || item.integrity < 100) && builder || state.crew.some(unit => selected.includes(unit.id)
              && (item.kind === 'water' && !item.active && unit.role === 'engineer' || item.kind === 'annex' && !item.active && unit.role === 'nurse' || item.kind === 'depot' && unit.load || item.kind === 'immunization' && unit.role === 'nurse' || item.kind === 'clinic' && !builder && unit.hp < maxHealth(state, unit.role)))) command(item, item); else { setSelected([]); setTargetId(item.id) } }}>
          {facilityName(item)}{item.work < constructionWork(item) ? ' · ' + Math.floor(item.work / constructionWork(item) * 100) + '%' : ''}
          {item.integrity < 100 ? ' · ' + Math.ceil(item.integrity) + '% integrity' : ''}{item.patients ? ' · ' + item.patients + ' awaiting care' : ''}{item.samples.length ? ' · ' + item.samples.length + ' awaiting analysis' : ''}{item.active ? ' · operational' : ''}{item.appointments?.length ? ' · ' + item.appointments.length + ' awaiting appointments' : ''}
        </button>)}</div></>}
        </aside>}
        {(briefing || ended) && <aside className={styles.briefing} aria-label={ended ? 'Field debrief' : 'Operation briefing'}>
          {!ended && <button type="button" className={styles.closeBriefing} aria-label="Close briefing" onClick={() => setBriefing(false)}>×</button>}
        <><h2>{outcome ? 'Handover complete' : state.ending === 'evacuated' ? 'Evacuation report' : ended ? 'Operation ended' : field.title}</h2>
        <p>{field.location} · {scopeLabel(field)}</p>
        {cleanDeployment ? <label>Difficulty <select value={state.difficulty} onChange={event => onRestart(event.target.value as Difficulty)}>
          {Object.entries(difficulties).map(([key, difficulty]) => <option key={key} value={key}>{difficulty.label}</option>)}
        </select></label> : <p>{difficulties[state.difficulty].label} difficulty</p>}
        <p>{layout.name} {'source' in layout && <a href={layout.source} target="_blank" rel="noreferrer">Geography</a>}</p>
        {field.publishedAt && field.sourceUrl && <p><a href={field.sourceUrl} target="_blank" rel="noreferrer">Outbreak report · {reportDate(field.publishedAt)}</a></p>}
        {(briefing || ended) && <p>{state.prevention.lesson} {state.prevention.source && <a href={state.prevention.source} target="_blank" rel="noreferrer">Source</a>}</p>}</>
        {saveFailed && <p role="status">Could not save this operation on this device.</p>}
        {(briefing || ended) && <div className={styles.districts}>
          {state.districts.map((district) => <p key={district.id}><button type="button" onClick={() => focusPoint(entity(state, district.id)!)}>{districtName(district.id)} district</button> <span>{district.pressure} pressure · {districtProtected(state, district) ? 'protected' : 'exposed'} · {district.referrals} referrals · {district.trust} trust{district.immunizationDue !== undefined ? ' · immunity developing' : ''}{state.prevention.pathway === 'container' && district.coverage > 0 ? ' · containers covered' : ''}{district.outreach ? ' · outreach current' : ''}{district.habitat > 0 ? ' · habitat managed' : ''}{district.fleaControlled ? ' · flea control complete' : ''}{district.lotHeld ? ' · lot OY-17 held' : ''}{district.replacementDelivered ? ' · replacement food delivered' : ''}</span></p>)}
        </div>}
        {ended && <>
          <h2>Field debrief</h2>
          <p>{state.served} referrals completed · {state.surveyed.length} sites surveyed · {state.confirmed.length} lab findings</p>
          <p>{state.districts.filter(district => districtProtected(state, district)).length} districts protected · {state.deliveries} scheduled deliveries received</p>
          <p>{state.districts.reduce((total, district) => total + district.referrals, 0)
            + state.structures.reduce((total, item) => total + item.patients, 0)
            + state.crew.filter(unit => unit.task?.kind === 'referral').length} referrals outstanding</p>
          <ol className={styles.timeline}>{state.timeline.map((entry, index) => <li key={index}>
            <time>{Math.floor(entry.at / 60)}:{String(entry.at % 60).padStart(2, '0')}</time> {entry.text}
          </li>)}</ol>
          <button type="button" onClick={onClose}>Return to map</button>
        </>}
        {briefing && !careExercise && <><h2>District response</h2>
        <p>{state.wraiths.length > 0 && `${state.wraiths.length} wraiths in the field. Use Riflemen against ground wraiths and flying swarms. `}Survey every district site with Field Crew or a Rifleman. {field.diseaseId === 'plague' && 'Send Field Crew to each survey site for flea control before visiting its dwelling. '}
          {state.prevention.evidence && 'Send an Engineer to collect each sample and return to a staffed Field Lab. '}
          {state.prevention.facility && `Prepare the ${buildings[state.prevention.facility].name}. `}
          {state.prevention.facility === 'annex' && 'Assign a Field Nurse to activate it. '}
          {state.prevention.pathway === 'container' && 'Have a Field Nurse brief each household on daytime protection. '}
          {state.prevention.pathway === 'immunization' && 'Station a Nurse at the post. Coverage begins after each appointment and its maturation interval. '}
          {state.prevention.facility === 'water' && 'Assign an Engineer to activate it. '}
          {state.prevention.pathway === 'food' && 'Train a Resource Gatherer at a Depot, then order the Runner to each dwelling to collect and deliver replacement stock. '}
          Then send a {roles[state.prevention.lead].name} to each {state.prevention.site === 'survey' ? 'survey site' : 'dwelling'} to {state.prevention.action.toLowerCase()}. Send a Nurse for referrals.</p>
        {!!state.prevention.duration && <p>Stability hold {Math.floor(state.hold)}/90s</p>}
        </>}
        {briefing && (confirmEvacuate ? <div className={styles.actions}>
          <button type="button" onClick={() => { evacuate(state); setConfirmEvacuate(false); setBlueprint(undefined); setMode('select') }}>Confirm evacuation</button>
          <button type="button" onClick={() => setConfirmEvacuate(false)}>Continue operation</button>
        </div> : <button type="button" onClick={() => setConfirmEvacuate(true)}>Evacuate</button>)}
        {(briefing || ended) && (confirmRestart ? <div className={styles.actions}>
          <label>Restart difficulty <select value={nextDifficulty} onChange={event => setNextDifficulty(event.target.value as Difficulty)}>
            {Object.entries(difficulties).map(([key, difficulty]) => <option key={key} value={key}>{difficulty.label}</option>)}
          </select></label>
          <button type="button" onClick={() => onRestart(nextDifficulty)}>Confirm restart</button><button type="button" onClick={() => setConfirmRestart(false)}>Keep operation</button></div> :
          <button type="button" onClick={() => setConfirmRestart(true)}>Restart deployment</button>)}
        </aside>}
      </div>
    </div>
    {card && <div className={styles.catalogTooltip} id="field-catalog-tooltip" role="tooltip" style={{ left: card.left, bottom: card.bottom }}>
      {card.entry.kind === 'building' ? (() => {
        const kind = card.entry.id
        const spec = buildings[kind]
        const [group, detail] = buildingDetails[kind]
        return <><strong>{spec.name}</strong><small>{group}</small><p>{detail}</p>
          <CatalogCost cost={spec.cost} seconds={spec.seconds} />
          <small>{spec.width} × {spec.height} footprint{kind === 'lantern' ? ` · ${lanternRange}-tile defensive range` : ''}</small>
          {spec.trains.length > 0 && <small>Trains {spec.trains.map(role => roles[role].name).join(', ')}</small>}
        </>
      })() : (() => {
        const role = card.entry.id
        const [group, gear, detail] = roleDetails[role]
        const combat = combatProfile(state, role)
        return <><strong>{roles[role].name}</strong><small>{group} · {gear}</small><p>{detail}</p>
          <small>{maxHealth(state, role)} stamina · {combat.damage} damage · {combat.range} tile reach · {combat.cooldown}s between attacks</small>
          {builderRate(role) > 0 && <small>Build rate {builderRate(role)} work/s</small>}
          {card.entry.kind === 'training' && <CatalogCost cost={roles[role].cost} seconds={roles[role].seconds} />}
        </>
      })()}
      {card.unavailable && <small className={styles.lockReason}>{card.unavailable}</small>}
    </div>}
    <dialog ref={settings} className={styles.settings} aria-labelledby="field-settings-title" onClose={() => {
      setSettingsOpen(false)
      settingsButton.current?.focus()
    }}>
      <header><h2 id="field-settings-title">Game settings</h2>
        <button type="button" aria-label="Close settings" onClick={() => settings.current?.close()}>×</button>
      </header>
      <label>Simulation speed <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
        <option value={.5}>0.5×</option><option value={.75}>0.75×</option><option value={1}>1×</option><option value={2}>2×</option>
      </select></label>
      {editableRaid && <form className={styles.raidSettings} onSubmit={event => {
        event.preventDefault()
        if (!setPracticeRaidDelay(state, Number(raidDelayDraft))) return
        setSaveFailed(!saveOperation(accountId, state))
        setRaidDelaySaved(true)
      }}>
        <label>Next practice raid (seconds)
          <input type="number" required step={1} min={practiceRaidDelay.min} max={practiceRaidDelay.max}
            value={raidDelayDraft} onChange={event => { setRaidDelayDraft(event.target.value); setRaidDelaySaved(false) }} />
        </label>
        <div className={styles.actions}>
          <button type="submit"><FieldGlyph name="clock" />Apply countdown</button>
          {state.practiceRaidAt !== undefined && <button type="button" onClick={() => {
            setPracticeRaidDelay(state)
            setRaidDelayDraft(String(Math.max(practiceRaidDelay.min, Math.ceil(swarmSchedule(state)!.next - state.time))))
            setSaveFailed(!saveOperation(accountId, state))
            setRaidDelaySaved(true)
          }}>Restore default</button>}
        </div>
        {raidDelaySaved && <small role="status">Next raid in {raidTime}</small>}
      </form>}
      <label><input type="checkbox" checked={edgePan} onChange={event => setEdgePan(event.target.checked)} /> Edge scrolling</label>
      <label><input type="checkbox" checked={mode === 'pan'} onChange={event => setMode(event.target.checked ? 'pan' : 'select')} /> Touch pan mode</label>
      <label><input type="checkbox" checked={groundMoves} onChange={event => setGroundMoves(event.target.checked)} /> Left-click empty ground to move</label>
      <label><input type="checkbox" checked={multi} onChange={event => setMulti(event.target.checked)} /> Additive selection</label>
      <p>Left-drag selects. Shift adds and Ctrl removes units. Click empty ground to clear, or press Escape to cancel placement or clear selection. Right-click uses the action shown at the cursor. Shift queues. Ctrl+right-click attack-moves. Right-drag pans. J repairs and H stops.</p>
    </dialog>
  </section>
}
