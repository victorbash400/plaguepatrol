# Requirements Document

## Introduction

This spec covers the handoff from an outbreak report to Field Chat and patrol missions. The [outbreak map spec](../outbreak-map/requirements.md) defines report provenance and the underlying chat drawer.

## Glossary

- **Tool call ID** identifies a streamed tool invocation and its result.
- **Patrol receipt** records a milestone for one account on this device.
- **Checkpoint** stores the state of a field exercise for later resume.

## Requirements

### Requirement 1: Continue from a report into a patrol mission

**User Story:** As a signed-in player, I want to ask about a report and pick up a mission later so I can follow the source and keep my progress.

#### Acceptance Criteria

1. WHILE Field Chat receives interleaved reply text and tool calls, THE chat drawer SHALL show them in arrival order and update each tool call with the result for its call ID.

2. WHEN an authenticated player earns or replays a patrol receipt, THE progress store SHALL count the milestone once for that account.

3. WHEN a player resumes a field exercise with a valid checkpoint, THE field operations view SHALL restore the saved state and allow play to continue.

4. WHEN a signed-in player goes from a live report to Field Chat and a patrol mission, THE workspace SHALL retain the report context, show the tool results and their source links, and restore the player's own progress after reload.
