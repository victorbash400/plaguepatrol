import type { Position } from '../battle/battlefield'
import { inside, mapSize } from './terrain'

const reconSectorSize = 3
const reconColumns = Math.ceil(mapSize / reconSectorSize)
const sectorCount = reconColumns ** 2

export function revealTerrain(explored: Set<number>, point: Position, radius: number) {
  const left = Math.max(0, Math.floor((point.x - radius) / reconSectorSize))
  const right = Math.min(reconColumns - 1, Math.floor((point.x + radius) / reconSectorSize))
  const top = Math.max(0, Math.floor((point.y - radius) / reconSectorSize))
  const bottom = Math.min(reconColumns - 1, Math.floor((point.y + radius) / reconSectorSize))
  for (let row = top; row <= bottom; row++) {
    const dy = (row + .5) * reconSectorSize - point.y
    for (let col = left; col <= right; col++) {
      const dx = (col + .5) * reconSectorSize - point.x
      if (dx * dx + dy * dy <= radius * radius) explored.add(row * reconColumns + col)
    }
  }
}

export function isCharted(explored: ReadonlySet<number>, point: Position) {
  return inside(point) && explored.has(reconSectorIndex(point))
}

const reconSectorIndex = (point: Position) => Math.floor(point.y / reconSectorSize) * reconColumns + Math.floor(point.x / reconSectorSize)

export function* chartedRuns(explored: ReadonlySet<number>) {
  for (let row = 0; row < reconColumns; row++) {
    for (let col = 0; col < reconColumns; col++) {
      if (!explored.has(row * reconColumns + col)) continue
      const start = col
      while (col + 1 < reconColumns && explored.has(row * reconColumns + col + 1)) col++
      yield {
        x: start * reconSectorSize, y: row * reconSectorSize,
        width: Math.min(mapSize, (col + 1) * reconSectorSize) - start * reconSectorSize,
        height: Math.min(reconSectorSize, mapSize - row * reconSectorSize),
      }
    }
  }
}

export function encodeExploration(explored: ReadonlySet<number>) {
  const bytes = new Uint8Array(Math.ceil(sectorCount / 8))
  for (const sector of explored) bytes[sector >> 3] |= 1 << (sector % 8)
  return btoa(String.fromCharCode(...bytes))
}

export const explorationSaveLength = Math.ceil(Math.ceil(sectorCount / 8) / 3) * 4

export function restoreExploration(encoded: string) {
  const bytes = atob(encoded)
  const explored = new Set<number>()
  for (let sector = 0; sector < sectorCount; sector++) {
    if (bytes.charCodeAt(sector >> 3) & 1 << (sector % 8)) explored.add(sector)
  }
  return explored
}
