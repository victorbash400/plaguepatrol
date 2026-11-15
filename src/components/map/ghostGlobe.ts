const turn = Math.PI * 2
const tilt = .26
const cosTilt = Math.cos(tilt)
const sinTilt = Math.sin(tilt)

type Wisp = {
  longitude: number
  latitude: number
  radius: number
  phase: number
  stream: number
  size: number
  shade: number
}

function makeWisps() {
  // A fixed seed keeps the composition stable when the scan starts again.
  let seed = 731
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  return Array.from({ length: 7600 }, (_, index): Wisp => {
    const stream = index < 3600 ? 0 : index < 6400 ? 1 : 2
    const hemisphere = index % 2 ? 1 : -1
    const strand = Math.floor(index / 2) % 6
    const spread = random() + random() - 1
    return {
      longitude: stream === 2 ? strand * turn / 6 + spread * .065 : random() * turn,
      latitude: stream === 1 ? hemisphere * (1.02 + .055 * strand) + spread * .09 : Math.asin(2 * random() - 1),
      radius: .97 + spread * (stream === 2 ? .035 : .075) + (index % 53 === 0 ? .08 : 0),
      phase: random() * turn,
      stream,
      size: (stream === 0 ? 2.3 : 3.1) + random() ** 3 * 2.2,
      shade: index % 53 === 0 ? 2 : stream === 0 ? 0 : 1,
    }
  })
}

const wisps = makeWisps()

// Paint the lanterns once. Every frame only composites the cached sprites.
function paintLantern(core: string, rim: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 48
  const context = sprite.getContext('2d')!
  const glow = context.createRadialGradient(22, 28, 5, 22, 28, 20)
  glow.addColorStop(0, rim)
  glow.addColorStop(1, 'transparent')
  context.fillStyle = glow
  context.fillRect(2, 8, 40, 40)

  const flame = context.createLinearGradient(0, 1, 0, 30)
  flame.addColorStop(0, '#e84a0800')
  flame.addColorStop(.6, rim)
  flame.addColorStop(1, core)
  context.fillStyle = flame
  context.beginPath()
  context.moveTo(17, 25)
  context.bezierCurveTo(12, 15, 33, 13, 33, 2)
  context.bezierCurveTo(41, 12, 23, 16, 29, 25)
  context.fill()

  // Offset lobes, a stem, and a cutout face keep the silhouette legible at small sizes.
  context.fillStyle = rim
  for (const x of [15, 29]) {
    context.beginPath()
    context.ellipse(x, 29, 9, 10, 0, 0, turn)
    context.fill()
  }
  context.fillStyle = core
  context.beginPath()
  context.ellipse(22, 29, 9, 11, 0, 0, turn)
  context.fill()
  context.fillStyle = '#54200d'
  context.fillRect(21, 15, 4, 5)
  for (const x of [17, 27]) {
    context.beginPath()
    context.moveTo(x - 3, 29)
    context.lineTo(x, 24)
    context.lineTo(x + 3, 29)
    context.fill()
  }
  context.beginPath()
  context.moveTo(16, 32)
  context.quadraticCurveTo(22, 35, 28, 32)
  context.quadraticCurveTo(22, 40, 16, 32)
  context.fill()
  return sprite
}

let lanterns: HTMLCanvasElement[] | undefined

export function drawGhostGlobe(context: CanvasRenderingContext2D, size: number, scale: number, seconds: number) {
  const radius = size / 2.3
  lanterns ??= [paintLantern('#e98134', '#b24014'), paintLantern('#ff9c42', '#ef541c'), paintLantern('#ffbf64', '#ff702b')]
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, size, size)
  context.translate(size / 2, size / 2)

  const veil = context.createRadialGradient(0, 0, radius * .15, 0, 0, radius * 1.02)
  veil.addColorStop(0, '#1c0f12dc')
  veil.addColorStop(.88, '#211012cb')
  veil.addColorStop(1, '#21101200')
  context.globalAlpha = 1
  context.fillStyle = veil
  context.fillRect(-radius * 1.02, -radius * 1.02, radius * 2.04, radius * 2.04)

  for (const wisp of wisps) {
    const longitude = wisp.longitude + seconds * (wisp.stream === 1 ? .23 : .14)
    const wave = Math.sin(longitude * 3 + seconds * .76)
    const drift = Math.sin(wisp.phase + seconds * 1.16)
    const latitude = wisp.latitude + wave * (wisp.stream === 1 ? .092 : .037) + drift * .014
    const twist = wisp.stream === 2 ? .48 * Math.sin(latitude * 3 + seconds * .63) : 0
    const distance = wisp.radius + .018 * Math.sin(longitude * 2 + latitude * 4 - seconds * 1.1)
    const ring = Math.cos(latitude) * distance
    const x = Math.sin(longitude + twist) * ring
    const y = Math.sin(latitude) * distance
    const z = Math.cos(longitude + twist) * ring
    const tiltedY = y * cosTilt - z * sinTilt
    const depth = y * sinTilt + z * cosTilt
    const perspective = .96 / (1 - .19 * depth)
    const shimmer = .86 + .14 * Math.sin(wisp.phase + seconds * 1.8)
    const front = Math.max(0, Math.min(1, (depth + 1) / 2))
    const opacity = wisp.shade === 0 ? .09 + .29 * front : .18 + .67 * front ** 1.5
    const spriteSize = wisp.size * scale * perspective * (wisp.shade === 2 ? 2.35 : 1.5)

    context.globalAlpha = opacity * shimmer
    context.drawImage(lanterns[wisp.shade], x * radius * perspective - spriteSize * .46,
      -tiltedY * radius * perspective - spriteSize * .6, spriteSize, spriteSize)
  }

  context.globalAlpha = 1
}
