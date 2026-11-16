import { Agent } from 'node:https'
import { fromIni } from '@aws-sdk/credential-providers'
import type { AwsCredentialIdentityProvider } from '@aws-sdk/types'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import type { OutbreakFeed } from '../src/lib/outbreaks'
import { readOutbreakFeed } from '../src/lib/readOutbreakFeed'
import { readWho, withReviewedCountries } from './who'

const freshMs = 30 * 60_000
const failureCooldownMs = 2 * 60_000
const retentionMs = 7 * 24 * 60 * 60_000
const cacheTransport = new Agent({ family: 4, keepAlive: true })
const key = { cacheKey: 'who-don:v1' }

export function createFeed(table: string | undefined, region: string, profile?: string, hostedCredentials?: AwsCredentialIdentityProvider) {
  const credentials = hostedCredentials ?? (profile ? fromIni({ profile, ignoreCache: true, clientConfig: { region } }) : undefined)
  const db = table ? DynamoDBDocumentClient.from(new DynamoDBClient({
    region,
    credentials,
    requestHandler: {
      httpsAgent: cacheTransport,
      connectionTimeout: 5_000,
      requestTimeout: 8_000,
      throwOnRequestTimeout: true,
    },
  })) : undefined
  let local: OutbreakFeed | undefined
  let retryAfter = 0
  let pending: Promise<OutbreakFeed> | undefined

  async function refresh() {
    const now = Date.now()
    if (local && now < retryAfter && now - Date.parse(local.fetchedAt) < retentionMs) return { ...local, stale: true }
    const stored: unknown = db && (!local || now - Date.parse(local.fetchedAt) >= freshMs)
      ? (await db.send(new GetCommand({ TableName: table, Key: key, ConsistentRead: true }))).Item?.feed
      : undefined
    const shared = stored === undefined ? undefined : readOutbreakFeed(stored)
    if (shared) shared.reports = shared.reports.map(withReviewedCountries)
    const cached = shared && (!local || Date.parse(shared.fetchedAt) > Date.parse(local.fetchedAt)) ? shared : local
    if (cached && now - Date.parse(cached.fetchedAt) < freshMs) {
      local = cached
      return cached
    }
    let reports
    try {
      reports = await readWho()
    } catch (error) {
      if (cached && now - Date.parse(cached.fetchedAt) < retentionMs) {
        local = cached
        retryAfter = now + failureCooldownMs
        return { ...cached, stale: true }
      }
      throw error
    }
    const feed = { reports, fetchedAt: new Date().toISOString(), stale: false }
    if (db) {
      await db.send(new PutCommand({
        TableName: table,
        Item: { ...key, feed, expiresAt: Math.floor((now + retentionMs) / 1000) },
      }))
    }
    local = feed
    return feed
  }

  return () => {
    pending ??= refresh().finally(() => { pending = undefined })
    return pending
  }
}
