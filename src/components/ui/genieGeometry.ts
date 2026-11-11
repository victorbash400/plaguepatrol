export interface MotionPoint { x: number; y: number }
type MotionRect = Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>

const mix = (from: number, to: number, progress: number) => from + (to - from) * progress
const smooth = (value: number) => value * value * (3 - 2 * value)

export function genieGeometry(box: MotionRect, target: MotionRect) {
  const x = target.left + target.width / 2 - box.left
  const y = target.top + target.height / 2 - box.top
  const edges = [y, box.height - y, x, box.width - x]
  const edge = edges.indexOf(Math.min(...edges))
  const horizontal = edge >= 2
  const reverse = edge === 0 || edge === 2
  const length = horizontal ? box.width : box.height
  const breadth = horizontal ? box.height : box.width
  const axial = horizontal ? x : y
  const center = horizontal ? y : x
  const depth = Math.min(length, horizontal ? target.width : target.height)
  const mouth = Math.min(breadth, horizontal ? target.height : target.width)
  const destination = reverse ? length - axial : axial

  function section(fraction: number, progress: number) {
    // Form the mouth before sliding the window along the curved sides.
    const bend = smooth(Math.min(1, progress / .55))
    const pull = smooth(Math.max(0, (progress - .33) / .67))
    const slide = mix(fraction, 1, pull)
    const curve = smooth(slide) * bend
    const cross = mix(breadth / 2, center, curve)
    const width = mix(breadth, mouth, curve)
    const distance = mix(length * slide, (destination - depth / 2) * slide, bend) + depth * fraction * bend
    return { start: cross - width / 2, width, distance }
  }

  return {
    horizontal, reverse, length, breadth,
    transform(from: number, size: number, progress: number) {
      const near = section(from / length, progress)
      const far = section((from + size) / length, progress)
      const ratio = near.width / far.width
      const perspective = (ratio - 1) / size
      const slope = (far.start * ratio - near.start) / size
      const travel = (far.distance * ratio - near.distance) / size
      const cross = horizontal ? box.top : box.left
      const axis = (horizontal ? box.left : box.top) + (reverse ? length : 0)
      const sign = reverse ? -1 : 1
      const crossStart = cross + near.start
      const axisStart = axis + sign * near.distance
      const crossSlope = slope + cross * perspective
      const axisSlope = sign * travel + axis * perspective
      const scale = near.width / breadth
      // The two ends of a strip map to adjacent cross sections of the funnel.
      return horizontal
        ? `matrix3d(${axisSlope},${crossSlope},0,${perspective},0,${scale},0,0,0,0,1,0,${axisStart},${crossStart},0,1)`
        : `matrix3d(${scale},0,0,0,${crossSlope},${axisSlope},0,${perspective},0,0,1,0,${crossStart},${axisStart},0,1)`
    },
  }
}
