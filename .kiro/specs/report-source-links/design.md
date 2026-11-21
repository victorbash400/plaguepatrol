# WHO report source links design

## Overview

Validate the relationship between a WHO report and its source before the workspace can open the link.

## Glossary

- **ID URL** is the official Disease Outbreak News path built from the encoded report ID.
- **Article slug** is the WHO article path used when a source requires an explicit URL override.

## Bug Details

A record linked to a different report or to an unrelated page on the WHO host could reach the report detail view and send the reader to the wrong source. The browser fixture in `scripts/check-report-links.ts` reproduces both cases.

## Expected Behavior

Accept the approved URL for the record's own ID and route invalid feeds to the existing retry experience. Continue to support valid older reports, cached feeds, and empty results.

## Hypothesized Root Cause

The original browser validator checked the URL origin. That check confirmed which site hosted the page but left the report ID unverified.

## Correctness Properties

### Property 1: Mismatched report links fail validation

A link on the WHO host fails validation when it belongs to another report or is an unrelated page.

**Validates: Requirements 1.1, 2.1**

### Property 2: Valid older sources resolve to the right article

Accepted records keep their own verified source when read from current or older data. A valid empty feed remains a successful result.

**Validates: Requirements 3.1**

## Fix Implementation

Validate the URL and ID together at the feed boundary in `src/lib/readOutbreakFeed.ts`. Use the shared helpers in `src/lib/outbreaks.ts` to match the encoded report ID to its Disease Outbreak News URL. Reviewed records from other publishers use their registered source URLs.

The WHO ID URL for `2026-DON618` redirects to a different article. Accept the historical ID URL for that record in older data and the verified article slug in current data. Normalize both to the verified URL when reading the feed or stored chat sources.

## Testing Strategy

Use `scripts/check-report-links.ts` to exercise the unrelated page, a different report ID, the known MERS redirect and a wrong record using the MERS slug. Verify valid current and legacy IDs, an empty feed, and saved chat history. Run the check through `pnpm verify`.
