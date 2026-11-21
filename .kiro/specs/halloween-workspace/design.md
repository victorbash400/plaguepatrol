# Halloween workspace design

## Overview

The illustrated welcome and workspace reuse the existing account, report, and chat flows. The [workspace theme spec](../workspace-theme/design.md) defines shared surface, typography, and focus roles.

## Architecture

Account state selects the signed-out welcome or the signed-in workspace. Decorative layers render independently of control and session state in both views.

## Components and Interfaces

### Welcome and account

`AccountGate` manages account views and the session transition. `SignInWelcome` exposes Login, Create account, and Learn more and receives the control to focus when the visitor returns. The account forms use the existing account API.

`BattleBackdrop` and `BattleStreams` own the scene and energy effects. The reduced-motion preference selects a static presentation, and the pause control manages animation independently of audio. The shared `Ambience` component owns playback, mute, and volume for the menu scope. A user gesture can retry playback when autoplay is blocked.

### Workspace and accessibility

Keep the illustrated environment separate from the MapLibre canvas. The globe uses reviewed report geography. Reports, organizations, and chat keep their existing state owners.

Choose SVG for controls that need to scale cleanly, and raster art where illustration needs texture. Preserve the enclosing control's accessible name, hit area, and keyboard behavior. Keep decorative images out of the accessibility tree and use visible text emphasis or a selection mark for navigation selection.

## Data Models

The account view, focus return target, and animation pause are transient UI state. The ambience component persists mute and volume under the menu scope on the device. The account API owns the authenticated session.

## Correctness Properties

### Property 1: Returning restores focus

For each welcome action that opens a subview, returning to the welcome places keyboard focus on the action that opened it.

**Validates: Requirements 1.1, 1.2**

## Error Handling

If autoplay is blocked, keep a playback control available for a user-initiated retry. Account and Field Chat errors use their existing feedback paths.

## Testing Strategy

Use external Google Chrome to check the three signed-out entry actions, focus restoration, reduced motion, pause and resume, mute and volume across reloads, and recovery from autoplay blocking. Check desktop and narrow workspace layouts. Open a known report's verified WHO link in a real browser and use Field Chat to confirm that text, tool calls, and sources stay in order.
