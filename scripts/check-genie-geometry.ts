import assert from 'node:assert/strict'
import { genieGeometry } from '../src/components/ui/genieGeometry'

const box = { left: 240, top: 180, width: 520, height: 340 }
const slots = [
  { left: 610, top: 40, horizontal: false, reverse: true },
  { left: 350, top: 720, horizontal: false, reverse: false },
  { left: 40, top: 390, horizontal: true, reverse: true },
  { left: 900, top: 255, horizontal: true, reverse: false },
]
const width = 32
const height = 26

function project(transform: string, x: number, y: number) {
  const m = transform.slice('matrix3d('.length, -1).split(',').map(Number)
  const w = m[3] * x + m[7] * y + m[15]
  return { x: (m[0] * x + m[4] * y + m[12]) / w, y: (m[1] * x + m[5] * y + m[13]) / w }
}

for (const slot of slots) {
  const geometry = genieGeometry(box, { ...slot, width, height })
  const { horizontal, reverse, length, breadth } = geometry
  assert.equal(horizontal, slot.horizontal)
  assert.equal(reverse, slot.reverse)
  const size = length / 12

  function boundary(strip: number, progress: number, end: boolean, cross: number) {
    const matrix = geometry.transform(strip * size, size, progress)
    const axis = end ? size : 0
    return horizontal ? project(matrix, axis, cross) : project(matrix, cross, axis)
  }

  for (let frame = 0; frame <= 42; frame++) {
    const progress = frame / 42
    for (let strip = 0; strip < 11; strip++) {
      for (const cross of [0, breadth]) {
        const a = boundary(strip, progress, true, cross)
        const b = boundary(strip + 1, progress, false, cross)
        assert(Math.hypot(a.x - b.x, a.y - b.y) < .001, 'Adjacent strips share each edge')
      }
    }
  }

  for (const [progress, rect] of [[0, box], [1, { ...slot, width, height }]] as const) {
    const corners = [0, breadth].flatMap(cross => [boundary(0, progress, false, cross), boundary(11, progress, true, cross)])
    assert(Math.abs(Math.min(...corners.map(point => point.x)) - rect.left) < .001)
    assert(Math.abs(Math.min(...corners.map(point => point.y)) - rect.top) < .001)
    assert(Math.abs(Math.max(...corners.map(point => point.x)) - rect.left - rect.width) < .001)
    assert(Math.abs(Math.max(...corners.map(point => point.y)) - rect.top - rect.height) < .001)
  }

  const [first, middle, last] = [0, 6, 11].map(strip => boundary(strip, .5, false, breadth))
  const cross = (middle.x - first.x) * (last.y - first.y) - (middle.y - first.y) * (last.x - first.x)
  assert(Math.abs(cross) > 1, 'The intermediate window edge must bend')
}
console.log('Genie geometry verified in all four directions, including joined strips and exact endpoints')
