import { existsSync } from 'node:fs'
import { createServer, type RequestListener } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sirv from 'sirv'
import { createApi } from './api'

export function createProductionHandler(env: NodeJS.ProcessEnv): RequestListener {
  const missing = ['COGNITO_CLIENT_ID', 'BEDROCK_PROJECT_ID', 'OUTBREAK_CACHE_TABLE'].filter(name => !env[name]?.trim())
  if (missing.length) throw new Error('Set the production variables ' + missing.join(', '))

  const client = fileURLToPath(new URL('../client/', import.meta.url))
  if (!existsSync(join(client, 'index.html'))) throw new Error('Run pnpm build before starting Plague Patrol')
  const assets = sirv(client, {
    etag: true,
    setHeaders(response, path) {
      if (path.startsWith('/assets/')) response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    },
  })
  const api = createApi({ ...env, PLAGUE_LOCAL_DEMO: '0', PLAGUE_PUBLIC_DEMO: '1', PLAGUE_SECURE_COOKIES: '1' })
  return (request, response) => api(request, response, () => {
    if (request.method === 'GET' || request.method === 'HEAD') assets(request, response)
    else response.writeHead(405, { Allow: 'GET, HEAD' }).end()
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? '3000')
  const host = process.env.HOST || '127.0.0.1'
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Set PORT to an integer from 1 to 65535')
  const server = createServer(createProductionHandler(process.env))
  server.listen(port, host, () => console.log(`Plague Patrol listening on ${host}:${port}`))
}
