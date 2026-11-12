export const simulationStepMs = 50
export const renderStepMs = 1000 / 30
const maxCatchUpTicks = 8

export function createOperationClock(now: number) {
  let last = now
  let pending = 0
  return {
    reset(timestamp: number) {
      last = timestamp
    },
    renderPhase(timestamp: number, speed: number) {
      return Math.min(1, (pending + Math.max(0, timestamp - last) * speed) / simulationStepMs)
    },
    pump(timestamp: number, speed: number, tick: (seconds: number) => void) {
      const elapsed = Math.max(0, timestamp - last)
      last = timestamp
      if (!speed) return 0
      pending = Math.min(simulationStepMs * maxCatchUpTicks, pending + elapsed * speed)
      const steps = Math.floor(pending / simulationStepMs)
      pending -= steps * simulationStepMs
      for (let index = 0; index < steps; index++) tick(simulationStepMs / 1000)
      return steps
    },
  }
}
