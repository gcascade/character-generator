# Tasks: Campaign Plot — Stage 1 (acts, vigils, trail, compatibility)

**Input**: Design documents from `specs/020-campaign-plot/` (plan.md, spec.md, research.md R1–R3 and R10, R12, R13,
data-model.md, contracts/plot-engine.md, contracts/quest-view.md, contracts/share-link-g1.md, quickstart.md)

**Scope**: stage 1 only (rules 1). Stages 2–6 get their own tasks later, appended to this file.

**Tests**: required by the constitution (principle III): every helper, component and invariant gets a test; every
component a story.

**Rules for every task**: theme tokens only; UI text through `useT()` with keys in both `ui.json`; content in both
locales with the same placeholders; French rules (U+202F before `: ; ! ?`, never `{actor}`, `{other}`, `{villain}` or
`{place}` after de/que/le…); never render discontent or tolerance; no digit in the trail; nothing about odds before a
choice. JSON content is edited with Python, then `npx prettier --write`.

## Phase 1: Setup

- [X] T001 Record pre-feature fixtures before any engine change: a script-like test helper (run once with
      `RECORD_FIXTURES=1 npx vitest run src/content/campaign.compat.test.ts`) plays 20 campaigns (seeds `compat-0`…
      `compat-19`, companies drawn with `withSeededRandom`, 1–6 members, choices drawn from `${seed}:pick:${i}` among
      available options, 2–4 arcs each, some retired mid-arc) and writes their inputs (`Campaign` without `id` dates) and a
      digest per arc (`JSON.stringify` of `log` entries' `kind`, `situationId`, `node`, `option`, `outcome`, `roll`,
      `effects`, `announce`, `place`) to `src/content/__fixtures__/campaigns-pre-020.json`
- [X] T002 Write the replay check in `src/content/campaign.compat.test.ts`: without `RECORD_FIXTURES`, replay each
      fixture campaign and compare every arc's digest with the recorded one (SC-007); commit fixtures and test, all green on
      the current engine

## Phase 2: Foundational (blocking)

- [X] T003 Add types in `src/types/campaign.ts`: `Act = 'lead' | 'hunt' | 'confrontation'`; `Arc.rules?: number`
      ("Plot rules the arc began with. Absent = 0"); `Situation.since?: number`, `Situation.acts?: Act[]`;
      `CampaignState.act?: Act`, `actStart: number`, `vigil?: { act: Act; step: 'watch' | 'camp'; watcher?: string }`;
      `Decision` kinds `watch` (one option per free member, id = member id) and `camp` (options `tend`, `mend`); `Entry`
      kinds `vigil`, `watch`, `camp` (with `actor`, `other`, `bond` value or `reveal`); `Announcement` values
      `act-hunt`, `act-confrontation`; tuning keys `leadMin`, `huntMin`, `watchLoss`
- [X] T004 Create `src/content/campaignPlot.ts`: `PLOT_RULES = 1`, `rulesOf(campaign, arc)` (=
      `campaign.arcs[arc]?.rules ?? 0`), `actPlan(seed, arc)` with its own stream `${seed}:acts:${arc}` returning
      `{ huntAt, confrontAt }` where `confrontAt = length − 1` (length from `arcPlan`), `huntAt` in
      `[leadMin, confrontAt − huntMin]`, lead from 2 to ⌊(length − 1) / 2⌋; `actAt(turn, plan)`; `twistIn(plan, twistAt)`
      clamping the twist into the hunt
- [X] T005 [P] Unit tests in `src/content/campaignPlot.test.ts`: `rulesOf` defaults to 0; for 2,000 seeds and arcs,
      lead ≥ 2, hunt ≥ 2, confrontation = last turn, `arcPlan` results unchanged (same `length`/`twistAt` as before), same
      seed → same plan
- [X] T006 Add tuning to `src/data/content/campaign.json` (`leadMin: 2`, `huntMin: 2`, `watchLoss: 1`) and stamp
      rules: `startCampaign` and `choose` (new arc at an arc end) in `src/content/campaign.ts` set `rules: PLOT_RULES` on
      the arcs they draw; `drawArc` itself stays unchanged
- [X] T007 Storage in `src/content/storedCampaigns.ts`: `arcSchema` accepts `rules` ("integer, clamped to
      `0..PLOT_RULES`"; negative or non-integer rejected → field dropped, above `PLOT_RULES` clamped); repaired arcs keep it;
      tests in `src/content/storedCampaigns.test.ts` (missing, valid, too high, invalid)
- [X] T008 Share link in `src/content/share.ts` (`encodeCampaignArc` / `decodeCampaignArc`): arc entry gets an
      optional 6th element `rules` (omitted when 0), decoder accepts 5 or 6 elements with the same validation as T007;
      tests in `src/content/shareCampaign.test.ts` (old 5-element link decodes with rules 0 and replays as told; new link
      round-trips `rules`); copy the addendum note into `specs/018-campaign-mode/contracts/share-link-g1.md` (one line
      linking to `specs/020-campaign-plot/contracts/share-link-g1.md`)
- [X] T009 Gate new content: `drawSituation` and every pool in `src/content/campaign.ts` skip situations whose
      `since` > `rulesOf(campaign, state.arc)`; T002 still green

**Checkpoint**: fixtures green, new arcs carry `rules: 1`, nothing else changed yet.

## Phase 3: User Story 1 — An arc tells one story in three acts (P1)

**Goal**: arcs with rules ≥ 1 run lead → hunt → confrontation, each change announced by the narrator in every voice.

**Independent test**: play arcs to their end: acts in order, act lines before each new act, the confrontation never a
surprise; older arcs unchanged.

- [X] T010 [US1] Acts in the engine (`src/content/campaign.ts`): `beginArc` sets `state.act = 'lead'` and
      `actStart` when `rulesOf ≥ 1` (else `undefined`); `stageAt` for rules ≥ 1 maps lead turn 0 → `opening`, other lead
      turns → `middle`, hunt → `middle` or `twist` (twist clamped by `twistIn`), `confrontAt` → `climax`; rules 0 keep the
      current `stageAt` exactly
- [X] T011 [US1] Act filters: `drawSituation` honours `Situation.acts` (default mapping from `stages`: `opening` →
      lead, `twist` → hunt, `middle` → lead and hunt, `climax` → confrontation); roaming bosses only in the hunt for rules
      ≥ 1 (`roamingFits`); the villain's boss fight stays the confrontation (`villainBossOf`)
- [X] T012 [US1] Act changes in `finishSituation`: for rules ≥ 1, when the finished situation was the act's last
      (turn reaches `huntAt` or `confrontAt`), skip the crossroads and start the vigil (US8; until T020 lands, go straight
      on), then `startAct(state, campaign, next)`: set `state.act`, `actStart`, announce `act-hunt` / `act-confrontation`
      (entry `announcement`, `day`), then `drawSituation`
- [X] T013 [US1] Content: narrator lines `announce-act-hunt` and `announce-act-confrontation` for `classic`, `epic`,
      `sarcastic` in `src/data/locales/{en,fr}/campaign.json` (several variants each, `{villain}` and `{goal}` allowed,
      naming what the company now pursues); `acts.<act>.name`, `.title` (with `{goal}`), `.sentence` (with `{villain}`,
      `{place}`) for the trail; an opening line naming the scheme's first step (`openings.scheme`, generic per goal until
      stage 4)
- [X] T014 [US1] Rendering in `src/content/campaignText.ts`: `actLine(campaign, state, act, voice, locale)` and the
      announcement entries rendered by the existing announcement path (voice from playback); tests in
      `src/content/campaignText.test.ts` (each voice and locale, French rules)
- [X] T015 [US1] Content tests in `src/data/campaign.test.ts`: every voice has both act announcements in both
      locales with the same placeholders; `acts.*` complete; `since`/`acts` fields valid (acts in the enum, `since` ≤
      `PLOT_RULES`)
- [X] T016 [US1] Simulation `src/content/campaign.plot.sim.test.ts`: 1,000 arcs with rules 1 — acts in order, each act
      ≥ 1 situation and lead/hunt ≥ 2, every confrontation situation after `act-confrontation`, arc lengths unchanged, no
      arc stuck; plus the 1,000-decision replay stays under 100 ms (existing perf test in `campaign.sim.test.ts` still
      green)
- [X] T017 [US1] Chronicle in `src/content/campaignChronicle.ts`: act headings (names from `acts.<act>.name`) in
      Markdown and HTML for arcs with acts; older arcs as before; tests in `src/content/campaignChronicle.test.ts`

**Checkpoint**: acts work end to end in the engine, tale and chronicle.

## Phase 4: User Story 2 (trail part) — The trail keeps the quest in view (P1)

**Goal**: a simple trail above the tale shows the act's name, the goal's title and a sentence, the adversary's lair as
the end of the path, in words only.

**Independent test**: open an arc in each act on phone and desktop: the trail is visible without any action, matches
the act, has no digit; an older arc shows the goal only.

- [X] T018 [US2] Create `src/content/campaignQuest.ts` with `questOf(campaign, state, locale)` per
      `contracts/quest-view.md`, stage-1 fields only (`act`, `actName`, `title`, `sentence`, `adversary`, `progress`
      0..1 from the act — lead 0.15, hunt 0.5, confrontation 0.9 —, `done` with earlier endings in words, `notebook` from
      announcements with their day); tests in `src/content/campaignQuest.test.ts`: every act × locale × voice, and the
      rendered strings contain no digit (only `notebook[].day` is a number)
- [X] T019 [US2] Create `src/components/campaign/trail/Trail.tsx` (+ `Trail.css`, `Trail.test.tsx`,
      `Trail.stories.tsx`): act name, title, sentence; a simple path (SVG, theme tokens) from the company's banner at
      `--progress` to the lair, no steps or ticks; for arcs without acts, the goal only; accessible text = the sentence;
      test asserts no digit in the rendered text and that the act changes the heading; stories for each act and an older
      arc, light and dark
- [X] T020 [US2] Place the trail above the tale in `src/pages/campaign/Campaign.tsx` (always visible, phone and
      desktop) and as the arc's end state in `src/components/campaign/sharedArc/SharedArc.tsx`; UI keys
      `campaign.trail.*` in `src/data/locales/{en,fr}/ui.json`; update `src/pages/campaign/Campaign.test.tsx` and the
      `SharedArc` test

**Checkpoint**: the trail follows the acts on the play page and the shared arc.

## Phase 5: User Story 8 — The vigil between acts (P2, stage-1 skeleton)

**Goal**: before the hunt and before the confrontation, a night's camp: a talk between two present members, a watch
choice, a camp action (tend or mend).

**Independent test**: play an arc to the end: two vigils, each with a talk, a watch and a camp action; a company of
one gets a solitary night.

- [X] T021 [US8] Vigil engine (implemented in `src/content/campaign.ts`, which holds the helpers it needs; `campaignPlot.ts` keeps the act plan):
      `startVigil(state, campaign, nextAct)` — talk drawn from `${seed}:vigil:${arc}:${act}`: two free members (the pair
      with the lowest `lastFeatured` sum), bond ±1 by their alignments and current bond (`bond` applied effect), or a
      secret revealed when a member's secret is still hidden (existing `reveal`), entry `vigil`; then `pending = watch`
      (one option per free member; a company of one: no talk, the watch is automatic); `watch` resolves a perception roll
      of the watcher through `campaignDice.stream` (critical success: quiet night, rested — fatigue 0 for everyone;
      success: quiet; failure: lose `watchLoss` day of supplies per member; critical failure: a wound to a random free
      member), entry `watch`; then `pending = camp` (`tend`: cures one wound or ailment of the most
      hurt free member, else everyone rests — fatigue 0; `mend`: gear and boots mended and food gathered — fatigue 0 for
      everyone and `supplies` +1 per free member), entry `camp`; then `startAct`. Vigils never
      change `turn`, pass one day (`passDays(ctx, 1)`) and are skipped under rules 0
- [X] T022 [US8] `step` handles `watch` and `camp` decisions (option indexes stored in `choices` like any other);
      retire stays possible during a vigil; tests in `src/content/campaign.vigil.test.ts`: order (vigil before each act
      change), talk names two present members and never shows a gauge, watch outcomes by roll (mocked dice), company of
      one, replay determinism
- [X] T023 [US8] Content: `vigil.talk.closer`, `vigil.talk.apart`, `vigil.talk.secret`, `vigil.alone`,
      `vigil.watch.<outcome>`, `vigil.camp.<action>.<outcome>`, option labels in `src/data/locales/{en,fr}/campaign.json`
      (`{actor}`, `{other}`, gendered selections, French rules); content test entries in `src/data/campaign.test.ts`
- [X] T024 [US8] Rendering: `vigilLines(campaign, entry, locale)` in `src/content/campaignText.ts`; `TaleView` shows
      vigil entries (night pictogram), `DecisionPanel` renders `watch` (member portraits as options) and `camp` options
      with labels from `ui.json` (`campaign.vigil.*`), nothing about odds; `Journal` lists them; tests in
      `src/components/campaign/decisionPanel/DecisionPanel.test.tsx` and `taleView/TaleView.test.tsx`; stories with
      `vigilCampaign()`
- [X] T025 [US8] Stubs in `test/stubs/Campaign.stubs.ts`: `actCampaign(act)` (an arc with rules 1 in the given act) and
      `vigilCampaign(step)` (pending `watch` or `camp`)
- [X] T026 [US8] Simulation in `src/content/campaign.plot.sim.test.ts`: every arc reaching its confrontation played two
      vigils (SC-010, first half); fixtures (T002) still green

**Checkpoint**: stage 1 complete in the engine and the UI.

## Phase 6: Polish & Cross-Cutting

- [X] T027 [P] Epilogue and records unaffected: `src/content/campaignEpilogue.ts` and records tests green; the arc-end
      entry tells the ending after `act-confrontation`
- [X] T028 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 1" section: `Arc.rules`/`PLOT_RULES`/`since`,
      fixtures, acts and `actPlan`, vigils, act announcements, `questOf`, `Trail`
- [X] T029 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build-storybook`;
      fix anything red
- [X] T030 Small screenshots (desktop 1280 px, phone 390 px; light and dark) of the trail in each act and of a vigil
      decision, via `vite preview` and seeded `localStorage["campaigns"]`, sent to the maintainer
- [X] T031 Commit, push, open the PR "Spec 020 stage 1: acts, vigils and the trail", wait for green CI, squash-merge,
      then `git fetch origin master && git merge origin/master` and push

## Dependencies

- T001 → T002 → everything else (the fixtures must be recorded on the unchanged engine).
- Phase 2 (T003–T009) blocks all stories.
- US1 (T010–T017) before US2 (T018–T020: the trail reads the act) and US8 (T021–T026: the vigil sits in the act
  change of T012).
- US2 and US8 are independent of each other once US1 is in.
- Polish after all stories.

## Parallel opportunities

- T005 with T006–T008 (different files).
- T013 (content) with T010–T012 (engine).
- T018–T019 (quest view, trail component) with T021–T023 (vigil engine and content).
- T027 and T028.

## Implementation strategy

MVP = Phases 1–3 (fixtures, rules, acts with announcements): the storyline exists and older arcs are safe. Then the
trail (US2) and the vigil (US8), polish, one PR for the stage.

---

# Stage 2: clues and the point of no return (rules 2)

**Scope**: US3 (clues, point of no return, confrontation, endings), the clue parts of US2 (seals on the trail, the
quest section in the Journal) and US8 (study a clue at the vigil). FR-009–FR-013, FR-039, SC-002, SC-011. Stage 1
(T001–T031) is merged: arcs carry `rules: 1`. Everything below applies only when `rulesOf(campaign, arc) >= 2`.
Arcs with rules 0 or 1 replay exactly as before.

**Standing rules for this stage**:
- Nothing before a choice tells which option is helped, opened or best: no mark, seal, colour, order, count, odds
  or hint wording on the cards (FR-012, SC-011). The dice result after the roll may name the clue.
- Clues and other knowledge are written as facts of the story in the journal, never attached to an option (FR-039).
- Trail and journal strings contain no digit; only the notebook's days are numbers.
- Content is built with a Python script in the scratchpad, then `npx prettier --write`. French rules apply: U+202F,
  no `{villain}` / `{actor}` / `{npc}` after de/que/le/la/ne/se/du…, no point médian, neutral phrasing.

## Phase 7: Setup (stage 2)

- [ ] T032 Record fixtures of rules-1 campaigns before any stage 2 engine change. Extend
      `src/content/campaign.compat.test.ts` so `RECORD_FIXTURES=1` also writes
      `src/content/__fixtures__/campaigns-020-rules1.json`: 20 campaigns (`rules1-0..19`, retire on `i%4===3`, at
      least 3 arcs each) played on the current engine, with per-arc digests of entry fields. Without
      `RECORD_FIXTURES`, replay both fixture files and compare digests. Commit the fixture.

## Phase 8: Foundational (stage 2)

- [ ] T033 Types in `src/types/campaign.ts`:
      - `ClueKind = 'weakness' | 'wayIn' | 'insideAlly' | 'truePlan' | 'lieutenant'` (`CLUE_KINDS`, append-only) and
        `Clue = { id: string; kind: ClueKind }`;
      - villain content `clues: { kind: ClueKind; id: string }[]` (`weakness` always present);
      - `Situation.when.clue?: ClueKind | 'any'`;
      - option fields `clues?: ClueKind[]`, `needs.clue?: ClueKind`, `replaces?: string` (the option id shown while
        the clue is unknown);
      - effect `{ clue: ClueKind | 'any' }`; `AppliedEffect` `{ kind: 'clue'; clue: string }`;
      - CampaignState `clues: string[]` (found in this arc), `cluesFound: Record<number, string[]>`,
        `prepared: number`, `studied: string[]`, `seen: string[]` (watch findings);
      - decision `{ kind: 'noReturn'; options }` (`strike`, `prepare`); `CampAction` gains `'study'` at the end;
      - entry kinds `noReturn` and `clue`; announcements `noReturn`, `prepare`, `clue`;
      - `OptionView` gets no clue field (FR-012).
- [ ] T034 `PLOT_RULES = 2` in `src/content/campaignPlot.ts`. `actPlan` takes `prepared` so that `confrontAt` becomes
      `length - 1 + prepared`; `actAt` and the climax check in `campaign.ts` use it. Rules-1 arcs keep `prepared = 0`.
      Update `campaignPlot.test.ts`.
- [ ] T035 Tuning in `src/data/content/campaign.json`: `clueCount: [3, 4]`, `clueWeight: 3`, `clueBonus: 10`,
      `missingClue: -10`, `prepareDays: 2`, `prepareVillain: 2`, `prepareMax: 2`, `watchClueChance` (critical
      success of the watch reveals a clue, e.g. 0.5). Add the types in `src/content/data.ts`.
- [ ] T036 Create `src/content/campaignClues.ts` per `contracts/plot-engine.md`:
      - `cluesFor(campaign, arc)`: 3–4 clues from `${seed}:clues:${arc}` among the villain's list, at most one per
        kind, `weakness` first; `[]` when rules < 2;
      - `foundClues(state)`, `unknownClues(campaign, state)` (in the arc's order);
      - `revealClue(state, campaign, kind | 'any')`: the first unknown of that kind, else the oldest unknown, else
        nothing; returns the clue id or undefined;
      - `clueModifiers(campaign, state, option)`: `+clueBonus` per found kind in `option.clues` (source
        `clue:<kind>`), `missingClue` per unknown `weakness` / `wayIn` of the arc on every climax option (source
        `clues`);
      - `clueOpens(campaign, state, option)` and `shownOptions(campaign, state, options)`: an option with `needs.clue`
        is shown only when its clue is found, in place of its `replaces` partner, at the partner's position;
        otherwise the partner is shown. The count and order never change;
      - `endingWithClues(ending, campaign, state)`: all clues found and success or better → `victory`; no clue found
        → `victory` becomes `bittersweet`; else unchanged.
- [ ] T037 [P] Unit tests in `src/content/campaignClues.test.ts`: count 3–4 with weakness first over 2,000 seeds; no
      clues under rules < 2; reveal by kind and `'any'`; modifiers and sources; `shownOptions` keeps count and order
      with and without clues; endings table.
- [ ] T038 Gates in `src/content/campaign.ts`: clue effects, clue weights, the point of no return, clue modifiers and
      the `study` camp action all check `rulesOf(campaign, state.arc) >= 2`. `startState` / `beginArc` reset
      `clues`, `prepared`, `studied`, `seen` and keep `cluesFound` of earlier arcs. Fixtures (T002, T032) stay green.

**Checkpoint**: types, tuning and clue functions exist; no behaviour change yet for any arc.

## Phase 9: User Story 3 — Clues and the point of no return (P1)

**Goal**: clue scenes reveal clues; the hunt ends at a point of no return; the confrontation is helped or opened by
clues without any visible sign; endings depend on clues.

**Independent test**: play the same rules-2 arc twice from one seed (forced rolls), once finding every clue and once
none: the point of no return comes both times; the confrontation has the same number of cards in the same order;
chances and endings differ.

- [ ] T039 [US3] Clue effects in the engine (`src/content/campaign.ts`): an outcome `{ clue }` on success or critical
      success calls `revealClue`, records `{ kind: 'clue', clue }` in the entry's effects, pushes a `clue` entry
      after it, and adds the id to `state.cluesFound[arc]`. Failure: nothing found.
- [ ] T040 [US3] Draw weights: situations with `when.clue` are drawable only while a clue of that kind (or any, for
      `'any'`) is unknown, and weigh `clueWeight` in the lead and the hunt.
- [ ] T041 [US3] Point of no return in `src/content/campaign.ts`: when the hunt's last situation ends,
      `noReturnDecision(state)` comes before the vigil:
      - `strike` goes on to the vigil, then `act-confrontation`;
      - `prepare` runs `passDays(prepareDays)`, gives `{ villain: prepareVillain }` to the clock, pushes the
        `announce-prepare` line, sets `prepared += 1`, then draws one more hunt situation; when it ends, the point
        of no return comes back;
      - after `prepareMax`, `prepare` has `available: false`, reason `noReturn`.
      Neither option changes `turn`. Option index stored in `choices` like any other.
- [ ] T042 [US3] Confrontation: climax and boss options use `shownOptions` and add `clueModifiers` to their
      breakdown (sources `clue:<kind>` and `clues`). The arc end uses `endingWithClues`. Bosses ending an arc count
      as the confrontation.
- [ ] T043 [US3] Watch (stage 1) with rules ≥ 2: a critical success reveals an unknown clue with `watchClueChance`
      (`${seed}:watch:clue:${index}`), else records a watch finding id in `state.seen` (knowledge only).
- [ ] T044 [P] [US3] Content in `src/data/content/campaign.json` and both locales (builder script in the
      scratchpad):
      - each of the 12 villains gets a clue list (one or two clues per kind it allows; `weakness` always);
      - `clues.<id>`: `found` (a fact: "Mother Sorrowmere cannot cross running water"), `unknown` (in shadow: "Her
        weakness remains in shadow"), `option` (the label of an opened option, written to match the fact without
        sharing a keyword: "Lure her across the mill-race"), `study` (one more fact for the vigil's study);
      - `{ clue: <kind> | 'any' }` on success outcomes of existing investigation, discovery and social scenes where
        the text fits (no-op under rules < 2);
      - at least 10 new clue scenes (`since: 2`, `when.clue`, two per kind, lead and hunt), with nodes, options and
        four outcomes, in both locales;
      - every climax and boss: options gain `clues` (secretly helped), and at least one option with `needs.clue`
        (`weakness` or `wayIn`) and a `replaces` partner. An opened option takes its label from the found clue's
        `option` text (rendered by `campaignText.ts`), so one generic climax fits every villain;
      - narrator lines `announce-noReturn`, `announce-prepare`, `announce-clue` for `classic`, `epic`, `sarcastic`
        (three variants each, `{villain}`, `{goal}`), both locales;
      - texts `noReturn.prompt` (3+ variants), `noReturn.options.strike`, `noReturn.options.prepare`, and the risk
        lines in words for a starving or hunted company.
- [ ] T045 [US3] Content tests in `src/data/campaign.test.ts` (`describe('plot (spec 020, stage 2)')`):
      - every villain has a `weakness` clue and texts `found`, `unknown`, `option`, `study` in both locales with the
        same placeholders;
      - every `needs.clue` option has a `replaces` partner in the same node, and the partner has no `needs`;
      - new situations carry `since: 2`; every voice has the new announcements;
      - French rules for every new text; no digit in clue texts.
- [ ] T046 [US3] Rendering in `src/content/campaignText.ts`:
      - `renderDecision` for `noReturn` (prompt from `${seed}:noReturn:${index}`, labels, cost in words, the risk line
        when starving or hunted);
      - opened options labelled from `clues.<id>.option`;
      - `renderEntry` for `noReturn` and `clue` entries ("The company learns that …" + the clue's `found` text);
      - `RenderedOption` and `OptionView` stay free of clue fields.
- [ ] T047 [US3] Source labels after the roll: wherever the dice result lists its sources (`DiceRoll` /
      `OutcomeView` and their ui keys), add `clue:<kind>` ("What you knew: …" with the clue's fact) and `clues`
      ("What you did not know") in both locales. Nothing before the roll changes.
- [ ] T048 [US3] UI in `src/components/campaign/decisionPanel/DecisionPanel.tsx`: the `noReturn` decision (title
      `campaign.noReturn.title`, two `OptionRow`s with the cost in words as details; a disabled `prepare` shows its
      reason). Ui keys in en and fr. Tests and stories (`noReturnCampaign()` stub).
- [ ] T049 [US3] Stubs in `test/stubs/Campaign.stubs.ts`: `clueCampaign(found: 'all' | 'none' | number)` (a rules-2
      arc at its confrontation with that many clues found, forced through the engine, not by editing state) and
      `noReturnCampaign(prepared = 0)`.
- [ ] T050 [US3] Engine tests in `src/content/campaign.clues.test.ts` with mocked `campaignDice.stream`: a clue scene
      success reveals its clue and logs it; a failure does not; `prepare` passes days, moves the clock, plays one
      more hunt situation and comes back; a third `prepare` is unavailable; `strike` leads to the vigil, then
      `act-confrontation`; the opened option replaces its partner; endings follow `endingWithClues`.
- [ ] T051 [US3] FR-012 render test in `src/components/campaign/decisionPanel/DecisionPanel.test.tsx`: the same
      confrontation rendered with all clues and with none has the same number of buttons in the same order, the
      same classes and styles; only the label of an opened option may differ. No clue text appears on any card.
- [ ] T052 [US3] Simulation in `src/content/campaign.plot.sim.test.ts` (rules 2, 1,000 arcs): the point of no return
      precedes every confrontation; `prepare` ≤ 2 per arc; ≥ 1 clue found in 80% of arcs and all clues in ≥ 15%
      (SC-002); mean confrontation chance with all clues ≥ 15 points above none (SC-002); SC-011 (same option count
      and order with all and none). Keep the stage 1 invariants. Tune `clueWeight` / tuning values if needed.
- [ ] T053 [US3] Page test in `src/pages/campaign/Campaign.test.tsx`: from `noReturnCampaign()`, choose "prepare",
      see the narrator's line and a new scene, then "strike" and the vigil.

**Checkpoint**: clues and the point of no return work in the engine and on the page.

## Phase 10: User Story 2 — Seals on the trail and the quest section of the Journal (P1)

**Goal**: the player sees clues found as seals on the trail and reads what is known and what remains in shadow.

**Independent test**: open a rules-2 arc with some clues found: the trail shows that many seals and no digit; the
Journal's quest section lists the found clues as facts, the unknown ones as shadows, other knowledge, and the
notebook.

- [ ] T054 [US2] `questOf` in `src/content/campaignQuest.ts` fills:
      - `clues: { kind, found, text }[]` (`found` text or `unknown` text, in the arc's order);
      - `knowledge: string[]`: what the vigil's study revealed (`studied`), rumours still open (`state.rumours`),
        advice from friendly informants and allies (`advice.<role>` lines, seeded per cast member), watch findings
        (`seen`);
      - `progress`: lead 0–0.33 and hunt 0.33–0.8 growing with the share of clues found, confrontation 0.9;
      - notebook lines for clues found (with their day).
      Rules < 2: no clues, no knowledge. Add the `advice.<role>` and `watch.seen` texts in both locales.
- [ ] T055 [P] [US2] Tests in `src/content/campaignQuest.test.ts`: every act × clue state (none, some, all) × locale has
      no digit outside `notebook[].day`; found clues are facts, unknown ones shadows; knowledge lists rumours and
      advice; rules-1 arcs have empty lists.
- [ ] T056 [US2] `Trail` (`src/components/campaign/trail/`): a seal per found clue placed along the path behind the
      banner (positions from the clue's order, never a count in text); a newly found seal gets a brief highlight
      (CSS keyframes ≤ 600 ms, none with reduced motion). `aria-label` of the region lists the act only (no count).
      Tests and stories (`Clues`, `NoClues`).
- [ ] T057 [US2] Journal quest section in `src/components/campaign/journal/Journal.tsx`: headings "What is known"
      (found clues as facts, then `knowledge`), "In shadow" (unknown clues), "Notebook" (dated lines), above the
      tale entries; nothing for rules < 2 arcs except the notebook. Ui keys in en and fr. Tests and stories.
- [ ] T058 [US2] `SharedArc` and the chronicle (`src/content/campaignChronicle.ts`): the trail with seals and the
      known clues at the end of the shared or told arc; the chronicle lists, per arc, what was learned (Markdown and
      HTML, escaped). Tests.

**Checkpoint**: clues are visible on the trail and readable in the journal.

## Phase 11: User Story 8 — Study a clue at the vigil (P2)

**Goal**: at the camp, a company that holds a found clue can study it and learn one more fact.

**Independent test**: reach a vigil with a found clue in a rules-2 arc: "Study a clue" is offered; choosing it adds
the clue's `study` fact to the journal; without a found clue the camp offers only tend and mend.

- [ ] T059 [US8] Engine: `campDecision` adds `study` (rules ≥ 2, only when a found clue has not been studied);
      `resolveCamp('study')` adds the clue id to `state.studied`, writes a `camp` entry and gives `+clueBonus / 2`
      more to options helped by that clue's kind (source `clue:<kind>`, still invisible before the roll).
- [ ] T060 [US8] Texts: `vigil.camp.study` lines and `vigil.options.study`, `campaign.vigil.hint.study` ui key, both
      locales; rendering in `campaignText.ts` (`vigilLine`) and `DecisionPanel` (camp detail). Tests in
      `src/content/campaign.vigil.test.ts` and `DecisionPanel.test.tsx`; story `CampStudy`.

**Checkpoint**: stage 2 complete.

## Phase 12: Polish (stage 2)

- [ ] T061 [P] Epilogue and records: `campaignEpilogue.ts` and records tests stay green with endings changed by clues;
      the arc-end entry tells the ending after the confrontation.
- [ ] T062 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 2" section: `PLOT_RULES = 2`, fixtures for
      rules 1, `campaignClues.ts` (clue draw, reveal, hidden modifiers, `replaces`, endings), point of no return
      (`prepared`, `prepareMax`), watch clue, study, `questOf` clues and knowledge, seals, the Journal's quest section,
      and the "nothing on the cards" rule.
- [ ] T063 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build-storybook`;
      fix anything red.
- [ ] T064 Small screenshots (desktop 1280 px, phone 390 px; light and dark) of the point of no return, a trail with
      seals, and the Journal's quest section, sent to the maintainer.
- [ ] T065 Commit, push, open the PR "Spec 020 stage 2: clues and the point of no return", wait for green CI,
      squash-merge, then `git fetch origin master && git merge origin/master` and push.

## Dependencies (stage 2)

- T032 before any engine change (the rules-1 fixtures must be recorded on the stage 1 engine).
- Phase 8 (T033–T038) blocks the stories.
- US3 (T039–T053) before US2's seals and journal (T054–T058 read clues found) and US8 (T059–T060 studies a found clue).
- US2 and US8 are independent of each other once US3 is in.
- Polish after all stories.

## Parallel opportunities (stage 2)

- T037 with T038 (different files).
- T044 (content) with T039–T043 (engine), then T045 once both are in.
- T055 with T056–T057; T061 with T062.

## Implementation strategy (stage 2)

MVP = Phases 7–9: fixtures, clue functions, clue scenes, the point of no return and the hidden confrontation effects.
Then seals and the journal (US2), the study (US8), polish, one PR for the stage.
