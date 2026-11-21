# Implementation Plan: Battlefield upgrade

## Overview

Verify terrain, construction, navigation, simulation timing, and checkpoint continuity through the existing field exercise.

## Tasks

- [x] 1. Review source patterns and establish the existing game and repository baseline.
  - _Requirements: 1.1, 2.1, 4.1, 6.4_
- [x] 2. Derive terrain clearances before populating groves.
  - _Requirements: 1.1, 1.2_
  - _Dependencies: 1_
- [x] 3. Compile and spatially index deterministic scenery for each layout.
  - _Requirements: 1.3, 1.4, 5.4_
  - _Dependencies: 2_
- [x] 4. Add quarter-turn geometry and optional checkpoint metadata.
  - _Requirements: 2.1, 2.5, 6.1_
  - _Dependencies: 1_
- [x] 5. Share entrance geometry among placement, construction, and presentation.
  - _Requirements: 2.2, 2.3, 2.4_
  - _Dependencies: 4_
- [x] 6. Add gate occupancy, starter placement, breach, and repairs.
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 5.5_
  - _Dependencies: 5_
- [x] 7. Preserve fractional clock state across pause, visibility, and speed changes.
  - _Requirements: 4.1, 4.2, 4.3_
  - _Dependencies: 1_
- [x] 8. Interpolate unit presentation and picking from committed tick positions.
  - _Requirements: 4.4, 6.2_
  - _Dependencies: 7_
- [x] 9. Reuse navigation traversal storage and validate blocked and batched paths.
  - _Requirements: 5.1, 5.2, 5.5_
  - _Dependencies: 1_
- [x] 10. Avoid repeating identical placement validation during render.
  - _Requirements: 5.3, 5.5_
  - _Dependencies: 5_
- [x] 11. Verify map layers, clock, movement, oriented construction, gates, and old checkpoints.
  - _Requirements: 1.4, 2.5, 3.3, 4.4, 5.2, 6.1, 6.3_
  - _Dependencies: 3, 6, 8, 9, 10_
- [x] 12. Run browser gameplay and repository checks and record publication evidence.
  - _Requirements: 6.2, 6.3, 6.4_
  - _Dependencies: 11_

## Notes

The recorded browser and repository checks apply to the gameplay revisions tested at the time.

### Verification evidence

- The field operations suite covers authored scene stability, bridge and flood routes, fixed-tick fractions, group path legality, all entrance edges, saved orientation, and gate breach and repair.
- The mission suite completes the supported exercises through their ordinary command and simulation paths.
- The desktop browser run cycles all four facade directions and verifies placement, builder approach, construction, and Barracks recruitment.
- Browser regression coverage also exercises selection, contextual right-click, Shift wall placement, stances, raid countdown, and speed controls. The desktop build run observed 30 fps at 1440 × 960.
- The publication worktree passed `pnpm verify` before each gameplay batch. The tip of main was checked for excluded Markdown and reference images.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "4", "7", "9"] },
    { "id": 2, "tasks": ["3", "5", "8"] },
    { "id": 3, "tasks": ["6", "10"] },
    { "id": 4, "tasks": ["11"] },
    { "id": 5, "tasks": ["12"] }
  ]
}
```
