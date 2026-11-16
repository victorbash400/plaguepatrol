import assert from 'node:assert/strict'
import { copyFile, chmod } from 'node:fs/promises'
import { build } from 'esbuild'
import ffmpeg from 'ffmpeg-static'

assert(ffmpeg, 'FFmpeg is unavailable for the build platform')
await build({
  entryPoints: ['server/vercel.ts'],
  outfile: 'dist/server/vercel.cjs',
  platform: 'node',
  target: 'node24',
  format: 'cjs',
  bundle: true,
  external: ['aws-crt'],
})
await copyFile(ffmpeg, 'dist/server/ffmpeg')
await chmod('dist/server/ffmpeg', 0o755)
