import assert from 'node:assert/strict'
import { responseLinks, reviewedChatResources, searchOrganizations } from '../src/lib/organizations'
import { whoReportUrl, type ChatMessage } from '../src/lib/outbreaks'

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
assert.deepEqual(searchOrganizations('Americas').map(organization => organization.acronym), ['PAHO'])
assert.deepEqual(searchOrganizations('EU/EEA').map(organization => organization.acronym), ['ECDC'])
assert.deepEqual(searchOrganizations('U.S. CDC').map(organization => organization.url), ['https://www.cdc.gov/global-health/about/'])

const directoryUrl = 'https://go.ifrc.org/'
const responseUrl = 'https://go.ifrc.org/emergencies/7937/overview'
const message: ChatMessage = {
  role: 'assistant',
  content: 'Response resources',
  sources: [{ id: report, title: 'Ebola report', url: whoReportUrl(report) }],
  resources: [
    { title: 'IFRC', url: directoryUrl },
    { title: 'IFRC emergency', url: responseUrl },
    { title: 'Unreviewed link', url: 'https://go.ifrc.org/emergencies/7938/overview' },
  ],
}
assert.deepEqual(reviewedChatResources(message, inReview).map(link => link.url), [directoryUrl, responseUrl])
assert.deepEqual(reviewedChatResources(message, reviewDue).map(link => link.url), [directoryUrl])
assert.deepEqual(reviewedChatResources({ ...message, sources: [] }, inReview).map(link => link.url), [directoryUrl])
assert.equal(message.resources?.length, 3)
console.log('Verified official response links, report scope and review expiry')
