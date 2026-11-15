import { z } from 'zod'
import { fieldMissionId, missionBriefSchema, missionRoleSchema } from './mission'
import type { Outbreak } from './outbreaks'
import { patrolClasses, type PatrolClass } from './patrolProfile'
import type { PatrolProgress } from './patrolProgress'

export const activeBriefSchema = z.object({
  reportId: z.string().min(1).max(100),
  country: z.string().max(150).optional(),
  title: missionBriefSchema.shape.title,
  objective: missionBriefSchema.shape.objective,
  expiresAt: z.number(),
})

export const patrolContextSchema = z.object({
  role: missionRoleSchema.or(z.literal('')),
  level: z.number().int().min(1),
  xp: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  active: activeBriefSchema.optional(),
})

export type PatrolContext = z.infer<typeof patrolContextSchema>

export function missionStoragePrefix(accountId: string) {
  return 'plaguepatrol:mission:[' + JSON.stringify(accountId) + ','
}

export function missionStorageKey(accountId: string, id: string, country: string | undefined, updatedAt: string, name: string) {
  return 'plaguepatrol:mission:' + JSON.stringify([accountId, id, country ?? null, 'gothic-v1', updatedAt, name])
}

export function readChatPatrol(accountId: string, role: PatrolClass['id'] | undefined, name: string,
  reports: Outbreak[], progress: PatrolProgress): PatrolContext {
  const equipped = role ?? patrolClasses[0].id
  const context: PatrolContext = { role: role ?? '', level: progress.level, xp: progress.xp, completed: progress.counts.fieldwork }
  try {
    const prefix = missionStoragePrefix(accountId)
    const reportsById = new Map(reports.map(report => [report.id, report]))
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (!key?.startsWith(prefix)) continue
      try {
        const raw = JSON.parse(localStorage.getItem(key) ?? 'null')
        const [, , savedCountry] = JSON.parse(key.slice('plaguepatrol:mission:'.length))
        const parsed = activeBriefSchema.safeParse({ ...raw, country: savedCountry ?? undefined })
        if (!parsed.success || !raw?.token || raw.role !== equipped || parsed.data.expiresAt <= Date.now()) continue
        const brief = parsed.data
        const report = reportsById.get(brief.reportId)
        const id = fieldMissionId(brief.reportId, equipped)
        if (!report || progress.completedFieldwork.has(id) || raw.id !== id ||
          key !== missionStorageKey(accountId, id, brief.country, report.updatedAt, name)) continue
        if (!context.active || context.active.expiresAt < brief.expiresAt) context.active = brief
      } catch { continue }
    }
  } catch { return context }
  return context
}
