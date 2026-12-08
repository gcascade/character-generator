# Research: Campaign Map

## R1. Where the travel order comes from

- **Decision**: add `trail: Stop[]` to `CampaignState`, pushed by the engine's `visit()` (arc starts and crossroads
  destinations) with the arc number. Replay rebuilds it; it is never stored.
- **Rationale**: `state.places` keeps first discoveries only, and `state.log` is reset each arc; returns to a known
  place and the order of arcs would be lost. `visit()` is the single place where the company moves.
- **Alternatives**: rebuilding from crossroads entries (lost between arcs); storing a trail (breaks "inputs only").

## R2. Layout

- **Decision**: greedy seeded placement in an abstract plane. The first place sits at (0, 0). Each new place is tried
  at angles drawn from `${seed}:map:<order>` at distance `STEP` from the place the company came from (for the first
  place of an arc, from the last place of the previous arc, at `ARC_STEP`), keeping the first candidate whose symbol and
  label boxes do not overlap anything drawn and whose road does not cross a symbol; after 24 tries the distance grows by
  half a step. Known places are never moved. The view box is the bounding box plus a margin.
- **Rationale**: incremental placement guarantees FR-007 (positions never move) and determinism; overlaps are checked
  with boxes estimated from the label length (character width × count), which is language-independent enough because
  the box reserved is the longest of the English and French names (layout does not move when the language changes).
- **Alternatives**: force-directed layout (moves old places, non-deterministic across additions); fixed grid (ugly,
  wasteful on phones).

## R3. Rendering

- **Decision**: inline SVG drawn by React for the app (glyph per kind, town glyph by size, roads as gently curved
  paths, arc links dashed); a string renderer `mapSvg(map, labels, style)` for the chronicle page with a print palette
  (black ink, no CSS variables). Colours in the app come from theme tokens through `sx` on SVG groups
  (`text.primary`, `text.secondary`, `primary.main`, `background.paper`).
- **Rationale**: no dependency; a self-contained SVG works offline and prints in black and white.
- **Alternatives**: canvas (no accessibility, no tooltips), rendering React to a string in the chronicle (pulls
  react-dom/server into a pure module).

## R4. Phone and large maps

- **Decision**: the SVG is drawn at a fixed scale (px per unit) inside a container that scrolls on its own
  (`overflow: auto`, never the page), and scrolls the current place into view when opened. Small maps are centred and
  never upscaled past the fixed scale.
- **Rationale**: keeps labels legible (≥ 12 px) whatever the number of places; meets "no horizontal page scroll".

## R5. Where it shows

- **Decision**: a folded section "Map" under the company sheet on the play page (closed by default, remembered for the
  session in component state), in `SharedArc` (map up to the end of the shared arc: the replayed state at that point),
  in the chronicle page (after the company, before the tale) and an "Itinerary" section in the text chronicle.
- **Rationale**: keeps the decision panel the focus; no new route.

## R6. Accessibility

- **Decision**: the SVG has `role="img"` and an `aria-label`; a visually hidden ordered list (the itinerary) follows it.
  Each place is a focusable group showing a tooltip (name, kind, size, arc) on hover, focus or tap, like `HintChip`.
- **Rationale**: FR-010; matches the campaign's existing tooltip behaviour.

## R7. Hidden information

- **Decision**: the map reads only `trail`; untaken crossroads destinations, upcoming situations and arc lengths are
  never read. The arc is shown as "Arc n" only on the tooltip of a place ("Reached in the first arc"), using ordinal
  words already in use for arcs, never a chapter count.

## R8. Painted icons and parchment (maintainer feedback)

- **Decision**: the app draws painted icons (`public/images/map/<kind or size>-<n>.webp`, 128 px, transparent) instead
  of line glyphs, 2–3 variants per kind and town size (`ICON_VARIANTS`, variant drawn from
  `${seed}:map:icon:<place>`), on a seamless parchment tile (`parchment.webp`, veiled with the paper colour in dark
  mode). Painted once with Cloudflare Workers AI (FLUX.2 [dev], "hand-drawn fantasy cartography icon, ink and
  watercolour, plain white background"), white keyed to alpha with Pillow; the parchment tile is cross-faded to be
  seamless. Roads stop at the icon's edge.
- **Rationale**: the maintainer asked for a map background and better icons with variants, using the AI setup.
- **Kept**: the line glyphs (`GLYPHS`) stay for the chronicle page (offline, prints in black and white).
