import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const api = createApi(env)
  const previewApi = createApi({ ...env, PLAGUE_LOCAL_DEMO: '0' })
  return {
    build: { outDir: 'dist/client' },
    plugins: [
      react(),
      {
        name: 'plague-patrol-api',
        configureServer(server) {
          server.middlewares.use(api)
        },
        configurePreviewServer(server) {
          server.middlewares.use(previewApi)
        },
      },
    ],
  }
})
