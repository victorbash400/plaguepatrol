# Implementation Plan: WHO report source links

## Overview

Reproduce mismatched links and verify that valid current and older records still open their own sources.

## Tasks

- [x] 1. Validate WHO links against their report IDs
  - Reproduce the defect with a different WHO report URL and an unrelated WHO page, then verify that the feed rejects both.
  - Match the record's report ID with the shared URL helpers. Verify that the historical and corrected URLs for `2026-DON618` normalize to the verified article in feeds and saved chat.
  - Exercise current IDs, legacy IDs, the known redirect, and valid empty feeds with `scripts/check-report-links.ts`. Keep the check in `pnpm verify`.
  - _Requirements: 1.1, 2.1, 3.1_

## Notes

The regression check uses local fixtures. The cases include the known WHO redirect and saved chat links.

## Task Dependency Graph

```json
{
  "waves": [{ "id": 0, "tasks": ["1"] }]
}
```
