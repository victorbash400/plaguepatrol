---
name: review-outbreaks
description: Review a Plague Patrol change to WHO report ingestion, map geography, cache behavior or outbreak chat.
---

# Review outbreak provenance

1. Compare each curated location against the linked WHO report and preserve its level of precision.
2. Verify that missing data stays absent, numeric zeros remain valid, and public-health observations are independent of reader actions.
3. Inspect chat context and source links. Use only reports the server actually supplied.
4. Run `pnpm verify`. For changes to the adapter, run `pnpm check:feed` against the live WHO endpoint. State which checks actually ran.
