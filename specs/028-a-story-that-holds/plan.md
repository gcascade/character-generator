# Implementation Plan: A story that holds together

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/028-a-story-that-holds/spec.md`

## Summary

Stage 1 (`PLOT_RULES = 41`), one pull request: written stories, the world they share, and the pilot arc of Mother
Sorrowmere ([sorrowmere.md](sorrowmere.md)). Arcs of the other adversaries stay as they are until their own story is
written (stage 2); the design below is made for them too.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: no new one
**Storage**: nothing new: an arc's story follows from its adversary and its rules; the world is replayed from the choices
**Testing**: Vitest + Testing Library; recorded fixture (rules 40); data and French tests; a simulation of the pilot arc
**Performance Goals**: the 1,000-decision replay budget holds, unchanged
**Constraints**: seeded and pure engine; older arcs replay exactly; no odds, digits, thresholds or secrets shown
**Scale/Scope**: about thirty-five scenes, eleven people, twelve places, the confrontation rewritten, in English and French

## Constitution Check

| Principle                    | This feature                                                                             |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| I. Works without AI          | All texts come from `src/data/`. ✅                                                      |
| II. Content is data          | `stories.json` (scenes, people, places, conditions) and its texts per locale. ✅         |
| III. Everything tested       | Fixture, engine tests, simulation, data tests (sources, dead ends, the dead, French). ✅ |
| IV. Validate external inputs | Nothing new is stored or shared. ✅                                                      |
| V. Client side only          | Unchanged. ✅                                                                            |
| VI. Keep it simple           | Scenes keep the shape of today's; one module chooses the next one. ✅                    |

## Design

See [research.md](research.md) for the decisions and [data-model.md](data-model.md) for the shapes.

```text
src/data/content/stories.json             people, places, stories, their scenes
src/data/locales/{en,fr}/stories.json     their texts
src/content/campaignStory.ts              new: which story, which scene next, roads with a reason, the world's flags
src/content/campaignTextStory.ts          new: conditional sentences, openings, sources, what became of people
src/content/campaign.ts                   asks the story first; no loose costs, traces or moves in its scenes
src/content/campaignRoad.ts, Visit, Vigil the same, where they would add scenes or lines of their own
```
