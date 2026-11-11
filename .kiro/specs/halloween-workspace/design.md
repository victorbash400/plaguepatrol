# Design

## Welcome and account

AccountGate owns the view and session transition. SignInWelcome opens the three account views and restores focus on return. Keep form submission on the existing account API. BattleBackdrop and BattleStreams own the decorative layers, their static reduced-motion presentation and the separate pause control. MenuAmbience owns playback and the browser-local mute and volume settings. Keep these settings scoped to the menu.

## Workspace

Use the supplied visual reference for the navigation, globe and chat layout. Keep the illustrated environment separate from the live MapLibre canvas. The globe uses the existing reviewed geography and report layers so the artwork cannot create or obscure an outbreak location. Keep the existing organization, report and chat state in their respective components.

Use SVG for compact control frames and glyphs where it scales cleanly. Use raster assets for illustrated scenery or icons that need texture. Keep artwork out of the accessible name of its enclosing button. Verify hover, focus, active and disabled states at the actual rendered size. Keep the original interactive hit areas and keyboard behavior when swapping graphics.

## Verification

Walk through the welcome controls in Chrome with and without reduced motion. Check keyboard focus on returning from each account view. Test mute and a non-default volume across reloads, and exercise autoplay blocking in a fresh profile. Check desktop and narrow workspace layouts using the existing app. Select a known report, open its WHO link, then confirm Field Chat streams distinct tool calls and reply text. Record source inspection and browser results separately.
