import { z } from 'zod'
import { patrolClasses, type PatrolClass } from './patrolProfile'

export const missionBriefSchema = z.object({
  title: z.string().trim().min(1).max(100),
  situation: z.string().trim().min(1).max(210),
  objective: z.string().trim().min(1).max(130),
  steps: z.array(z.string().trim().min(1).max(130)).length(3),
  evidence: z.string().trim().min(1).max(130),
})

export const missionReviewSchema = z.object({
  verdict: z.enum(['supported', 'insufficient']),
  explanation: z.string().trim().min(1).max(480),
})

export const missionRoles = {
  herald: 'Publish or send a short source-linked awareness message about the selected report.',
  patron: 'Share an official appeal or volunteer opportunity with someone who asked how to help. Payment is optional and earns no extra credit.',
  'lantern-keeper': 'Complete an introductory volunteer preparedness activity from an official organization or share its official volunteer sign-up with a willing participant.',
  'field-medic': 'Complete an introductory epidemic-control learning activity and produce a short learning summary. No clinical work is required.',
  pathfinder: 'Complete one humanitarian mapping task through an official mapping partner. Explain when the mapping project and report cover different locations.',
  quartermaster: 'Contact an official local response organization through its public channel to ask how to help with requested supplies or logistics.',
} satisfies Record<PatrolClass['id'], string>

export const missionRoleSchema = z.enum(patrolClasses.map(role => role.id))
export const missionReward = 50
export type MissionBrief = z.infer<typeof missionBriefSchema>
export type MissionReview = z.infer<typeof missionReviewSchema>
export type MissionSource = { title: string; url: string }
export type FieldMission = MissionBrief & {
  id: string
  role: PatrolClass['id']
  reportId: string
  sources: MissionSource[]
  token: string
  expiresAt?: number
}

export function missionGreeting(player?: string) {
  return player ? `Welcome, ${player}, to your next mission!` : 'Welcome to your next mission!'
}

export function missionSendoff(player?: string) {
  return `Good luck${player ? ', ' + player : ''}. Your mission starts now!`
}

export function fieldMissionId(reportId: string, role: PatrolClass['id']) {
  return 'mission:' + JSON.stringify([reportId, role])
}

export function isFieldMissionId(id: string) {
  if (!id.startsWith('mission:') || id.length > 220) return false
  try {
    const value: unknown = JSON.parse(id.slice(8))
    return Array.isArray(value) && value.length === 2 && typeof value[0] === 'string'
      && value[0].length > 0 && missionRoleSchema.safeParse(value[1]).success
  } catch { return false }
}

export function missionNarration(brief: MissionBrief, player?: string) {
  return [missionGreeting(player), brief.situation, brief.objective, ...brief.steps,
    'Mission proof. ' + brief.evidence, missionSendoff(player)].join(' ')
}
