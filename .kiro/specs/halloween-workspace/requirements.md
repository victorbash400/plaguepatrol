# Requirements

This spec tracks the Halloween welcome and workspace redesign and the checks needed before recording. The welcome implementation is in 69e7dd8. The workspace redesign was in progress when this spec was drafted.

## Requirement 1: Welcome and account flow

1.1. WHEN a signed-out visitor opens the app, THE welcome screen SHALL offer Login, Create account and Learn more, and each action SHALL open its corresponding view.
1.2. WHEN a visitor returns from one of those views, THE welcome screen SHALL restore focus to the action that opened it.
1.3. WHEN a visitor submits an account form, THE app SHALL preserve the existing Cognito validation and session behavior.

## Requirement 2: Motion and music

2.1. WHEN a visitor requests reduced motion, THE welcome screen SHALL render the battle scene without animated smoke or energy effects.
2.2. WHEN a visitor pauses or resumes the scene, THE motion control SHALL expose the action it will perform and update the visible animation.
2.3. WHEN a visitor changes the music level or mutes menu ambience, THE audio control SHALL apply that preference and restore it after reload.
2.4. WHEN the browser blocks autoplay, THE welcome screen SHALL let the visitor start the music by interacting with the page and SHALL show an actionable playback control.

## Requirement 3: Workspace art and navigation

3.1. WHEN the workspace opens, THE layout SHALL place the illustrated navigation beside the copper globe and keep Field Chat accessible.
3.2. WHEN a navigation action uses an illustrated icon or SVG, THE control SHALL retain its accessible name, keyboard activation and active state. Decorative art SHALL remain outside the accessibility tree.
3.3. WHEN the workspace is narrow, THE layout SHALL keep the map, navigation and chat usable without page-level horizontal scrolling.

## Requirement 4: Live workspace behavior

4.1. WHEN a user navigates, searches or selects a report, THE workspace SHALL preserve existing organization and report routes, selection state and original WHO links.
4.2. WHEN a user asks Field Chat about the selected report, THE workspace SHALL stream reply text and each tool call in order and preserve the resulting source links.
