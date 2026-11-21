# Workspace theme design

## Overview

Use the local workspace reference, `Plague Patrol world map with field chat.png`, when supplied to compare the header, globe, and Field Chat. Then check the same visual roles in Organizations and Patrol. The [Halloween workspace spec](../halloween-workspace/design.md) covers the illustrated welcome and the end-to-end welcome and report flows.

## Architecture

Shared CSS defines the visual roles. The workspace shell places its surfaces, and each component consumes those roles in its local styles.

## Components and Interfaces

Reuse the shared semantic typography, color, spacing, and focus roles in `src/globals.css`. Keep layout and local styles in the relevant shell, map, chat, organization, or profile component. The map and illustration components own their own artwork.

On a single surface, group information using alignment, spacing, and type hierarchy. Use emphasis, an underline, or a selection mark for interactive rows, with an independent visible keyboard focus indicator. Apply the same rule to inset cards, list containers, and table stripes.

## Data Models

The selected item comes from the owning component state and uses its semantic selected indicator. Keyboard focus follows the focused DOM element and is styled independently with the shared focus role.

## Correctness Properties

### Property 1: Row focus remains visible

A focused row shows a visible keyboard indicator whether the row is selected or unselected.

**Validates: Requirements 1.2**

## Error Handling

The theme applies the existing text and focus roles to empty and error states so their recovery controls stay readable and reachable.

## Testing Strategy

Capture matching desktop and narrow views in external Google Chrome. Compare the navigation, globe, and chat hierarchy against the reference. Check hover, selection, and keyboard focus on representative rows in Field Chat, Organizations, and Patrol. Repeat keyboard traversal with reduced motion and record any clipped or unreachable controls.
