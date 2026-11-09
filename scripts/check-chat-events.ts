import assert from 'node:assert/strict'
import { readChatStream, type ChatTool } from '../src/lib/chatEvents'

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

const tools: ChatTool[] = []
assert.deepEqual(await readChatStream(response([
  '{"type":"tool","name":"search_',
  'reports"}\n{"type":"tool","name":"unknown"}\n',
  JSON.stringify({ type: 'reply', message: reply }) + '\n',
]), name => tools.push(name)), reply)
assert.deepEqual(tools, ['search_reports'])

await assert.rejects(readChatStream(response([
  '{"type":"error","message":"Chat unavailable. Try again."}\n',
]), () => {}), { message: 'Chat unavailable. Try again.' })
await assert.rejects(readChatStream(response([
  '{"type":"tool","name":"open_report"}\n',
]), () => {}), { message: 'Chat response ended early. Try again.' })
console.log('Verified streamed tool events, replies and interrupted responses')
