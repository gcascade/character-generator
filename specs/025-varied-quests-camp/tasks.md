# Tasks: Varied quests and camp talks

**Input**: `specs/025-varied-quests-camp/` (spec, plan, research R1–R6, data model, quickstart)
**Tests**: requested by the spec (success criteria measured by simulation; project rule: everything tested).
One stage, one PR, rules 32.

## Phase 1: Setup

- [x] T001 Record the rules-31 fixture with the stash procedure: create `src/content/__fixtures__/campaigns-025-rules31.json` as `[]`, register it as `rules31` in `src/content/campaign.compat.test.ts`, run `RECORD_FIXTURES=rules31 npx vitest run src/content/campaign.compat.test.ts` on the unchanged engine, keep the recorded fixture and the test entry

## Phase 2: Foundational

- [x] T002 Set `PLOT_RULES = 32` and add `hasVariety(campaign, arc)` (rules ≥ 32) in `src/content/campaignPlot.ts`
- [x] T003 Add to `src/types/campaign.ts`: `Situation.pair?: { classes?: CharacterClass[]; alignments?: AlignmentPart[]; bond?: 'close' | 'strained'; event?: CampEvent }`, `CampaignState.acquainted?: Record<string, number>`, tuning `variety?: { fitWeight: number; pairWeight: number; livedWeight: number; firstArc: { base: number; step: number }; unmask: Rising }` (`unmask.ceiling` < 1)
- [x] T004 Add `tuning.variety` to `src/data/content/campaign.json` (fitWeight 2.5, pairWeight 2.5, livedWeight 0.15, firstArc { base 0.35, step 0.25 }, unmask { from 0, step 0.35, power 1, ceiling 0.9 })

## Phase 3: User Story 1 — Each member's quest is their own (P1) 🎯 MVP

**Independent test**: simulated four-arc campaigns of four to six members; two members share a quest scene in < 15% of campaigns; quests surface and end as often as on rules 31.

- [x] T005 [US1] Write the content builder `/tmp/claude-0/s/972640651982/scratchpad/camp/variety32.py` (idempotent, run from the repo root): per quest kind (past, weakness, goal) bring meetings to ≥ 4, steps to ≥ 6, setbacks and resolves to ≥ 4 (`since: 32`, ids `thread-<kind>-<family>-<n>`, same `when.thread`, options, outcomes and effects as the existing ones), about a third reserved with `when.classes` / `alignments` / `trait` / `weakness`; en and fr texts with exits, `{theFigure}` after meeting, scene texts 4–6 sentences, outcomes 2–3, French rules; then prettier on the three campaign JSON files
- [x] T006 [US1] In `drawQuest` (`src/content/campaign.ts`), for `hasVariety`: weight × `fitWeight` when the scene has a member condition, × `livedWeight` when `state.told[s.id] !== undefined`, keeping the rules-31 weights (member's own told × 0.3, heard this arc × 0.3) for older arcs
- [x] T007 [P] [US1] Data tests in `src/data/campaign.test.ts`: minimum counts per kind and family for scenes `since ≥ 32` included, each kind × family keeps a scene without member conditions, member conditions name existing classes, alignment parts, traits and weaknesses
- [x] T008 [US1] Engine tests in `src/content/campaign.variety.test.ts`: a reserved scene is never drawn for a member who does not fit it; fit and lived weights apply only from rules 32

## Phase 4: User Story 2 — Camp talks that do not repeat (P2)

**Independent test**: simulated campaigns; a talk repeats within a campaign in < 10% of campaigns; talks fit their pair.

- [x] T009 [US2] Extend `variety32.py`: three more talks per camp kind (disagreement, confidence, reconciliation, rivalry, council; `since: 32`, ids `camp-<kind>-<name>`), two of them with `pair`; same exchange shapes, replies, moods, hints for councils, en and fr
- [x] T010 [US2] Add `pairFits(pair, actor, other, bond, events)` in `src/content/campaignCamp.ts` (`classes`/`alignments`: one of the pair matches; `bond`: close > 0, strained < 0; `event`: among the events counted)
- [x] T011 [US2] In `campFor` keep the events counted and in `startCamp` (`src/content/campaignVigil.ts`), for `hasVariety`: keep talks whose `pair` fits (or without `pair`), weigh fitting ones × `pairWeight` and talks already had × `livedWeight`; older arcs unchanged
- [x] T012 [P] [US2] Data tests in `src/data/campaign.test.ts`: five talks per kind, each kind keeps two without `pair`, `pair` values valid
- [x] T013 [US2] Engine tests in `src/content/campaign.variety.test.ts`: `pairFits` cases; a talk asking for another class is never started

## Phase 5: User Story 3 — The first arc does not end before it begins (P3)

**Independent test**: first arcs going cold before any clue at least halved; later arcs within 5 points.

- [x] T014 [US3] In `paceStep` (`src/content/campaignPace.ts`), graded cold draw in arc 0 with `hasVariety`: chance × `min(1, firstArc.base + firstArc.step × pace.knowledge)` (pass what `paceStep` needs to know the rules)
- [x] T015 [US3] Engine test in `src/content/campaign.variety.test.ts`: same stale count, first arc's chance lower with no knowledge, equal once knowledge is high; later arcs unchanged

## Phase 6: User Story 4 — A traitor is someone the company knows (P3)

**Independent test**: no traitor unmasked at the company's first meeting over 1,000 simulated arcs with traitors.

- [x] T016 [US4] Count `state.acquainted[cast]` wherever `state.lastSeen[cast]` is set in `src/content/campaign.ts` (replayed, never stored)
- [x] T017 [US4] In `findCast` / the unmasking scenes (`when.cast: ['traitor']` without `unmasked`) for `hasVariety`: leave out an unrevealed traitor with no acquaintance; in `weightOf`, weigh such scenes × `rising(acquainted, variety.unmask)`
- [x] T018 [US4] Engine test in `src/content/campaign.variety.test.ts`: an unmet traitor never fits an unmasking scene; a met one does

## Phase 7: Polish

- [x] T019 Simulation `src/content/campaign.variety.sim.test.ts` (explicit timeouts): SC-001, SC-002, SC-003 against rules 31, SC-004, SC-005; tune `tuning.variety` until they hold
- [x] T020 Run the existing simulations (threads, camp, pace, clues, costs, rivals) and the replay budget; adjust content weights, never thresholds
- [x] T021 CLAUDE.md section "Campaign spec 025: varied quests and camp talks (rules 32)"
- [X] T022 Full suite, typecheck, lint, build, Storybook build; PR, CI, merge

## Dependencies

Setup (T001) → Foundational (T002–T004) → US1 → US2 → US3, US4 (independent) → Polish. T005 and T009 share the
builder file (sequential); T007 and T012 share `src/data/campaign.test.ts` (sequential across stories).

## Parallel examples

- US1: T007 (data tests) alongside T006 (engine weights).
- US3 and US4: different files (`campaignPace.ts`, `campaign.ts`).

## Implementation strategy

MVP = US1 (the most visible repetition). All four stories ship in one PR under rules 32.
