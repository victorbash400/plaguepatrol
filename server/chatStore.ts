import { createHash, randomUUID } from 'node:crypto'
import { Agent } from 'node:https'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { fromIni } from '@aws-sdk/credential-providers'
import { DynamoDBDocumentClient, GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'
import type { AwsCredentialIdentityProvider } from '@aws-sdk/types'
import { readStoredThread, type SavedThread, type ThreadSummary } from '../src/lib/chatHistory'

type Directory = { revision: string; threads: ThreadSummary[] }
type Tombstone = { deleted: true }
type Item = Directory | SavedThread | Tombstone
type Write = { key: string; value: Item; previous?: string | number }
export type ChatStorage = { read: (key: string) => Promise<Item | undefined>; write: (changes: Write[]) => Promise<void> }

export class ChatConflict extends Error {
  constructor() { super('This chat changed in another session. Reopen it from Chats and try again.') }
}

export class ChatStorageError extends Error {}

const transport = new Agent({ family: 4, keepAlive: true })

export function createChatStorage(env: NodeJS.ProcessEnv, region: string, hostedCredentials?: AwsCredentialIdentityProvider): ChatStorage {
  const table = env.OUTBREAK_CACHE_TABLE
  if (!table && env.PLAGUE_LOCAL_DEMO === '1') {
    const items = new Map<string, Item>()
    return {
      async read(key) { return items.get(key) },
      async write(changes) {
        if (changes.some(({ key, previous }) => {
          const current = items.get(key)
          return previous === undefined ? current !== undefined : !current || !('revision' in current) || current.revision !== previous
        })) throw new ChatConflict()
        for (const { key, value } of changes) items.set(key, value)
      },
    }
  }
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({
    region,
    credentials: hostedCredentials ?? (env.AWS_PROFILE ? fromIni({ profile: env.AWS_PROFILE, ignoreCache: true, clientConfig: { region } }) : undefined),
    requestHandler: { httpsAgent: transport, connectionTimeout: 5_000, requestTimeout: 8_000, throwOnRequestTimeout: true },
  }), { marshallOptions: { removeUndefinedValues: true } })
  return {
    async read(key) {
      if (!table) throw new ChatStorageError('Chat history storage is unavailable.')
      return (await db.send(new GetCommand({ TableName: table, Key: { cacheKey: key }, ConsistentRead: true }))).Item?.value
    },
    async write(changes) {
      if (!table) throw new ChatStorageError('Chat history storage is unavailable.')
      try {
        await db.send(new TransactWriteCommand({ TransactItems: changes.map(({ key, value, previous }) => ({
          Put: {
            TableName: table,
            Item: { cacheKey: key, value },
            ConditionExpression: previous === undefined ? 'attribute_not_exists(cacheKey)' : '#value.#revision = :previous',
            ...(previous !== undefined && {
              ExpressionAttributeNames: { '#value': 'value', '#revision': 'revision' },
              ExpressionAttributeValues: { ':previous': previous },
            }),
          },
        })) }))
      } catch (error) {
        if (error instanceof Error && error.name === 'TransactionCanceledException' && 'CancellationReasons' in error &&
            Array.isArray(error.CancellationReasons) &&
            error.CancellationReasons.some(reason => reason.Code === 'ConditionalCheckFailed' || reason.Code === 'TransactionConflict')) {
          throw new ChatConflict()
        }
        throw error
      }
    },
  }
}

export function accountChats(storage: ChatStorage, accountId: string) {
  const key = 'wisp-chat:v1:' + createHash('sha256').update(accountId).digest('hex')
  const directoryKey = key + ':directory'
  const threadKey = (id: string) => key + ':' + id

  async function directory() {
    const item = await storage.read(directoryKey)
    if (item && 'threads' in item) return item
  }

  async function raw(id: string) {
    const item = await storage.read(threadKey(id))
    if (item && !('threads' in item)) return item
  }

  return {
    async list() { return (await directory())?.threads ?? [] },
    async get(id: string) {
      const item = await raw(id)
      if (item && 'messages' in item) return readStoredThread(item) ?? undefined
    },
    async save(id: string, revision: number, next: Omit<SavedThread, 'id' | 'revision' | 'updatedAt'> | null, importing = false) {
      const value: SavedThread | Tombstone = next
        ? { ...next, id, revision: revision + 1, updatedAt: new Date().toISOString() }
        : { deleted: true }
      if (Buffer.byteLength(JSON.stringify(value)) > 340_000) throw new ChatStorageError('This conversation is full. Start a new chat to continue.')
      for (let attempt = 0; attempt < 4; attempt++) {
        const [previous, index] = await Promise.all([raw(id), directory()])
        if (importing && previous) return
        if ((!previous && revision !== 0) || (previous && (!('revision' in previous) || previous.revision !== revision))) {
          throw new ChatConflict()
        }
        const threads = (index?.threads ?? []).filter(thread => thread.id !== id)
        if ('messages' in value) {
          const { messages, ...entry } = value
          threads.unshift({ ...entry, preview: (messages.at(-2)?.content ?? '').trim().slice(0, 100) })
        }
        const updated: Directory = { revision: randomUUID(), threads }
        if (Buffer.byteLength(JSON.stringify(updated)) > 340_000) throw new ChatStorageError('Chat history is full. Delete a conversation before starting another.')
        try {
          await storage.write([
            { key: threadKey(id), value, previous: revision || undefined },
            { key: directoryKey, value: updated, previous: index?.revision },
          ])
          return
        } catch (error) {
          if (!(error instanceof ChatConflict) || attempt === 3) throw error
        }
      }
    },
  }
}
