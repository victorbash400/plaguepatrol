import { getTokenProvider } from '@aws/bedrock-token-generator'

const region = process.env.AWS_REGION || 'us-east-1'
const baseUrl = `https://bedrock-mantle.${region}.api.aws/v1`
const name = 'plaguepatrol-dev'
const token = getTokenProvider({ region, expiresInSeconds: 300 })

async function request(path, body) {
  const response = await fetch(baseUrl + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${await token()}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(`Bedrock HTTP ${response.status}: ${result.error?.message ?? 'Project request failed'}`)
  return result
}

let after
do {
  const query = after ? '?' + new URLSearchParams({ after }) : ''
  const projects = await request('/organization/projects' + query)
  const project = projects.data.find(project => project.name === name && project.status === 'active')
  if (project) {
    console.log(project.id)
    process.exit(0)
  }
  after = projects.has_more ? projects.last_id : undefined
} while (after)

if (!process.argv.includes('--create')) {
  throw new Error('No active Plague Patrol Bedrock project')
}

const project = await request('/organization/projects', {
  name,
  tags: { Application: 'PlaguePatrol', Environment: 'Development' },
})
console.log(project.id)
