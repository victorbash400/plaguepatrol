# Requirements Document

## Introduction

The Halloween redesign covers the signed-out welcome, illustrated navigation, globe, and Field Chat. The welcome implementation began in `69e7dd8`. The [workspace theme spec](../workspace-theme/requirements.md) defines the shared visual roles and interaction states.

## Glossary

- **Welcome** is the signed-out screen with account entry and app information.
- **Menu ambience** is the audio played in the welcome view.
- **Reduced motion** is the system preference for a static version of decorative animations.

## Requirements

### Requirement 1: Welcome and account flow

**User Story:** As a signed-out visitor, I want to reach the right account or information view and return to the same control.

#### Acceptance Criteria

1. WHEN a signed-out visitor opens the app, THE welcome screen SHALL offer Login, Create account and Learn more, and each action SHALL open its corresponding view.

2. WHEN a visitor returns from one of those views, THE welcome screen SHALL restore focus to the action that opened it.

3. WHEN a visitor submits an account form, THE app SHALL preserve the existing Cognito validation and session behavior.

### Requirement 2: Motion and music

**User Story:** As a visitor, I want to control motion and sound independently so the welcome screen respects my preferences.

#### Acceptance Criteria

1. WHEN a visitor requests reduced motion, THE welcome screen SHALL render the battle scene without animated smoke or energy effects.

2. WHEN a visitor pauses or resumes the scene, THE motion control SHALL expose the action it will perform and update the visible animation.

3. WHEN a visitor changes the music level or mutes menu ambience, THE audio control SHALL apply that preference and restore it after reload.

4. WHEN the browser blocks autoplay, THE welcome screen SHALL provide an actionable playback control so the visitor can start menu music.

### Requirement 3: Workspace art and navigation

**User Story:** As a reader, I want to use the illustrated workspace at different screen widths and with a keyboard.

#### Acceptance Criteria

1. WHEN the workspace opens, THE layout SHALL place the illustrated navigation beside the copper globe and keep Field Chat accessible.

2. WHEN a navigation action uses an illustrated icon or SVG, THE control SHALL retain its accessible name, keyboard activation and active state. Decorative art SHALL remain outside the accessibility tree.

3. WHEN the workspace is narrow, THE layout SHALL keep the map, navigation and chat usable without page-level horizontal scrolling.

### Requirement 4: Live workspace behavior

**User Story:** As a reader, I want to keep finding original reports and sources while using the redesigned workspace.

#### Acceptance Criteria

1. WHEN a user navigates, searches or selects a report, THE workspace SHALL preserve the organization and report routes, the selected report, and its verified WHO source link.

2. WHEN a user asks Field Chat about the selected report, THE workspace SHALL stream reply text and each tool call in order and preserve the resulting source links.
