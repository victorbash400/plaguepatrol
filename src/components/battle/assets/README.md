# Battlefield art

The battlefield uses a fixed dimetric view. All four scenes share a 960 × 720 logical canvas. Props and patrol units are anchored at the center of their footprint. Patrol sprites face right and enemy sprites face left by default. The renderer mirrors them as needed and draws objects from back to front.

- `river.webp`, `forest.webp`, `town.webp`, and `dry.webp` are empty scene backgrounds.
- `dirt.webp`, `water.webp`, `grassland.webp`, `clay.webp`, `cobbles.webp`, and `marsh.webp` are reusable ground tiles. The scene configuration places and feathers them over the corresponding terrain.
- The 16 prop sprites can be placed independently of the backgrounds. `battleArt.ts` defines each prop’s world position, size, and optional mirroring.
- The patrol and enemy sprites are trimmed transparent WebP files. `mosquito.webp` and `mosquito-wing.webp` alternate for wing motion.

## ImageGen prompts

Generated with the built-in ImageGen tool. The supplied battlefield mockup served as a reference for angle, palette, and illustration style. The sprite and tile sheets were cut into individual files and converted to WebP.

### props

Asset for Plague Patrol. Exact 4x3 sprite sheet, each sprite fully isolated centered in own equal square cell with generous alpha margin. Row 1 olive canvas medical aid tent with amber light and small cream medical cross, weathered timber riverside house with corrugated roof and glowing windows, rugged stone-and-timber village house, plank footbridge oriented from lower left to upper right. Row 2 short sandbag barricade angled top left to bottom right, wooden rail fence section, amber lantern on crooked post, medical supply crates and barrels. Row 3 large willow tree, reed cluster, mossy boulder, scrub grass cluster. Orthographic consistent dimetric strategy game, camera from south looking down 38 degrees, front and right faces, axes at 26 degrees to horizontal, hand-inked and painterly like reference. Objects only with alpha, no ground swatches, no grid lines or labels. Use reference only as style and angle, match night game aesthetic, violet shadows and amber lamp light.

### units

Asset for Plague Patrol. Exact 4 columns by 3 rows evenly spaced 12 fully isolated transparent game sprites with generous gutters. Same dimetric angle as the attached style reference, inked 2.5D cartoon military miniatures. Row 1 tan hooded respirator scout with carbine aiming right, same scout aiming right in recoil pose, scout in running pose facing right, white canvas uniform field medic facing right with satchel. Row 2 fallen scout lying down without blood, two distinct rusty brown mosquito enemies with purple wings facing left (first raised wings second lowered wings, same silhouette and scale), reddish striped flea enemy facing left. Row 3 spiky violet spherical virus creature, molten orange spiky spherical virus creature, red curled filament Ebola-like creature, emerald rod shaped bacterial creature. Strong silhouettes readable at 48 pixels. Full sprites only, no glows except subtle eyes, no scenery, no text, no cell lines.

### ground

Asset for Plague Patrol. Make a 3 columns by 2 rows seamless texture atlas, six fully opaque contiguous equal rectangular cells without visible separators, exact alignment. Flat overhead view of GROUND MATERIALS ONLY, tileable individual textures, suitable as flat planes in a hand-inked dimetric nighttime RTS, matching ground material from reference. TOP: muted warm cocoa dirt with pebbles, deep violet river water with little horizontal ripples, mottled deep olive grassy mud. BOTTOM: cracked tan dusty clay, old slate cobblestone, damp olive marsh soil. Quiet neutral terrain under bright units, illustrated fine ink, tiny detail scale. No large props, no perspective, no horizon, no shadows from off-screen objects, no vignette or words.

### landscape

Asset for Plague Patrol. Paint a wide 4:3 dimetric real-time strategy game background, playable view only. Match the provided reference's battlefield section and consistent dimetric angle, hand inked linework and violet moonlight with amber lanterns. Riverside settlement in East Africa, cobalt river spans upper right and enters upper left behind the field, sandy mauve shore, narrow plank footbridge goes diagonally up-right over an inlet near top center, small weathered timber house at far left, a lit aid tent near lower left edge, dense reeds along right edge, wood fence and rocks on outer edges. Broad open walkable sand through the center and lower-middle for live sprites, limited clutter. Composition is entirely game terrain, full bleed. Do not include troops, monsters, projectiles, UI, text, labels, badges or overlays. Make the sand and river shore readable as navigation, beautiful and gently textured.

### urban

Asset for Plague Patrol. Paint a wide 4:3 dimetric RTS playable environment only, at same camera angle and style as the game battlefield in reference. Night field hospital in a small foothill town, artfully detailed copper roof houses to left and top corners, road from the upper right diagonally down toward center-left, broad open weathered slate square in center for live sprites, empty checkpoint, vegetation and irregular stone wall to right edge. Cool violet night with small warm lamplight pools, 2.5D painterly inked graphic novel. Full bleed, no game UI, no lettering, no characters, no viruses, no projectiles, no graphics overlays.

### forest

Asset for Plague Patrol. Paint a wide 4:3 dimetric RTS playable environment only, same perspective angle and art style as battlefield in image. A dense equatorial forest outpost, canopy in far corners and perimeter, compact timber clinic at lower left, wide earthen path running from left lower third through spacious central clearing to upper-right, vegetation and small rocks along edges, low wooden bridge crossing small drainage ditch near top center. Rich olive foliage at dusk with warm amber lights at edges and violet shadows. Broad empty open terrain center for animated characters. Full bleed game art, no units, no enemies, no combat, no captions or interface.

### Additional enemies and medic

Exact 4x2 grid sprite sheet with 8 fully isolated sprites centered in equal cells, generous transparent gutters. Plague Patrol RTS at a fixed 38 degree downward dimetric camera as in reference. Row 1: large brown tsetse fly with folded amber wings and forward proboscis facing left, violet biting midge with rounded wings facing left, oversized dusty slate-gray field mouse facing left with curling tail and red eyes, scarlet spiked pox virus creature with lobed shape. Row 2: blue influenza virus with oval silhouette and knobs, rust red rod-shaped diphtheria creature, purple and mauve non-specific spore wraith, tan uniform patrol medic crouching and treating a seated wounded scout, both in same sprite. Bold black-ink outlines and clean readable distinct silhouettes at 48 pixels. No text, no scene, no ground, no shadow blobs, no borders or cell marks.


### dry

A wide 4:3 dimetric 2.5D game level background only for Plague Patrol, same fixed camera angle and warm hand-inked dark fantasy style as the attached battlefield reference, viewed from above and south at 38 degrees. A stylized Arabian foothill aid outpost at dusk, small traditional sandstone and mud-brick houses with flat roofs and warm window lights at upper left and right edges, few sparse date palms and ochre boulders, short stone walls, open dusty copper-tan ground and clear diagonal road from upper right to center-left, amber medical tent on the lower left edge marked only with a small cream cross symbol. Broad mostly empty center and foreground for live sprite combat, deep violet shadows and small amber lights, good terrain contrast and watercolor illustration with ink lines. Entire image is playable scene. No units, enemies, combat, overlay, interface, text or symbols except small medical cross.

### dry-props

Exact 2 by 2 transparent sprite sheet of 4 widely separated single reusable props centered within each equal cell, each alpha edge isolated with wide margins. Same 38 degree from above fixed dimetric game perspective as attached battlefield reference, same black ink edges and painterly warm night shadows. Top left small Arabian mud-brick flat roof house with warm window and wood door, top right single date palm, bottom left small dry scrub vegetation clump, bottom right sandstone boulders. No baseline ground plate, no grid lines, no text, full objects.
