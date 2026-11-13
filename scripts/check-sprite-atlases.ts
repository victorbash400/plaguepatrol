import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { atlasAttachment, atlasCell, cargoAttachment, characterSheets, spriteAtlas, type AtlasActor, type AtlasClip } from '../src/components/operations/spriteAtlas'

const directory = new URL('../src/components/battle/assets/', import.meta.url)
const assets = readdirSync(directory).filter(name => name.includes('-atlas-') && name.endsWith('.webp'))
const checked: string[] = []
const { tile, columns, facings } = spriteAtlas
const width = tile * columns
const height = tile * facings.length
let occupied = 0

for (const actor of Object.keys(characterSheets) as AtlasActor[]) {
  const sheets = characterSheets[actor]
  for (const clip of Object.keys(sheets) as AtlasClip[]) {
    const sheet = sheets[clip]!
    const name = `${actor}-atlas-${clip}.webp`
    const path = fileURLToPath(new URL(name, directory))
    const decoder = spawnSync('ffmpeg', [
      '-v', 'error', '-i', path, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-vf',
      `crop='if(eq(iw,${width})*eq(ih,${height}),iw,0)':'if(eq(iw,${width})*eq(ih,${height}),ih,0)'`, '-',
    ], {
      maxBuffer: width * height * 4 + 4096,
    })
    if (decoder.error?.message.includes('ENOENT')) throw new Error('Install FFmpeg to run the sprite pixel audit.')
    if (decoder.error) throw decoder.error
    assert.equal(decoder.status, 0, `${name}: ${decoder.stderr.toString()}`)
    const pixels = decoder.stdout
    assert.equal(pixels.length, width * height * 4, `${name}: expected a 1024 × 1024 RGBA image`)
    checked.push(name)

    const usedColumns = new Set<number>()
    for (const track of Object.values(sheet.tracks)) {
      const first = track.firstColumn ?? 0
      assert.ok(Number.isInteger(track.frames) && track.frames > 0 && first + track.frames <= sheet.frames, name)
      for (let frame = first; frame < first + track.frames; frame++) {
        assert.ok(!usedColumns.has(frame), `${name}: overlapping tracks at column ${frame}`)
        usedColumns.add(frame)
      }
      if (track.timing.basis === 'event' && track.timing.contactFrame !== undefined) {
        assert.ok(track.timing.contactFrame >= 0 && track.timing.contactFrame < track.frames, name)
      }
    }
    assert.equal(usedColumns.size, sheet.frames, `${name}: every occupied column belongs to a track`)
    for (const [kind, attachment] of Object.entries(sheet.attachments ?? {})) {
      assert.ok(usedColumns.has(attachment.frame), `${name}: invalid ${kind} frame`)
      assert.equal(attachment.points.length, sheet.rows, `${name}: ${kind} coverage by facing`)
      for (const [row, point] of attachment.points.entries()) {
        assert.deepEqual(atlasAttachment(actor, clip, kind as Parameters<typeof atlasAttachment>[2], row, attachment.frame), point, name)
        assert.equal(atlasAttachment(actor, clip, kind as Parameters<typeof atlasAttachment>[2], row, (attachment.frame + 1) % columns), undefined, name)
        assert.ok(point.x >= 0 && point.x < tile && point.y >= 0 && point.y < tile, `${name}: ${kind} bounds`)
      }
    }

    for (let row = 0; row < facings.length; row++) {
      for (let column = 0; column < columns; column++) {
        const cell = atlasCell(actor, clip, row, column)
        const label = `${name} ${facings[row]}:${column}`
        let ink = 0
        let top = tile
        let bottom = -1
        for (let y = 0; y < tile; y++) {
          for (let x = 0; x < tile; x++) {
            const alpha = pixels[((row * tile + y) * width + column * tile + x) * 4 + 3]
            if (alpha < 80) continue
            assert.ok(x > 0 && x < tile - 1 && y > 0 && y < tile - 1, `${label}: artwork touches a cell border`)
            ink++
            top = Math.min(top, y)
            bottom = Math.max(bottom, y)
          }
        }
        if (!cell) {
          assert.equal(ink, 0, `${label}: artwork outside declared tracks`)
          continue
        }
        if ((actor === 'crew' || actor === 'gatherer') && (clip === 'carry' || clip === 'unload')) {
          const mount = cargoAttachment(actor, clip, row, column)
          const occluded = row === 4 || actor === 'gatherer' && clip === 'carry' && row === 5
          if (occluded || clip === 'unload' && column >= 2) {
            assert.equal(mount, undefined, `${label}: cargo is hidden or released`)
          } else {
            assert.ok(mount, `${label}: missing load attachment`)
            const alpha = pixels[((row * tile + mount.y) * width + column * tile + mount.x) * 4 + 3]
            assert.ok(alpha >= 80, `${label}: attachment is outside the painted load`)
          }
        }
        occupied++
        assert.ok(ink > 450 && ink < 5600, `${label}: silhouette coverage ${ink}`)
        const downed = clip === 'reaction' && column >= 4
        if (!downed) assert.ok(Math.abs(bottom - cell.anchor.y) <= 4, `${label}: baseline ${bottom}`)
        if (clip === 'idle' || clip === 'neutral' || clip === 'walk') {
          assert.ok(Math.abs(bottom - top + 1 - spriteAtlas.standingHeight) <= 16, `${label}: standing scale`)
        }
      }
    }
  }
}

assert.deepEqual(checked.sort(), assets.sort(), 'Every checked-in atlas has metadata')
console.log(`Verified ${checked.length} sprite atlases and ${occupied} occupied cells.`)
