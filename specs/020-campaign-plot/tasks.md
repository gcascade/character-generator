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

- [X] T032 Record fixtures of rules-1 campaigns before any stage 2 engine change. Extend
      `src/content/campaign.compat.test.ts` so `RECORD_FIXTURES=1` also writes
      `src/content/__fixtures__/campaigns-020-rules1.json`: 20 campaigns (`rules1-0..19`, retire on `i%4===3`, at
      least 3 arcs each) played on the current engine, with per-arc digests of entry fields. Without
      `RECORD_FIXTURES`, replay both fixture files and compare digests. Commit the fixture.

## Phase 8: Foundational (stage 2)

- [X] T033 Types in `src/types/campaign.ts`:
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
- [X] T034 `PLOT_RULES = 2` in `src/content/campaignPlot.ts`. `actPlan` takes `prepared` so that `confrontAt` becomes
      `length - 1 + prepared`; `actAt` and the climax check in `campaign.ts` use it. Rules-1 arcs keep `prepared = 0`.
      Update `campaignPlot.test.ts`.
- [X] T035 Tuning in `src/data/content/campaign.json`: `clueCount: [3, 4]`, `clueWeight: 3`, `clueBonus: 10`,
      `missingClue: -10`, `prepareDays: 2`, `prepareVillain: 2`, `prepareMax: 2`, `watchClueChance` (critical
      success of the watch reveals a clue, e.g. 0.5). Add the types in `src/content/data.ts`.
- [X] T036 Create `src/content/campaignClues.ts` per `contracts/plot-engine.md`:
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
- [X] T037 [P] Unit tests in `src/content/campaignClues.test.ts`: count 3–4 with weakness first over 2,000 seeds; no
      clues under rules < 2; reveal by kind and `'any'`; modifiers and sources; `shownOptions` keeps count and order
      with and without clues; endings table.
- [X] T038 Gates in `src/content/campaign.ts`: clue effects, clue weights, the point of no return, clue modifiers and
      the `study` camp action all check `rulesOf(campaign, state.arc) >= 2`. `startState` / `beginArc` reset
      `clues`, `prepared`, `studied`, `seen` and keep `cluesFound` of earlier arcs. Fixtures (T002, T032) stay green.

**Checkpoint**: types, tuning and clue functions exist; no behaviour change yet for any arc.

## Phase 9: User Story 3 — Clues and the point of no return (P1)

**Goal**: clue scenes reveal clues; the hunt ends at a point of no return; the confrontation is helped or opened by
clues without any visible sign; endings depend on clues.

**Independent test**: play the same rules-2 arc twice from one seed (forced rolls), once finding every clue and once
none: the point of no return comes both times; the confrontation has the same number of cards in the same order;
chances and endings differ.

- [X] T039 [US3] Clue effects in the engine (`src/content/campaign.ts`): an outcome `{ clue }` on success or critical
      success calls `revealClue`, records `{ kind: 'clue', clue }` in the entry's effects, pushes a `clue` entry
      after it, and adds the id to `state.cluesFound[arc]`. Failure: nothing found.
- [X] T040 [US3] Draw weights: situations with `when.clue` are drawable only while a clue of that kind (or any, for
      `'any'`) is unknown, and weigh `clueWeight` in the lead and the hunt.
- [X] T041 [US3] Point of no return in `src/content/campaign.ts`: when the hunt's last situation ends,
      `noReturnDecision(state)` comes before the vigil:
      - `strike` goes on to the vigil, then `act-confrontation`;
      - `prepare` runs `passDays(prepareDays)`, gives `{ villain: prepareVillain }` to the clock, pushes the
        `announce-prepare` line, sets `prepared += 1`, then draws one more hunt situation; when it ends, the point
        of no return comes back;
      - after `prepareMax`, `prepare` has `available: false`, reason `noReturn`.
      Neither option changes `turn`. Option index stored in `choices` like any other.
- [X] T042 [US3] Confrontation: climax and boss options use `shownOptions` and add `clueModifiers` to their
      breakdown (sources `clue:<kind>` and `clues`). The arc end uses `endingWithClues`. Bosses ending an arc count
      as the confrontation.
- [X] T043 [US3] Watch (stage 1) with rules ≥ 2: a critical success reveals an unknown clue with `watchClueChance`
      (`${seed}:watch:clue:${index}`), else records a watch finding id in `state.seen` (knowledge only).
- [X] T044 [P] [US3] Content in `src/data/content/campaign.json` and both locales (builder script in the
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
- [X] T045 [US3] Content tests in `src/data/campaign.test.ts` (`describe('plot (spec 020, stage 2)')`):
      - every villain has a `weakness` clue and texts `found`, `unknown`, `option`, `study` in both locales with the
        same placeholders;
      - every `needs.clue` option has a `replaces` partner in the same node, and the partner has no `needs`;
      - new situations carry `since: 2`; every voice has the new announcements;
      - French rules for every new text; no digit in clue texts.
- [X] T046 [US3] Rendering in `src/content/campaignText.ts`:
      - `renderDecision` for `noReturn` (prompt from `${seed}:noReturn:${index}`, labels, cost in words, the risk line
        when starving or hunted);
      - opened options labelled from `clues.<id>.option`;
      - `renderEntry` for `noReturn` and `clue` entries ("The company learns that …" + the clue's `found` text);
      - `RenderedOption` and `OptionView` stay free of clue fields.
- [X] T047 [US3] Source labels after the roll: wherever the dice result lists its sources (`DiceRoll` /
      `OutcomeView` and their ui keys), add `clue:<kind>` ("What you knew: …" with the clue's fact) and `clues`
      ("What you did not know") in both locales. Nothing before the roll changes.
- [X] T048 [US3] UI in `src/components/campaign/decisionPanel/DecisionPanel.tsx`: the `noReturn` decision (title
      `campaign.noReturn.title`, two `OptionRow`s with the cost in words as details; a disabled `prepare` shows its
      reason). Ui keys in en and fr. Tests and stories (`noReturnCampaign()` stub).
- [X] T049 [US3] Stubs in `test/stubs/Campaign.stubs.ts`: `clueCampaign(found: 'all' | 'none' | number)` (a rules-2
      arc at its confrontation with that many clues found, forced through the engine, not by editing state) and
      `noReturnCampaign(prepared = 0)`.
- [X] T050 [US3] Engine tests in `src/content/campaign.clues.test.ts` with mocked `campaignDice.stream`: a clue scene
      success reveals its clue and logs it; a failure does not; `prepare` passes days, moves the clock, plays one
      more hunt situation and comes back; a third `prepare` is unavailable; `strike` leads to the vigil, then
      `act-confrontation`; the opened option replaces its partner; endings follow `endingWithClues`.
- [X] T051 [US3] FR-012 render test in `src/components/campaign/decisionPanel/DecisionPanel.test.tsx`: the same
      confrontation rendered with all clues and with none has the same number of buttons in the same order, the
      same classes and styles; only the label of an opened option may differ. No clue text appears on any card.
- [X] T052 [US3] Simulation in `src/content/campaign.plot.sim.test.ts` (rules 2, 1,000 arcs): the point of no return
      precedes every confrontation; `prepare` ≤ 2 per arc; ≥ 1 clue found in 80% of arcs and all clues in ≥ 15%
      (SC-002); mean confrontation chance with all clues ≥ 15 points above none (SC-002); SC-011 (same option count
      and order with all and none). Keep the stage 1 invariants. Tune `clueWeight` / tuning values if needed.
- [X] T053 [US3] Page test in `src/pages/campaign/Campaign.test.tsx`: from `noReturnCampaign()`, choose "prepare",
      see the narrator's line and a new scene, then "strike" and the vigil.

**Checkpoint**: clues and the point of no return work in the engine and on the page.

## Phase 10: User Story 2 — Seals on the trail and the quest section of the Journal (P1)

**Goal**: the player sees clues found as seals on the trail and reads what is known and what remains in shadow.

**Independent test**: open a rules-2 arc with some clues found: the trail shows that many seals and no digit; the
Journal's quest section lists the found clues as facts, the unknown ones as shadows, other knowledge, and the
notebook.

- [X] T054 [US2] `questOf` in `src/content/campaignQuest.ts` fills:
      - `clues: { kind, found, text }[]` (`found` text or `unknown` text, in the arc's order);
      - `knowledge: string[]`: what the vigil's study revealed (`studied`), rumours still open (`state.rumours`),
        advice from friendly informants and allies (`advice.<role>` lines, seeded per cast member), watch findings
        (`seen`);
      - `progress`: lead 0–0.33 and hunt 0.33–0.8 growing with the share of clues found, confrontation 0.9;
      - notebook lines for clues found (with their day).
      Rules < 2: no clues, no knowledge. Add the `advice.<role>` and `watch.seen` texts in both locales.
- [X] T055 [P] [US2] Tests in `src/content/campaignQuest.test.ts`: every act × clue state (none, some, all) × locale has
      no digit outside `notebook[].day`; found clues are facts, unknown ones shadows; knowledge lists rumours and
      advice; rules-1 arcs have empty lists.
- [X] T056 [US2] `Trail` (`src/components/campaign/trail/`): a seal per found clue placed along the path behind the
      banner (positions from the clue's order, never a count in text); a newly found seal gets a brief highlight
      (CSS keyframes ≤ 600 ms, none with reduced motion). `aria-label` of the region lists the act only (no count).
      Tests and stories (`Clues`, `NoClues`).
- [X] T057 [US2] Journal quest section in `src/components/campaign/journal/Journal.tsx`: headings "What is known"
      (found clues as facts, then `knowledge`), "In shadow" (unknown clues), "Notebook" (dated lines), above the
      tale entries; nothing for rules < 2 arcs except the notebook. Ui keys in en and fr. Tests and stories.
- [X] T058 [US2] `SharedArc` and the chronicle (`src/content/campaignChronicle.ts`): the trail with seals and the
      known clues at the end of the shared or told arc; the chronicle lists, per arc, what was learned (Markdown and
      HTML, escaped). Tests.

**Checkpoint**: clues are visible on the trail and readable in the journal.

## Phase 11: User Story 8 — Study a clue at the vigil (P2)

**Goal**: at the camp, a company that holds a found clue can study it and learn one more fact.

**Independent test**: reach a vigil with a found clue in a rules-2 arc: "Study a clue" is offered; choosing it adds
the clue's `study` fact to the journal; without a found clue the camp offers only tend and mend.

- [X] T059 [US8] Engine: `campDecision` adds `study` (rules ≥ 2, only when a found clue has not been studied);
      `resolveCamp('study')` adds the clue id to `state.studied`, writes a `camp` entry and gives `+clueBonus / 2`
      more to options helped by that clue's kind (source `clue:<kind>`, still invisible before the roll).
- [X] T060 [US8] Texts: `vigil.camp.study` lines and `vigil.options.study`, `campaign.vigil.hint.study` ui key, both
      locales; rendering in `campaignText.ts` (`vigilLine`) and `DecisionPanel` (camp detail). Tests in
      `src/content/campaign.vigil.test.ts` and `DecisionPanel.test.tsx`; story `CampStudy`.

**Checkpoint**: stage 2 complete.

## Phase 12: Polish (stage 2)

- [X] T061 [P] Epilogue and records: `campaignEpilogue.ts` and records tests stay green with endings changed by clues;
      the arc-end entry tells the ending after the confrontation.
- [X] T062 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 2" section: `PLOT_RULES = 2`, fixtures for
      rules 1, `campaignClues.ts` (clue draw, reveal, hidden modifiers, `replaces`, endings), point of no return
      (`prepared`, `prepareMax`), watch clue, study, `questOf` clues and knowledge, seals, the Journal's quest section,
      and the "nothing on the cards" rule.
- [X] T063 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build-storybook`;
      fix anything red.
- [X] T064 Small screenshots (desktop 1280 px, phone 390 px; light and dark) of the point of no return, a trail with
      seals, and the Journal's quest section, sent to the maintainer.
- [X] T065 Commit, push, open the PR "Spec 020 stage 2: clues and the point of no return", wait for green CI,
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

---

# Stage 3: transitions, narration, sky (text for every arc, sky at rules 3)

**Scope**: US4 (every scene ends clearly, richer narration) and US11 (weather and time of day). FR-014–FR-017,
FR-037, SC-003, SC-004, SC-010 (sky part). Stages 1–2 (T001–T065) are merged: new arcs carry `rules: 2`.

**Standing rules for this stage**:
- Exit, leaving and setting lines are **rendering only** (research R6): they never add entries, change a draw or a
  roll, so every arc, old or new, gains them and the fixtures stay unchanged. Leaving lines take their variant from
  their own stream `${seed}:leave:${index}` (never from the draw or roll streams).
- The sky (time of day and weather) is drawn per scene from its own stream `${seed}:sky:${arc}:${turn}` and exists
  only when `rulesOf(campaign, arc) >= 3`. Its modifiers (source `sky`) apply only then and outside town buildings.
  Rules 0–2 arcs replay exactly and show no sky.
- Nothing about the odds before a choice: the scene's setting line may say "the fog is thick", never that a skill is
  harder or by how much; the modifier shows in the dice breakdown after the roll only.
- No digits in exit, leaving and setting lines. Content is built with the Python builder in the scratchpad (not in
  the repo), then `npx prettier --write`. French rules: U+202F before `: ; ! ?`, no `{actor}` / `{other}` /
  `{villain}` / `{npc}` / `{place}` after de/que/le/la/ne/se/du/à/jusque/lorsque/puisque nor `qu'{`, `d'{`, `l'{`;
  gender agreement only through `{{actor:m|f|n}}` / `{{other:m|f|n}}`; neutral phrasing, no point médian.

## Phase 13: Setup (stage 3)

- [X] T066 Record fixtures of rules-2 campaigns before any stage 3 engine change. Extend
      `src/content/campaign.compat.test.ts` so `RECORD_FIXTURES=1` also writes
      `src/content/__fixtures__/campaigns-020-rules2.json`: 20 campaigns (`rules2-0..19`, retire on `i%4===3`, at least
      3 arcs each) played on the current engine, same digest format as the rules-1 file. Without `RECORD_FIXTURES`,
      replay the three fixture files and compare digests. Commit the fixture alone.
- [X] T067 Review list of vague outcome lines: write `scratchpad/vague_review.py` that lists, for every situation,
      node, option and outcome in `src/data/locales/en/campaign.json`, the outcome text, and flags failures and
      critical failures that name no loss (no item, food, gold, time, wound, clue, ally, reputation or way word) and
      successes that name no gain. Locate the maintainer's reference line ("the details drift away with the steam of
      the soup", in situations, towns or narrator texts; if it no longer exists, use `haunted-mill`'s failure lines as
      the reference). Save the flagged list as `scratchpad/vague.json` for T072.

## Phase 14: Foundational (stage 3)

- [X] T068 Types in `src/types/campaign.ts`: `TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night'` (`TIMES_OF_DAY`,
      append-only), `Weather = 'clear' | 'rain' | 'fog' | 'storm' | 'snow'` (`WEATHERS`, append-only),
      `Sky = { time: TimeOfDay; weather: Weather }`; `Situation`-state field `situation.sky?: Sky` on the running
      situation (replayed, never stored); `ModifierSource` gains `'sky'`. In `src/content/data.ts`, types for the locale
      texts: per situation `exits?: Partial<Record<Outcome, string>> & Record<string, Partial<Record<Outcome, string>>>`
      (outcome keys, or an option id holding outcome keys), `leave?: string[]`; top level `leavings: Record<SituationKind
      | 'person' | 'place', string[]>`, `settings: Record<TimeOfDay, Record<Weather, string[]>>`, `sky: { time:
      Record<TimeOfDay, string>; weather: Record<Weather, string> }`.
- [X] T069 `PLOT_RULES = 3` in `src/content/campaignPlot.ts` (stamped on new arcs by `startCampaign` / `choose`, as
      before). Update `campaignPlot.test.ts` and any test that asserts the value.
- [X] T070 Tuning in `src/data/content/campaign.json` (and the builder): `sky.weights[season]` =
      `{ time: Record<TimeOfDay, number>, weather: Record<Weather, number> }` for every season (snow > 0 only in
      winter, 0 in summer; fog more in autumn; storms more in summer), and `sky.modifiers` =
      `{ fog: { perception: -10 }, storm: { athletics: -10 }, snow: { survival: -10 }, night: { '*': -5, stealth: 5 } }`
      (`'*'` = every skill but the ones named). Add the types in `src/content/data.ts`.
- [X] T071 Create `src/content/campaignSky.ts` (+ `campaignSky.test.ts`) per `contracts/plot-engine.md`:
      - `skyOf(campaign, arc, turn, season)`: weighted draw of time then weather from `${seed}:sky:${arc}:${turn}`;
        `undefined` when `rulesOf(campaign, arc) < 3`;
      - `skyModifiers(sky, skill)`: `Modifier[]` with source `sky` (weather, then time), empty for no sky;
      - `skyWords(sky, locale)`: `{ time, weather }` from the locale `sky` texts (for the header);
      - tests: same inputs → same sky; snow never outside winter; every time and weather appear over 2,000 draws in
        the seasons they fit; rules < 3 → `undefined`; modifiers per tuning, `'*'` covering unnamed skills only.

## Phase 15: User Story 4 — Every scene ends clearly, with richer narration (P1) 🎯 MVP

**Goal**: each scene ends with an exit line saying what was gained or lost, then a leaving line naming the place or
person left before any crossroads, town, act change or next scene; three to five lines per scene.

**Independent test**: play scenes with every outcome; each ends with an exit and a leaving line; no crossroads or
town follows a scene without one; the miller's failure says what was lost.

### Content (builder, outside the repo)

- [X] T072 [US4] Rewrite the vague outcome lines flagged by T067 in `src/data/locales/{en,fr}/campaign.json` so that
      the loss or gain is explicit (the miller's reference: "Without the miller's directions, the company will have
      to find the ford alone"). Keep placeholders identical across locales; keep outcomes at 2–3 sentences (`auto` up
      to 4). Do not touch `src/data/content/campaign.json` (effects stay as they are: text only).
- [X] T073 [US4] Exit lines: in the builder, `scratchpad/exits_data.py` with, for every situation in
      `src/data/locales/{en,fr}/campaign.json`, `exits.<outcome>` for each outcome reachable from its nodes
      (`critical-success`, `success`, `failure`, `critical-failure`, and `auto` scenes' single outcome as `done`) —
      one sentence, no digit, stating the consequence in words ("The company leaves with the ferryman's goodwill",
      "Without the map, the pass will cost days"). Add `exits.<optionId>.<outcome>` overrides only where an option
      changes the meaning (flee, bribe, give up, leave…). 149 situations × 4 outcomes × 2 locales; write them in
      batches by situation kind and check each batch with `scratchpad/check.py` (extended for exits).
- [X] T074 [US4] Leaving lines: per situation `leave` (1–3 variants naming the place or person left, e.g. "The
      company leaves the mill behind, the wheel still turning."), and fallbacks `leavings.<kind>` per situation kind
      (5+ variants each, with `{place}` where it fits; `{place}` carries its article: never after à/de/le) plus
      `leavings.person` (with `{npc}`, cast scenes) and `leavings.place`. Town buildings and errands use `leavings.town`.
- [X] T075 [US4] Setting lines: `settings.<time>.<weather>` (3 variants per pair that can occur, with `{place}`
      allowed at the start as `{Place}`), and `sky.time.*` / `sky.weather.*` header words, in both locales. Fog,
      storm, snow and night lines must say what makes the scene harder in words ("The fog is so thick the company can
      barely see the next tree"), never as a number.
- [X] T076 [US4] Run the builder on a clean checkout of the three locale/content files, then
      `npx prettier --write src/data`. The builder must stay idempotent (rerunning it changes nothing).

### Tests

- [X] T077 [P] [US4] Content tests in `src/data/campaign.test.ts` (SC-003):
      - every situation has an exit for each outcome reachable from its nodes (option overrides fall back to the
        outcome exit), in both locales, with the same placeholders;
      - every situation has a `leave` or a `leavings.<kind>` fallback exists for its kind; every `settings` pair that a
        season can draw exists;
      - no digits in exits, leavings, settings; French rules on all new lines (elision, U+202F, agreement only
        through `{{actor:…}}` / `{{other:…}}`);
      - a banned list of vague endings (the maintainer's soup line and 4–5 others found by T067) appears nowhere.
- [X] T078 [P] [US4] Text tests in `src/content/campaignText.test.ts` (create if missing):
      - `exitLine(situationId, optionId, outcome, locale)` returns the option override first, else the outcome exit,
        filled with the same names as the outcome;
      - `leavingLine(campaign, state, entry, locale)` prefers the scene's `leave`, else the fallback by kind, with
        the variant from `${seed}:leave:${index}` (same entry → same line);
      - `settingLine(sky, place, locale)` names the place and the sky; `undefined` without a sky.

### Engine and text

- [X] T079 [US4] In `src/content/campaignText.ts`: implement `exitLine`, `leavingLine` and `settingLine` per
      `contracts/plot-engine.md`. Add `sceneLines(entries, index, state, campaign, locale)` (or extend the existing
      per-entry rendering) that tells a situation entry as up to five lines: setting (rules ≥ 3), node text (only on
      the first entry of a situation), outcome, exit, and — when the next entry is a crossroads, a town, an act
      announcement, a vigil or another situation's first entry — the leaving line. Never two leaving lines in a row;
      no leaving line when the scene continues (`next` follow-up of the same situation) or ends the arc (the ending
      tells it).
- [X] T080 [US4] Simulation in `src/content/campaign.plot.sim.test.ts` (SC-004): over 1,000 arcs, every situation
      entry followed by a crossroads, town, announcement or another situation is told with a leaving line; each scene
      gives 3–5 lines before its next decision; rendering 1,000 arcs' tales stays under the existing time budget.
- [X] T081 [US4] Check `campaign.compat.test.ts` still passes unchanged (text only: no digest changes).

### Interface

- [X] T082 [US4] `TaleView` (`src/components/campaign/taleView/`) shows the exit line after the outcome (same block,
      `text.secondary`, italic like narration) and the leaving line before the next entry (a thin dashed rule above
      it, `divider` colour, as in the chosen layout); both typed with `useTypewriter` like the other lines; reduced
      motion shows them at once. Update `TaleView.test.tsx` (exit after an outcome; leaving before a crossroads) and
      add stories `ExitAndLeaving` (light/dark via the toolbar).
- [X] T083 [US4] `OutcomeView` shows the exit line under the outcome (consequence sentence), `Journal` lists it with
      the entry, the chronicles (`campaignChronicle.ts`, Markdown and HTML, escaped) add exit and leaving lines.
      Update their tests (chronicle: the miller-like stub's exit appears once per scene; HTML escapes).
- [X] T084 [US4] Page test in `src/pages/campaign/Campaign.test.tsx`: from a stub where a scene ends on a failure
      followed by a crossroads, the tale shows the outcome, its exit line, the leaving line, then the crossroads text,
      in that order.

**Checkpoint**: every arc, old and new, tells its scenes with exits and leavings; fixtures unchanged.

## Phase 16: User Story 11 — Weather and time of day (P3)

**Goal**: each scene of a rules-3 arc has a time of day and a weather fitting the season, shown in the header and
told in the setting line; fog, storm, snow and night make some rolls harder, said in words.

**Independent test**: over many scenes every weather and time appears in the seasons it fits; harder rolls only where
the scene's setting says so; the header shows the sky.

- [X] T085 [US11] Engine hook in `src/content/campaign.ts`: when a situation begins (`beginSituation`), set
      `state.situation.sky = skyOf(campaign, state.arc, state.turn, seasonOf(campaign, state.day))`; in the option
      modifier list, add `skyModifiers(sky, option.skill)` when the arc's rules ≥ 3 and the situation is not in a town
      building (`inTown`). Boss fights and the confrontation keep their scene's sky. Vigils, towns and crossroads have
      no sky. Situation entries carry `sky` (optional `Entry.sky?: Sky`, replayed) so the tale and the dice can name it.
- [X] T086 [US11] Dice breakdown: `ChanceBreakdown` / `DiceRoll` list the `sky` source after the roll with its words
      (`campaign.source.sky` = "The fog" / "La brume", per weather or time: `campaign.source.sky.<id>`), never before.
      Add the ui keys in `src/data/locales/{en,fr}/ui.json`.
- [X] T087 [US11] Header: in `src/pages/campaign/Campaign.tsx` next to the season and danger chips, a sky chip
      (pictogram from `@mui/icons-material` named imports — `WbTwilight`, `WbSunny`, `NightsStay`, `Cloud`, `Grain`,
      `Thunderstorm`, `AcUnit` — and the words from `skyWords`) while a scene with a sky is running; `HintChip` hint says
      in words what it makes harder ("Thick fog: hard to see far"), no number. Keys `campaign.sky.hint.<id>`.
- [X] T088 [P] [US11] Engine tests in `src/content/campaign.sky.test.ts`: a rules-3 arc's scenes all have a sky that
      fits the season; a rules-2 arc's have none and replay as before; fog adds the perception modifier with source
      `sky` and nothing to other skills; town buildings get no sky modifier; the setting line of a fog scene mentions
      the fog (text check on the locale line).
- [X] T089 [P] [US11] Simulation in `src/content/campaign.plot.sim.test.ts` (SC-010 sky part): over 1,000 arcs every
      weather and time of day appears in every season it fits; snow never in summer; sky modifiers only on scenes
      whose setting line was told.
- [X] T090 [US11] Stub `skyCampaign(weather)` in `test/stubs/Campaign.stubs.ts` (plays until a running scene has that
      weather, searching seeds); stories `Fog` / `Night` for the page header chip (or the header component if split)
      and `TaleView` with a setting line; component tests for the chip and its hint.

**Checkpoint**: rules-3 arcs show and use the sky; older arcs unchanged.

## Phase 17: Polish (stage 3)

- [X] T091 [P] `SharedArc` and the chronicles tell setting lines for rules-3 arcs (shared links carry `rules`, so the
      sky is redrawn exactly); add a SharedArc test.
- [X] T092 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 3" section: `PLOT_RULES = 3`, rules-2
      fixtures, exits/leavings/settings as rendering only (`exitLine`, `leavingLine`, `settingLine`, `sceneLines`,
      `${seed}:leave:${index}`), `campaignSky.ts` (`${seed}:sky:${arc}:${turn}`, weights per season, modifiers, no sky in
      towns), the header chip, the content test for exits (SC-003).
- [X] T093 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build-storybook`;
      fix anything red.
- [X] T094 Small screenshots (desktop 1280 px, phone 390 px; light and dark) of a scene ending with its exit and
      leaving lines before a crossroads, and of the header with a fog chip, sent to the maintainer.
- [X] T095 Commit, push, open the PR "Spec 020 stage 3: exits, leavings, narration and sky", wait for green CI,
      squash-merge, then `git fetch origin master && git merge origin/master` and push.

## Dependencies (stage 3)

- T066 before any engine change (rules-2 fixtures recorded on the stage 2 engine); T067 before T072.
- Phase 14 (T068–T071) blocks both stories (types, rules, tuning, sky module).
- US4 content (T072–T076) before its tests (T077–T078) and text functions (T079); T079 before the UI (T082–T084).
- US11 needs T079's `settingLine` for the told sky; otherwise independent of US4's content.
- Polish after both stories.

## Parallel opportunities (stage 3)

- T068 with T070; T071 once both are in.
- T073, T074 and T075 are separate builder data files; T077 with T078; T088 with T089; T091 with T092.

## Implementation strategy (stage 3)

MVP = Phases 13–15: fixtures, exits and leavings for every scene (the miller's case), richer tales in every arc. Then
the sky (US11), polish, one PR for the stage.

---

# Stage 4: the adversary (schemes, lieutenants, moves, returns) and dialogues (rules 4)

**Scope**: US5 (the adversary is part of the story) and US10 (dialogues with the people met). FR-018–FR-022, FR-036;
the stage 4 parts of SC-005 (six new adversaries) and of the plot-engine invariants ("each arc names a lieutenant
before its confrontation and tells ≥ 1 move; beaten lieutenants never return"). Stages 1–3 (T001–T095) are merged:
new arcs carry `rules: 3`.

**Standing rules for this stage**:
- Everything new is gated by `rulesOf(campaign, arc) >= 4` and drawn from its own streams (`${seed}:move:${arc}:${n}`,
  `${seed}:lieutenant:${arc}`, `${seed}:returning:${n}`), so arcs at rules 0–3 replay exactly (checked by fixtures).
  New situations carry `since: 4`.
- Villains drawn for a new arc may return (`foes`), but `drawArc` keeps its old result whenever `foes` is not given:
  storage's redraw of unknown villains and every older arc stay the same.
- Nothing about the odds before a choice: a move may make the confrontation harder (`ward`), said in words by the
  narrator ("the lair is warded"), never with a number; its modifier (source `move`) shows only after the roll, in
  words like the sky's.
- The player must never tell which option is best: a lieutenant's scene looks like any other; a spared lieutenant's
  return is not announced in advance.
- No digits in scheme, lieutenant, move, return and dialogue lines; no chapter numbers or arc lengths. French rules
  as in stage 3, plus `{lieutenant}` (first name + epithet) never after an elidable word, and dialogue lines in « »
  with U+202F inside, or opened with a dash. Lieutenants and new villains never use names from existing settings.
- Content is built with the Python builder in the scratchpad (not in the repo), then `npx prettier --write`.

## Phase 18: Setup (stage 4)

- [X] T096 Record fixtures of rules-3 campaigns before any stage 4 engine change. Extend
      `src/content/campaign.compat.test.ts` so `RECORD_FIXTURES=rules3` writes
      `src/content/__fixtures__/campaigns-020-rules3.json`: 20 campaigns (`rules3-0..19`, retire on `i%4===3`, at
      least 3 arcs each) played on the current engine, same digest format as the rules-2 file (include each scene's
      `sky` in the digest so stage 4 cannot shift it). Without `RECORD_FIXTURES`, replay the four fixture files and
      compare digests. Commit the fixture alone.
- [X] T097 Builder skeleton `scratchpad/build_stage4.py` (idempotent, data modules under `scratchpad/s4/`, same style
      as `build_stage3.py`): reads and rewrites `src/data/content/campaign.json` and both locale files, then runs
      prettier. Data modules: `villains4.py` (schemes, lieutenants, places, moves for the 12 existing villains),
      `newvillains.py` (six new villains), `moves.py` (generic move lines, narrator lines per voice, returns),
      `scenes4.py` (lieutenant and move scenes), `dialogues.py` (dialogue nodes for cast scenes).

## Phase 19: Foundational (stage 4)

- [X] T098 Types in `src/types/campaign.ts`:
      - `MoveId = 'lieutenant' | 'closeTown' | 'hostage' | 'bounty' | 'ward' | 'ally'` (`MOVES`, append-only);
        `LieutenantFate = 'unmet' | 'met' | 'beaten' | 'spared' | 'escaped'`; `FoeFate = 'escaped' | 'beaten'`;
      - `CampaignState` (replayed, never stored): `moves: MoveId[]` (this arc), `lieutenants: Record<string,
        LieutenantFate>` (campaign-wide), `foes: Record<string, FoeFate>` (campaign-wide, by villain id),
        `hostage?: string` (cast id held), `closedTown?: string` (town place key refused this act);
      - `Situation.when.lieutenant?: true`, `Situation.when.move?: MoveId`; node `dialogue?: true`;
      - effect `{ lieutenant: 'met' | 'beaten' | 'spared' | 'escaped' }`; `AppliedEffect`
        `{ kind: 'lieutenant'; lieutenant: string; fate: LieutenantFate }`;
      - `Announcement` gains `'move-lieutenant' | 'move-closeTown' | 'move-hostage' | 'move-bounty' | 'move-ward' |
        'move-ally' | 'scheme' | 'returning'`; `Entry.move?: MoveId`, `Entry.lieutenant?: string`;
      - `ModifierSource` gains `'move'`.
      Villain data type in `src/content/data.ts`: `lieutenants: string[]` (1–2), `places: PlaceKind[]`,
      `moves: MoveId[]`; locale per villain `scheme: [string, string, string]`, `lieutenants.<id>: { name, epithet,
      gender }`, `moves.<moveId>?: string`; top level `moves.<id>: string[]`, `openings.returning: string[]`,
      `dialogue` per node as `[speaker: 'npc' | 'actor' | 'other', text: string][]`.
- [X] T099 `PLOT_RULES = 4` in `src/content/campaignPlot.ts`; storage (`storedCampaigns.ts`) and links
      (`share.ts`, 6th arc element) clamp `rules` to `0..4`. Update the tests asserting the value.
- [X] T100 Tuning in `src/data/content/campaign.json` (and the builder): `moveWeight` (4: a lieutenant scene's weight
      after a `lieutenant` move), `wardPenalty` (−10: the confrontation's options while the ward holds and the
      `weakness` clue is unknown), `returnWeight` (3: an escaped villain's weight when drawing a new arc),
      `placeWeight` (1.5: scenes of the villain's favourite place kinds), `bountyHunted` (true: a bounty makes the
      company `hunted` for the next act), `lieutenantGuard` (0.6: chance a not-beaten lieutenant guards the
      confrontation, from `${seed}:lieutenant:${arc}`).
- [X] T101 Create `src/content/campaignAdversary.ts` (+ `campaignAdversary.test.ts`) per `contracts/plot-engine.md`:
      - `schemeStage(state)` → 0 (lead), 1 (hunt), 2 (confrontation); `undefined` for rules < 4;
      - `lieutenantsOf(campaign, arc, state)` → `{ id, fate }[]` in villain order, the first met drawn from
        `${seed}:lieutenant:${arc}`; `freeLieutenant(campaign, state)` → the first not beaten (or `undefined`);
      - `moveFor(campaign, state, n)` → a `MoveId` from the villain's `moves`, drawn from `${seed}:move:${arc}:${n}`,
        never twice the same in an arc, `lieutenant` only while a lieutenant is free, `hostage` only when the arc's
        cast has an ally or informant not hostile, `closeTown` only when the arc has met a town or a town is reachable;
      - `applyMove(ctx, move)`: `lieutenant` (lieutenant scenes weigh ×`moveWeight` in the next act), `closeTown`
        (`state.closedTown` = the nearest town met in this arc: its `enterTown` turns the company away, reason
        `closed`), `hostage` (`state.hostage` = that cast member: their scenes become rescue scenes, `when.move`),
        `bounty` (adds `hunted` for the next act, or `swornEnemy` if already hunted), `ward` (confrontation options
        get `wardPenalty`, source `move`, unless the `weakness` clue is found), `ally` (the adversary buys a side
        character of the arc not met yet, rivals first: their attitude turns hostile; the cast itself is an input
        and never changes);
      - `drawArc(seed, n, previous, foes?)` in `campaign.ts`: unchanged when `foes` is omitted; with `foes`, an
        escaped villain weighs ×`returnWeight` and a beaten one is never drawn again;
      - tests: same campaign → same moves and lieutenants; no move or lieutenant before rules 4; beaten lieutenants
        never returned by `freeLieutenant`; `drawArc` without `foes` equals the stage 3 result for 200 seeds.

## Phase 20: User Story 5 — The adversary is part of the story (P2) 🎯 MVP

**Goal**: every rules-4 arc tells its adversary's scheme stage by stage, meets a lieutenant before the
confrontation, tells a move at each act change and each "prepare more", and an escaped adversary may come back.

**Independent test**: over 1,000 simulated arcs, each names a lieutenant before its confrontation and tells at least
one move; beaten lieutenants never return; escaped villains return in some later arcs with a recalled meeting.

### Content

- [X] T102 [P] [US5] Villain data for the 12 existing villains (builder `s4/villains4.py`): in
      `src/data/content/campaign.json` each villain gains `lieutenants` (1–2 ids `lt-<villain>-<n>`), `places` (1–2
      place kinds fitting it), `moves` (4–6 of `MOVES`); in both locale files `scheme` (three stage sentences with
      `{villain}`, the third naming what happens if it is not stopped), `lieutenants.<id>` (`name`, `epithet`,
      `gender` in `m|f|n`) and optional `moves.<moveId>` overrides naming that villain's way of doing it.
- [X] T103 [P] [US5] Six new villains (builder `s4/newvillains.py`): ids, genders, at most two with a `bossId` of an
      existing boss, `clues` (stage 2 kinds: weakness always, 2–3 others, texts found / option / study per locale),
      goals for each in `goals` (as the existing ones), schemes, 1–2 lieutenants, places, moves; names and epithets
      original (no existing setting), in English and French.
- [X] T104 [P] [US5] Move texts (builder `s4/moves.py`): `moves.<id>` (2–3 generic lines each, `{villain}`,
      `{lieutenant}`, `{npc}`, `{place}` where relevant), narrator lines `announce-move-<id>` in every voice
      (`classic`, `epic`, `sarcastic`), `announce-scheme` (tells the stage line at each act change),
      `openings.returning` (3–4 lines recalling the earlier meeting: `{villain}`, `{place}` of the earlier
      confrontation) and `announce-returning` in every voice.
- [X] T105 [P] [US5] At least 16 new situations with `since: 4` (builder `s4/scenes4.py`), in both locales with
      nodes, options, four outcomes, exits (stage 3 rules) and `leave` lines:
      - 8 lieutenant scenes (`when.lieutenant: true`, acts lead/hunt, kinds encounter, social, investigation,
        journey): meet, shadow, duel, parley; outcomes carry `{ lieutenant: 'met' | 'beaten' | 'spared' | 'escaped' }`
        (beaten only on success or better of a fight; spared through a mercy option; escaped on failure);
      - 1 confrontation guard node variant: climaxes gain an optional `guard` node played first when a lieutenant
        guards (`lieutenantGuard`), using the same fates;
      - 2 rescue scenes (`when.move: 'hostage'`), 2 ward scenes (`when.move: 'ward'`, a success with a found
        `weakness` clue breaks the ward), 2 closed-town scenes (`when.move: 'closeTown'`, outside the walls),
        1 bounty-hunters scene (`when.move: 'bounty'`);
      - `{lieutenant}` renders "name, epithet" (first mention) or the name alone; agreement through
        `{{lieutenant:m|f|n}}`.
- [X] T106 [US5] Content tests in `src/data/campaign.test.ts` (stage 4 block): every villain (18) has 1–2
      lieutenants with texts in both locales, a three-stage scheme, 1–2 places, ≥ 4 moves with a text (own or
      generic); every move has narrator lines in every voice; every `since: 4` situation has exits and leaves;
      `{lieutenant}` only in `when.lieutenant` scenes and climax guard nodes; no digits; French rules
      (`{lieutenant}` never after de/que/le…, U+202F); new villain and lieutenant names unique across villains,
      lieutenants, cast names and companies.

### Engine

- [X] T107 [US5] Scheme and moves in the act change (`src/content/campaign.ts`, rules ≥ 4): after each vigil and
      before `announce-act-hunt` / `-confrontation`, append `announce-move-<id>` (entry `move`) and apply it, then
      `announce-scheme` with the new stage; on each `prepare` at the point of no return, one more move (drawn with
      `n` = moves made so far). The lead's opening adds the scheme's first stage (`openingLines`). Moves count in
      `state.moves`; reset at arc start.
- [X] T108 [US5] Lieutenant fates (`campaign.ts`): situations with `when.lieutenant` need `freeLieutenant`; the scene
      binds `entry.lieutenant`; `{ lieutenant }` effects write `state.lieutenants[id]` and an `AppliedEffect`;
      `met` is set on first sight; beaten lieutenants are filtered from later draws and the guard; spared and escaped
      ones may return (their scenes weigh ×`moveWeight` after a `lieutenant` move). Climaxes play the `guard` node
      first when a free lieutenant guards (draw from `${seed}:lieutenant:${arc}:guard`).
- [X] T109 [US5] Favourite places: in the situation draw, scenes whose `places` include one of the villain's
      `places` weigh ×`placeWeight` (rules ≥ 4 only). Crossroads unchanged.
- [X] T110 [US5] Returning adversaries: when an arc ends (rules ≥ 4), its villain becomes `escaped` in `state.foes`
      on `defeat` or `bittersweet`, `beaten` on `victory`; `choose` draws the next arc with
      `drawArc(seed, n, arcs, foes)` only when the next arc's rules are ≥ 4 (state's `foes` are passed to `choose` as
      today's `pool`); a returning villain's arc opens with `openings.returning` and `announce-returning`, and gets a
      new goal (never the previous one). Storage never passes `foes`.
- [X] T111 [US5] Move effects in play: `enterTown` refuses `state.closedTown` (a `town-closed` decision: leave only,
      reason `closed`; ui key `campaign.reason.closed`); the hostage's cast scenes become `when.move: 'hostage'`
      scenes; the ward's modifier joins `optionModifiers` (source `move`, value `wardPenalty`) for climax options
      unless the weakness is found; after the roll, `OutcomeView` says in words that the ward counted
      (`campaign.moveCounted.ward`), like the sky.
- [X] T112 [P] [US5] Engine tests in `src/content/campaign.adversary.test.ts`: a rules-4 arc tells two moves (three
      after a prepare), each changing what follows (lieutenant weight, closed town refuses, hostage scene, hunted,
      ward modifier only without the weakness clue, rival in the cast); a beaten lieutenant never appears again in
      the arc nor guards; a spared one can; a villain escaped at an arc's end can return (searching seeds) with the
      returning opening; rules-3 arcs have no moves, lieutenants or returns and replay to the T096 fixtures.
- [X] T113 [P] [US5] Simulation in `src/content/campaign.plot.sim.test.ts` (rules-4 invariants, 1,000 arcs): every
      arc reaching the confrontation named a lieutenant before it (a lieutenant scene, the guard, or a `lieutenant`
      move) and told ≥ 1 move; beaten lieutenants never return; every `MoveId` and every lieutenant fate appear;
      returning villains appear in later arcs; replay of 1,000 decisions stays under 100 ms.
- [X] T114 [US5] Stubs in `test/stubs/Campaign.stubs.ts`: `moveCampaign(move)` (an arc just after that move),
      `lieutenantCampaign(fate?)` (at a lieutenant scene, or after a given fate), `returningCampaign()` (the opening of
      an arc whose villain returns), searching seeds like `skyCampaign`.

### Interface

- [X] T115 [US5] Narration: `renderEntry` / `narratorLine` render `announce-move-<id>` (villain override first),
      `announce-scheme` (stage line) and `announce-returning`; `fill` handles `{lieutenant}` and
      `{{lieutenant:m|f|n}}` (`campaignText.ts`). The page's tale tells them in order: leaving line → vigil → move →
      scheme → act line (`Campaign.tsx` `taleLines`). Page test: a hunt begins after a move told in that order.
- [X] T116 [US5] Quest view (`campaignQuest.ts`, `contracts/quest-view.md`): `adversary.scheme` (the current stage
      line), `adversary.fate` for a returning villain ("met before, at …"), `people` (lieutenants met, with fate in
      words: `campaign.fate.<fate>` ui keys, no digits) and `lastMove` (the move's line). `Journal` shows them in the
      quest section ("The adversary's people"), `SharedArc` and the chronicles (Markdown, escaped HTML) too. Tests in
      `campaignQuest.test.ts`, `Journal.test.tsx`, `campaignChronicle.test.ts`.
- [X] T117 [US5] Company sheet: `CastList` lists lieutenants met under a separate heading ("Their people" /
      « Ses gens »), with fate words and an emblem; a hostage shows a "held" chip with a hint in words. Tests and a
      story `Lieutenants`.

### Maintainer feedback (after stage 3, played campaign)

The maintainer played an arc: two failed rolls in the confrontation ended it as "a bitter victory" while the text
said the enemy simply vanished; and "sworn enemy" only warned that another blow would make things worse, where they
want the person who swore it to come back with harmful scenes.

- [X] T122 [US5] Villain fate per ending: tag every non-victory arc-ending outcome in `src/data/content/campaign.json`
      (climaxes and boss steps, 57 today, plus new ones) with `fate: 'escaped' | 'fallen' | 'banished' | 'holds'`
      read from its text (fled or vanished → escaped; fell or drowned → fallen; banished; the enemy keeps the place →
      holds); `arcFate(state, arc)` in `campaignAdversary.ts` reads the arc's last entry. Content test: every
      non-victory ending has a fate, and texts tagged `escaped` say so in both locales.
- [X] T123 [US5] Clear arc endings (rendering only, every arc): the arc-end title and the narrator's end line depend on
      the ending and the fate (`arcEnd.title.<ending>.<fate>` in `ui.json`, narrator `end-<ending>-<fate>` in every
      voice, falling back to today's keys): a bittersweet ending with an escaped enemy reads "The plan is stopped, the
      enemy is not" (never "a bitter victory") and says the enemy may come back; a defeat with an escaped enemy says
      what the enemy got away with. `Campaign.tsx`, `Journal`, chronicles and `SharedArc` use it. T110 marks a villain
      `escaped` in `foes` only when `arcFate` is `escaped`. Page test from a stub ending on an escape.
- [X] T124 [US5] Sworn enemies with a face (rules ≥ 4): when a `swornEnemy` dire state is gained, the entry records who
      swore it (`swornBy`: the scene's cast member, else a group named in the scene's locale `swornBy` text, e.g. "the
      drovers"; every situation that can give `swornEnemy` gets one, in both locales); `state.sworn = { by, since }`
      (replayed). At least 6 revenge situations (`when.sworn: true`, `since: 4`, weight ×3 while sworn): an ambush on
      the road, slander in a town (dearer prices for the visit), sabotage at camp, hired blades, a public challenge, a
      friend turned away; they name `{foe}` (never after an elidable word). Making amends (the existing remedy scenes)
      ends it and tells it. The dire state's hint says in words who swore the company's ruin and that they will come
      back (no number; generic wording for older arcs), and the company sheet shows the name.
- [X] T125 [P] [US5] Tests: `campaign.adversary.test.ts` (a sworn enemy's revenge scene comes, names the foe; amends
      end it; rules-3 arcs unchanged), content test (`swornBy` texts for every situation giving `swornEnemy`, revenge
      scenes with exits and leaves, French rules for `{foe}`), and the 1,000-arc simulation (every arc with a sworn
      enemy that goes on for two more scenes meets at least one revenge scene in 80% of cases).

**Checkpoint**: rules-4 arcs have schemes, lieutenants, moves and returns; older arcs unchanged.

## Phase 21: User Story 10 — Dialogues with the people met (P3)

**Goal**: some cast scenes are told as short dialogues in speech bubbles with portraits (or emblems), alternating
sides.

**Independent test**: over many arcs, dialogue scenes show bubbles with the right speakers and portraits in both
languages; the plain text remains for chronicles and screen readers.

- [X] T118 [P] [US10] Dialogue content (builder `s4/dialogues.py`): mark the `start` node of at least 12 existing
      cast scenes (`when.cast`) and 4 new lieutenant scenes `dialogue: true`; their locale nodes gain
      `dialogue: [speaker, text][]` (2–4 lines, speakers `npc` / `lieutenant`, `actor`, `other` only when the scene
      has one), keeping `text` as the plain fallback; French lines in « » with U+202F inside, or opened with a dash;
      no digits; agreement only through `{{actor:…}}` / `{{other:…}}` / `{{npc:…}}`. Content test: dialogues in both
      locales with the same speakers in the same order.
- [X] T119 [US10] `dialogueOf(campaign, state, entry | pending, locale)` in `campaignText.ts` →
      `{ speaker: 'npc' | 'lieutenant' | memberId, name, text }[]` or `undefined` (filled like `renderDecision`'s
      text); `renderDecision` exposes `dialogue` when the pending node has one. Tests in `campaignText.test.ts`.
- [X] T120 [US10] `DialogueView` component (`src/components/campaign/dialogueView/`): bubbles alternating sides, each
      with the speaker's portrait (`PortraitStack` for members and saved NPCs with a portrait, `RaceEmblem` /
      occupation emblem otherwise) and name; theme tokens only; typed line by line with `useTypewriter` (reduced
      motion: at once); the plain text in a visually hidden block for screen readers. `TaleView` renders a
      `TaleLine` with `dialogue` through it. Test (`DialogueView.test.tsx`: names, sides, emblem fallback, French
      quotes) and stories (`Dialogue`, `WithoutPortrait`, light/dark via the toolbar).
- [X] T121 [US10] Page wiring (`Campaign.tsx`): a pending dialogue node shows `DialogueView` in place of the scene
      paragraph; the Journal and chronicles keep the plain text, with the dialogue lines in the chronicle HTML as
      quoted lines. Page test: a cast dialogue scene shows two bubbles with the npc's and the actor's names.

**Checkpoint**: cast scenes can speak; chronicles and screen readers keep the text.

## Phase 22: Polish (stage 4)

- [X] T126 [P] `SharedArc` shows the scheme, the people and the moves of a rules-4 arc (links carry `rules`, so they
      are replayed exactly); share links of rules-4 arcs round-trip (`share.test.ts`); storage keeps `rules: 4`.
- [X] T127 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 4" section: `PLOT_RULES = 4`, rules-3
      fixtures, `campaignAdversary.ts` (streams, `schemeStage`, `lieutenantsOf`, `moveFor`/`applyMove`, `foes`,
      `drawArc` with `foes` only for new rules-4 arcs), move effects, lieutenant fates, guard node, returning
      openings, `{lieutenant}`, dialogues (`dialogueOf`, `DialogueView`), new stubs.
- Notes on stage 4 as built: the confrontation has no separate guard node (a `lieutenant` move is forced before the
  confrontation when no lieutenant was named, which keeps the invariant); a closed town keeps its `town` decision
  with every building refused (reason `closed`) and "leave"; the bounty move does not escalate to a sworn enemy;
  dialogues show after the scene's first sentence, and the chronicles keep the plain text (no quoted lines yet);
  the four lieutenant dialogues are `lt-parley`, `lt-feast`, `lt-duel` and `lt-ledger`.
- [X] T128 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build-storybook`;
      fix anything red.
- [X] T129 Small screenshots (desktop 1280 px light, phone 390 px dark) of a move told before the hunt, the journal's
      "adversary's people", and a dialogue scene, sent to the maintainer.
- [X] T130 Commit, push, open the PR "Spec 020 stage 4: the adversary and dialogues", wait for green CI,
      squash-merge, then `git fetch origin master && git merge origin/master` and push.

## Dependencies (stage 4)

- T096 before any engine change (rules-3 fixtures recorded on the stage 3 engine); T097 before content (T102–T105,
  T118).
- Phase 19 (T098–T101) blocks both stories.
- US5: content (T102–T105) → content tests (T106); engine T107–T111 (T107 before T111; T108 needs T105's lieutenant
  scenes); tests T112–T113 after the engine; stubs T114 before UI tests; UI T115–T117 after T114.
- US10 needs T105's lieutenant scenes only for lieutenant dialogues; otherwise independent of US5 (cast scenes exist
  since spec 018 stage 5). T118 → T119 → T120 → T121.
- Maintainer feedback T122–T125 after T110 (fates feed returns); T124 needs T105's builder modules.
- Polish after both stories.

## Parallel opportunities (stage 4)

- T102, T103, T104, T105 and T118 are separate builder data modules.
- T112 with T113; T116 with T117; T126 with T127.
- US10 (Phase 21) can run alongside US5's interface tasks once T119's text function exists.

## Implementation strategy (stage 4)

MVP = Phases 18–20: fixtures, the adversary's scheme, lieutenants, moves and returns in every new arc. Then dialogues
(US10), polish, one PR for the stage.

---

# Stage 5: lasting consequences ("marks")

**Scope**: User Story 6 (new scenes and lasting consequences): lasting injuries, debts, favours, town standing, rival
companies and omens, each with a way in (an effect), a way back (a later scene), a place on the sheet or in the
journal, and a line in the epilogue. Research R9, `contracts/plot-engine.md` ("Marks"), `contracts/quest-view.md`
(`sideQuests`), data model "Marks". The visible animations of User Story 9 and the new layout wait for stage 6.

**Standing rules for this stage**:
- Everything new is gated by `rulesOf(campaign, arc) >= 5` and drawn from its own stream (`${seed}:marks:${index}`),
  so arcs at rules 0–4 replay exactly (checked by fixtures). New situations carry `since: 5`. Marks made in a rules-5
  arc stay campaign-wide (state, replayed); a later rules-5 arc may bring them back.
- Nothing about the odds before a choice: a favour option looks like any other card (same shape, no mark); a lasting
  injury's malus and a town's standing are told in words, their modifiers (sources `injury`, `standing`) only after
  the roll.
- No digits in mark lines, the sheet, the journal's side leads or the epilogue; sizes and standings are words
  (small/heavy debt; welcome, neutral, cold, barred).
- French rules as before, plus `{creditor}` and `{rival}` never after de/que/le/la/ne/se/du/jusque/lorsque/puisque;
  rival companies and creditors never use names from existing settings.
- Content is built with the Python builder in the scratchpad (not in the repo), then `npx prettier --write`.
- At least 30 new scenes in this stage, so that stages 2, 4 and 5 add ≥ 60 (FR-023; 31 exist after stage 4).

## Phase 23: Setup (stage 5)

- [X] T131 Record fixtures of rules-4 campaigns before any stage 5 engine change. Extend
      `src/content/campaign.compat.test.ts` so `RECORD_FIXTURES=rules4` writes
      `src/content/__fixtures__/campaigns-020-rules4.json`: 20 campaigns (`rules4-0..19`, retire on `i%4===3`, at
      least 3 arcs each) played on the current engine, same digest format as the rules-3 file plus each entry's
      `move`, `lieutenant` and `swornBy`, and each arc end's `fate`. Also record `drawArc-stage4.json` (`drawArc`
      with `foes` for 200 seeds). Without `RECORD_FIXTURES`, replay the five fixture files and compare. Commit the
      fixtures alone.
- [X] T132 Builder skeleton `scratchpad/build_stage5.py` (idempotent, data modules under `scratchpad/s5/`, same style
      as `build_stage4.py`): reads and rewrites `src/data/content/campaign.json` and both locale files, then runs
      prettier. Data modules: `injuries.py` (four injuries: words, sheet hint, epilogue lines), `creditors.py`
      (six content creditors: name, epithet, gender), `rivals.py` (four rival companies: name, motto), `omens.py`
      (eight omens, each with the scene it foretells and its recall line), `standing.py` (words and lines per
      standing), `scenes5.py` (the new scenes), `narrator5.py` (announcements per voice).

## Phase 24: Foundational (stage 5)

- [X] T133 Types in `src/types/campaign.ts`:
      - `InjuryId = 'limp' | 'scar' | 'blindEye' | 'stiffHand'` (`INJURIES`, append-only); `DebtSize = 'small' |
        'heavy'`; `DebtState = 'open' | 'paid' | 'broken'`; `FavourWay = 'owed' | 'owing'` (owed: to the company);
        `RivalFortune = 'met' | 'ahead' | 'behind' | 'beaten'`; `StandingWord = 'welcome' | 'neutral' | 'cold' |
        'barred'`;
      - `Marks` exactly as in data-model.md: `injuries: Record<string, { id: InjuryId; arc: number; situationId:
        string }[]>` (by member), `debts: { creditor: string; size: DebtSize; arc: number; state: DebtState }[]`,
        `favours: { who: string; way: FavourWay; arc: number; used?: boolean }[]`, `standing: Record<string, number>`
        (`${kind}:${name}` of a town → −2..+2), `rivals: { id: string; fortune: RivalFortune; arc: number }[]`,
        `omens: { id: string; situationId: string; arc: number; fulfilled?: boolean }[]`;
      - `CampaignState.marks: Marks` (replayed, never stored; empty in `startState`);
      - `Situation.when`: `debt?: 'open'`, `favour?: FavourWay`, `standing?: 'cold' | 'barred' | 'welcome'`,
        `rival?: true`, `omen?: true` (only the omen's foretold scene), `injury?: true` (a free member has a lasting
        injury); option `favour?: true` (shown only while a favour is owed to the company);
      - effects `{ injury: InjuryId; who?: 'actor' | 'other' }`, `{ debt: DebtSize | 'paid' | 'broken' }`,
        `{ favour: 'owed' | 'owing' | 'called' }`, `{ standing: number }`, `{ rival: RivalFortune }`,
        `{ omen: string }`; `AppliedEffect` `{ kind: 'injury'; member; injury }`, `{ kind: 'debt' | 'favour' |
        'standing' | 'rival' | 'omen'; … }` with the words the outcome needs;
      - `Announcement` gains `'omen' | 'omen-fulfilled' | 'rival-ahead' | 'debt-due'`; `Entry.omen?: string`,
        `Entry.rival?: string`, `Entry.creditor?: string`; `ModifierSource` gains `'injury' | 'standing'`;
        `refusal` reason `barred`.
      Content type in `src/content/data.ts`: `CAMPAIGN.creditors`, `CAMPAIGN.rivals`, `CAMPAIGN.omens` (id →
      foretold situation id). Locale: `injuries.<id>: { name, hint, epilogue }`, `creditors.<id>: { name, epithet,
      gender }`, `rivals.<id>: { name, motto }`, `omens.<id>: { told, recall }`, `standing.<word>`,
      `epilogues.marks.{injury, debt, rival, favour}`, `campaign.quest.side.*` UI keys.
- [X] T134 `PLOT_RULES = 5` in `src/content/campaignPlot.ts`; storage (`storedCampaigns.ts`) and links (`share.ts`)
      clamp `rules` to `0..5`. Update the tests asserting the value.
- [X] T135 Tuning in `src/data/content/campaign.json` (and the builder): `markWeight` (3: a scene that brings a mark
      back), `standingPrice` (0.1: −10% per welcome step, +10% per cold step in that town), `limpDays` (1: one more
      day on wild roads while a member limps), `injuryChance` (0.35: a critical failure in a melee or athletics
      scene leaves a lasting injury instead of a wound, rules ≥ 5, from `${seed}:marks:${index}`), `injuryMalus`
      (`blindEye` −5 perception, `stiffHand` −5 sleight of hand and ranged), `debtDue` (2: arcs before an open debt's
      creditor comes to collect in a town), `omenAfter` (2: scenes at least between an omen and its scene).
- [X] T136 Create `src/content/campaignMarks.ts` (+ `campaignMarks.test.ts`) per `contracts/plot-engine.md`:
      - `marksOf(state)` (never undefined), `emptyMarks()`;
      - `applyMark(ctx, effect)`: injury to the actor (or `other`; at most two per member, never the same twice),
        debt to the scene's creditor (cast member of the scene, else a content creditor from `${seed}:marks:${index}`;
        `paid` / `broken` close the oldest open one; paying costs gold by size, breaking makes the creditor's town
        `cold` and a cast creditor hostile), favour (`owed` / `owing` with the scene's person; `called` uses the
        oldest owed one), standing (current town only, clamped −2..+2), rival (the arc's rival company: the first
        `met` draws one from `CAMPAIGN.rivals` not yet met, from `${seed}:marks:${index}`), omen (records the omen
        and its foretold scene, never twice the same in a campaign);
      - `markFits(state, when)` for `when.debt` / `favour` / `standing` / `rival` / `omen`; `markWeight(state,
        situation)` (×`markWeight` when a `when` mark fits; the omen's scene only after `omenAfter` scenes);
      - `limpDays(state, destination)` (+`limpDays` on wild roads while a free member limps; towns and known
        places excepted), `injuryModifiers(state, member, skill)` (source `injury`),
        `standingOf(state, place)` → `StandingWord` (−2 barred, −1 cold, 0 neutral, ≥ 1 welcome),
        `standingModifiers` / price factor for `priceOf`;
      - tests: same campaign → same marks; no mark before rules 5; an omen's scene is drawn only after it is told and
        is then `fulfilled`; a paid debt never comes back; an injury is never applied twice.

**Checkpoint**: marks exist and are replayed; nothing draws or shows them yet.

## Phase 25: User Story 6 — New scenes and lasting consequences (P2) 🎯 MVP

**Goal**: in every rules-5 campaign, lasting injuries, debts, favours, town standing, rival companies and omens
arise in scenes, show while they last, come back in later scenes and are told in the epilogue.

**Independent test**: over a thousand simulated arcs, every mark kind appears, is told when it arises, is shown on the
sheet or in the journal while it lasts, comes back at least once in a later scene, and the epilogue mentions
injuries, unpaid debts and rivals (SC-005).

### Content

- [X] T137 [P] [US6] Injuries (`s5/injuries.py`): four lasting injuries with a name, a sheet hint in words (what it
      changes, no number) and two epilogue lines each. Existing scenes are not edited (older arcs must replay):
      injuries from ordinary scenes come from the engine's `injuryChance` (T142); four new scenes (`since: 5`) give
      one by story (a fall, a burn, a blade to the eye, a crushed hand), and one new scene brings an injury back
      (`when.injury: true`: the limp slows a chase, the scar is recognised).
- [X] T138 [P] [US6] Debts and favours (`s5/creditors.py`, `scenes5.py`): six creditors (moneylender, guild factor,
      temple almoner, smuggler, widow with a claim, dwarven pawnbroker — invented names); scenes: borrow in town
      (`{ debt: 'small' | 'heavy' }`, kind `town`, building merchant/guild), a creditor comes to collect (town,
      `when.debt: 'open'`, options pay / plead / refuse → `paid` / delay / `broken`), a debt called at the worst time
      (wild, `when.debt`); favours: help a stranger (`{ favour: 'owed' }`), accept help (`{ favour: 'owing' }`), a
      favour asked back (`when.favour: 'owing'`). Six new rules-5 hard scenes (`since: 5`, hunt or confrontation)
      carry a `favour: true` option (`{ favour: 'called' }`, replacing an ordinary option at the same position, like
      clue options); older climaxes and boss fights stay untouched. At least 8 scenes besides the hard ones.
- [X] T139 [P] [US6] Town standing (`standing.py`, `scenes5.py`): words per standing, a refusal line per word; scenes
      that raise or lower the current town's standing (a fire put out, a brawl, a thief caught, a statue broken,
      `{ standing: ±1 }`), a cold town scene (`when.standing: 'cold'`: watched, overcharged) and a welcome town scene
      (`'welcome'`: a feast, a free bed). At least 6 scenes.
- [X] T140 [P] [US6] Rivals and omens (`rivals.py`, `omens.py`, `scenes5.py`, `narrator5.py`): four rival companies
      (invented names and mottos); scenes: meet the rivals (`{ rival: 'met' }`), they race the company to a clue
      (`when.rival`, `when.clue: 'any'`; failure gives `{ rival: 'ahead' }` and no clue), they reach the lair first
      (`when.rival`, act confrontation, `ahead` only), a truce or a duel (`beaten` / `behind`); eight omens (six shipped: one per foretold scene), each
      told by the narrator (`announce-omen`, every voice) in a vigil or a crossroads scene, and recalled when its
      scene comes (`omens.<id>.recall`, then `announce-omen-fulfilled`). `announce-rival-ahead`, `announce-debt-due`
      in every voice. At least 12 scenes. Exits for every outcome, leavings where the scene has its own; dialogues
      (`dialogue: true`) on at least four of these scenes (creditor, rival leader).
- [X] T141 [US6] Content tests in `src/data/campaign.test.ts` (describe "campaign content, stage 5 (spec 020): marks"):
      at least 30 situations with `since: 5` and ≥ 60 with `since` ≥ 2; every mark kind has a way in (an effect) and
      a way back (a `when`); every omen's foretold situation exists and has `when.omen`; creditors and rivals have
      texts in both locales with the same placeholders; no digits; French rules for `{creditor}` and `{rival}`
      (never after de/que/le…); U+202F; exits for every reachable outcome; `favour: true` options only in scenes
      with `since: 5`.

### Engine

- [X] T142 [US6] Wire marks into `src/content/campaign.ts` (rules ≥ 5 only): `state.marks` in `startState` and
      `advance`; effects through `applyMark`; draw weights through `markWeight` and filters through `markFits`
      (after `known`/`untold`/`here`/`inAct`, before `fits`, keeping the stage 4 filter order); `injuryChance` on a
      critical failure in melee/athletics options (`${seed}:marks:${index}`), the injury replacing the wound;
      `injuryModifiers` join the option's modifiers (source `injury`) and `standingModifiers` town prices;
      `limpDays` added to wild roads in `crossroadsFor`; `enterTown` refuses a `barred` town (reason `barred`, the
      `town` decision keeps "leave" only) and `debtDue` makes a creditor scene likely on entering a town; a
      `favour: true` option is offered only while a favour is owed to the company (hidden otherwise, never marked),
      and choosing it uses the favour; omens: when the foretold scene is drawn, an `announce-omen-fulfilled` entry
      precedes it and the omen is `fulfilled`.
- [X] T143 [US6] Narration in `src/content/campaignText.ts`: `{creditor}` and `{rival}` in `peopleFor` (creditor:
      cast member or content creditor; rival: company name, neutral agreement), the omen's `told` / `recall` lines in
      `narratorLine` (`told.omen`), outcome lines for applied marks (`campaign.mark.<kind>` in words); the setting
      line unchanged. Tests in `campaignText.test.ts`.
- [X] T144 [US6] Epilogue in `src/content/campaignEpilogue.ts`: a member's paragraph mentions each lasting injury
      (`injuries.<id>.epilogue`, variant from `${seed}:epilogue:${id}`); the company's closing paragraph mentions
      unpaid debts (by creditor), favours still owed and the rivals' last fortune, after the adversary's fate. Tests
      in `campaignEpilogue.test.ts` (no digits, both locales).
- [X] T145 [US6] `questOf` in `src/content/campaignQuest.ts` fills `sideQuests` (`debt`, `favour`, `rival`, `omen`,
      `standing`: one line in words each, open ones only; an omen is "a sign not yet come true" until fulfilled,
      without saying which scene) and adds told omens to `knowledge`. Tests: no digits for every mark state and
      locale.
- [X] T146 [US6] Many-arc simulation `src/content/campaign.marks.test.ts` (rules 5, 300+ campaigns, seeded): every
      mark kind appears and comes back at least once; omens are fulfilled only after being told and at least
      `omenAfter` scenes later; no paid debt or used favour comes back; injuries ≤ 2 per member and never twice the
      same; barred towns always refuse; favour options only while one is owed; replay of each campaign equals its
      play; the 1,000-decision replay benchmark still passes; `campaign.plot.sim.test.ts` and
      `campaign.adversary.test.ts` invariants still hold (adjust their campaign counts only if needed, explained).
- [X] T147 [US6] Stubs in `test/stubs/Campaign.stubs.ts`: `marksCampaign(kind)` (`injury`, `debt`, `favour`,
      `standing`, `rival`, `omen`: a campaign whose state holds that mark), `barredCampaign()`,
      `favourCampaign()` (a pending hard scene with a favour option), `omenCampaign(fulfilled)`.

### Interface

- [X] T148 [P] [US6] `CompanySheet`: each lasting injury as a `HintChip` on the member (name, hint in words: what it
      changes, no number); `CastList` shows creditors and rivals met with their state in words (owed, paid, broken;
      ahead, behind, beaten). Tests and stories (`WithInjury`, `WithRivals`).
- [X] T149 [P] [US6] `Journal`: a "Side leads" quest section from `questOf(...).sideQuests` (debts, favours, town
      standing, rivals, omens), above the tale; `SharedArc` shows it for rules-5 arcs. Tests (no digits) and story.
- [X] T150 [US6] Page (`Campaign.tsx`) and `OutcomeView`: after the roll, the applied marks are told in words
      (`campaign.mark.<kind>`), injury and standing modifiers in the breakdown sources (`injury`, `standing`) only
      after the roll; the page header shows a barred town's refusal; `DecisionPanel` reason `barred`. Page tests:
      a debt taken shows on the journal, a barred town refuses, a favour option appears only while owed and looks
      like the others (same role, same structure), an omen is recalled when its scene comes.
- [X] T151 [US6] Chronicles (`campaignChronicle.ts`): side leads per arc and the epilogue's mark lines in Markdown and
      HTML; tests (escaped, no digits outside dates).

**Checkpoint**: every mark lives, shows, returns and is remembered; older arcs replay exactly.

## Phase 26: Polish (stage 5)

- [X] T152 [P] Share links of rules-5 arcs round-trip (`share.test.ts`) and replay their marks; storage keeps
      `rules: 5`; `SharedArc` test with a rules-5 arc.
- [X] T153 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 5: marks" section: `PLOT_RULES = 5`, rules-4
      fixtures, `campaignMarks.ts` (stream, `applyMark`, `markFits`, `markWeight`, `limpDays`, `standingOf`), effects
      and `when` keys, favour options, omens, `{creditor}` / `{rival}`, side leads, epilogue lines, new stubs.
- [X] T154 Run `npm run test:run` (alone, no parallel runs), `npm run typecheck`, `npm run lint`, `npm run build`,
      `npm run build-storybook`; fix anything red.
- [X] T155 Small screenshots (desktop 1280 px light, phone 390 px dark) of an injury on the sheet, the journal's side
      leads and an omen fulfilled, sent to the maintainer.
- [X] T156 Commit, push, open the PR "Spec 020 stage 5: lasting consequences", wait for green CI, squash-merge, then
      `git fetch origin master && git merge origin/master` and push.

## Dependencies (stage 5)

- T131 before any engine change (rules-4 fixtures recorded on the stage 4 engine); T132 before content (T137–T140).
- Phase 24 (T133–T136) blocks the story.
- Content T137–T140 → content tests T141; engine T142 (needs T136 and the content) → T143, T144, T145 → simulation
  T146; stubs T147 before UI tests; UI T148–T151 after T145 and T147.
- Polish after the story; T154 before T155 and T156.

## Parallel opportunities (stage 5)

- T137, T138, T139 and T140 are separate builder data modules.
- T143, T144 and T145 touch different files once T142 is done.
- T148 with T149; T152 with T153.

## Implementation strategy (stage 5)

MVP = Phases 23–25 with injuries and debts first (they touch the sheet and the towns), then favours, standing, rivals
and omens, then the epilogue and chronicles. One PR for the stage.

---

# Stage 6: the chosen game-like layout

**Scope**: User Story 7 (a game-like play page), User Story 9 (consequences you can see), User Story 12 (choosing
with the keyboard) and the quest journal of User Story 2. `contracts/play-page.md`, the frozen mockups
(`mockups/d-main.webp`, `d-journal.webp`, `d-sheet.webp`, `d-map.webp`, `p-main.webp`) and FR-027, FR-028,
FR-032, FR-033, FR-035, FR-038. No engine change: replays, links, storage and fixtures stay as they are.

**Standing rules for this stage**:
- Presentation only: no change to `src/content/campaign*.ts` rules, draws or stored data (the compatibility fixtures
  and simulations must pass untouched). New pure helpers for the view (words for numbers, reputation words, previous
  scene line, news) go in `src/content/campaignView.ts`.
- Nothing about the odds before a choice; a card helped by a clue or a favour looks exactly like any other card;
  discontent, tolerance and clashes are never shown.
- No digit anywhere except gold, rations and the day in the game bar, exact skills in the character sheet and the
  notebook's days; card roads say days in words ("two days" / « deux jours »).
- Every component: `FC<Props>`, a test with the decorators in `test/decorators/`, a story; texts through `useT()`
  with keys in both `ui.json` files; colours from theme tokens only (`palette.test.ts` stays green, new tokens
  checked for AA contrast in both modes).
- Animations are CSS keyframes ≤ 600 ms, replaced by an instant change under `prefers-reduced-motion: reduce`, and
  never show a digit.
- Older behaviour that tests rely on keeps its accessible names (the decision region "What does the company do?",
  "The tale", "The company", "Journal", "Skip", "Show the whole text"), or the tests are updated in the same task.

## Phase 27: Setup (stage 6)

- [ ] T157 Add the stage 6 interface strings to `src/data/locales/en/ui.json` and `src/data/locales/fr/ui.json`
      (French rules, U+202F before `: ; ! ?`): game bar (`campaign.bar.journal|map|company|more`, key hints,
      `campaign.bar.rations` "{days} days of food", reputation words `campaign.reputation.word.<-3..3>` e.g. "Hated",
      "Distrusted", "Unknown", "Well regarded", "Renowned"), trail (`campaign.trail.lair`), scene page
      (`campaign.scene.previous`, `campaign.scene.danger`), cards (`campaign.card.leads` "{name} leads",
      `campaign.card.days.<1..12>` in words, `campaign.card.danger.<low|medium|high>`), party frames and sheet
      (`campaign.frames`, `campaign.sheet.bag`, `campaign.sheet.empty`, `campaign.sheet.marks`), journal tabs
      (`campaign.journal.quests|tale|encounters|company`, `campaign.quest.inProgress`, `campaign.quest.done`), map
      (`campaign.map.expand`, `campaign.map.legend`, `campaign.map.current`), tab bar (`campaign.tab.tale|journal|
      company|map`, `campaign.tab.news`), keys (`campaign.keys.hint`). `src/data/content.test.ts` parity stays green.
- [ ] T158 [P] View helpers in `src/content/campaignView.ts` (+ `campaignView.test.ts`), all pure:
      `reputationWord(value)` (−3..3 → key), `daysWord(days, t)` (1–12 in words, "many days" above),
      `previousScene(campaign, state, locale)` (place title and the last outcome's exit line, one line, or undefined
      at an arc's start), `conditionsOf(state, id)` (pictogram ids: wound, fatigue, ailment, curse, dire, injury,
      hunger, in a fixed order), `newsOf(before, after)` (what changed between two states: `gold`, `supplies`,
      `reputation`, `clue`, `wound`, `member` → used for glows, shakes, seals and the tab dot). Tests: no digit in
      any word, both locales, `newsOf` finds each change and nothing on identical states.

## Phase 28: Foundational (stage 6)

- [ ] T159 Theme tokens for the layout in `src/themes/palette.ts`: `campaign.bar` (dark bar and its text),
      `campaign.page` (book page), `campaign.seal.<outcome>` (reuse `outcome.<id>` where possible), `campaign.fog`,
      `campaign.trail`; light and dark values; extend `src/themes/palette.test.ts` so each text/background pair meets
      WCAG AA in both modes.
- [ ] T160 [P] `useCampaignKeys({ onChoose, onJournal, onMap, onCompany, onClose, enabled })` in
      `src/hooks/useCampaignKeys.ts` (+ test): 1–9 choose the n-th available card, J/M/C open panels, Escape closes;
      ignored while focus is in `input`, `textarea`, `select` or `contenteditable`, while `enabled` is false (tale
      typing, dice rolling) and, except Escape, while a panel or dialog is open; case-insensitive; no modifier keys.
- [ ] T161 [P] `usePanels()` in `src/hooks/usePanels.ts` (+ test): which panel is open (`journal`, `map`,
      `company` with a member, none), on phone which tab is active, and the "seen" marker per tab for the news dot
      (kept in component state, not stored).

**Checkpoint**: strings, helpers, tokens and hooks ready; the old page still works.

## Phase 29: User Story 7 — A game-like play page (P2) 🎯 MVP

**Goal**: the play page follows the frozen mockups on desktop and phone, in light and dark mode.

**Independent test**: render the play page at 1280 × 900 and 390 × 844, light and dark, and compare with
`mockups/d-main.webp` and `p-main.webp`; the choices are visible without scrolling at 900 px once the scene is told.

- [ ] T162 [P] [US7] `GameBar` in `src/components/campaign/gameBar/` (+ test, story): company name (renaming moved
      here from `CompanySheet`, ≤ 60 characters, empty draws again), gold, rations as days of food, reputation in
      words, season and day; buttons Journal (J), Map (M), Company (C) with `aria-keyshortcuts`, and a "More" menu
      holding the narrator voice (`NarratorPicker`), share this arc, export (`ExportMenu`) and retire. Compact on
      phone (name, gold, rations only). Test: no digit except gold, rations and day; menu actions call their props.
- [ ] T163 [P] [US7] Restyle `Trail` (`src/components/campaign/trail/`) as the mockup: act name, title and sentence
      on the left; an SVG winding path from the company's banner to the adversary's lair (lair label = villain
      name), darker near the lair, the banner at `quest.progress` along the path (CSS offset), a seal per found clue
      laid where it was found; no step, tick or count (FR-032). Rules-0 arcs still show nothing. Update its test
      (no digit, seals = found clues) and stories.
- [ ] T164 [US7] `ScenePage` in `src/components/campaign/scenePage/` (+ test, story): painted header (the place's map
      icon from `public/images/map/` via the same variant as `CampaignMap`, the place's name, season and time of day
      with `SkyChip`, a "Dangerous place" seal when `dangerOf(place) !== 'low'`), the previous scene folded to one
      line that unfolds (`previousScene`), the tale with a drop cap on the first paragraph, the outcome as a wax seal
      (`OutcomeView` restyled), the consequence line in colour, the dashed rule then the leaving line, narrator lines
      in a dark bubble, dialogues as today (`DialogueView`). Wraps `TaleView` and `DiceRoll` without changing their
      behaviour (typing, skip, dice pace). In towns, the header shows the town size and building instead.
- [ ] T165 [US7] `ChoiceCards` in `src/components/campaign/choiceCards/` (+ test, story), used by `DecisionPanel` for
      situation and crossroads decisions: one card per option with the leading member's portrait and "{name} leads",
      the label, the approach as a small chip; roads with the kind, days in words and the danger in words; camp
      option as a card too; unavailable cards disabled with their reason in words; key hint 1–9 on each available
      card (`aria-keyshortcuts`). Test (like FR-012's): the same scene with and without a clue or an owed favour
      renders the same number of cards with the same classes and styles; no digit; no chance, risk word or modifier.
      Town, service, recruit, vigil, watch, camp and point-of-no-return decisions keep their rows, restyled to the
      page's look.
- [ ] T166 [P] [US7] `PartyFrames` in `src/components/campaign/partyFrames/` (+ test, story): one framed portrait per
      member in company order (fallen greyed, away marked), name, class and race, condition pictograms from
      `conditionsOf` with `HintChip` hints in words; a click (or Enter) calls `onOpen(member)`.
- [ ] T167 [US7] `CharacterSheet` drawer in `src/components/campaign/characterSheet/` (+ test, story): large portrait,
      name, class, race, alignment, age, a quote from the character's trait, condition chips; exact skills in the
      arena's `SkillGrid`; the bag as `maxItems` slots (items with forge level as "+n", empty slots dashed); bonds and
      marks in words (close / at odds, injuries, sworn enemy); thumbnails switch members; Escape and the close button
      close it; full-screen on phone. Test: never renders discontent or tolerance (compare with a state where they
      differ), Escape closes, thumbnails switch.
- [ ] T168 [US7] `QuestJournal` in `src/components/campaign/questJournal/` (+ test, story): an open book in a dialog
      (full-screen on phone). Tabs Quests, Tale, Encounters, Company. Quests: left page "In progress" (current arc
      goal, act, villain), "Accomplished" (each ended arc's goal with its ending chip and fate line), "Side leads"
      (`quest.sideQuests`); right page the quest title and sentence, what is known, still in shadow, the adversary's
      people, the notebook by day (the only digits). Tale: the former `Journal` content (entries, epilogue, marks
      epilogue). Encounters: `CastList`. Company: `CompanySheet` content without the renaming. Escape closes. The
      old `Journal` accordion is removed from the page; its tests move to `QuestJournal` (same regions: "Side
      leads", "What the company knows", "Still in shadow", "The quest notebook").
- [ ] T169 [US7] `MiniMap` in `src/components/campaign/miniMap/` (+ test, story): the `CampaignMap` drawing with a
      viewBox centred on the current place (`mapOf`), fog at the edges (SVG mask), a compass, the current place's
      name and "Expand (M)"; the full map opens in a dialog with the itinerary per arc and a legend (`d-map.webp`).
      On phone a round medallion in the trail's corner that opens the full map. Untaken destinations never appear;
      rumoured places may show greyed (FR-033) only if `mapOf` already knows them (no engine change).
- [ ] T170 [US7] `TabBar` in `src/components/campaign/tabBar/` (+ test, story): phone only (`useMediaQuery` below
      600 px), fixed at the bottom with Tale, Journal, Company, Map; the active tab highlighted; the page gets bottom
      padding so the cards are never covered.
- [ ] T171 [US7] Assemble the play page in `src/pages/campaign/Campaign.tsx`: game bar; trail; desktop grid
      `1fr 300px` (scene page + cards | minimap + party frames); phone: compact bar, trail with medallion, scene,
      cards, tab bar. The former toolbar, the "Map" and "Journal" accordions and the company accordion disappear
      into the game bar, the journal and the sheet. Shared arc view (`SharedArc`) and the campaign list keep their
      layout. Update `Campaign.test.tsx` and `Campaign.barred.test.tsx` to the new structure (same scenarios: play,
      dire states, arc end, retire, French, recruit, epilogue, shared arc, vigil, point of no return, outcome
      order, sky, dialogue, debt, barred town, omen).
- [ ] T172 [US7] Layout test in `src/pages/campaign/Campaign.layout.test.tsx`: at desktop width the decision region
      follows the scene in the main column and the party frames and minimap are in the side column; at phone width
      the tab bar is present and the main content has bottom padding ≥ the tab bar's height; opening the journal,
      sheet or map from the tab bar never removes the decision region from the page.

**Checkpoint**: the page matches the mockups; every former feature is still reachable.

## Phase 30: User Story 9 — Consequences you can see (P2)

**Goal**: clues, wounds and changes of gold, rations and reputation are shown by short animations, never digits.

**Independent test**: trigger a clue, a wound, a purchase and a reputation change in the page; each animates, and
with reduced motion each appears at once.

- [ ] T173 [US9] Keep the previous state in the page (`usePrevious`-style ref) and compute `newsOf(before, after)`
      after each choice (not on the first render after opening a campaign, so nothing replays on reload).
- [ ] T174 [P] [US9] Game-bar glow: the value that changed glows once (CSS keyframe ≤ 600 ms, `data-changed`
      attribute for tests); reputation changes its word.
- [ ] T175 [P] [US9] Frame shake: a member who took a wound, an ailment, a dire state or an injury shakes once and
      shows the new pictogram.
- [ ] T176 [P] [US9] Seal flight: a newly found clue's seal flies from the scene to its place on the trail (FLIP with
      `getBoundingClientRect`, falls back to a fade-in) and stays there.
- [ ] T177 [P] [US9] Tab dot: on phone, a red dot on Journal (clue, side lead) or Company (wound, member change)
      until that tab is opened (`campaign.tab.news` for screen readers).
- [ ] T178 [US9] Reduced motion and digits: tests with `matchMedia('(prefers-reduced-motion: reduce)')` mocked
      true: no animation class is applied, the change shows at once; tests that each animated element contains no
      digit except the game bar's own values.

**Checkpoint**: every consequence is seen without reading a number.

## Phase 31: User Story 12 — Choosing with the keyboard (P3)

**Goal**: play a scene with the keyboard only.

**Independent test**: in the page, wait for the scene, press 2: the second card is chosen; J, M and C open the
journal, map and company; Escape closes them; typing a digit in the company name field chooses nothing.

- [ ] T179 [US12] Wire `useCampaignKeys` into the page: enabled once the tale is told and no dice roll is shown;
      choose maps 1–9 to the available cards in display order (town rows and service rows included); J/M/C/Escape
      drive `usePanels`. A visually hidden hint (`campaign.keys.hint`) and `aria-keyshortcuts` on buttons and cards.
- [ ] T180 [US12] Page tests in `src/pages/campaign/Campaign.keys.test.tsx`: 2 chooses the second card; nothing is
      chosen while the scene is typing or during the dice; J/M/C open and Escape closes; a digit typed in the rename
      field chooses nothing; with the journal open, 1 chooses nothing.

**Checkpoint**: a whole arc can be played without a mouse.

## Phase 32: Polish (stage 6)

- [ ] T181 [P] Stories for the page states (desktop and phone, light and dark): a scene, a crossroads, a town, a
      vigil, the journal, the sheet, the full map, an arc's end.
- [ ] T182 [P] Update CLAUDE.md with a "Campaign plot (spec 020), stage 6: the play page" section: components and
      their roles, `campaignView.ts`, `useCampaignKeys`, `usePanels`, animations and reduced motion, what moved where
      (rename in the game bar, journal tabs, map dialog), the no-digit rule and its exceptions.
- [ ] T183 Run `npm run test:run` (alone, no parallel runs), `npm run typecheck`, `npm run lint`, `npm run build`,
      `npm run build-storybook`; fix anything red.
- [ ] T184 Small screenshots of the play page next to the mockups (desktop 1280 px light and dark, phone 390 px dark),
      the journal, the sheet and the full map, sent to the maintainer.
- [ ] T185 Commit, push, open the PR "Spec 020 stage 6: the play page", wait for green CI, squash-merge, then
      `git fetch origin master && git merge origin/master` and push.

## Dependencies (stage 6)

- T157 and T158 first; T159–T161 block the story phases.
- US7: T162, T163, T166 in parallel; T164 then T165 (cards inside the scene column); T167 after T166; T168 and T169
  independent; T170 then T171 (assembly needs every component), then T172.
- US9 (T173–T178) after T171; T174–T177 in parallel once T173 is done.
- US12 (T179–T180) after T171 and T161.
- Polish after the stories; T183 before T184 and T185.

## Parallel opportunities (stage 6)

- T158 with T157; T160 with T161 (separate hooks).
- T162, T163, T166, T168, T169 are separate component folders.
- T174, T175, T176, T177 touch different components.
- T181 with T182.

## Implementation strategy (stage 6)

MVP = Phases 27–29 (the page in its new layout, every feature reachable), then the visible consequences, then the
keys. One PR for the stage; if it grows too large, the page assembly (through T172) and the animations plus keys
(T173–T180) may go in two PRs.
