export const accountScopeHeader = 'x-plaguepatrol-account'

export interface Account {
  id: string
  name: string
}

export class AccountError extends Error {
  constructor(message: string, public code?: string) { super(message) }
}

export function readAccount(value: unknown): Account {
  if (!value || typeof value !== 'object' || !('id' in value) || !('name' in value) ||
      typeof value.id !== 'string' || !value.id.trim() || typeof value.name !== 'string' || !value.name.trim()) {
    throw new AccountError('Invalid account response')
  }
  return { id: value.id, name: value.name }
}

export async function accountRequest(action: string, payload?: object, accountId?: string): Promise<Record<string, unknown>> {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (accountId) headers.set(accountScopeHeader, accountId)
  const response = await fetch('/api/auth/' + action, payload ? {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  } : undefined)
  const result: unknown = await response.json().catch(() => undefined)
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new AccountError('Invalid account response')
  }
  const fields = result as Record<string, unknown>
  if (!response.ok) throw new AccountError(
    typeof fields.error === 'string' ? fields.error : 'Account request failed',
    typeof fields.code === 'string' ? fields.code : undefined,
  )
  return fields
}
