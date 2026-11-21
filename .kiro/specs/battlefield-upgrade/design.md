# Battlefield upgrade design

## Overview

The upgrade keeps the existing field exercise loop while making geography, construction, and movement more predictable. Saved exercises resume on their original layout.

## Architecture

Terrain owns authored geography and derived spatial indexes. Operation owns entities, orders, and mutable obstruction. The clock produces fixed ticks and a fractional render phase. The canvas consumes terrain, simulation state, and presentation-only unit positions. React owns controls and the HUD. Checkpoints contain gameplay state and reconstruct derived data on restore.

```mermaid
flowchart LR
    Layout --> Terrain
    Terrain --> Passability
    Orders --> Operation
    Passability --> Operation
    Clock --> Operation
    Operation --> Checkpoint
    Operation --> Presentation
    Terrain --> Presentation
    Presentation --> Canvas
```

## Components and Interfaces

### Environment

Compile the existing authored layout first. Build a clearance grid from starting space, roads, bridges, and operational site footprints. Groves keep their existing seeded candidate order and trunk spacing. Separate ground-cover and shore decoration from physical sites so cosmetic density cannot close an entrance or invalidate a checkpoint. Generate that decoration once and bucket it through the same terrain lookup used for static props. Flooded terrain recomputes water and bridge surfaces, while decorative plant placements remain on their original banks.

The map catalog continues to define the mission's recognizable pieces. The lake has a protected staging clearing and river crossings, the forest reads as continuous stands separated by trails, the ridge preserves dry grades and access, the courtyard reads as a settlement, and the port preserves paved shore access. Stable interactive sites keep their existing identifiers and coordinates.

### Building geometry

A footprint has integer bounds and optional facing. New structures use four quarter turns. Odd turns exchange width and depth. The entrance edge is derived from the facing, and the footprint preview marks that edge with a short directional indicator. Sprite art is pre-rendered in an isometric view. Reflect supported views where appropriate and use the ground indicator for the exact entrance. Old checkpoints continue to use their saved footprint and unrestricted access if the facing is absent.

Use deterministic approach order, preferring entrance cells before service sides. Keep actual fit, cost, worker eligibility, and route connectivity authoritative at placement. Any rejection occurs before deducting stock or assigning work. Geometry remains shared by construction, art, picking, obstruction, and the minimap.

### Perimeter

A staffed base needs a crossing through a defensive line. A dedicated gate occupies one segment on a road, remains traversable by crew, and presents closed obstruction to ground hostiles while intact. Gate and barricade integrity share the breach and repair conventions. A route blocked for hostiles remains available to authorized logistics. Hostiles can take another approach where geography permits. Start with one gate on eligible authored roads while preserving the surrounding starter walls.

### Simulation and performance

Fixed 50 ms ticks continue to own movement, combat, construction, and raid schedules. Pausing or changing tab visibility rebases the clock without losing fractional progress. Render phase is the remainder of elapsed active time. Retain the previous committed coordinates for one tick, interpolate only the visual position, and keep order targets authoritative in simulation space. The first frame after an operation load draws committed coordinates.

Use direct segment checks first. Breadth-first searches keep the existing neighbor order and rail rules. Reuse typed traversal storage by grid size across synchronous searches and allow multiple candidate checks to share a traversal where appropriate. Keep passability identity as an invalidation boundary. Avoid scanning decor for each frame. The placement cache keys on footprint, structure kind, grid identity, resource thresholds, and crew overlap. The placement command performs the final check before deducting resources or assigning crew.

## Data Models

Terrain holds authored layouts and derived indexes. The operation stores entities, orders, and mutable obstruction. A checkpoint stores versioned gameplay state and optional orientation metadata. Rendering derives interpolation and geometry from the restored state.

## Correctness Properties

### Property 1: Rejected placements have no side effects

A rejected placement leaves resources and crew orders intact.

**Validates: Requirements 2.4**

### Property 2: Pauses preserve fractional ticks

A clock pause preserves the pending fraction of a tick and excludes inactive time.

**Validates: Requirements 4.2**

### Property 3: Older checkpoints retain saved progress

A valid older checkpoint preserves its saved entities, orders, and progress after missing metadata is derived.

**Validates: Requirements 2.5, 6.1**

## Error Handling

Invalid geometry leaves state unchanged. A disconnected route fails safely. Occupancy updates propagate to friendly and hostile movement masks.

## Testing Strategy

Placement and movement tests cover older checkpoints, four turns, mixed builders, gates, bridge rails, wave timing, pause, and rejected routes. Browser checks cover camera, preview, context menus, and actual build execution on an authored field. Run `pnpm verify` and record the simulated and browser outcomes listed in [tasks](tasks.md). For published slices, record the revision alongside the verification evidence.
