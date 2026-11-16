import { fileURLToPath } from 'node:url'
import deployment from '../dist/server/vercel.cjs'

const ffmpeg = fileURLToPath(new URL('../dist/server/ffmpeg', import.meta.url))
export default deployment.createVercelHandler(process.env, ffmpeg)
