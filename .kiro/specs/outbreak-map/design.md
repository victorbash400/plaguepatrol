# Outbreak map design

## Overview

The workspace presents outbreak reports on a globe and in a table, with report details, followed items, an organization directory, and a separate chat drawer. WHO Disease Outbreak News supplies report metadata. MapLibre uses OpenFreeMap Liberty for the basemap. Reviewed country geography supplies the report overlays. The [workspace theme spec](../workspace-theme/design.md) owns the current palette and surface roles.

## Architecture

The Node server ingests WHO reports and reads the shared cache. The browser validates the resulting feed before handing records to the map, table, and detail view. The workspace owns selection across these views. An authenticated streaming endpoint handles Field Chat separately.

### BetterSide reference

The reviewed local BetterSide checkout was at `03b19b3`. The workspace adopted these layout and lifecycle patterns.

| Reference | Plague Patrol application |
| --- | --- |
| `app/globals.css` | Shared surface tokens, compact typography, visible focus, reduced motion, and regional scrolling |
| `app/components/shell/Workspace.module.css` | Fixed viewport, flexible workspace, inset map surface and contained overflow. The desktop reference uses an 8/12 px inset and 14 px surface radius. |
| `app/components/shell/WorkspaceMap.tsx` | Map selection and loading flow through props; supporting surfaces are composed around the map |
| `app/components/map/useGlobeMap.ts` | Isolate map instance setup, layer callbacks and disposal in the map integration |
| `app/lib/types.ts` and `app/lib/feeds/` | Normalize records and carry source provenance across the map and detail surfaces |
| `app/server/feeds/` | Separate ingestion and caching from presentation when live data is introduced |

BetterSide’s public-health-related feed categories are a starting point for source discovery. The prototype must check provenance, publication terms, dates and geographic precision before reusing records. The Vite prototype uses browser-native loading for the map module. BetterSide’s Next.js wiring, account model and integrations belong to its own application.

## Components and Interfaces

Use a left navigation rail with an account footer on desktop. Place the breadcrumb, chat button, map/table switch and refresh control in the workspace header. The main region shows the map or a native table. Report details appear over the map, and chat opens in a separate right drawer. At compact widths the rail opens from the toolbar. Use the workspace theme tokens throughout navigation.

Keep each editable surface in its own component file with adjacent styles. Workspace surfaces include `WorkspaceShell`, `OutbreakMap`, `OutbreakList`, `OutbreakListItem`, `OutbreakDetails`, `FollowButton`, `ResponseActions`, `OrganizationDirectory` and `OutbreakChat`. Keep `App.tsx` to composition and state wiring. Custom controls use semantic elements, Lucide icons and visible focus. Use compact labels and a clear recovery action for failures.

## Data Models

| Record | Required fields and constraints |
| --- | --- |
| Snapshot | Schema version, snapshot date, reports, reviewed actions |
| Report | Stable ID, threat ID, display name, source name, original HTTPS URL, publication date, geographic precision and optional observations |
| Geography | Point with verified longitude and latitude, country with validated country code, or unknown |
| Observation | Source revision, scope, measurement label, value and reporting date. Missing observations are omitted and reported zeros remain visible. |
| Action | Stable ID, applicable report IDs, organization name, category, official HTTPS URL, verification date and optional expiry |
| Threat | Stable ID, display name |
| Local preferences | Versioned disease follows and individual report pins. Preserve older saved report IDs as pins. |

Validate the snapshot at its boundary. Reject duplicate IDs, invalid dates, invalid coordinates and broken relationships. Omit actions outside their review window. The current response links use a 90-day review window and explicit WHO report IDs. Keep attribution visible on details and links usable in the report detail. Match revisions by the upstream ID where available and document any curated ID mapping.

Create point features exclusively from point records. Join country reports to country geometry by code. Reports sharing the same coordinates or country geometry remain separately selectable through the list or an associated chooser. A country centroid may orient the camera, while country reports remain attached to the country’s area. Unknown geography produces a list record and no map feature.

The current WHO adapter provides report metadata, reviewed country areas and unmapped reports. Curated observations appear only for the reviewed source revision. The map accepts point records only with valid coordinates and keeps them in a separate layer. The current WHO feed supplies no reviewed point coordinates. Keep synthetic boundary cases in test data. Before recording, verify the verified links and confirm the intended record still appears under the selected filters.

Country overlays include countries with confirmed cases covered by the report, including imported cases. Transit, contact tracing alone, and medical evacuation do not establish a country overlay. The 8 October Bundibugyo report therefore includes the Democratic Republic of the Congo and Kenya. [WHO report](https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON619)

The Saudi Arabia MERS report retains ID `2026-DON618` and links to the WHO article slug because the ID route redirects to a different report. Shared snapshots and saved chat links are normalized on read as described in the [source-link bugfix](../report-source-links/design.md). [WHO report](https://www.who.int/emergencies/disease-outbreak-news/item/middle-east-respiratory-syndrome-coronavirus---kingdom-of-saudi-arabia)

## State and lifecycle

| State | Owner | Transition |
| --- | --- | --- |
| Snapshot and load status | Snapshot loader | Load once on entry, replace on explicit retry |
| Selected report ID | Workspace | Set from map or list events |
| Camera | Map adapter | Keep the map instance mounted across view switches |
| Disease follows and report pins | Preference store | Commit after local storage succeeds. React to storage events across tabs. |
| Organization directory | Workspace | Open from the Organizations row and filter with sidebar search |

## Correctness Properties

### Property 1: Geographic precision survives rendering

For each valid report, the point layer contains a marker only when the report has verified point coordinates. Country records are associated with their country area and records with unknown geography remain in the list.

**Validates: Requirements 1.2, 1.3, 1.6**

### Property 2: Workspace actions preserve source observations

For any valid snapshot, following a threat, viewing its report, or opening an organization link leaves the report observations unchanged.

**Validates: Requirements 5.4**

## Error Handling

A failed feed load displays Retry and leaves the workspace navigation available. A failed basemap leaves the list and report detail available. A failed preference write keeps the saved follow state and offers retry. No polling is needed. Browser events, control events and async completion drive the state changes.

## Testing Strategy

Check country and point geometry independently, including co-located points and unmapped reports. Verify the normal demo route and deliberately exercise map failure, invalid feed data, superseded refreshes, local storage failure and reduced motion. Test that changing follow state or clicking an action leaves the source data intact. Use keyboard navigation and a compact viewport to verify that the same route remains available.

## Account and chat

Use a Plague Patrol Cognito user pool and public app client for email sign-up, confirmation, sign-in and password recovery. The server checks access tokens against Cognito and keeps them in HTTP-only cookies. Chat, dictation, and sign-out also check that the tab's account matches the authenticated session. The workspace exposes sign-out through the account footer. Local development can enable an explicit demo session on loopback.

Query the WHO Disease Outbreak News API on demand and coalesce concurrent requests in each server process. DynamoDB holds the shared cache with TTL. Expose the retrieval date and whether a retained entry was served during an upstream outage. Use IAM permissions scoped to the project resources.

The chat endpoint checks the account session and creates a request-scoped Strands TypeScript agent. The agent opens and searches outbreak records and searches the organization directory through read-only tools. It uses Amazon Bedrock Mantle with `zai.glm-5` and a project-specific ID. The endpoint streams public text deltas and individual tool calls with their outcomes. The drawer renders them in arrival order and saves that sequence with the completed reply. The final reply carries source links from tool results. The drawer keeps model output separate from verified observations.

## Later service boundary

Future sources can use the same snapshot shape with versioned reports and observations, upstream identities, retrieval timestamps, and reviewed campaigns. A future source spec can define its refresh cadence and failure policy. Store reader participation separately from health observations and external organization outcomes. Donations initially remain direct links to official organizations.
