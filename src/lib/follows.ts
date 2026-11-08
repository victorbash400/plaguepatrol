import { diseaseForReport } from './diseases'

const key = 'plaguepatrol:follows:v2'
const legacyKey = 'plaguepatrol:follows:v1'

export type Follows = { reportIds: string[]; diseaseIds: string[] }
export const emptyFollows: Follows = { reportIds: [], diseaseIds: [] }

function ids(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every(id => typeof id === 'string' && id.length)) {
    throw new Error('Invalid follows')
  }
  return [...new Set(value)]
}

export function loadFollows(storage: Pick<Storage, 'getItem'>): Follows {
  const saved = storage.getItem(key)
  if (saved === null) {
    const old: unknown = JSON.parse(storage.getItem(legacyKey) ?? '[]')
    return { reportIds: ids(old), diseaseIds: [] }
  }
  const value: unknown = JSON.parse(saved)
  if (!value || typeof value !== 'object' || !('reportIds' in value) || !('diseaseIds' in value)) {
    throw new Error('Invalid follows')
  }
  return { reportIds: ids(value.reportIds), diseaseIds: ids(value.diseaseIds) }
}

export function saveFollow(storage: Pick<Storage, 'getItem' | 'setItem'>, kind: keyof Follows, id: string, enabled: boolean) {
  const current = loadFollows(storage)
  const next: Follows = {
    ...current,
    [kind]: enabled ? [...new Set([...current[kind], id])] : current[kind].filter(saved => saved !== id),
  }
  storage.setItem(key, JSON.stringify(next))
  return next
}

export function followsReport(follows: Follows, reportId: string) {
  const disease = diseaseForReport(reportId)
  return follows.reportIds.includes(reportId) || (!!disease && follows.diseaseIds.includes(disease.id))
}

export function isFollowStorageKey(changed: string | null) {
  return changed === key || changed === legacyKey || changed === null
}
