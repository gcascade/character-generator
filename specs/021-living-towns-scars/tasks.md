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

- [x] T001 Add a `rules5` entry to `FIXTURES` in `src/content/campaign.compat.test.ts`, with file
      `src/content/__fixtures__/campaigns-020-rules5.json`, prefix `rules5` and data imported from that file. Update the
      header comment to say that it was recorded on the engine of spec 020 stage 5, before spec 021 stage 1. Record it on
      the current engine with `RECORD_FIXTURES=rules5 npx vitest run src/content/campaign.compat.test.ts`, then run the
      test without the variable: every fixture must be green, including the new one.

## Phase 2: Foundational (blocking)

- [x] T002 Add the pace types in `src/types/campaign.ts`:
  - `Pace = { scheme: 0 | 1 | 2 | 3; clock: number; knowledge: number; run: number; stale: number; scenes: number; offered: number }`,
    where `offered` is the scene count at the last strike offer;
  - `CampaignState.pace?: Pace`, absent below rules 6;
  - `CampaignState.twistDue?: boolean`;
  - `'cold'` added to `ArcEnding`;
  - `Announcement` values `scheme-complete` and `trail-cold`;
  - a `Tuning.pace` type with the keys of T003.
- [x] T003 Add `tuning.pace` to `src/data/content/campaign.json` with first values to tune in T016:
  - scheme: `schemeAt: [6, 11, 16]`, `schemeScene: 1`, `schemeFailure: 1`, `schemeMove: 1`;
  - strike: `strikeKnowledge: 3`, `strikeEvery: 2`;
  - cold trail: `coldAfter: 6`, `coldChance: 0.15`, `coldStep: 0.1`;
  - lead: `leadMin: 2`, `leadEndChance: 0.35`;
  - limits and danger: `paceCeiling: 20`, `runDanger: 2`.

  Values are in days or scenes, never shown. Edit with Python, then run prettier.

- [x] T004 Bump `PLOT_RULES` to 6 in `src/content/campaignPlot.ts`. Add `hasPace = (campaign, arc) => rulesOf(campaign, arc) >= 6`.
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

- [x] T005 [P] [US1] Write `src/content/campaignPace.test.ts` (unit, pure):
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
- [x] T006 [P] [US1] Write `src/content/campaign.pace.sim.test.ts`: 1,000 rules-6 arcs, using seeded choices drawn
      as in the compat recorder (prefer available options at random, leave towns 40% of the time). Assert:
  - SC-001: lengths spread, no single length over 20% of arcs, and the mean length of arcs ending with every clue
    found is lower than with none;
  - every arc ends within `paceCeiling` scenes plus the vigil and confrontation;
  - the endings reached include strike, forced and cold;
  - no `pace` value ever appears in `renderEntry` texts.

  Keep the run under the CI budget: lower the arc count if needed, documenting why in the file.

- [x] T007 [P] [US1] In `src/content/campaign.pace.test.ts`, write engine tests through `startCampaign`/`choose` with
      `campaignDice.stream` mocked:
  - a company that keeps succeeding and finds clues is offered `noReturn` early;
  - a company that keeps failing gets `announce-scheme-complete` and is forced into the confrontation with no
    `noReturn` decision;
  - a stale arc ends with `ending: 'cold'`, fate `escaped`, and `announce-trail-cold`;
  - a rules-5 arc of the same seed still uses `state.length`, and its journal is unchanged.

### Engine

- [x] T008 [US1] Create `src/content/campaignPace.ts`, following contracts/engine.md "Pace". Export:
  - `startPace()`;
  - `notePace(state, campaign, entry)`, which mutates the replay copy;
  - `schemeStage(pace)`;
  - `canStrike(pace)`;
  - `paceStep(campaign, state)` with the same rules as T005.

  Read clue kinds and studied state through `campaignClues.ts`, and friendly advice from the entry's effects. The
  module is pure: every draw goes through `createRandom` with the keys listed in contracts/engine.md.

- [x] T009 [US1] Wire the pace into `src/content/campaign.ts`, for `hasPace(campaign, state.arc)` only:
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
- [x] T010 [US1] In `src/content/campaign.ts`, make `stageAt` read the pace for rules ≥ 6:
  - `climax` when `state.act === 'confrontation'`;
  - `opening` at turn 0;
  - `twist` once when `state.twistDue` is set; clear it after drawing;
  - `middle` otherwise.

  Rules < 6 keep the current `length`/`prepared`/`twistAt` code unchanged. `crossroadsNow` keeps reading `stageAt`.
  Roaming bosses (`bossFromTurn`) are allowed only in the hunt.

- [x] T011 [US1] Change `noReturnDecision`/`resolveNoReturn` in `src/content/campaign.ts` for rules ≥ 6:
  - `prepare` stays available while the scheme is below 3: no `prepareMax`, because the scheme clock bounds it;
  - "prepare" goes on hunting: it draws the next situation and makes a move as today, and adds `schemeMove` to the
    clock;
  - `strike` plays the vigil to the confrontation as today.

  Rules < 6 keep `prepareMax` and the `prepared` counter.

- [x] T012 [US1] Make danger rise with the failure run for rules ≥ 6, in `dangerOf`/the `danger` modifier in
      `src/content/campaign.ts`:
  - from `run ≥ runDanger`, scenes outside towns count one danger step higher (low → medium → high);
  - this goes through the existing `danger` modifier source, never a new visible number;
  - the page header's danger word shows the raised level.

### Content (builder, outside the repo)

- [x] T013 [US1] Add the narrator lines to `src/data/locales/{en,fr}/campaign.json`:
  - `announce-scheme-complete`: the adversary's scheme is complete and forces the confrontation, using `{villain}` and
    the place where it waits;
  - `announce-trail-cold`: the trail goes cold and the adversary slips away.

  Write them for every voice (classic, epic, sarcastic), with at least three variants each. Add matching arc-end lines
  and titles for `cold`, following spec 020's `end-<ending>-<fate>` / `arcEnd.title.<ending>.<fate>`
  (`end-cold-escaped`, `arcEnd.title.cold.escaped`). Add the openings fallback for an arc that follows a cold trail
  (the villain returns, as `returning`). French rules apply, and `src/data/campaign.test.ts` must stay green. Extend it
  so that every announcement and ending key exists in both locales and every voice.

### Interface

- [x] T014 [US1] Draw the trail's progress from the pace for rules ≥ 6, in `src/content/campaignQuest.ts`. Use the act,
      the scheme stage and the share of knowledge towards `strikeKnowledge`, so the banner moves with the story and not
      with a count; it is drawn, never written. Rules < 6 keep `STRETCH`/`PROGRESS`. In `src/content/campaignQuest.test.ts`,
      test that two rules-6 states with the same act and different `scenes` give the same progress.
- [x] T015 [P] [US1] Render a cold ending on the page and in the exports:
  - `OutcomeView`/arc-end panel (the `ArcEnd` story in `src/pages/campaign/Campaign.stories.tsx`): the cold title and
    line;
  - `campaignChronicle.ts` and `campaignEpilogue.ts`: say how the arc ended (the trail went cold);
  - the `CampaignRecord` / `storedCampaignRecords.ts` arc-end records accept `cold`.

  Add a stub `coldCampaign()` in `test/stubs/Campaign.stubs.ts`, a story and a test (the cold title shows; no digit).

**Checkpoint**: rules-6 arcs end by the story; older arcs replay; the simulation passes.

## Phase 4: Polish & Cross-Cutting

- [x] T016 Tune `tuning.pace` with `campaign.pace.sim.test.ts` until SC-001 holds with margin. Write the measured
      distribution (min, quartiles and max of arc lengths, and the share of each ending) in `research.md` under R2, as
      "Measured (stage 1)".
- [x] T017 [P] Add a words-only render test to `src/pages/campaign/Campaign.layout.test.tsx` or a new
      `Campaign.pace.test.tsx`: two rules-6 campaigns whose states differ only in hidden pace values render the same
      trail, header and tale, with no digit in story lines (SC-009).
- [x] T018 [P] Update `CLAUDE.md` with a section "Campaign spec 021, stage 1: pace" covering:
  - `PLOT_RULES = 6` and the rules-5 fixture;
  - `campaignPace.ts` (`Pace`, `notePace`, `paceStep`);
  - the scheme forcing the confrontation, the strike offer on knowledge and the cold trail;
  - the hidden ceiling, and danger rising with the failure run;
  - that rules < 6 arcs still use `arcPlan`'s length.
- [x] T019 Run `npm run test:run` (alone), `npm run typecheck`, `npm run lint`, `npm run build` and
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

---

# Stage 2: the confrontation as a duel of wills (rules 7, US2)

**Goal**: in a new arc, the confrontation lasts as long as the fight does. Two hidden resolves wear down exchange by
exchange, the adversary acts between exchanges, and every ending names the adversary's fate. Older arcs replay exactly.

**Independent test**: `campaign.duel.sim.test.ts` plays 1,000 duels. The exchanges range from two to at least seven,
most duels include an adversary action, every end names a fate, and no victory ends with the adversary escaping
(SC-002, SC-003).

## Phase 5: Setup (stage 2)

- [x] T020 Record the rules-6 fixture before any engine change:
  - add a `rules6` entry to `FIXTURES` in `src/content/campaign.compat.test.ts`, with file
    `src/content/__fixtures__/campaigns-021-rules6.json` and prefix `rules6`, like `rules5`;
  - run `RECORD_FIXTURES=rules6 npx vitest run src/content/campaign.compat.test.ts`, import the file, and extend the
    header comment ("on the engine of spec 021 stage 1, before stage 2").

## Phase 6: Foundational (stage 2)

- [x] T021 Add the duel types to `src/types/campaign.ts`, following data-model.md "Duel":
  - `DuelAction` = `'press' | 'reinforce' | 'flee' | 'bargain' | 'surrender' | 'sacrifice' | 'turn'`;
  - `Duel` = `{ foe: number; company: number; exchanges: number; actions: DuelAction[]; reinforced: number; fleeing:
boolean; pending?: 'bargain' | 'surrender' }` (resolves are never shown);
  - `FightWord` = `{ foe: 'falters' | 'wavers' | 'holds' | 'presses'; company: 'holds' | 'strained' | 'breaking' }`;
  - append `'taken' | 'slain' | 'broken' | 'surrendered' | 'bargained'` to `VillainFate`;
  - append `'escape'` to `ArcEnding`, for a fight that ends with the adversary's flight, never `victory`;
  - `CampaignState.duel?: Duel`; `Entry.duel?: { action?: DuelAction; words: FightWord; chase?: true }`;
  - decision kinds `duel`, `bargain` (`accept` / `refuse`) and `surrender` (`spare` / `strike`);
  - villain data `fates?: VillainFate[]` (allowed victory fates, default `['taken', 'slain', 'broken']`) and
    `bargain?: { mark: 'debt' | 'vow' | 'curse' }`;
  - `Tuning.duel`: `foe`, `company`, `bossResolve`, `lieutenantResolve`, `memberResolve`, `memberResolveMax`, `wear`
    (by outcome, for foe and company), `weaknessWear`, `wardWear`, `reinforceWear`, `actionChance`, `actionWeights`
    (`losing` / `even` / `winning`, by action), `duelCeiling`.
    Fix every `Record<ArcEnding | VillainFate, …>` the compiler reports: the endings summary, `endTitleKey`, the
    simulations' ending counts and `foeFateOf`. `taken`, `slain`, `broken` and `surrendered` count as `beaten`;
    `bargained` and `escaped` as `escaped`, so the adversary can return.
- [x] T022 [P] Add the duel data to `src/data/content/campaign.json`:
  - `tuning.duel`, starting from research R3 (foe 6, company 5, boss +2, unbeaten lieutenant +1 each, +1 per free
    member beyond the first up to 3, −1 when someone is at death's door, wear 3/2 against the foe on critical success
    and success, 2/3 against the company on failure and critical failure, ceiling 12);
  - for each villain, `fates` (two to four, fitting the villain: a lich may be `banished`, a crime lord `taken`) and
    `bargain.mark`.
    Run Prettier on the file.
- [x] T023 Raise `PLOT_RULES` to 7 in `src/content/campaignPlot.ts` and add `hasDuel(campaign, arc)` (rules ≥ 7). Update
      `withRules` in `src/content/storedCampaigns.test.ts` and any test that pins the current rules. Check that
      `campaign.compat.test.ts` stays green with all fixtures.

## Phase 7: User Story 2, the duel (stage 2)

### Tests (write first; they fail until the engine exists)

- [x] T024 [P] [US2] Write `src/content/campaignDuel.test.ts` (unit, pure):
  - `startDuel` adds the boss, unbeaten-lieutenant and member bonuses, and the death's-door malus;
  - `wear` follows `tuning.duel.wear` by outcome:
    - a found weakness adds `weaknessWear` to each success;
    - an active ward takes `wardWear` off until the weakness is found;
    - `reinforced` adds to the next failure only, then resets;
    - a failure's 0–1 wear on the foe comes from the exchange's seed;
  - `adversaryAction`:
    - weights follow `foe / company` (losing, even, winning);
    - `sacrifice` only with an unbeaten lieutenant;
    - `turn` never against a company of one;
    - no action on a draw over `actionChance`;
    - the same seed gives the same action;
  - `duelEnd`:
    - `undefined` while both resolves stand;
    - the foe at 0 → `victory` with a fate from the villain's `fates`, shaped by the last option's approach;
    - the company at 0 → `defeat` with `holds` or `escaped`;
    - a lost chase or `duelCeiling` → `escape` with fate `escaped`;
    - an accepted bargain → `bittersweet` with fate `bargained`;
  - `fightWords` gives words only (no number), from the two resolves' share of their starts.
- [x] T025 [P] [US2] Write `src/content/campaign.duel.sim.test.ts`: 1,000 duels (rules-7 arcs played to their
      confrontation with seeded choices, as in `campaign.pace.sim.test.ts`). Assert:
  - SC-002: exchanges from 2 to at least 7, and no single exchange count over 35% of duels;
  - an adversary action in most duels, and every action reached at least once;
  - SC-003: every end has a fate; no `victory` has fate `escaped`; every flight ends as `escape`;
  - no duel goes past `duelCeiling`.
    Keep it under the CI budget (fewer duels if needed, explained in the file).
- [x] T026 [P] [US2] Write `src/content/campaign.duel.test.ts`, engine tests through `choose` with `campaignDice.stream`
      mocked:
  - the climax's first roll is the first exchange: after it, `state.duel` exists and the pending decision is `duel`,
    unless that roll already broke a side;
  - with rolls always 5, the adversary breaks within a few exchanges and the arc ends `victory` with a named fate;
  - with rolls always 95, the company breaks and the arc ends `defeat`;
  - a `flee` action makes the next exchange a chase: failing it ends the arc `escape`, fate `escaped`;
  - a `bargain` gives a `bargain` decision:
    - `accept` ends the arc `bittersweet`, fate `bargained`, and leaves the villain's mark: `debt` → a spec 020 debt
      to `villain:<id>`, `curse` → the `cursed` dire state on the leader, `vow` → a favour owed to the villain;
    - `refuse` goes on with the duel;
  - a `surrender` gives a `surrender` decision:
    - `spare` → fate `surrendered`;
    - `strike` → fate `slain`, which offends good members through spec 018 `clashes`;
  - a rules-6 arc of the same seed still ends on the climax node's own ending.

### Engine

- [x] T027 [US2] Create `src/content/campaignDuel.ts`, following contracts/engine.md "Duel":
  - export `startDuel`, `wear`, `adversaryAction` (draw `${seed}:duel:${arc}:${n}`), `duelEnd` and `fightWords`;
  - `duelOptions(campaign, state)` builds the exchange's options from the climax start node's options, keeping their
    approach, skill and clue `replaces` slots; the cards keep the same count and shape as any scene;
  - the module is pure; every draw goes through `createRandom`.
- [x] T028 [US2] Wire the duel into `src/content/campaign.ts`, for `hasDuel` only:
  - **Opening:** resolving the climax situation's first option starts the duel (`state.duel = startDuel(...)`) and applies
    `wear` for that roll; the node's own `ending` / `next` are ignored, but its effects and texts still apply.
  - **Each exchange:** after it, `duelEnd` either closes the arc or `adversaryAction` is drawn, applied and announced
    (`announce-duel-<action>`, `Entry.duel`). Then the next `duel`, `bargain` or `surrender` decision is set.
  - **Effects of actions:**
    - `reinforce` sets `reinforced`, or nothing when the `wayIn` clue is found (FR-026);
    - `sacrifice` marks the first unbeaten lieutenant `beaten` and gives the foe +1;
    - `turn` makes a cast member hostile, or costs the foe 1 when no cast enemy remains;
    - `press` costs the company 1;
    - `flee` sets `fleeing`.
  - **Resolving exchanges:** `duel` choices roll like scene options, with the same modifiers, sky, danger, ward and
    `knew`, plus `clue:<kind>` bonuses. A chase uses the option's skill but always `athletics` for the leader's roll
    when no option fits.
  - **Bargain and surrender:** resolve them with the marks and clashes of T026.
  - **Closing:** `closeArc` with the ending and fate from `duelEnd`, then spec 020's ending rules by clues (no clue
    found turns a victory bittersweet). `state.duel` is cleared on arc end.
    Rules < 7 keep the current climax code unchanged.
- [x] T029 [US2] Make sure growth, records and fallen members still work after a duel:
  - a victory raises each member's most used skill;
  - `state.arcEnds` carries the new fates;
  - `storedCampaignRecords.ts` counts `escape` like `defeat` for titles.
    Add assertions to `campaign.duel.test.ts`.

### Content (builder, outside the repo)

- [x] T030 [P] [US2] Add the duel texts to `src/data/locales/{en,fr}/campaign.json`:
  - narrator lines `announce-duel-<action>` for the seven actions, in every voice (at least three variants each, with
    `{villain}`, `{lieutenant}` for `sacrifice`, `{npc}` for `turn`);
  - `duel.prompt` (the exchange's lead-in by fight word);
  - `duel.chase`;
  - `bargain` (offer per mark, accept/refuse labels and told lines) and `surrender` (offer, spare/strike labels and
    told lines);
  - `end-victory-<fate>` for taken, slain, banished, broken and surrendered;
  - `end-escape-escaped`;
  - `end-bittersweet-bargained`;
  - `end-defeat-holds` / `-escaped` where missing.
    Add `arcEnd.title.<ending>.<fate>` and `campaign.duel.*` (fight words, decision titles), and the `{escape}` count in
    `campaign.endings`, to `src/data/locales/{en,fr}/ui.json`. French rules apply: no agreement with `{villain}`,
    `{lieutenant}` or `{npc}`, nothing after de/que/le…, U+202F, no digits. Extend `src/data/campaign.test.ts`: every
    action, fate and ending key exists in both locales and every voice, with only the allowed placeholders.

### Interface

- [x] T031 [P] [US2] Create `src/components/campaign/duelPanel/DuelPanel.tsx` (+ `.test.tsx`, `.stories.tsx`). It
      shows the fight in words: the adversary falters / wavers / holds / presses, the company holds / is strained / is
      breaking, the adversary's last action, and "a chase" when fleeing.
  - Theme tokens only (`campaign.*`, `outcome.*`); no number; an `aria-live` region for the change.
  - Stories: holds, falters, fleeing, bargain, surrender.
- [x] T032 [US2] Show the duel on the play page (`src/pages/campaign/Campaign.tsx`, `ScenePage`, `ChoiceCards`,
      `DecisionPanel`):
  - `duel` decisions render as choice cards (the same shape as scenes, keys 1–9);
  - `bargain` and `surrender` render as two cards;
  - `DuelPanel` sits above the cards during the confrontation;
  - `OutcomeView` tells each exchange's outcome, then the adversary's action line.
    Update `src/content/campaignView.ts` (`keyedOptions`, `newsOf`) and `useCampaignKeys` for the new kinds.
- [x] T033 [P] [US2] Tell the duel and its fates everywhere the arc is told:
  - in `Journal`, `QuestJournal` and `SharedArc`, through `renderEntry`;
  - in `campaignChronicle.ts`, with exchanges and actions in words and the fate in the arc's ending;
  - in `campaignEpilogue.ts`, with `bane:<villain>` only for the fates that beat the villain;
  - in `questOf` (`adversary.fate` for the new fates).
    Extend the existing chronicle and SharedArc tests.
- [x] T034 [P] [US2] Add stubs to `test/stubs/Campaign.stubs.ts`:
  - `duelCampaign(action?: DuelAction)`, at a `duel` decision, after that action if given;
  - `bargainCampaign()`;
  - `surrenderCampaign()`.
    Add the page stories `Duel`, `Bargain` and `Fled` to `src/pages/campaign/Campaign.stories.tsx`.

**Deviation (implementation)**: exchanges are ordinary `situation` decisions on the climax's nodes (with a `duel` field),
not a separate `duel` decision kind; only `bargain` and `surrender` are new kinds. See research R3, "Implementation
notes (stage 2)".

**Checkpoint**: confrontations in rules-7 arcs last as long as the fight does; every ending names the adversary's fate;
older arcs replay exactly.

## Phase 8: Polish (stage 2)

- [x] T035 Tune `tuning.duel` with `campaign.duel.sim.test.ts` until SC-002 and SC-003 hold with margin. Write the
      measured values in `research.md` under R3, as "Measured (stage 2)":
  - min, quartiles and max of the exchanges;
  - the share of each action;
  - the share of each ending and fate.
- [x] T036 [P] Add a words-only test (`src/pages/campaign/Campaign.duel.test.tsx`): two states that differ only in the
      resolves (`foe`, `company` within the same fight word) render the same `DuelPanel`, header and cards, with no
      digit outside the dice (SC-009).
- [x] T037 [P] Update `CLAUDE.md` with "Campaign spec 021, stage 2: the duel". Cover:
  - `PLOT_RULES = 7` and the rules-6 fixture;
  - `campaignDuel.ts`;
  - the decision kinds;
  - actions, fates, the `escape` ending, bargain marks and the ceiling;
  - `DuelPanel` and the stubs.
- [x] T038 Run `npm run test:run` (alone), `npm run typecheck`, `npm run lint`, `npm run build` and
      `npm run build-storybook`. Take small desktop and phone screenshots of a duel in progress, a bargain and a fled
      adversary. Mark the tasks [X], open the PR, wait for green CI, squash-merge, and sync the branch with master.

## Dependencies (stage 2)

- T020 comes before any engine change. T021–T023 block Phase 7.
- The tests (T024–T026) are written first, in parallel.
- T027 comes before T028, and T028 before T029.
- T030 can run alongside the engine tasks.
- T031 and T034 can run alongside T028. T032 needs T028 and T031; T033 needs T028.
- T035 comes before T037.

## Implementation strategy (stage 2)

Deliver stage 2 as its own PR once stage 1 is merged (done: PR #211). The duel builds on the pace: the confrontation
arrives when the story brings it, then lasts as long as the fight. Stages 3–9 are appended with `/speckit-tasks` in
turn.

---

# Stage 3: harsher failures (rules 8)

Goal: a failure costs something more often (an item or a relic, an ally, a debt, the company's name), a run of
failures makes the cost heavier, some costs ask a choice without a roll (pay or yield, FR-066), and the vigil's watch
tells a different night each time (FR-067). Older arcs replay exactly.

**Independent test**: simulate arcs on rules 7 and rules 8 and compare the share of failures and critical failures that
leave a lasting consequence (SC-004); play a watch several times and get different nights.

## Phase 9: Setup (stage 3)

- [x] T039 Record the rules-7 fixture before any engine change:
  - add a `rules7` entry to `FIXTURES` in `src/content/campaign.compat.test.ts` (file
    `src/content/__fixtures__/campaigns-021-rules7.json`, prefix `rules7`), like `rules6`;
  - run `RECORD_FIXTURES=rules7 npx vitest run src/content/campaign.compat.test.ts`, import the file and extend the
    header comment ("on the engine of spec 021 stage 2, before stage 3").
- [x] T040 Measure the SC-004 baseline (research R8) in `src/content/campaign.costs.sim.test.ts`: play 400 campaigns × 3
      arcs on rules 7 with seeded random choices (as `campaign.duel.sim.test.ts` does); count failures and critical
      failures outside climaxes, and those whose entry carries a lasting effect (item lost, wound, ailment, dire state,
      debt, standing, attitude ≤ −1 change, injury, supplies or gold lost). Log the shares and write them under R8
      "Result" in `specs/021-living-towns-scars/research.md`.

## Phase 10: Foundational (stage 3)

- [x] T041 Add the cost and night types to `src/types/campaign.ts`, following data-model.md "Costs":
  - `CostKind` = `'theft' | 'fall' | 'flight' | 'seizure' | 'ally' | 'debt' | 'name'`;
  - `Loss` = `{ item: string; member: string; how: 'stolen' | 'broken' | 'left' | 'seized'; by?: string; arc: number;
recovered?: boolean }`;
  - `CampaignState.lost: Loss[]` (replayed, never stored), `CampaignState.toll?: Toll` while a toll waits;
  - `Toll` = `{ kind: CostKind; heavy: boolean; price: number; member?: string; item?: string; by?: string }`;
  - `Entry.cost?: { kind: CostKind; heavy: boolean; item?: string; how?: Loss['how']; paid?: true }`;
  - decision kind `toll` (options `pay` then `yield`, no roll) and its entry;
  - `NightKind` = `'noise' | 'visitor' | 'thief' | 'beast' | 'weather' | 'sleepless' | 'sign'`;
    `Entry.night?: { kind: NightKind; variant: number; choice?: string }`; decision kind `night` (two options, no roll);
  - situation and option field `costs?: CostKind[]`, condition `when.lost?: true`, effect `{ recover: true }`;
  - `Tuning.costs`: `failureChance`, `criticalChance`, `costRun`, `byKind` (situation kind → `CostKind[]`), `tollPrice`
    (`{ light, heavy }` gold), `debtSize`; `Tuning.nights`: `weights` (by `NightKind`), `choiceKinds` (kinds that ask a
    choice), `thiefLoss`.
    Fix every `Record<…>` the compiler reports.
- [x] T042 [P] Add the data to `src/data/content/campaign.json`: `tuning.costs` (failureChance 0.6, criticalChance 1,
      costRun 2, byKind: investigation → name, social → ally, journey → fall, encounter → flight, discovery → theft;
      tollPrice light 15 heavy 40) and `tuning.nights`. Run Prettier.
- [x] T043 Raise `PLOT_RULES` to 8 in `src/content/campaignPlot.ts`; add `hasCosts(campaign, arc)` (rules ≥ 8). Update
      `withRules` in `src/content/storedCampaigns.test.ts` and every test that pins the current rules; keep
      `campaign.compat.test.ts` green.

## Phase 11: User Story 3, failures that cost something (stage 3)

### Tests (write first)

- [x] T044 [P] [US3] Write `src/content/campaignCosts.test.ts` (unit, pure):
  - `costKindOf` takes the option's `costs`, then the situation's, then `byKind`, drawn from `${seed}:cost:${index}`;
  - a failure with no lasting effect gets a cost with `failureChance`, a critical failure with `criticalChance`, a
    failure that already left a lasting effect gets none (unless heavy by the run);
  - `run ≥ costRun` makes the cost heavy: an item becomes a relic when one is carried, −1 attitude becomes the ally
    leaving (−3), a small debt a heavy one, standing −1 becomes −2;
  - theft with an empty bag falls back to gold, then to standing;
  - `price` follows `tollPrice`; the same seed gives the same cost.
- [x] T045 [P] [US3] Write `src/content/campaign.costs.test.ts` (engine, mocked dice like `campaign.duel.test.ts`):
  - a failed roll in a rules-8 arc adds `Entry.cost` and the item leaves the bag into `state.lost` with its `how`;
  - three failures in a row give a heavy cost; a success resets the run;
  - a seizure, debt, ally or name cost with enough gold asks a `toll` decision; `pay` takes the gold and nothing else,
    `yield` applies the cost; without enough gold the cost applies directly, with no decision;
  - a recovery scene (`when.lost`) can be drawn once something is lost, and `{ recover: true }` returns the item to its
    member (or the member with room) and marks the loss `recovered`;
  - a rules-7 arc gets no cost, no toll and no night.
- [x] T046 [P] [US3] Write `src/content/campaign.watch.test.ts`:
  - a rules-8 watch draws a night kind and variant from `${seed}:night:${arc}:${act}` and stores it in `Entry.night`;
  - ten seeds give at least four different night kinds;
  - a choice kind (`visitor`, `sleepless`, `sign`) asks a `night` decision with two options and no roll, then the camp;
  - a thief night on a failure takes an item (cost `theft`), on a critical failure a relic when one is carried;
  - the watch's former effects stay (critical success rests and may find a clue, failure loses rations, critical
    failure wounds).

### Engine

- [x] T047 [US3] Create `src/content/campaignCosts.ts` (pure): `costKindOf`, `costFor(ctx-like inputs)` returning a
      `Toll` or nothing, `heavier`, `pickItem` (relics first when heavy: arena `rarity` rare or legendary; else the
      least useful item), `applyCost` (theft/fall/flight/seizure → item into `state.lost` with `how` stolen/broken/left/
      seized and `by` the scene's cast member, town key or villain; ally → attitude −1 or −3 on the scene's cast member,
      or the arc's friendliest if none; debt → a small or heavy debt to the scene's person through the marks; name →
      standing −1/−2 in the current or last town, reputation −1 elsewhere), `lostItems(state)`.
- [x] T048 [US3] Wire costs into `src/content/campaign.ts`: after an outcome is applied in a rules-8 situation (not in a
      duel exchange, not in errands), call `costFor`; for seizure, debt, ally and name, when gold ≥ price, set
      `state.toll` and a `toll` decision (options `pay`, `yield`; the cards look like any other); else apply the cost.
      `resolveToll` applies the choice, pushes a `toll` entry and resumes where the scene would have gone (next node,
      crossroads or next situation). Add `lost: []` to the initial state and `Entry.cost` to the situation entry.
- [x] T049 [US3] Recovery: situations with `when.lost` weigh ×`markWeight` while an unrecovered loss exists in the
      campaign; the effect `{ recover: true }` returns the most recent unrecovered item (`campaign.ts`,
      `campaignCosts.ts`). Recovery scenes name `{item}` and, when known, `{thief}` (the `by` person).
- [x] T050 [US3] Watch nights in `src/content/campaign.ts`: in `resolveWatch` for rules ≥ 8, draw the night kind by
      `tuning.nights.weights` (`sign` only when the adversary has a lieutenant or a scheme stage; `thief` only when
      someone carries an item) and a variant; on a failure a thief night steals an item instead of rations; for choice
      kinds set a `night` decision (two options from the locale, no roll) before the camp; `resolveNight` applies the
      option's effect (`visitor`: share the fire → +1 attitude with a cast member met or a rumour, send away → nothing;
      `sleepless`: sit with them → bond +1 between watcher and sleeper, let them be → rest for the watcher; `sign`:
      follow → a clue on a seeded draw or a wound, ignore → nothing) and pushes an entry.

### Content (builder, outside the repo)

- [x] T051 [US3] Extend the Python builder: `costs` tags on situations and options where a theft, fall, flight or
      seizure is plausible; locale `costs.<kind>.<light|heavy>` lines (at least three variants each, `{actor}`,
      `{item}`, `{npc}`, `{place}`), `toll.<kind>` prompt and options (`pay`, `yield`) and their outcome lines; four
      recovery scenes (`since: 8`, `when.lost`); `vigil.nights.<kind>.<outcome>` (two variants each, seven kinds) and
      `vigil.nights.<kind>.choice` (prompt, two options, one line per option). English and French with the French rules
      (no agreement with `{actor}`, U+202F, never a name after de/que/le…), no digits.
- [x] T052 [P] [US3] Extend `src/data/campaign.test.ts` ("spec 021 stage 3"): every cost kind has light and heavy lines in
      both locales with the same placeholders; every toll kind has its prompt and options; every night kind has two
      variants per outcome and choice kinds have their choice; recovery scenes are reachable; French rules; no digits.

### Interface

- [x] T053 [US3] Rendering in `src/content/campaignText.ts`: `costLine(entry, locale)` (seeded variant), the `toll`
      decision and entry, the `night` entry (variant per outcome) and decision; the Journal and both chronicles tell
      them.
- [x] T054 [US3] `OutcomeView` tells the cost after the outcome in words; `DecisionPanel` / `ChoiceCards` render `toll`
      and `night` as cards (`CardKind`), same shape as the others; `CharacterSheet` and `CompanySheet` list lost items
      ("Lost: … (stolen)") in words; `questOf(...).sideQuests` lists "Recover …" for unrecovered losses.
- [x] T055 [P] [US3] Stubs in `test/stubs/Campaign.stubs.ts`: `costCampaign(kind, heavy?)`, `tollCampaign(kind)`,
      `nightCampaign(kind)`, `lostCampaign()`; stories (Toll, Night, Lost) in `src/pages/campaign/Campaign.stories.tsx`
      and component stories for the new card kinds.
- [x] T056 [P] [US3] Page test `src/pages/campaign/Campaign.costs.test.tsx`: a toll shows two cards and paying removes
      the gold; a lost item shows on the sheet and in the journal's side leads; a night with a choice shows two cards;
      no digit in story lines.

## Phase 12: Polish (stage 3)

- [x] T057 Simulation in `src/content/campaign.costs.sim.test.ts` on rules 8: shares of failures and critical failures
      with a lasting consequence (SC-004: at least half and nearly all, against T040's baseline), the share of each cost
      kind, tolls paid vs yielded, night kinds; write the result under R4 "Measured (stage 3)" in research.md and tune
      `tuning.costs` until SC-004 holds without game overs rising by more than a third.
- [x] T058 [P] Words-only test: two states that differ only in the run render the same cards and header (SC-009).
- [x] T059 [P] Update `CLAUDE.md` with "Campaign spec 021, stage 3: harsher failures" (`PLOT_RULES = 8`, rules-7 fixture,
      `campaignCosts.ts`, cost kinds and run, tolls, losses and recovery, watch nights, stubs).
- [x] T060 Run `npm run test:run` (alone), `npm run typecheck`, `npm run lint`, `npm run build` and
      `npm run build-storybook`. Small desktop and phone screenshots of a toll, a night and a lost item. Mark the tasks
      [X], open the PR, wait for green CI, squash-merge, and sync the branch with master.

## Dependencies (stage 3)

- T039 before any engine change; T040 before T043 (the baseline runs on rules 7). T041–T043 block Phase 11.
- Tests T044–T046 first, in parallel. T047 before T048; T048 before T049 and T050.
- T051 alongside the engine; T052 after T051. T053 after T048–T050; T054 after T053; T055–T056 after T054.
- T057 after everything; T059 after T057.

## Implementation strategy (stage 3)

One PR. Costs are layered on top of existing outcomes (research R4), so the 139 older scenes need no rewrite; tolls
give choices without a roll (FR-066), and watch nights replace the single line per outcome (FR-067). Stages 4–9 follow
with `/speckit-tasks` in turn.

---

# Stage 4: lasting afflictions (rules 10)

Goal: members carry afflictions that are not numbers (phobias, handicaps, vows, a blood curse, nightmares). An
affliction closes some options to its bearer, burdens others (the worse of two rolls, told after it), or breaks a vow;
it brings scenes of its own, and some can be overcome. Older arcs replay exactly. Rules 9 now belong to graded costs, so
afflictions take rules 10 (research R5 is otherwise unchanged).

Maintainer rules apply throughout: nothing certain, no threshold the player can feel, no count shown. Every gain is a
draw under a hidden ceiling, and every overcoming is a scene played and won, never a counter.

**Independent test**: give a member a fear of fire; fire options are led by someone else and the card says why in
words; with nobody else free, the bearer leads, burdened; a scene to face the fear can end it, and the sheet and the
epilogue remember it.

## Phase 13: Setup (stage 4)

- [x] T061 Record the rules-9 fixture before any engine change: `rules9` entry in `FIXTURES` of
      `src/content/campaign.compat.test.ts` (file `src/content/__fixtures__/campaigns-021-rules9.json`), recorded with
      `RECORD_FIXTURES=rules9`; extend the header comment ("graded costs, before stage 4").

## Phase 14: Foundational (stage 4)

- [x] T062 Types in `src/types/campaign.ts` (data-model "Afflictions"): `AfflictionTag` (fire, water, undead,
      heights, crowds, closed, speak, twoHands, sight, lie, kill, gold, blood), `AfflictionFamily` (phobia, handicap,
      vow, curse, nightmares), `AfflictionKind` (`id`, `family`, `blocks`, `burdens`, `breaks?`, `overcome`),
      `Affliction` (`kind`, `arc`, `since` entry index, `deep?`, `overcome?`, `broken?`), `CampaignMarks.afflictions`
      (`Record<member, Affliction[]>`); option field `tags?`; effects `{ affliction: id | family }`, `{ overcome: true }`;
      condition `when.affliction: id | family` (listed in `WHEN_KEYS`); `Entry.afflicted?: { member, kind, how:
  'burden' | 'broke' | 'gained' | 'deepened' | 'eased' | 'overcome' }` (a list); `OptionView.blocked?: { member,
  kind }`; `Tuning.afflictions` (chances and weights, below).
- [x] T063 [P] Data through the builder (outside the repo, idempotent): `CAMPAIGN.afflictions` (6 phobias, hand, eye,
      mute, 3 vows, blood curse, nightmares; ids append-only), `tuning.afflictions` (`phobiaChance`, `handicapChance`,
      `bargainChance`, `nightmareChance`, `overcomeWeight`, `ceiling` < 1), `tags` on existing options whose texts show
      fire, deep water, the dead, heights, crowds or tight places. Implicit tags by skill (persuasion, deception,
      intimidation → speak; deception → lie; ranged → twoHands; perception → sight; magic, healing → blood) and by kind
      (a melee option with approach `force` → kill; an option whose success gives gold → gold) are computed in code.
- [x] T064 Raise `PLOT_RULES` to 10 in `src/content/campaignPlot.ts`; add `hasAfflictions` (rules ≥ 10); keep the
      compat tests green.

## Phase 15: User Story 4, afflictions (stage 4)

### Tests (write first)

- [x] T065 [P] [US4] `src/content/campaignAfflictions.test.ts` (unit): `tagsOf` (explicit and implicit tags),
      `afflictionsOf` (open ones, spec 020 injuries read as handicaps), `gainAffliction` (a new kind, or deepens one
      already carried, never twice the same), `overcome` (a deep affliction eases first; handicaps never go),
      `leaderOrder` (members not blocked first; nobody free of it → the best one burdened; a vow-bearer leads only when
      nobody else can and breaks it), draws seeded by `${seed}:affliction:${index}`.
- [x] T066 [P] [US4] `src/content/campaign.afflictions.test.ts` (engine, mocked dice): a blocked member never leads a
      tagged option while someone else can, and the view carries `blocked`; alone, the bearer leads burdened (two
      rolls, the worse kept, `Entry.afflicted` `burden`); a vow broken ends the vow, offends the bearer and is told;
      critical failures on tagged options can give the matching phobia, lost duel exchanges a handicap, accepted
      bargains a vow or the blood curse, defeats and deaths nightmares (each a draw, never certain); overcoming scenes
      are drawn only with a bearer, name them, and a success eases or ends the affliction; rules-9 arcs get none of it;
      every decision keeps an available option (SC-006, FR-045).

### Engine

- [x] T067 [US4] Create `src/content/campaignAfflictions.ts` (pure): `AFFLICTIONS`, `tagsOf(option)`,
      `afflictionsOf(state, member)`, `blocksOf` / `burdensOf` / `breaksOf`, `gainAffliction`, `overcome`,
      `afflictionFor(...)` (which kind a source gives, drawn), `fitsAffliction(when, state, member)`, `bearers(state,
  when)`, `overcomeOf(state)` (for titles and the epilogue).
- [x] T068 [US4] Wire into `src/content/campaign.ts` for rules ≥ 10: `bestActor` orders candidates (not blocked first,
      then burdened, vow-breaking last); `optionView` adds `blocked` (the best-suited member who cannot lead) and
      `worseOfTwo` for a burdened leader; the roll pushes `Entry.afflicted`; leading a `breaks` tag breaks the vow
      (discontent, reputation, `broken`); the sources above; effects `{ affliction }` / `{ overcome }`; personal scenes
      `when.affliction` weigh ×`markWeight` and name a bearer as `{actor}`.
- [x] T069 [US4] Nightmares at vigils: a watch whose watcher has nightmares may turn into a `nightmare` night (rules ≥ 10
      only, a weight in `tuning.nights`), told from `vigil.nights.nightmare`.

### Content (builder, outside the repo)

- [x] T070 [US4] Two overcoming scenes per overcomable kind (`since: 10`, personal, `when.affliction`), each with an
      outcome that eases or ends it on success and can deepen it on a critical failure; locale `afflictions.<id>`
      (`label`, `hint`, `blocked`, `burden`, `broke`, `gained`, `deepened`, `eased`, `overcome`, `epilogue`, `title`),
      `vigil.nights.nightmare`; English and French with the French rules, no digits.
- [x] T071 [P] [US4] Extend `src/data/campaign.test.ts` ("spec 021 stage 4"): every kind has all its texts in both
      locales with the same placeholders; every overcomable kind has at least two reachable scenes; tags are known;
      French rules; no digits.

### Interface

- [x] T072 [US4] `campaignText.ts`: `afflictionLine` (blocked line for cards, burden / broke / gained / deepened / eased
      / overcome after the roll); `OutcomeView` tells them; `ChoiceCards` shows the blocked line under the label, same
      card shape; `CharacterSheet` and `CompanySheet` list afflictions as `HintChip`s (label + hint, "deep" in words);
      the Journal's company tab lists them; chronicles and `epilogueOf` remember those overcome (title) and carried.
- [x] T073 [P] [US4] Stubs `afflictedCampaign(kind)`, `blockedCampaign(kind)`, `overcomeCampaign(kind)`; stories
      (ChoiceCards blocked, CharacterSheet afflictions, page Afflicted); page test `Campaign.afflictions.test.tsx`
      (card says who cannot lead and why, sheet lists it, no digit, no odds).

## Phase 16: Polish (stage 4)

- [x] T074 Simulation `src/content/campaign.afflictions.sim.test.ts` (300 campaigns × 3 arcs): share of members with an
      affliction, gains by source, overcomings, game overs against rules 9 (must not rise by more than a third);
      record under R5 "Measured (stage 4)" in research.md and tune.
- [x] T075 [P] Update `CLAUDE.md` with "Campaign spec 021, stage 4: afflictions".
- [x] T076 Run `npm run test:run` (alone), typecheck, lint, build, `build-storybook`; small screenshots (blocked card,
      sheet); mark tasks [X], open the PR, wait for green CI, squash-merge, sync.

## Dependencies (stage 4)

- T061 before any engine change; T062–T064 block Phase 15. T065–T066 first. T067 before T068–T069. T070 alongside;
  T071 after T070. T072 after T068; T073 after T072. T074 after everything.

---

# Stage 5: living towns (rules 11)

Goal: each town has a people, districts, factions and, often, someone who rules it; the company has a standing with
peoples, factions and rulers built by its deeds; towns refuse, welcome, tax or watch the company according to it; town
scenes advance the arc and can give clues. Older arcs replay exactly. Afflictions took rules 10, so living towns take
rules 11 (research R6 is otherwise unchanged; hubs, side quests and quest kinds move up by one too).

Maintainer rules apply throughout: nothing certain (who rules, how, whether a scene comes are draws), no threshold the
player can feel, standing in words only (hated, shunned, neutral, liked, honoured), never a number.

**Independent test**: lower the company's standing with dwarves; in a dwarven town some buildings refuse it and say
why, the header says how the town sees the company, and a watchman scene can come.

## Phase 17: Setup (stage 5)

- [x] T077 Record the rules-10 fixture before any engine change: `rules10` in `FIXTURES` of
      `src/content/campaign.compat.test.ts` (`src/content/__fixtures__/campaigns-021-rules10.json`,
      `RECORD_FIXTURES=rules10`); extend the header comment.

## Phase 18: Foundational (stage 5)

- [x] T078 Types in `src/types/campaign.ts`: `TownPeople` (a race or `mixed`), `DistrictId`, `FactionKind` (guild,
      temple, watch, ring, house), `Faction` (`id`, `kind`, `building?`), town data `people`, `districts`
      (`{ id, buildings }[]`), `factions`, `distrusts?`; `RulerKind` (elder, headman, mayor, reeve, council, lord,
      prince, merchants), `Temper` (welcoming, wary, hostile), `Rule` (loved, feared, persecuting), `Ruler`;
      `Marks.regard` (`Record<'people:<race>' | 'faction:<id>' | 'ruler:<town key>', number>`, −2..+2) and
      `Marks.falls` (`Record<town key, number>`); effects `{ regard: { people? | faction? | ruler?, by } }` (`'town'`
      = the current town's people, a faction kind = the current town's faction of that kind) and `{ ruler: 'fall' }`;
      conditions `when.ruler` (a temper, `any` or `none`), `when.rule`, `when.regard` (a word, ≤ for the bad ones and
      ≥ for the good ones), `when.kin`, `when.distrusted`, `when.townFaction` (a kind); applied effects `regard`,
      `rulerFell`; refusal reasons `shunned`, `faction`; `Tuning.towns`.
- [x] T079 [P] Data through the builder (outside the repo, idempotent): people, districts, factions and distrusts for
      the 12 towns; `CAMPAIGN.factions` (about a dozen, shared by towns, ids append-only); `CAMPAIGN.streets` (street
      scenes drawn on entering a town); `tuning.towns` (ruler weights per size, temper and rule weights with shifts
      by kind, `ownPeople`, `streetChance`, `ruleWeight`, `peopleFactor`, `kinDiscount`, `hostileFactor`,
      `shunChance`).
- [x] T080 Raise `PLOT_RULES` to 11 in `src/content/campaignPlot.ts`; `hasLivingTowns` (rules ≥ 11); compat green.

## Phase 19: User Stories 5 and 6, living towns (stage 5)

### Tests (write first)

- [x] T081 [P] [US5] `src/content/campaignTowns.test.ts` (unit): `rulerOf` (drawn per campaign and town, the same
      when asked again, a new one after a fall, sometimes nobody; person rulers have a name, gender and people,
      councils have no gender; a campaign can draw any temper and rule), `regardOf` / `regardWord`, `applyRegard`
      (clamped, `'town'` and faction kinds resolved, ruler a no-op without one), `townRefusal` (`shunned` only when
      hated, on a seeded subset of buildings; `faction` on the hated faction's building), `townPriceFactor` (people
      standing, kin, hostile ruler), `moodOf`.
- [x] T082 [P] [US5] `src/content/campaign.towns.test.ts` (engine): rules-10 arcs never see any of it; under rules 11
      the town decision carries districts and refusals; street scenes come on entering (a draw), fit their
      conditions (persecuting rule, hostile ruler, shunned, kin, faction) and return to the town; a finished town
      scene counts for the pace and can find a clue; kin and distrust lines are announced; a fallen ruler is
      replaced; every town decision keeps "Leave" available.

### Engine

- [x] T083 [US5] Create `src/content/campaignTowns.ts` (pure): `townPeople`, `districtOf`, `factionsOf`,
      `rulerOf(campaign, state, place)` (`${seed}:ruler:${town}[:${falls}]`), `regardKey`, `regardOf`, `regardWord`,
      `applyRegard`, `fallRuler`, `kinOf`, `distrustedOf`, `townRefusal` (`${seed}:shun:${town}:${building}`),
      `townPriceFactor`, `moodOf`, `streetFits` (conditions).
- [x] T084 [US5] [US6] Wire into `src/content/campaign.ts` for rules ≥ 11: `townDecision(state, campaign?)` adds
      `district` to building options and refuses with `shunned` / `faction`; `priceOf` multiplies by
      `townPriceFactor`; `enterTown` announces kin / distrust (`announce-town-kin`, `-town-distrust`) and may start a
      street scene (`${seed}:streets:${index}`, `streetChance`, persecuting towns ×`ruleWeight`, fitting scenes
      weighted by `markWeight` when they have a condition); town and building scenes count for the pace on their way
      back to the town; effects `{ regard }`, `{ ruler: 'fall' }`; conditions in `fits` (and `WHEN_KEYS`).

### Content (builder, outside the repo)

- [x] T085 [US5] [US6] Street scenes (`since: 11`, kind `town`, places `town`): an audience with a welcoming ruler, a
      hostile ruler's toll at the gate, a watcher who follows the company, three persecuted-town scenes (help the
      townsfolk or serve the ruler; a critical success can bring the ruler down), shut doors for a shunned company, a
      member welcomed by their own people, a member questioned by a distrustful town, one scene per faction kind,
      the adversary's agents in town (clues), a moot where nobody rules. Locale: peoples' town names, districts,
      factions, ruler kinds with gendered titles (`{{ruler:m|f|n}}` never used to agree other words), council names,
      tempers, rules, moods, regard words, `announce-town-kin` / `-town-distrust` in every voice; English and French.
- [x] T086 [P] [US5] Extend `src/data/campaign.test.ts` ("spec 021 stage 5"): every town has a people, districts
      covering its buildings exactly, known factions; every faction, district, ruler kind, temper, rule, mood and
      regard word has its texts in both locales; street scenes are gated `since: 11` and their conditions are known;
      French rules; no digits.

### Interface

- [x] T087 [US5] Town header in `ScenePage`: the people, the ruler (title and name, or nothing), the district of the
      building, the mood and how the town sees the company, all in words (`HintChip`s); `DecisionPanel` groups
      building rows under district headings and says why a shut building refuses (`campaign.reason.shunned` /
      `faction`).
- [x] T088 [US5] Standing in words: `RegardChips` (peoples, factions and rulers met) in `CompanySheet` (and so in the
      Journal's company tab); effect lines `effect.regard.*`, `effect.rulerFell`.
- [x] T089 [P] [US5] Stubs `livingTownCampaign(options)` (a town with chosen people, regard, ruler), `streetCampaign(id)`;
      stories (ScenePage in a living town, DecisionPanel with districts and refusals, CompanySheet with standing);
      page test `Campaign.towns.test.tsx` (header words, shut buildings with reasons, no digits, no odds).

## Phase 20: Polish (stage 5)

- [x] T090 Simulation `src/content/campaign.towns.sim.test.ts` (300 campaigns × 3 arcs, rules 10 vs 11): street scenes
      per visit, rulers by kind, temper and rule, share of clues found in towns, refusals, game overs; record under
      R6 "Measured (stage 5)" in research.md and tune.
- [x] T091 [P] Update `CLAUDE.md` with "Campaign spec 021, stage 5: living towns".
- [x] T092 Run `npm run test:run` (alone), typecheck, lint, build, `build-storybook`; small screenshots; mark tasks
      [X], open the PR, wait for green CI, squash-merge, sync.

## Dependencies (stage 5)

- T077 before any engine change; T078–T080 block Phase 19. T081–T082 first. T083 before T084. T085 alongside; T086
  after T085. T087–T088 after T084; T089 after them. T090 after everything.

Deferred to stage 8 (a town’s trouble): rulers tied to the adversary (`tie`), whose draw needs the arc's town list.

## Stage 6: hubs (rules 14, US8)

- [x] T093 Record the rules-13 fixture `src/content/__fixtures__/campaigns-021-rules13.json`; `PLOT_RULES = 14`,
      `hasHubs` in `src/content/campaignPlot.ts`; replay it in `campaign.compat.test.ts`.
- [x] T094 Types (`src/types/campaign.ts`): sizes hamlet and capital, `Town.since`, service `district`,
      `Situation.districts`, `Villain.lair`, `tuning.hubs`, `state.town.district` / `hours`, `state.lairTown`, incidents.
- [x] T095 Content (builder): three hamlets, two villages of two districts and a capital of six (`since: 14`), eight
      incidents (each with an `auto` "stay" option), `lair: 'town'` villains, narrator lines `announce-lair-town[-won|-lost]`,
      `towns.walked`.
- [x] T096 Engine (`src/content/campaign.ts`): new towns only in new arcs, district step and walks (`districtHours`,
      a day per full day of walking), incidents by size (`${seed}:incident:<index>`), the lair in a town
      (`${seed}:lair:<arc>`, standing after the arc), `mapSize` for icons.
- [x] T097 UI: district rows in `DecisionPanel` (headings "Choose a district" / "Districts"), the district in the
      `ScenePage` header, the walk in the tale; missing approach labels (trick, charm, body).
- [x] T098 Tests: `src/content/campaign.hubs.test.ts`, a district test in `DecisionPanel.test.tsx`; stubs
      `townCampaign(name, walk)` and sturdier `noReturnCampaign` / `studyCampaign`.
- [x] T099 Update `CLAUDE.md`; run every check; PR.
