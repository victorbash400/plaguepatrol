# Implementation Tasks

- [x] 1. Validate WHO report source links
  - In src/lib/readOutbreakFeed.ts, require the source URL to equal the canonical Disease Outbreak News URL for the same report ID. Match the encoding used in server/who.ts.
  - Add scripts/check-report-links.ts and wire it into pnpm verify. Cover valid current and legacy IDs, a different report ID on the WHO domain, an unrelated WHO page, and a valid empty feed. Run pnpm verify before marking this task done.
  - Use no regular expressions or new dependencies. Keep changes scoped to the validator, its check, package.json, and this task status. Do not start servers or change AWS settings.
  - _Requirements: 1.1, 2.1, 3.1_

## Task Dependency Graph

```json
{
  "waves": [{ "id": 0, "tasks": ["1"] }]
}
```
