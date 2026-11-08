# Design Document: Plague Patrol Outbreak Map

## Overview

The browser prototype implements one complete route through the game. A player opens a world map, selects a report, reviews the evidence, enters a short sprite encounter, returns to the same map view, and can follow the threat or open an official action. A curated snapshot supplies the reports and action links. Vite builds the React and TypeScript app with pnpm. MapLibre owns the geographic surface and PixiJS owns the encounter renderer.

## Architecture

### BetterSide reference

The reviewed local BetterSide checkout was at `03b19b3`. Reuse these patterns when implementation begins.

| Reference | Plague Patrol application |
| --- | --- |
| `app/globals.css` | Light surface tokens, compact Geist typography, visible focus, reduced motion, thin region scrollbars |
| `app/components/shell/Workspace.module.css` | Fixed viewport, flexible workspace, inset map surface and contained overflow. The desktop reference uses an 8/12 px inset and 14 px surface radius. |
| `app/components/shell/WorkspaceMap.tsx` | Map selection and loading flow through props; supporting surfaces are composed around the map |
| `app/components/map/useGlobeMap.ts` | Isolate map instance setup, layer callbacks and disposal in the map integration |
| `app/lib/types.ts` and `app/lib/feeds/` | Normalize records and carry source provenance across the map and detail surfaces |
| `app/server/feeds/` | Separate ingestion and caching from presentation when live data is introduced |

BetterSide’s public-health-related feed categories are a starting point for source discovery. The prototype must check provenance, publication terms, dates and geographic precision before reusing records. The Vite prototype uses browser-native loading for the map and encounter modules. BetterSide’s Next.js wiring, account model and integrations belong to its own application.

## Components and Interfaces

The desktop shell contains a compact navigation area, the map workspace and a report detail surface. The list provides equivalent report selection when the map is unavailable or inconvenient. At compact widths the list and detail occupy the same space in separate views, with a direct return action and preserved selection. Keep light workspace tokens throughout navigation. Use Halloween art in monster markers, encounter backgrounds and sprites.

Keep each editable surface in its own component file with adjacent styles. Likely boundaries are `WorkspaceShell`, `OutbreakMap`, `OutbreakList`, `OutbreakListItem`, `OutbreakDetails`, `FollowButton`, `ResponseActions`, `EncounterView` and `EncounterCanvas`. Keep `App.tsx` to composition and state wiring. Custom controls use semantic elements, Lucide icons and visible focus. Use compact labels and a clear recovery action for failures.

## Data Models

| Record | Required fields and constraints |
| --- | --- |
| Snapshot | Schema version, snapshot date, reports, reviewed actions |
| Report | Stable ID, threat ID, display name, source name, original HTTPS URL, publication date, geographic precision and optional observations |
| Geography | Point with verified longitude and latitude, country with validated country code, or unknown |
| Observation | Source label, value, unit and reporting period. An absent observation has no value; zero remains a value. |
| Action | Stable ID, applicable report IDs, organization name, category, official HTTPS URL, verification date and optional expiry |
| Threat | Stable ID, display name and references to reviewed marker and encounter assets |
| Local preferences | Storage version and set of followed threat IDs |

Validate the snapshot at its boundary. Reject duplicate IDs, invalid dates, invalid coordinates and broken relationships. Omit an action that has expired as of the current date. Keep attribution visible on details and links usable without entering an encounter. Match revisions by the upstream ID where available and document any curated ID mapping.

Create point features exclusively from point records. Join country reports to country geometry by code. Reports sharing the same coordinates or country geometry remain separately selectable through the list or an associated chooser. A country centroid may orient the camera, while country reports remain attached to the country’s area. Unknown geography produces a list record and no map feature.

For the first snapshot, choose verified examples that cover point, country and unknown geography, absent observations and true zero. Keep synthetic boundary cases in test data. Before recording, verify the official links and confirm the intended record still appears after the filters are applied.

## State and lifecycle

| State | Owner | Transition |
| --- | --- | --- |
| Snapshot and load status | Snapshot loader | Load once on entry, replace on explicit retry |
| Selected report ID | Workspace | Set from map or list events |
| Camera | Map adapter | Save on encounter entry and restore on return |
| List position and focus target | List or detail surface | Capture before encounter and restore after exit |
| Active encounter | Workspace | Bind to report ID until exit |
| Renderer and assets | Encounter canvas | Initialize on demand and dispose on exit, abort or replacement |
| Followed threats | Preference store | Commit after local storage succeeds |

```mermaid
sequenceDiagram
    participant Player
    participant Workspace
    participant Map
    participant Encounter
    Player->>Workspace: Select an outbreak
    Workspace->>Map: Highlight matching point or area
    Player->>Workspace: Open encounter
    Workspace->>Map: Capture camera and focus context
    Workspace->>Encounter: Load scene for selected report
    Encounter-->>Player: Show scene and report controls
    Player->>Workspace: Return to map
    Workspace->>Encounter: Dispose scene
    Workspace->>Map: Restore camera, selection and focus
```

Load PixiJS and the selected asset set on encounter entry. Check the active encounter when asynchronous work completes and discard obsolete loads. Pause rendering when the document is hidden and dispose of rendering resources on exit. Use a static scene and instant camera movement when reduced motion is active. Keep source and action links in accessible HTML alongside the canvas.

## Correctness Properties

### Property 1: Geographic precision survives rendering

For each valid report, the point layer contains a marker only when the report has verified point coordinates. Country records are associated with their country area and records with unknown geography remain in the list.

**Validates: Requirements 1.2, 1.3, 1.6**

### Property 2: Game actions preserve source observations

For any valid snapshot, following a threat, entering an encounter, or opening an organization link leaves the report observations unchanged.

**Validates: Requirements 5.4**

## Error Handling

A failed snapshot displays Retry and leaves the workspace navigation available. A failed basemap leaves the list and report detail available. An encounter failure offers retry and return. A failed preference write keeps the saved follow state and offers retry. No polling is needed. Browser events, control events and async completion drive the state changes.

## Testing Strategy

Verify the normal demo route and deliberately exercise map failure, asset failure, invalid snapshot, rapid scene switches, local storage failure and reduced motion. Test that changing follow state or clicking an action leaves the source data intact. Use keyboard navigation and a compact viewport to verify that the same route remains available.

## Later service boundary

The future Node.js and PostgreSQL service can publish the same snapshot shape, with versioned reports and observations, upstream identities, data retrieval timestamps and reviewed campaigns. Choose feed providers and their refresh mechanisms in that spec. If scheduled collection is needed, agree on the cadence and failure policy before implementing it. Store player participation separately from health observations and external organization outcomes. Donations initially remain direct links to official organizations.
