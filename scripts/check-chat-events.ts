import assert from 'node:assert/strict'
import { readChatStream } from '../src/lib/chatEvents'
import { readChatHistory } from '../src/lib/chatHistory'
import type { ChatPart } from '../src/lib/chatParts'

const encoder = new TextEncoder()
const reply = { role: 'assistant', content: 'Report found.' }

function response(chunks: string[]) {
  return new Response(new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  }))
}

const snapshots: ChatPart[][] = []
const answer = await readChatStream(response([
  '{"type":"text","text":"Checking records."}\n',
  '{"type":"tool","id":"reports","name":"search_',
  'reports"}\n{"type":"tool","id":"orgs","name":"search_organizations"}\n',
  '{"type":"tool-result","id":"orgs","status":"error"}\n',
  '{"type":"tool-result","id":"reports","status":"success"}\n',
  '{"type":"text","text":"Report "}\n{"type":"text","text":"found."}\n',
  JSON.stringify({ type: 'reply', message: reply }) + '\n',
]), parts => snapshots.push(parts))
assert.deepEqual(snapshots[2], [
  { type: 'text', text: 'Checking records.' },
  { type: 'tool', id: 'reports', name: 'search_reports', status: 'running' },
  { type: 'tool', id: 'orgs', name: 'search_organizations', status: 'running' },
])
assert.deepEqual(answer.parts, [
  { type: 'text', text: 'Checking records.' },
  { type: 'tool', id: 'reports', name: 'search_reports', status: 'success' },
  { type: 'tool', id: 'orgs', name: 'search_organizations', status: 'error' },
  { type: 'text', text: 'Report found.' },
])
const messages = [{ role: 'user', content: 'Find a report' }, answer]
assert.deepEqual(readChatHistory(JSON.stringify({ thread: { id: 0, title: 'Reports', messages }, history: [] })).thread.messages, messages)

await assert.rejects(readChatStream(response([
  '{"type":"error","message":"Chat unavailable. Try again."}\n',
]), () => {}), { message: 'Chat unavailable. Try again.' })
await assert.rejects(readChatStream(response([
  '{"type":"tool","id":"open","name":"open_report"}\n',
]), () => {}), { message: 'Chat response ended early. Try again.' })
await assert.rejects(readChatStream(response([
  '{"type":"tool","id":"open","name":"open_report"}\n',
  JSON.stringify({ type: 'reply', message: reply }) + '\n',
]), () => {}), { message: 'Chat tool did not finish. Try again.' })
console.log('Verified interleaved text and tool calls, history restore and interrupted responses')
