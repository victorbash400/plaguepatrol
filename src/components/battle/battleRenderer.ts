import { fieldHeight, fieldWidth, type BattlefieldArt } from './battleArt'
import type { Position, Sector } from './battlefield'
import type { Battle } from './battleSimulation'

const tau = Math.PI * 2

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function ground(art: BattlefieldArt, biome: string) {
  const scene = surface(fieldWidth, fieldHeight)
  const ctx = scene.getContext('2d')
  if (!ctx) return scene
  ctx.drawImage(art.images[biome], 0, 0, fieldWidth, fieldHeight)
  for (const patch of art.scene.patches) {
    const tile = art.images[patch.art]
    const layer = surface(patch.width, patch.height)
    const brush = layer.getContext('2d')
    const pattern = brush?.createPattern(tile, 'repeat')
    if (!brush || !pattern) continue
    pattern.setTransform(new DOMMatrix().scale(.58, .42))
    brush.fillStyle = pattern
    brush.fillRect(0, 0, layer.width, layer.height)
    brush.globalCompositeOperation = 'destination-in'
    brush.save()
    brush.scale(1, patch.height / patch.width)
    const fade = brush.createRadialGradient(patch.width / 2, patch.width / 2, patch.width * .18,
      patch.width / 2, patch.width / 2, patch.width / 2)
    fade.addColorStop(0, '#fff')
    fade.addColorStop(1, '#fff0')
    brush.fillStyle = fade
    brush.fillRect(0, 0, patch.width, patch.width)
    brush.restore()
    ctx.globalAlpha = .28
    ctx.globalCompositeOperation = 'soft-light'
    ctx.drawImage(layer, patch.x - patch.width / 2, patch.y - patch.height / 2)
  }
  return scene
}

function sprite(ctx: CanvasRenderingContext2D, image: HTMLImageElement, position: Position, height: number, flip = false, angle = 0) {
  const width = image.naturalWidth / image.naturalHeight * height
  ctx.save()
  ctx.translate(Math.round(position.x), Math.round(position.y))
  if (angle) ctx.rotate(angle)
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(image, -width / 2, -height, width, height)
  ctx.restore()
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, alpha: number) {
  ctx.fillStyle = `rgba(17, 10, 26, ${alpha})`
  ctx.beginPath()
  ctx.ellipse(x + 5, y + 3, width, width * .27, -.15, 0, tau)
  ctx.fill()
}

function drawFire(ctx: CanvasRenderingContext2D, battle: Battle, reduced: boolean) {
  for (const shot of battle.shots) {
    const age = battle.elapsed - shot.at
    if (age > .41) continue
    const alpha = Math.max(0, 1 - age / .41)
    const tint = shot.hostile ? '#f088e6' : '#ffb04b'
    const vector = { x: shot.to.x - shot.from.x, y: shot.to.y - shot.from.y }
    const travel = Math.min(1, age / .20)
    ctx.save()
    ctx.globalAlpha = alpha
    if (travel < 1 || reduced) {
      const tip = reduced ? .85 : travel
      const tail = Math.max(0, tip - .50)
      ctx.lineCap = 'round'
      ctx.strokeStyle = tint
      ctx.lineWidth = shot.hostile ? 3 : 4
      ctx.beginPath()
      ctx.moveTo(shot.from.x + vector.x * tail, shot.from.y + vector.y * tail)
      ctx.lineTo(shot.from.x + vector.x * tip, shot.from.y + vector.y * tip)
      ctx.stroke()
      ctx.strokeStyle = shot.hostile ? '#fcd2ff' : '#fff0b2'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
    if (travel >= .65) {
      ctx.translate(shot.to.x, shot.to.y)
      ctx.fillStyle = shot.hostile ? '#f6a0ba' : '#e288dd'
      for (let index = 0; index < (reduced ? 3 : 7); index++) {
        const angle = index * 2.4 + shot.to.x
        const spread = 3 + age * (38 + index * 12)
        const x = Math.cos(angle) * spread
        const y = Math.sin(angle) * spread + age ** 2 * 49
        ctx.fillRect(x, y, index % 2 ? 2 : 3, 2)
      }
      ctx.fillStyle = '#ffe7a6'
      ctx.fillRect(-2, -2, 4, 4)
    }
    ctx.restore()
  }
}

export function createBattleRenderer(ctx: CanvasRenderingContext2D, battle: Battle, art: BattlefieldArt) {
  const { biome, art: enemy } = battle.field.threat
  const backdrop = ground(art, biome)
  const airborne = enemy === 'mosquito' || enemy === 'midge' || enemy === 'tsetse'
  const orderedProps = art.scene.props.map(prop => ({ y: prop.y, draw: () => {
    shadow(ctx, prop.x, prop.y - 1, prop.height * .35, .34)
    sprite(ctx, art.images[prop.art], prop, prop.height, prop.flip)
  } }))

  return (reduced: boolean, selected: Sector) => {
    const time = battle.elapsed
    ctx.drawImage(backdrop, 0, 0)
    const target = battle.posts[selected].position
    ctx.beginPath()
    ctx.ellipse(target.x - 15, target.y + 23, 72, 29, -.12, 0, tau)
    ctx.fillStyle = '#ffb14323'
    ctx.fill()
    ctx.strokeStyle = '#ffc066ae'
    ctx.lineWidth = 2
    ctx.stroke()
    const items = [...orderedProps]
    const camp = battle.posts.camp.position
    const healing = battle.allies.some(ally => ally.state === 'wounded')
    items.push({ y: camp.y + 23, draw: () => {
      const position = { x: camp.x - 24, y: camp.y + 23 }
      shadow(ctx, position.x, position.y, 21, .42)
      sprite(ctx, art.images[healing ? 'treatment' : 'medic'], position, healing ? 43 : 49)
    } })
    for (const ally of battle.allies) {
      if (ally.state === 'evacuated') continue
      items.push({ y: ally.y, draw: () => {
        const fallen = ally.state === 'fallen'
        const wounded = ally.state === 'wounded'
        const running = !fallen && Math.hypot(ally.x - ally.post.x, ally.y - ally.post.y) > 6
        const fired = !reduced && time - ally.lastShot < .105
        const artName = fallen ? 'casualty' : fired ? 'scout-fire' : running ? 'scout-run' : 'scout'
        const bob = reduced || fallen ? 0 : Math.sin(time * (running ? 20 : 4) + ally.id) * (running ? 2.7 : 1)
        shadow(ctx, ally.x, ally.y, fallen ? 23 : 19, .58)
        ctx.globalAlpha = fallen ? .71 : wounded ? .76 : 1
        sprite(ctx, art.images[artName], { x: ally.x + (fired ? ally.facing * 6 : 0), y: ally.y + bob }, fallen ? 27 : 53,
          ally.facing < 0, wounded ? -.15 : 0)
        ctx.globalAlpha = 1
      } })
    }
    for (const hostile of battle.hostiles) {
      items.push({ y: hostile.y, draw: () => {
        const dying = hostile.health <= 0
        const bob = reduced ? 0 : Math.sin(time * (airborne ? 12 : 6) + hostile.id) * (airborne ? 4 : 2)
        const stagger = time - hostile.flash < .12 ? (hostile.facing * -5) : 0
        const wings = !reduced && enemy === 'mosquito' && Math.floor(time * 15 + hostile.id) % 2
        const lifted = airborne ? 15 : enemy === 'mouse' ? 0 : 6
        shadow(ctx, hostile.x, hostile.y + 6, airborne ? 17 : 21, .42)
        ctx.globalAlpha = dying ? Math.max(0, 1 - (time - hostile.flash) / .23) : 1
        sprite(ctx, art.images[wings ? 'mosquito-wing' : enemy], { x: hostile.x + stagger, y: hostile.y - lifted + bob },
          airborne ? wings ? 38 : 51 : 46, hostile.facing > 0, reduced ? 0 : bob * .012)
        ctx.globalAlpha = 1
      } })
    }
    items.sort((a, b) => a.y - b.y).forEach(item => item.draw())
    drawFire(ctx, battle, reduced)
  }
}
