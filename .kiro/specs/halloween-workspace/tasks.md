# Implementation Tasks

- [ ] 1. Review the Halloween welcome and account views
  - Start with the implementation in 69e7dd8. Check the three entry actions, focus restoration and existing account form behavior in Chrome.
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 2. Verify motion and music controls
  - Check the static reduced-motion scene and normal pause and resume states. Check autoplay interaction, mute and a non-default volume across reloads.
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] 3. Verify the illustrated workspace and icon states
  - Once the workspace redesign is ready, compare the rendered navigation, globe and chat against the supplied reference. Check keyboard focus, selection, accessible names and narrow layouts. Review SVG and raster assets at their actual rendered size.
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 4. Exercise live report and Field Chat flows
  - Open Organizations, search for a known report, and open its original WHO link. Ask Field Chat about it and check the order of text and tool calls and the resulting source links. Run pnpm verify.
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
