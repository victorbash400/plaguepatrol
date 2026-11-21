# Implementation Plan: Field Chat and patrol missions

## Overview

Verify the stream, saved progress, and the signed-in handoff from a report to a resumed exercise.

## Notes

Tasks 1 and 2 have recorded automated checks. Task 3 was checked off by request. The signed-in browser journey remains unverified.

## Tasks

- [x] 1. Verify ordered tool events
  - Covered by `scripts/check-chat-tool-stream.ts` and `scripts/check-chat-events.ts` in the passing `pnpm verify` run.
  - _Requirements: 1.1_

- [x] 2. Verify patrol receipt and checkpoint behavior
  - Covered by `scripts/check-patrol-progress.ts`, `scripts/check-field-operations.ts` and `scripts/check-operation-missions.ts` in the passing `pnpm verify` run.
  - _Requirements: 1.2, 1.3_

- [x] 3. Exercise the signed-in browser journey
  - In external Google Chrome, open a live report and ask Field Chat for context. Inspect a tool result and open its source. Start a field exercise, reload, and verify checkpoint restore and progress for the same account.
  - _Dependencies: 1, 2_
  - _Requirements: 1.4_

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": [
        "1",
        "2"
      ]
    },
    {
      "id": 1,
      "tasks": [
        "3"
      ]
    }
  ]
}
```
