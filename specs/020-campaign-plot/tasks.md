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
- [ ] T031 Commit, push, open the PR "Spec 020 stage 1: acts, vigils and the trail", wait for green CI, squash-merge,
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
