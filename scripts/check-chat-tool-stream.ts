import assert from 'node:assert/strict'
import { OpenAIModel } from '@strands-agents/sdk/models/openai'
import { answerWorkspace } from '../server/workspaceAgent'
import type { ChatProgress } from '../src/lib/chatEvents'

function stream(chunks: object[]) {
  return new Response(chunks.map(chunk => 'data: ' + JSON.stringify(chunk) + '\n\n').join('') + 'data: [DONE]\n\n', {
    headers: { 'Content-Type': 'text/event-stream' },
  })
}

function chunk(delta: object, finish_reason: string | null = null) {
  return { choices: [{ index: 0, delta, finish_reason }] }
}

let requests = 0
const model = new OpenAIModel({
  api: 'chat', modelId: 'test', apiKey: 'test',
  clientConfig: {
    fetch: async (_url, init) => {
      if (++requests === 1) {
        return stream([
          chunk({ role: 'assistant', content: 'Searching. ', tool_calls: [
            { index: 0, id: 'reports', function: { name: 'search_reports', arguments: '{"query":"pl' } },
            { index: 1, id: 'organizations', function: { name: 'search_organizations', arguments: '{"query":"WH' } },
          ] }),
          chunk({ tool_calls: [
            { index: 0, function: { arguments: 'ague"}' } },
            { index: 1, function: { arguments: 'O"}' } },
          ] }),
          chunk({}, 'tool_calls'),
        ])
      }

      const { messages } = JSON.parse(String(init?.body))
      const calls = messages.find((message: { tool_calls?: object[] }) => message.tool_calls)?.tool_calls
      assert.deepEqual(calls.map((call: { function: { arguments: string } }) => JSON.parse(call.function.arguments)), [
        { query: 'plague' }, { query: 'WHO' },
      ])
      return stream([chunk({ role: 'assistant', content: 'Search complete.' }), chunk({}, 'stop')])
    },
  },
})

const progress: ChatProgress[] = []
const reply = await answerWorkspace(model, [{ role: 'user', content: 'Search reports and organizations.' }], [], undefined,
  AbortSignal.timeout(5000), event => progress.push(event))
assert.equal(requests, 2)
assert.equal(reply.content, 'Search complete.')
assert.deepEqual(progress.filter(event => event.type === 'tool-result').map(event => [event.id, event.status]).sort(), [
  ['organizations', 'success'], ['reports', 'success'],
])
