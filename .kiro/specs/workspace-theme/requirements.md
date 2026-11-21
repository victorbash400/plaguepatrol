# Requirements Document

## Introduction

The local workspace reference `Plague Patrol world map with field chat.png` guides the relative visual weight of navigation, the globe, and Field Chat. The workspace applies the surface and interaction rules in [workspace steering](../../steering/halloween-ui.md).

## Glossary

- **Semantic token** names a shared visual role such as foreground text or focus.
- **Surface** is a top-level region such as navigation, map, or Field Chat.
- **Selection mark** identifies the current item independently of keyboard focus.

## Requirements

### Requirement 1: Apply a consistent, accessible workspace theme

**User Story:** As a reader, I want navigation, reports, and chat to use consistent visual cues so I can find my place and use the workspace with a keyboard.

#### Acceptance Criteria

1. WHERE workspace surfaces share a semantic role, THE UI SHALL reuse the corresponding typography, spacing, color, and focus tokens.

2. WHEN an inset group, list, or table needs hierarchy, or a row needs a hover or selection state, THE UI SHALL use spacing, alignment, text emphasis, an underline, or a selection mark as appropriate. Keyboard focus SHALL remain visible. Contrasting background fills are reserved for distinct surfaces.

3. WHILE the workspace is open at desktop or narrow widths, THE workspace SHALL preserve the reference's navigation, globe, and chat hierarchy and remain usable with keyboard navigation and reduced motion.
