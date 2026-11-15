import { z } from 'zod'

export const reminderSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(120),
  due: z.number().int().positive(),
})

const savedReminderSchema = reminderSchema.extend({ state: z.enum(['cancelled', 'dismissed']).optional() })

export type Reminder = z.infer<typeof reminderSchema>

export function reminderKey(accountId: string) {
  return 'plaguepatrol:reminders:v1:' + encodeURIComponent(accountId)
}

export function readReminders(accountId: string) {
  return z.array(savedReminderSchema).parse(JSON.parse(localStorage.getItem(reminderKey(accountId)) ?? '[]'))
}

export function changeReminder(accountId: string, next: z.infer<typeof savedReminderSchema>) {
  const reminders = readReminders(accountId).filter(item => item.id !== next.id)
  if (!next.state && next.due <= Date.now()) throw new Error('Choose a time in the future.')
  reminders.push(next)
  localStorage.setItem(reminderKey(accountId), JSON.stringify(reminders))
  window.dispatchEvent(new Event(reminderKey(accountId)))
}
