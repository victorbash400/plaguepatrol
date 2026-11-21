# Implementation Plan: Workspace theme

## Overview

Compare the workspace with the supplied reference, apply shared visual roles, and verify the result at desktop and narrow widths.

## Notes

Tasks 1–3 were checked off by request. Reference baselines, styling results, and desktop and narrow browser verification have no recorded evidence in this spec.

## Tasks

- [x] 1. Map the reference to existing tokens
  - Use the local workspace reference `Plague Patrol world map with field chat.png` when supplied. Capture desktop and narrow baselines and record differences in hierarchy, spacing and focus.
  - _Requirements: 1.1_

- [x] 2. Align workspace component styles
  - Apply shared tokens to the shell, Field Chat, Organizations, and Patrol. Use spacing and text or selection marks for inset groups and row interaction states.
  - _Dependencies: 1_
  - _Requirements: 1.1, 1.2_

- [x] 3. Review the rendered workspace
  - Compare both viewports with the reference in external Google Chrome. Traverse controls by keyboard, inspect hover and selection, and repeat with reduced motion. Record the browser results.
  - _Dependencies: 2_
  - _Requirements: 1.2, 1.3_

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": [
        "1"
      ]
    },
    {
      "id": 1,
      "tasks": [
        "2"
      ]
    },
    {
      "id": 2,
      "tasks": [
        "3"
      ]
    }
  ]
}
```
