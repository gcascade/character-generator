# Tasks: Campaign Map

**Input**: Design documents from `specs/019-campaign-map/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/campaign-map.md, quickstart.md

**Tests**: required by the constitution (III. Everything Tested): every module and component gets tests, components a story.

## Phase 1: Setup

- [x] T001 Add `campaign.map.*` UI keys (section title, label, current, ended, reached in arc, kinds, town sizes, itinerary, arc heading) in src/data/locales/en/ui.json and src/data/locales/fr/ui.json (U+202F before `: ; ! ?`)

## Phase 2: Foundational

- [x] T002 Add `Stop = { place: Place; arc: number }` and `CampaignState.trail: Stop[]` in src/types/campaign.ts
- [x] T003 Initialise `trail: []` and push `{ place, arc: state.arc }` in `visit()` in src/content/campaign.ts (arc starts and crossroads destinations only)
- [x] T004 Test the trail (arc start, crossroads, return to a known place, town visit adds nothing, replay equality) in src/content/campaign.test.ts

## Phase 3: User Story 1 - See where the company has been (P1) 🎯 MVP

**Goal**: a map of the places reached, roads in travel order, current place marked, town sizes.

**Independent Test**: play through crossroads and a town; open the map; every place once, linked, current marked.

- [x] T005 [US1] Implement `mapOf(campaign, state)` (greedy seeded placement `${seed}:map:<order>`, boxes for symbols and labels using the longest of the en/fr names, roads as unique unordered pairs, view box) and `itineraryOf(state)` in src/content/campaignMap.ts
- [x] T006 [US1] Unit tests for `mapOf` / `itineraryOf` (single place, roads, returns, no overlap, determinism, prefix positions kept) in src/content/campaignMap.test.ts
- [x] T007 [P] [US1] Kind and town-size glyphs (`GLYPHS` in src/content/campaignMap.ts, for print) and painted icons with variants in public/images/map/ (research R8)
- [x] T008 [US1] `CampaignMap` component (scroll container, SVG with roads and places, current marked with `aria-current="location"`, focusable places with tooltip, hidden itinerary list) in src/components/campaign/campaignMap/CampaignMap.tsx
- [x] T009 [P] [US1] Component tests and stories (en/fr, light/dark, single place, town sizes) in src/components/campaign/campaignMap/CampaignMap.test.tsx and CampaignMap.stories.tsx; add `travelledCampaign()` to test/stubs/Campaign.stubs.ts
- [x] T010 [US1] Folded "Map" section under the company sheet in src/pages/campaign/Campaign.tsx (+ page test in src/pages/campaign/Campaign.test.tsx)

## Phase 4: User Story 2 - Watch the map grow arc by arc (P2)

**Goal**: older arcs stay (softer), dashed arc links, arc shown per place.

**Independent Test**: two arcs; older places stay, dashed link, tooltip shows the arc.

- [x] T011 [US2] Arc links (`kind: 'arc'` between the last stop of an arc and the first of the next when different; a road wins over an arc link) and `arc` per road in src/content/campaignMap.ts (+ tests)
- [x] T012 [US2] Draw arc links dashed, older places and roads softer, tooltip "reached in arc", no animation under reduced motion in src/components/campaign/campaignMap/CampaignMap.tsx (+ tests)
- [x] T013 [US2] Map invariants over 1,000 simulated campaigns (each place once, roads for every move, no overlaps, prefix stability, layout time) in src/content/campaign.sim.test.ts

## Phase 5: User Story 3 - Shared arcs and chronicle (P3)

**Goal**: the map in shared arc views and in both chronicles.

**Independent Test**: open a shared arc, export both chronicles.

- [x] T014 [US3] Show the map as at the end of the shared arc in src/components/campaign/sharedArc/SharedArc.tsx (+ test)
- [x] T015 [US3] `mapSvg(map, label, title)` standalone SVG (print palette, escaped labels) in src/content/campaignMap.ts (+ tests)
- [x] T016 [US3] Map section in `chronicleHtml` and "Itinerary" section in `chronicleText` in src/content/campaignChronicle.ts (+ tests in src/content/campaignChronicle.test.ts); wire labels from the page in src/pages/campaign/Campaign.tsx

## Phase 6: Polish

- [x] T017 Document the map in CLAUDE.md (section "Campaign map (spec 019)")
- [x] T018 Run test:run, typecheck, lint, build, build-storybook; screenshots on phone and desktop, light and dark
- [ ] T019 Open the PR, wait for green CI, squash-merge, merge master back into the branch

## Dependencies

- T001–T004 before everything. US1 (T005–T010) before US2 and US3 (both extend `campaignMap.ts` and the component).
- US2 and US3 are independent of each other.

## Parallel examples

- T007 (glyphs) alongside T005/T006 (layout).
- T014 (shared arc) alongside T015 (SVG string).

## Implementation strategy

MVP = US1 (map on the play page). Then US2 (arcs) and US3 (shared/chronicle), one PR for the whole feature.
