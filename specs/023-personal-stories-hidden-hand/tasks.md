# Tasks: Personal stories and the hidden hand — stage 1, personal quests (rules 22)

**Input**: plan.md, research.md (R1–R7), data-model.md, contracts/thread-content.md, quickstart.md
**Tests**: requested by the constitution (engine, data, simulation, page, compat).

## Phase 1: Setup

- [x] T001 Record rules-21 arcs in `src/content/__fixtures__/campaigns-022-rules21.json` and add the `rules21` entry in `src/content/campaign.compat.test.ts` (engine still at rules 21)
- [x] T002 Raise `PLOT_RULES` to 22 and add `hasThreads` in `src/content/campaignPlot.ts`

## Phase 2: Foundational

- [x] T003 Add `ThreadKind`, `ThreadState`, `ThreadChange`, `Thread`, `when.thread`, option `thread`, effect `{ thread }`, `Entry.thread`, `CampaignState.threads`, `tuning.threads` and `CAMPAIGN.threads` types in `src/types/campaign.ts` and `src/content/data.ts`
- [x] T004 Write the content builder (scratchpad, outside the repo) producing motifs, `byFragment`, tuning, 15+ personal scenes `since: 22` and locale texts (figures, aims, pasts, generic, titles, sentences, notes, lines, epilogue, chip) in en and fr, per contracts/thread-content.md

## Phase 3: User Story 1 — personal quests (P1)

- [x] T005 [US1] `src/content/campaignThreads.ts`: `threadFor`, `startThreads`, `threadFits`, `threadWeight`, `applyThread` (progress, setback, resolution draw), `endThread`, `closeThreads`, phrases (`aimOf`, `pastOf`, `figureOf`)
- [x] T006 [US1] Wire threads into `src/content/campaign.ts`: start at each rules-22 arc start and on joining; `thread` in `WHEN_KEYS` / `MEMBER_KEYS`; `fits`, `memberFits`, `weightOf`; the `{ thread }` effect with gift and mark; secret revealed by a past meeting; unfinished on death, capture, leaving and campaign end
- [x] T007 [US1] Rendering in `src/content/campaignText.ts`: `{figure}`, `{Figure}`, `{aim}`, `{past}` in `peopleFor`; `threadLine` after the outcome; revealed secret told in full
- [x] T008 [US1] `questOf(...).personal` (`PersonalQuestView`) in `src/content/campaignQuest.ts`
- [x] T009 [US1] Journal: "Personal quests" section, selection and `PersonalQuestPage` in `src/components/campaign/questJournal/` (+ ui keys en/fr)
- [x] T010 [US1] `ThreadChip` in `src/components/campaign/threadChip/` (test + story), shown by `CompanySheet` and `CharacterSheet`
- [x] T011 [US1] Epilogue thread line (own stream) and titles `resolved:<kind>` in `src/content/campaignEpilogue.ts`; chronicles in `src/content/campaignChronicle.ts`; `SharedArc`
- [x] T012 [US1] Stub `threadCampaign(family?)` in `test/stubs/Campaign.stubs.ts`
- [x] T013 [P] [US1] Engine tests `src/content/campaignThreads.test.ts`
- [x] T014 [P] [US1] Data tests (contract) in `src/data/campaign.test.ts`
- [x] T015 [P] [US1] Simulation `src/content/campaign.threads.sim.test.ts` (SC-001)
- [x] T016 [P] [US1] Page tests: personal quest page, ThreadChip, nothing hidden rendered

## Phase 4: Polish

- [x] T017 CLAUDE.md section; full test run, typecheck, lint, build, Storybook build; PR, CI, merge

## Phase 5: Setup — camp conversations (stage 2, rules 23)

- [x] T018 Record `src/content/__fixtures__/campaigns-023-rules22.json` (`RECORD_FIXTURES=rules22`) and add it to `src/content/campaign.compat.test.ts`
- [x] T019 Raise `PLOT_RULES` to 23 and add `hasCamp` in `src/content/campaignPlot.ts`
- [x] T020 Types: `CampKind`, `CAMP_KINDS`, `Situation.camp`, `situation.camp`, `campAt`, `Entry.campTalk`, effect `{ discontent, who }`, `tuning.camp` in `src/types/campaign.ts`; `vigil.fire` in `src/content/data.ts`

## Phase 6: User Story 2 — the company talks at the fire (P2)

- [x] T021 [US2] `src/content/campaignCamp.ts`: `campEvents`, `campWeight`, `notable`, `campPair`, `campDrawn`, `campKind`, `campMood`, `sinceCamp`
- [x] T022 [US2] Wire into `src/content/campaign.ts`: `campFor` / `startCamp` at vigils and arc starts, `endCampTalk` (bond), `proceedAfter` back to the watch or the arc, `drawable` skips camp scenes, effects `discontent`, `overcome` and `reveal` (past quest) in camp talks
- [x] T023 [US2] Content builder (scratchpad): eight conversations, `vigil.fire`, `tuning.camp`, per `contracts/camp-content.md`
- [x] T024 [US2] Rendering: `DialogueLine.side` in `src/content/campaignText.ts`, `DialogueView` left side, vigil `fire` line
- [x] T025 [P] [US2] Stubs `campCampaign`, `campPlayed`, `campTalking` in `test/stubs/Campaign.stubs.ts`
- [x] T026 [P] [US2] Engine tests `src/content/campaign.camp.test.ts`; simulation `src/content/campaign.camp.sim.test.ts` (SC-002)
- [x] T027 [P] [US2] View tests: `DialogueView` (left side, story `ByTheFire`), page `src/pages/campaign/Campaign.camp.test.tsx`

## Phase 7: Polish (stage 2)

- [x] T028 CLAUDE.md section; full test run, typecheck, lint, build, Storybook build; PR, CI, merge

## Phase 8: Councils and remarks (maintainer feedback, rules 24)

- [x] T029 Record `src/content/__fixtures__/campaigns-023-rules23.json`; `PLOT_RULES = 24`, `hasCouncil`
- [x] T030 Types: `council` kind, `{ hint }` effect, `CampAdvice`, `state.leads`, `tuning.camp.council`, applied `hint`
- [x] T031 Engine: `councilWeight`, `campKind(..., council)`, `campDrawn(..., council)`, `giveHint`, leads in `weightOf`
- [x] T032 Rendering: `campRemark` / `remarkAt` (decision and journal), `hintLine`, `effectText` for `hint`
- [x] T033 Content: two council scenes (`since: 24`), `camp.remarks`, `camp.hints` (en, fr), tuning
- [x] T034 Tests `campaign.council.test.ts`, simulation (five kinds, councils on stalled hunts), page test
- [x] T035 CLAUDE.md; full checks; PR, CI, merge

## Phase 9: The hidden hand (stage 3, rules 25)

- [x] T036 Fixture `campaigns-023-rules24.json` recorded; `PLOT_RULES = 25`, `hasHand`
- [x] T037 Types: `Villain.hand`, `Goal.hand`, hints, sources, moves, fates, `state.hand`, `tuning.hand`, applied `hand`
- [x] T038 Engine `campaignHand.ts` and hooks in `campaign.ts` (traces, naming, moves, the last arc, `arcEnd` `end`)
- [x] T039 Rendering: `handLines`, narrator extras, effect text, `questOf(...).hand`, `handEpilogue`, journal, chronicle
- [x] T040 Content: three masterminds (clues, lieutenants, goals), signs, traces, epilogues, narrator lines (en, fr)
- [x] T041 Tests `campaign.hand.test.ts`, simulation `campaign.hand.sim.test.ts` (SC-003), data and journal tests
- [x] T042 CLAUDE.md; full checks; PR, CI, merge
