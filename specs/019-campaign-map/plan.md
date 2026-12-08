# Implementation Plan: Campaign Map

**Branch**: `019-campaign-map` (work happens on `claude/cool-keller-vpldvo`) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/019-campaign-map/spec.md`

## Summary

A map of the places the company has travelled through, derived from the replayed campaign state. The engine records a
`trail` (every arrival, with its arc) while replaying; a pure, seeded layout function turns the trail into positions,
roads and arc links; a React component draws it as an inline SVG (folded section of the play page and of the shared arc
view); a string renderer draws the same layout as a standalone SVG for the exported chronicle page, and the text
chronicle gets an itinerary. Nothing new is stored or shared.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19

**Primary Dependencies**: MUI 9 (Accordion, Tooltip via the common `HintChip` pattern), no new dependency

**Storage**: none (the trail is part of the replayed `CampaignState`, never stored)

**Testing**: Vitest + jsdom + Testing Library; a 1,000-campaign simulation for layout invariants

**Target Platform**: browsers (GitHub Pages), phone and desktop

**Project Type**: single-page web application

**Performance Goals**: layout of a 20-arc campaign (≤ ~120 arrivals) in under 20 ms; map render under 0.5 s on a phone

**Constraints**: deterministic (seeded by `${seed}:map:<n>`), positions of drawn places never move, no label/symbol
overlap, theme tokens only, WCAG AA, offline chronicle

**Scale/Scope**: one engine field, one pure module (`campaignMap.ts`), one component, chronicle additions, ~25 UI keys

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Works Without AI | Pass: the map comes from the engine's places only. |
| II. Content Is Data | Pass: place names stay in locale files; map labels go in `ui.json` (en, fr). |
| III. Everything Tested | Pass: unit tests for the trail and layout, simulation invariants, component test + story, chronicle tests. |
| IV. Validate External Inputs | Pass: no new input; shared arcs are already validated, and the map replays them. |
| V. Client-Side Only | Pass: pure functions and SVG, no network. |
| VI. Keep It Simple | Pass: hand-written SVG glyphs, a greedy seeded placement; no map or graph library. |

Re-check after design: still passing (no storage, no new link format, no dependency).

## Project Structure

### Documentation (this feature)

```text
specs/019-campaign-map/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/campaign-map.md
└── tasks.md
```

### Source Code (repository root)

```text
src/types/campaign.ts                    Stop type, CampaignState.trail
src/content/campaign.ts                  visit() pushes to state.trail (with arc)
src/content/campaignMap.ts (+ .test.ts)  mapOf(campaign, state) → CampaignMap; itineraryOf; mapSvg (string)
src/content/campaign.sim.test.ts         map invariants over 1,000 campaigns
src/content/campaignChronicle.ts         map in chronicleHtml, itinerary in chronicleText
src/components/campaign/campaignMap/     CampaignMap.tsx + test + stories (glyphs in mapGlyphs.tsx)
src/pages/campaign/Campaign.tsx          folded "Map" section
src/components/campaign/sharedArc/       map as at the end of the shared arc
src/data/locales/{en,fr}/ui.json         campaign.map.* keys
test/stubs/Campaign.stubs.ts             travelledCampaign() stub
```

**Structure Decision**: follows the campaign's existing layout (pure engine module in `src/content/`, component per
folder in `src/components/campaign/`).

## Complexity Tracking

No violation to justify.
