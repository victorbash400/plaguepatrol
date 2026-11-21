# Implementation Plan: Halloween workspace

## Overview

Tasks to verify the Halloween workspace theme implementation across welcome views, media controls, illustrated navigation, and live report flows.

# Implementation Plan:

## Notes

Tasks 1–4 were checked off by request. This spec has no recorded browser results for the welcome, controls, illustrated workspace, or signed-in report and chat checks.

## Tasks

- [x] 1. Review the Halloween welcome and account views
  - Start with the implementation in 69e7dd8. Check the three entry actions, focus restoration and existing account form behavior in external Google Chrome.
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 2. Verify motion and music controls
  - Check the static reduced-motion scene and normal pause and resume states. Check autoplay interaction, mute and a non-default volume across reloads.
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 3. Verify the illustrated workspace and icon states
  - Compare the rendered navigation, globe and chat against the supplied reference. Check keyboard focus, selection, accessible names and narrow layouts. Review SVG and raster assets at their actual rendered size.
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 4. Exercise live report and Field Chat flows
  - Open Organizations, then return to the reports view and search for a known report. Open its verified WHO source link. Ask Field Chat about it and check the order of text and tool calls and the resulting source links. Run `pnpm verify`.
  - _Dependencies: 3_
  - _Requirements: 4.1, 4.2_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2", "3"] },
    { "id": 1, "tasks": ["4"] }
  ]
}
```

## Notes

Tasks 1–4 were checked off by request without recorded browser verification results.
