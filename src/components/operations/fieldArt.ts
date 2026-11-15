import { battleImage } from '../battle/battleArt'
import timber from './assets/hud/materials.webp?url'
import kits from './assets/hud/kits.webp?url'
import provisions from './assets/hud/supplies.webp?url'

const resourceArt: Record<string, string> = {
  'load-timber': timber,
  'load-provisions': provisions,
  'load-kit': kits,
}

export function fieldArt(name: string) {
  return resourceArt[name] ?? battleImage(name)
}
