import assert from 'node:assert/strict'
import { responseLinks, searchOrganizations } from '../src/lib/organizations'

const inReview = Date.parse('2026-11-09T00:00:00Z')
const reviewDue = Date.parse('2027-02-07T00:00:00Z')
const report = '2026-DON625'

assert.deepEqual(responseLinks(report, inReview).map(link => new URL(link.url).hostname), ['www.afro.who.int', 'go.ifrc.org'])
assert.equal(responseLinks(report, reviewDue - 1).length, 2)
assert.deepEqual(responseLinks(report, reviewDue), [])
assert.deepEqual(responseLinks(report, inReview - 1), [])
assert.deepEqual(responseLinks('2025-DON589', inReview), [])
assert.deepEqual(responseLinks('2026-DON623', inReview), [])
assert.deepEqual(searchOrganizations('Red Cross').map(organization => organization.url), ['https://go.ifrc.org/'])
assert.deepEqual(searchOrganizations('WHO').map(organization => organization.name), ['World Health Organization'])
assert.deepEqual(searchOrganizations('Africa CDC').map(organization => organization.url), ['https://africacdc.org/'])
console.log('Verified official response links, report scope and review expiry')
