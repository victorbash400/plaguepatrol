# Field Chat and patrol missions design

## Overview

The report, chat, and mission views share the signed-in workspace. The [outbreak map](../outbreak-map/design.md) defines report selection and ingestion, and the [source-link bugfix](../report-source-links/design.md) defines how verified report URLs are accepted and normalized.

## Architecture

The active report supplies context to chat. The chat stream renders its ordered parts until a completed reply is saved. Progress receipts and field exercise checkpoints use separate storage keys tied to the current account.

## Components and Interfaces

| Stage | Owner | Data passed forward |
| --- | --- | --- |
| Report selection | Workspace and report detail | Selected WHO report ID and source link |
| Field Chat | `server/chat.ts`, `src/lib/chatEvents.ts`, and `src/components/chat/` | Text deltas, tool calls and results, chat widgets, and the completed reply with sources |
| Patrol progress | `src/lib/patrolProgress.ts` | Device-local receipts keyed by account, milestone kind, and ID |
| Field exercise | `src/components/operations/operationSave.ts` | Versioned checkpoint keyed by account and battlefield |

## Data Models

The stream reader appends text and tool calls in arrival order. A tool result updates the matching call in place by ID. Chat history retains the completed reply and its ordered parts, including the source links returned by the tools.

Patrol rank is derived from receipts. Saving an existing receipt returns the saved entry, so replaying a milestone does not add progress. Field operations stores simulation checkpoints separately from progress receipts. On resume, it validates the saved version and restores the exercise state on the matching battlefield.

## Correctness Properties

### Property 1: Tool results update their own calls

For any valid stream of text and tool events, resolving a tool call changes that call's status without moving it relative to text or other calls.

**Validates: Requirements 1.1**

### Property 2: Receipts are account scoped and idempotent

For any valid milestone receipt, replaying the receipt leaves the account's progress total unchanged. A different account sees its own receipts.

**Validates: Requirements 1.2**

## Error Handling

An incomplete stream surfaces a retryable error. An absent or invalid checkpoint opens a fresh exercise.

## Testing Strategy

Verify stream ordering, receipt replay and account scope, and checkpoint restore with the scripts listed in [tasks](tasks.md). In external Google Chrome, verify the signed-in handoff with a live report, a real tool result and its source, and an exercise checkpoint that survives reload.
