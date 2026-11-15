import { isFieldMissionId, missionReward } from './mission'

export type ProgressEntry =
  | { kind: 'report'; id: string; locations: string[]; disease: string | null; publisher: string }
  | { kind: 'pin' | 'follow' | 'class' | 'battle' | 'operation' | 'fieldwork'; id: string }

type ProgressStorage = Pick<Storage, 'getItem' | 'key' | 'length' | 'setItem'>

export function progressPrefix(accountId: string) {
  return `plaguepatrol:progress:v1:${encodeURIComponent(accountId)}:`
}

function entryKey(accountId: string, entry: ProgressEntry) {
  return progressPrefix(accountId) + entry.kind + ':' + encodeURIComponent(entry.id)
}

function parseEntry(raw: string): ProgressEntry {
  const value: unknown = JSON.parse(raw)
  if (value && typeof value === 'object' && 'kind' in value && 'id' in value && typeof value.id === 'string' && value.id) {
    const { kind, id } = value
    if (kind === 'pin' || kind === 'follow' || kind === 'class' || kind === 'battle' || kind === 'operation') return { kind, id }
    if (kind === 'fieldwork' && isFieldMissionId(id)) return { kind, id }
    if (kind === 'report' && 'locations' in value && Array.isArray(value.locations) &&
      value.locations.every(location => typeof location === 'string' && location.length) &&
      'disease' in value && (typeof value.disease === 'string' || value.disease === null) &&
      'publisher' in value && typeof value.publisher === 'string' && value.publisher) {
      return { kind, id, locations: value.locations, disease: value.disease, publisher: value.publisher }
    }
  }
  throw new Error('Invalid patrol progress')
}

export function loadPatrolProgress(storage: ProgressStorage, accountId: string) {
  const prefix = progressPrefix(accountId)
  const entries: ProgressEntry[] = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (!key?.startsWith(prefix)) continue
    const raw = storage.getItem(key)
    if (raw === null) continue
    const entry = parseEntry(raw)
    if (entryKey(accountId, entry) !== key) throw new Error('Invalid patrol progress key')
    entries.push(entry)
  }
  return entries
}

export function saveProgressEntry(storage: ProgressStorage, accountId: string, entry: ProgressEntry) {
  if (entry.kind === 'fieldwork' && !isFieldMissionId(entry.id)) throw new Error('Unknown fieldwork mission')
  const key = entryKey(accountId, entry)
  const existing = storage.getItem(key)
  if (existing !== null) {
    const saved = parseEntry(existing)
    if (entryKey(accountId, saved) !== key) throw new Error('Invalid patrol progress key')
    return saved
  }
  // Independent keys let different actions from different tabs merge without replacing a whole save.
  storage.setItem(key, JSON.stringify(entry))
  return entry
}

export function summarizePatrolProgress(entries: readonly ProgressEntry[]) {
  const counts = { report: 0, location: 0, disease: 0, publisher: 0, pin: 0, follow: 0, class: 0, battle: 0, operation: 0, fieldwork: 0 }
  const locations = new Set<string>()
  const diseases = new Set<string>()
  const publishers = new Set<string>()
  const seen = new Set<string>()
  const completedFieldwork = new Set<string>()

  for (const entry of entries) {
    const key = entry.kind + ':' + entry.id
    if (seen.has(key)) continue
    seen.add(key)
    if (entry.kind === 'fieldwork') {
      if (!isFieldMissionId(entry.id)) continue
      completedFieldwork.add(entry.id)
    }
    counts[entry.kind]++
    if (entry.kind === 'report') {
      entry.locations.forEach(location => locations.add(location))
      if (entry.disease) diseases.add(entry.disease)
      publishers.add(entry.publisher)
    }
  }

  counts.location = locations.size
  counts.disease = diseases.size
  counts.publisher = publishers.size
  const xp = counts.report * 10 + counts.pin * 15 + counts.follow * 15 + counts.class * 20 + counts.battle * 40 + counts.operation * 60 + counts.fieldwork * missionReward
  return { counts, completedFieldwork, xp, level: 1 + Math.floor(xp / 100), levelProgress: xp % 100 }
}

export type PatrolProgress = ReturnType<typeof summarizePatrolProgress>
