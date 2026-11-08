export interface Account {
  id: string
  name: string
}

export class AccountError extends Error {
  constructor(message: string, public code?: string) { super(message) }
}

export async function accountRequest<T>(action: string, payload?: object): Promise<T> {
  const response = await fetch('/api/auth/' + action, payload ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  } : undefined)
  const result = await response.json()
  if (!response.ok) throw new AccountError(result.error ?? 'Account request failed', result.code)
  return result
}
