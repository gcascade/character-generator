# Implementation Plan: People and story

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-20 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/024-people-and-story/spec.md`

## Summary

Three stages, each its own PR. **Stage 1 (rules 27, planned in detail here)**: rivals grow out of the story. New arcs
no longer show a "Rival" side character at first meeting: the rival slot becomes either a plain `stranger` or a
hidden rival (shown as a stranger until a scene reveals them). Any side character the company wrongs gathers a hidden
grievance; after each scene a graded draw may turn them into a rival (told once, then shown as such); amends may win
them back. The rival company is first glimpsed (an entrance scene) before it can be met, and its standing moves by
graded draws after race-relevant scenes. Stage 2: introduction cards and Encounters. Stage 3: longer narration from
seeded beats (rendering only).

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: MUI 9, React Router 8, zod; no new dependency
**Storage**: `localStorage["campaigns"]` (inputs only; rivalries are replayed, never stored)
**Testing**: Vitest + Testing Library; compat fixtures; simulations
**Target Platform**: browsers, phone and desktop (GitHub Pages)
**Project Type**: single-page web app, client side only
**Performance Goals**: replay of a long campaign stays well under 100 ms; draws add no measurable cost
**Constraints**: seeded and pure engine; older arcs replay exactly; no odds, digits, thresholds or certainty felt
**Scale/Scope**: about 10 new scenes and 30 locale strings per language for stage 1

## Constitution Check

| Principle                    | Stage 1                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| I. Works without AI          | All content from `src/data/`; no AI path. ✅                                              |
| II. Content is data          | Scenes, grievance weights and texts in campaign JSON (built by the Python builder). ✅    |
| III. Everything tested       | Engine unit tests, simulation, compat fixture, data and French tests, component tests. ✅ |
| IV. Validate external inputs | `CastRole` append-only; links and storage accept the new role index (zod enum). ✅        |
| V. Client side only          | No backend. ✅                                                                            |
| VI. Keep it simple           | Reuses attitudes, `revealed`, marks' rival company, `happens`/`rising`. ✅                |

No violation; post-design check unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/024-people-and-story/
├── spec.md
├── plan.md            # this file
├── research.md        # R1–R6 (stage 1), R7–R8 outline for stages 2–3
├── data-model.md
├── quickstart.md
└── tasks.md           # /speckit-tasks
```

### Source Code (repository root)

```text
src/content/
├── campaignPlot.ts          # PLOT_RULES = 27, hasStoryRivals
├── campaignRivals.ts        # new: grievances, rivalry draws, hidden rivals, effective role, rival company entrance
├── campaign.ts              # castFor(…, rules) stranger slot, castFit by effective role, hooks after each scene
├── campaignMarks.ts         # rival company: 'glimpsed' before 'met'
├── campaignQuest.ts         # side leads for rivalries
├── campaignText.ts          # announcements rivalry / rival-revealed / rival-won-back
├── __fixtures__/campaigns-024-rules26.json
├── campaign.rivals.test.ts
└── campaign.rivals.sim.test.ts
src/types/campaign.ts        # CastRole 'stranger' (appended), Rivalry, Effect { grievance }, RivalFortune 'glimpsed'
src/components/campaign/castList/      # role shown through effectiveRole; "Rival" chip with words for why
src/data/content/campaign.json         # tuning.rivals, rv-glimpse-*, reveal scenes, grievance tags on outcomes
src/data/locales/{en,fr}/campaign.json # texts, narrator lines in every voice
src/data/locales/{en,fr}/ui.json       # role label "Stranger", rivalry hints
```

**Structure Decision**: one new pure module (`campaignRivals.ts`) next to the other campaign mechanics; the engine
calls it at fixed points (arc start, after a scene's outcome), like marks and afflictions.

## Stages

1. **Rivals (rules 27)**: this plan, research R1–R6.
2. **Introductions (rules 28 only if first meetings need engine state)**: outline in research R7; planned before
   stage 2 starts.
3. **Narration (rendering only)**: outline in research R8; planned before stage 3 starts.

## Complexity Tracking

None.
