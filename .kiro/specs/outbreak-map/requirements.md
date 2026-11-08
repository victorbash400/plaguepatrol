# Requirements Document

## Introduction

Plague Patrol is a Halloween monster-hunting game built around public-health outbreak reports. The first playable release lets a player discover a report on a world map, enter an animated encounter, follow a threat locally, and find verified ways to help. The game uses a curated snapshot so the entire route can run in a browser while the live service is still being designed.

The snapshot represents reports as published. A monster is a fictional representation of a threat. The reported situation, in-game progress, and real-world participation are independent.

## Glossary

| Term | Meaning |
| --- | --- |
| Outbreak report | A source-attributed public-health record with publication date and stated geography |
| Threat | A stable disease category used to group reports and select artwork |
| Encounter | A sprite scene associated with the selected report |
| Follow | A player preference saved on this device in the prototype |
| Response action | A reviewed link to an organization’s official donation, awareness, or volunteer page |
| Snapshot | A versioned set of reports and reviewed actions bundled with the prototype |

## Requirements

### Requirement 1: Explore outbreaks

**User Story:** As a player, I want to explore where outbreaks have been reported so I can choose an encounter.

#### Acceptance Criteria

1.1. WHEN a valid snapshot loads, THE SYSTEM SHALL present a navigable world map and an equivalent keyboard-operable outbreak list.

1.2. WHEN a report has source-supported point coordinates, THE SYSTEM SHALL show a selectable monster marker at that location.

1.3. WHEN a report is known only at country scope, THE SYSTEM SHALL associate it with that country’s area and identify its precision as country-level.

1.4. WHEN reports overlap or share an area, THE SYSTEM SHALL provide a way to select each report individually.

1.5. WHEN the player selects a report from the list or the map, THE SYSTEM SHALL synchronize both surfaces and open the same detail view.

1.6. WHEN a report has no usable geography, THE SYSTEM SHALL keep it available in the list and omit its map feature.

### Requirement 2: Inspect evidence

**User Story:** As a player, I want to see what a monster represents and check the original source.

#### Acceptance Criteria

2.1. WHEN a report opens, THE SYSTEM SHALL show its threat, reported location, report date, and original source link.

2.2. WHEN a report contains a supported numerical observation, THE SYSTEM SHALL display its value with the source’s unit and reporting period.

2.3. IF an observation is absent, THEN THE SYSTEM SHALL omit that value. A reported zero shall remain visible as zero.

2.4. WHILE showing a bundled snapshot, THE SYSTEM SHALL identify the data as a snapshot and display its date separately from individual report dates.

2.5. WHEN two snapshots contain a revision of the same report, THE SYSTEM SHALL preserve the report’s stable identity and retain the source date for the displayed revision.

### Requirement 3: Enter and leave an encounter

**User Story:** As a player, I want to zoom into a battle and return to the same place on the map.

#### Acceptance Criteria

3.1. WHEN the player opens an encounter, THE SYSTEM SHALL use the selected report’s threat to choose the scene and monster artwork.

3.2. WHILE the encounter is active, THE SYSTEM SHALL keep the report and its source accessible outside the animation.

3.3. WHEN the player leaves the encounter, THE SYSTEM SHALL restore the prior camera, selected report, list position, and focus on the entry control.

3.4. IF the player prefers reduced motion, THEN THE SYSTEM SHALL skip the animated camera transition and provide a static encounter state with the same controls.

3.5. IF the scene cannot load, THEN THE SYSTEM SHALL offer retry and return controls while preserving access to the selected report.

3.6. WHEN the player leaves or changes encounters, THE SYSTEM SHALL stop rendering the previous scene and discard any pending result from it.

### Requirement 4: Follow a threat

**User Story:** As a player, I want to follow a threat so I can find it again.

#### Acceptance Criteria

4.1. WHEN the player follows or unfollows a threat, THE SYSTEM SHALL update its control and the set of followed threats together.

4.2. WHEN the player reloads on the same device, THE SYSTEM SHALL restore saved follows and match them to reports by stable threat ID.

4.3. IF saving fails, THEN THE SYSTEM SHALL preserve the last saved selection and show an actionable error.

4.4. WHILE presenting follows, THE SYSTEM SHALL identify them as device-local and exclude them from shared participation totals.

### Requirement 5: Find verified ways to help

**User Story:** As a player, I want to find relevant organization actions and know where a link will take me.

#### Acceptance Criteria

5.1. WHEN a reviewed action applies to the selected report, THE SYSTEM SHALL show its organization, action type, and official destination.

5.2. WHEN the player chooses an action, THE SYSTEM SHALL open the organization’s destination directly.

5.3. IF a link is expired, unverified, or outside the report’s scope, THEN THE SYSTEM SHALL omit that action.

5.4. WHEN the player follows a threat, views a scene, or opens an action link, THE SYSTEM SHALL leave source observations unchanged and record no confirmed donation or response outcome.

### Requirement 6: Recover from errors

**User Story:** As a player, I want to continue exploring when part of the experience fails.

#### Acceptance Criteria

6.1. IF the snapshot cannot be loaded or validated, THEN THE SYSTEM SHALL show a retry action and preserve the distinction between a failed load and a valid empty result.

6.2. IF the basemap or graphics context fails, THEN THE SYSTEM SHALL keep the outbreak list and report detail usable.

6.3. WHEN the player retries, THE SYSTEM SHALL replace the failed request and ignore any later response from the superseded request.

6.4. IF a valid snapshot has no matching reports, THEN THE SYSTEM SHALL keep navigation and applicable filter reset controls available.

### Requirement 7: Use the same flow on desktop and mobile

**User Story:** As a player using touch, keyboard, or a small screen, I want to complete the same route through the game.

#### Acceptance Criteria

7.1. WHILE the workspace is open, THE SYSTEM SHALL keep the shell fixed and confine overflow to the relevant list or detail surface.

7.2. WHEN the layout switches between desktop and compact presentation, THE SYSTEM SHALL retain selection, follow state, and the active encounter.

7.3. WHEN controls receive keyboard focus, THE SYSTEM SHALL make the focus visible and allow the player to select a report, open or leave an encounter, and access the source and action links.

7.4. WHILE the map is open, THE SYSTEM SHALL use a light workspace with compact controls. Encounter art carries the Halloween visual identity.

## Future releases

Live ingestion, shared patrols, accounts, community participation and longitudinal reporting will have their own specs. The first release proves the complete map-to-encounter flow and the separation between game activity and source evidence.
