# Tasks: Living towns and lasting scars — Stage 1 (pace without a fixed length)

**Input**: design documents from `specs/021-living-towns-scars/`. Stage 1 uses:

- plan.md, stage outline 1;
- research.md R1, R2 and R7;
- data-model.md, "Pace";
- contracts/engine.md, "Pace";
- quickstart.md, stage 1.

**Scope**: stage 1 only (rules 6). Stages 2–9 get their own tasks later, appended to this file.

**Tests**: required by the constitution (principle III). Every helper and invariant gets a test, and every changed
component a test and a story.

**Rules for every task**:

- Theme tokens only.
- UI text goes through `useT()`, with keys in both `ui.json` files.
- Content exists in both locales with the same placeholders.
- French rules: U+202F before `: ; ! ?`; never `{actor}`, `{villain}` or `{place}` after de/que/le…; no agreement with
  names of unknown gender.
- No digit in story lines; nothing about the odds before a choice.
- Hidden values are never rendered: `pace` (clock, knowledge, run, stale, scenes), discontent and tolerance.
- Older arcs replay exactly.
- Nothing is forced for variety's sake: draws are weighted, and only hidden ceilings stop endless arcs.
- JSON content is edited with Python, then `npx prettier --write`.

## Phase 1: Setup

- [X] T001 Add a `rules5` entry to `FIXTURES` in `src/content/campaign.compat.test.ts`, with file
      `src/content/__fixtures__/campaigns-020-rules5.json`, prefix `rules5` and data imported from that file. Update the
      header comment to say that it was recorded on the engine of spec 020 stage 5, before spec 021 stage 1. Record it on
      the current engine with `RECORD_FIXTURES=rules5 npx vitest run src/content/campaign.compat.test.ts`, then run the
      test without the variable: every fixture must be green, including the new one.

## Phase 2: Foundational (blocking)

- [X] T002 Add the pace types in `src/types/campaign.ts`:
  - `Pace = { scheme: 0 | 1 | 2 | 3; clock: number; knowledge: number; run: number; stale: number; scenes: number; offered: number }`,
    where `offered` is the scene count at the last strike offer;
  - `CampaignState.pace?: Pace`, absent below rules 6;
  - `CampaignState.twistDue?: boolean`;
  - `'cold'` added to `ArcEnding`;
  - `Announcement` values `scheme-complete` and `trail-cold`;
  - a `Tuning.pace` type with the keys of T003.
- [X] T003 Add `tuning.pace` to `src/data/content/campaign.json` with first values to tune in T016:
  - scheme: `schemeAt: [6, 11, 16]`, `schemeScene: 1`, `schemeFailure: 1`, `schemeMove: 1`;
  - strike: `strikeKnowledge: 3`, `strikeEvery: 2`;
  - cold trail: `coldAfter: 6`, `coldChance: 0.15`, `coldStep: 0.1`;
  - lead: `leadMin: 2`, `leadEndChance: 0.35`;
  - limits and danger: `paceCeiling: 20`, `runDanger: 2`.

  Values are in days or scenes, never shown. Edit with Python, then run prettier.

- [X] T004 Bump `PLOT_RULES` to 6 in `src/content/campaignPlot.ts`. Add `hasPace = (campaign, arc) => rulesOf(campaign, arc) >= 6`.
      Check that `clampRules` already accepts 6. In `src/content/storedCampaigns.ts` and `src/content/share.ts`, check
      that stored and shared `rules` clamp to the new maximum, and add one test each (a rules-6 arc survives a save/load
      and a `#g1.` round trip).

**Checkpoint**: compatibility fixtures green; types compile; nothing plays differently yet.

## Phase 3: User Story 1 — The story decides when the arc ends (P1) 🎯 MVP

**Goal**: in rules-6 arcs, the confrontation comes from the story. Three things bring it: knowledge (the company may
strike), the adversary's scheme (forced) or a cold trail (the adversary slips away). It never comes from a drawn
length.

**Independent test**: simulate 1,000 rules-6 arcs.

- Arc lengths spread widely, and no single length holds more than a fifth of the arcs.
- Arcs with every clue found are shorter on average than arcs with none.
- Every arc ends, in one of four ways: a strike, a forced confrontation, a cold trail, or the ceiling.
- The trail shows no count.

### Tests

- [X] T005 [P] [US1] Write `src/content/campaignPace.test.ts` (unit, pure):
  - `startPace()` is all zeros.
  - `schemeStage` follows `schemeAt`.
  - `notePace`:
    - a failure adds `schemeFailure` to the clock and 1 to `run`;
    - a success resets `run`;
    - progress resets `stale`: a clue found, a notable success, or a lieutenant met;
    - every finished scene adds 1 to `scenes` and `schemeScene` to the clock;
    - knowledge counts weakness and way-in clues as 2, the others as 1, plus 1 per studied clue and 1 per friendly
      advice.
  - `canStrike` waits for `strikeKnowledge` and `strikeEvery`.
  - `paceStep` returns:
    - `forced` at scheme 3 or `scenes ≥ paceCeiling`;
    - `strikeOffer` in the hunt when `canStrike`;
    - `hunt` from the lead on the first clue or after a successful `leadEndChance` draw from `leadMin` scenes on;
    - `cold` only when `stale ≥ coldAfter` and the draw `${seed}:cold:${arc}:${turn}` is under
      `coldChance + coldStep × (stale − coldAfter)`;
    - `go` otherwise.
- [X] T006 [P] [US1] Write `src/content/campaign.pace.sim.test.ts`: 1,000 rules-6 arcs, using seeded choices drawn
      as in the compat recorder (prefer available options at random, leave towns 40% of the time). Assert:
  - SC-001: lengths spread, no single length over 20% of arcs, and the mean length of arcs ending with every clue
    found is lower than with none;
  - every arc ends within `paceCeiling` scenes plus the vigil and confrontation;
  - the endings reached include strike, forced and cold;
  - no `pace` value ever appears in `renderEntry` texts.

  Keep the run under the CI budget: lower the arc count if needed, documenting why in the file.

- [X] T007 [P] [US1] In `src/content/campaign.pace.test.ts`, write engine tests through `startCampaign`/`choose` with
      `campaignDice.stream` mocked:
  - a company that keeps succeeding and finds clues is offered `noReturn` early;
  - a company that keeps failing gets `announce-scheme-complete` and is forced into the confrontation with no
    `noReturn` decision;
  - a stale arc ends with `ending: 'cold'`, fate `escaped`, and `announce-trail-cold`;
  - a rules-5 arc of the same seed still uses `state.length`, and its journal is unchanged.

### Engine

- [X] T008 [US1] Create `src/content/campaignPace.ts`, following contracts/engine.md "Pace". Export:
  - `startPace()`;
  - `notePace(state, campaign, entry)`, which mutates the replay copy;
  - `schemeStage(pace)`;
  - `canStrike(pace)`;
  - `paceStep(campaign, state)` with the same rules as T005.

  Read clue kinds and studied state through `campaignClues.ts`, and friendly advice from the entry's effects. The
  module is pure: every draw goes through `createRandom` with the keys listed in contracts/engine.md.

- [X] T009 [US1] Wire the pace into `src/content/campaign.ts`, for `hasPace(campaign, state.arc)` only:
  - **Arc start:** set `state.pace = startPace()` where the arc state is reset (near the `state.length = arcPlan(...)`
    and `state.prepared = 0` lines).
  - **Scene notes:** call `notePace` for each finished situation in `finishSituation`, errands excluded. Also call it on
    each adversary move (`makeMove`) and on each day passed (`passDays` adds days to `clock`, through the context).
  - **Act changes:** in `finishSituation`, replace the `actAt(turn, actPlan(...))` act-change block with `paceStep`:
    - `hunt` plays the vigil to the hunt;
    - `strikeOffer` sets `noReturnDecision`, then `announce('noReturn')`, and stores `pace.offered`;
    - `forced` announces `scheme-complete` and plays `beginVigil(state, campaign, 'confrontation')` with no
      `noReturn` decision;
    - `cold` closes the arc, as described in the next item;
    - `go` continues with the crossroads or the next situation.
  - **Cold trail:** a cold trail calls `closeArc(state, campaign, 'cold')` with fate `escaped`, stored in
    `state.endings`, announces `trail-cold`, and sets `arcEndDecision('cold')`. Check that `foeFateOf('escaped')` keeps
    the villain able to return.
  - **Scheme stages:** when `schemeStage` rises, announce `scheme` with the act, as `startAct` does (one line per
    stage). Reaching stage 2 sets `state.twistDue`.
- [X] T010 [US1] In `src/content/campaign.ts`, make `stageAt` read the pace for rules ≥ 6:
  - `climax` when `state.act === 'confrontation'`;
  - `opening` at turn 0;
  - `twist` once when `state.twistDue` is set; clear it after drawing;
  - `middle` otherwise.

  Rules < 6 keep the current `length`/`prepared`/`twistAt` code unchanged. `crossroadsNow` keeps reading `stageAt`.
  Roaming bosses (`bossFromTurn`) are allowed only in the hunt.

- [X] T011 [US1] Change `noReturnDecision`/`resolveNoReturn` in `src/content/campaign.ts` for rules ≥ 6:
  - `prepare` stays available while the scheme is below 3: no `prepareMax`, because the scheme clock bounds it;
  - "prepare" goes on hunting: it draws the next situation and makes a move as today, and adds `schemeMove` to the
    clock;
  - `strike` plays the vigil to the confrontation as today.

  Rules < 6 keep `prepareMax` and the `prepared` counter.

- [X] T012 [US1] Make danger rise with the failure run for rules ≥ 6, in `dangerOf`/the `danger` modifier in
      `src/content/campaign.ts`:
  - from `run ≥ runDanger`, scenes outside towns count one danger step higher (low → medium → high);
  - this goes through the existing `danger` modifier source, never a new visible number;
  - the page header's danger word shows the raised level.

### Content (builder, outside the repo)

- [X] T013 [US1] Add the narrator lines to `src/data/locales/{en,fr}/campaign.json`:
  - `announce-scheme-complete`: the adversary's scheme is complete and forces the confrontation, using `{villain}` and
    the place where it waits;
  - `announce-trail-cold`: the trail goes cold and the adversary slips away.

  Write them for every voice (classic, epic, sarcastic), with at least three variants each. Add matching arc-end lines
  and titles for `cold`, following spec 020's `end-<ending>-<fate>` / `arcEnd.title.<ending>.<fate>`
  (`end-cold-escaped`, `arcEnd.title.cold.escaped`). Add the openings fallback for an arc that follows a cold trail
  (the villain returns, as `returning`). French rules apply, and `src/data/campaign.test.ts` must stay green. Extend it
  so that every announcement and ending key exists in both locales and every voice.

### Interface

- [X] T014 [US1] Draw the trail's progress from the pace for rules ≥ 6, in `src/content/campaignQuest.ts`. Use the act,
      the scheme stage and the share of knowledge towards `strikeKnowledge`, so the banner moves with the story and not
      with a count; it is drawn, never written. Rules < 6 keep `STRETCH`/`PROGRESS`. In `src/content/campaignQuest.test.ts`,
      test that two rules-6 states with the same act and different `scenes` give the same progress.
- [X] T015 [P] [US1] Render a cold ending on the page and in the exports:
  - `OutcomeView`/arc-end panel (the `ArcEnd` story in `src/pages/campaign/Campaign.stories.tsx`): the cold title and
    line;
  - `campaignChronicle.ts` and `campaignEpilogue.ts`: say how the arc ended (the trail went cold);
  - the `CampaignRecord` / `storedCampaignRecords.ts` arc-end records accept `cold`.

  Add a stub `coldCampaign()` in `test/stubs/Campaign.stubs.ts`, a story and a test (the cold title shows; no digit).

**Checkpoint**: rules-6 arcs end by the story; older arcs replay; the simulation passes.

## Phase 4: Polish & Cross-Cutting

- [X] T016 Tune `tuning.pace` with `campaign.pace.sim.test.ts` until SC-001 holds with margin. Write the measured
      distribution (min, quartiles and max of arc lengths, and the share of each ending) in `research.md` under R2, as
      "Measured (stage 1)".
- [X] T017 [P] Add a words-only render test to `src/pages/campaign/Campaign.layout.test.tsx` or a new
      `Campaign.pace.test.tsx`: two rules-6 campaigns whose states differ only in hidden pace values render the same
      trail, header and tale, with no digit in story lines (SC-009).
- [X] T018 [P] Update `CLAUDE.md` with a section "Campaign spec 021, stage 1: pace" covering:
  - `PLOT_RULES = 6` and the rules-5 fixture;
  - `campaignPace.ts` (`Pace`, `notePace`, `paceStep`);
  - the scheme forcing the confrontation, the strike offer on knowledge and the cold trail;
  - the hidden ceiling, and danger rising with the failure run;
  - that rules < 6 arcs still use `arcPlan`'s length.
- [X] T019 Run `npm run test:run` (alone), `npm run typecheck`, `npm run lint`, `npm run build` and
      `npm run build-storybook`. Take small desktop and phone screenshots of a forced confrontation and a cold ending
      for the maintainer. Mark tasks [X]. Open the PR, wait for green CI, squash-merge, and sync the branch with master.

## Dependencies

- T001 comes before any engine change. T002–T004 block Phase 3.
- In Phase 3, the tests (T005–T007) are written first and fail. T008 comes before T009–T012, and T009 before T010–T011.
  T013 can run alongside T008–T012. T014 and T015 come after T009.
- Polish comes after Phase 3. T016 comes before T018, so the docs give the measured values.

## Parallel opportunities

- T005, T006 and T007 (separate test files).
- T013 (content) alongside the engine tasks.
- T015 alongside T014 (different files).
- T017 alongside T018.

## Implementation strategy

Stage 1 is the MVP of spec 021: the maintainer can no longer count scenes to know when the end comes. Deliver it as its
own PR. The other stages build on the pace: duel (2), costs (3), afflictions (4), towns (5), hubs (6), side quests (7),
quest kinds (8) and town life (9). Each will be appended here with `/speckit-tasks` when its turn comes.
