import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import { Agent, fetch } from 'undici'

const blocked = new BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['224.0.0.0', 3],
] as const) blocked.addSubnet(address, prefix, 'ipv4')

export async function readPublicEvidence(link: string, signal: AbortSignal) {
  const url = new URL(link)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || isIP(url.hostname) || url.hostname.startsWith('[')) {
    throw new Error('Use a public HTTPS link.')
  }
  const address = await lookup(url.hostname, { family: 4 })
  if (blocked.check(address.address, 'ipv4')) throw new Error('Use a public HTTPS link.')
  const dispatcher = new Agent({ connect: {
    family: 4,
    lookup: (_host, options, callback) => {
      if (options.all) callback(null, [address])
      else callback(null, address.address, 4)
    },
  } })
  try {
    const response = await fetch(url, { dispatcher, redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) })
    if (!response.ok || !/^(text\/html|text\/plain|application\/json)\b/i.test(response.headers.get('content-type') ?? '')) {
      throw new Error('The link needs to open a public page with readable completion evidence.')
    }
    let text = ''
    for await (const bytes of response.body ?? []) {
      text += Buffer.from(bytes).toString()
      if (text.length >= 100_000) break
    }
    return text.replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 18_000)
  } finally {
    await dispatcher.destroy()
  }
}
