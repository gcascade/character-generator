# Implementation Plan: Varied quests and camp talks

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/025-varied-quests-camp/spec.md`

## Summary

One stage, one PR, `PLOT_RULES = 32` (rules-31 arcs recorded in `src/content/__fixtures__/campaigns-025-rules31.json`
and replayed exactly). Content: about 40 new personal-quest scenes (`since: 32`) so each quest kind has at least four
meetings, six steps, four setbacks and four endings, some reserved for classes, alignments, traits or weaknesses
through the existing member conditions; and 15 new camp talks (`since: 32`, five per kind) that may ask something of
the pair (`Situation.pair`). Engine (rules ≥ 32, `hasVariety`): quest scenes that fit the member specifically weigh
more, scenes already lived by anyone in the campaign weigh much less; camp talks are drawn among those that fit the
pair, favouring the fitting ones and leaving aside talks already had; the first arc's trail goes cold more gently while
the company knows little; a traitor is unmasked only after the company has met them, likelier the more they have dealt
with them.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: MUI 9, React Router 8, zod; no new dependency
**Storage**: `localStorage["campaigns"]` (inputs only; everything new is replayed, never stored)
**Testing**: Vitest + Testing Library; compat fixtures; simulations; data and French tests
**Target Platform**: browsers, phone and desktop (GitHub Pages)
**Project Type**: single-page web app, client side only
**Performance Goals**: the 1,000-decision replay budget holds (100 ms locally, 150 ms on CI); new weights read cached
data only
**Constraints**: seeded and pure engine; older arcs replay exactly; no odds, digits, thresholds or certainty felt
**Scale/Scope**: about 40 quest scenes and 15 conversations (each with exchanges, exits, en and fr)

## Constitution Check

| Principle                    | This stage                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| I. Works without AI          | All content from `src/data/`; no AI path. ✅                                                 |
| II. Content is data          | Scenes, talks, pair conditions and tuning in campaign JSON (Python builder outside repo). ✅ |
| III. Everything tested       | Engine tests, simulations (SC-001–005), compat fixture, data and French tests. ✅            |
| IV. Validate external inputs | No storage or link change; rules version clamped by storage as before. ✅                    |
| V. Client side only          | No backend. ✅                                                                               |
| VI. Keep it simple           | Reuses `memberFits`, `state.told`, `happens`/`rising`, the pace's knowledge, `lastSeen`. ✅  |

No violation; post-design check unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/025-varied-quests-camp/
├── spec.md
├── plan.md            # this file
├── research.md        # R1–R6 decisions
├── data-model.md      # new fields and tuning
├── quickstart.md      # validation guide
└── checklists/requirements.md
```

No `contracts/`: links, storage and the interface are unchanged.

### Source Code (repository root)

```text
src/content/campaignPlot.ts          PLOT_RULES = 32, hasVariety
src/content/campaign.ts              drawQuest weights (fit, lived); acquaintance counted where lastSeen is set;
                                     traitor unmasking gate
src/content/campaignVigil.ts         startCamp: pair fit, fit weight, lived weight
src/content/campaignCamp.ts          pairFits (classes, alignments, bond, event)
src/content/campaignPace.ts          first-arc gentleness on the cold draw
src/types/campaign.ts                Situation.pair, CampaignState.acquainted, tuning.variety
src/data/content/campaign.json       new scenes and talks (since 32), tuning.variety
src/data/locales/{en,fr}/campaign.json   texts
src/content/__fixtures__/campaigns-025-rules31.json + campaign.compat.test.ts
src/content/campaign.variety.test.ts (engine) and campaign.variety.sim.test.ts (SC-001–005)
src/data/campaign.test.ts            pair conditions valid, every kind/stage keeps open scenes, counts
CLAUDE.md                            new section
```

**Structure Decision**: existing single-project layout; the hot draw stays in `campaign.ts` (replay budget).

## Complexity Tracking

None.
