# Battlefield upgrade requirements

## 1. Readable geography

As a player, I want to understand where to travel, build, defend, and find supplies by looking at the map.

1.1. WHEN a battlefield is generated, THE SYSTEM SHALL apply authored terrain, bridge, settlement, and woodland layers in a fixed order.
1.2. WHEN groves and scenery are generated, THE SYSTEM SHALL preserve clearance around the camp, service sites, and road and bridge approaches.
1.3. WHEN a player enters a different layout, THE SYSTEM SHALL show layout-specific vegetation and shore or upland scenery, consistently across reloads.
1.4. WHEN flooding removes a crossing, THE SYSTEM SHALL update movement, ground visuals, and the minimap from the same terrain.

## 2. Structure orientation and placement

As a builder, I want to see how a building sits on the grid and where the crew will approach it before spending resources.

2.1. WHEN the player rotates a structure, THE SYSTEM SHALL cycle through four facade directions and use the resulting footprint for validation and construction.
2.2. WHILE a structure is previewed, THE SYSTEM SHALL show its footprint, entrance side, and whether placement is valid.
2.3. WHEN builders approach a new structure, THE SYSTEM SHALL prefer reachable entrance slots and support existing work around the footprint.
2.4. IF a placement would block a service route or a builder cannot reach it, THE SYSTEM SHALL leave resources and orders intact and explain the rejection.
2.5. WHEN a checkpoint predates facade orientation, THE SYSTEM SHALL load its original dimensions and allow its buildings to be used and repaired.

## 3. Defensible approach

As a defender, I want walls, gates, and the Command Post to behave as physical structures.

3.1. WHEN a wall run meets another aligned run, THE SYSTEM SHALL reuse its endpoint without charging twice.
3.2. WHEN a gate spans an allowed approach, THE SYSTEM SHALL let crew use it and require ground enemies to breach or bypass it.
3.3. WHEN a gate or barricade is breached or repaired, THE SYSTEM SHALL update hostile traversal and show the integrity change.
3.4. WHEN a player issues a ground order at a friendly gate, THE SYSTEM SHALL allow normal traversal and preserve civilian service access.

## 4. Predictable ticks

As a player, I want smooth controls and predictable game time under load.

4.1. WHILE the game runs, THE SYSTEM SHALL advance gameplay in fixed 50 ms steps independently of canvas rendering.
4.2. WHEN the game is paused, hidden, or changes speed, THE SYSTEM SHALL keep fractional tick progress and avoid accumulating inactive time.
4.3. IF the game falls behind, THE SYSTEM SHALL limit catch-up work per pump and resume at the chosen speed.
4.4. WHILE units move, THE SYSTEM SHALL interpolate visual positions between ticks and use the same positions for hover and selection.

## 5. Bounded navigation and rendering

As a player, I want group orders and the build preview to stay responsive on a busy map.

5.1. WHEN a movement request can use a direct legal segment, THE SYSTEM SHALL use that segment without searching the grid.
5.2. WHEN path requests share an unchanged passability grid, THE SYSTEM SHALL reuse traversal storage and preserve route ordering.
5.3. WHILE the cursor remains on a placement cell, THE SYSTEM SHALL reuse the placement verdict until a relevant input changes.
5.4. WHILE the camera moves, THE SYSTEM SHALL query visible scenery through the terrain index and reuse cached ground imagery.
5.5. WHEN a route changes because of construction, breach, repair, or flood, THE SYSTEM SHALL invalidate affected decisions without reusing stale paths.

## 6. Continuity and delivery

As a returning player, I want my checkpoints, controls, and interface to remain usable as the systems improve.

6.1. WHEN an older checkpoint loads, THE SYSTEM SHALL derive missing metadata and preserve saved orders, entities, and mission progress.
6.2. WHEN the player uses existing selection, contextual orders, queueing, pause, and minimap controls, THE SYSTEM SHALL continue to honor them.
6.3. WHEN each implementation slice completes, THE PROJECT SHALL run its relevant automated checks and record remaining validation in the task list.
6.4. WHEN a slice passes verification, THE PROJECT SHALL commit it and publish it to main when the remote accepts authenticated, non-destructive updates.
