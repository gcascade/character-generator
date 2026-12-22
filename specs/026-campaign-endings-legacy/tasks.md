# Tasks: Campaign endings and legacy

**Input**: `specs/026-campaign-endings-legacy/` (spec, plan, research, data model, quickstart)
**Tests**: requested by the spec (success criteria measured by simulation; project rule: everything tested).
One pull request per stage. Stages 2 and 3 get their tasks when they are launched.

## Phase 1: Setup (stage 1, rules 34)

- [x] T001 Record the rules-33 fixture on the unchanged engine: `src/content/__fixtures__/campaigns-026-rules33.json`, registered in `src/content/campaign.compat.test.ts`

## Phase 2: Foundational

- [x] T002 Set `PLOT_RULES = 34` and add `hasLastAct` in `src/content/campaignPlot.ts`
- [x] T003 Add the closing types (steps, choices, decision, entry, `state.closing`, tuning) to `src/types/campaign.ts` and `src/content/data.ts`

## Phase 3: User Story 1 — A last evening together (P1)

**Independent test**: end a campaign at an arc end, mid-arc and with one member left; each plays a last act of at most four choices, without a roll, and replays exactly.

- [x] T004 [US1] Write `src/content/campaignClosing.ts` (opening, evening, farewell pair, holdings, future) and hook it in `src/content/campaign.ts`, `campaignVigil.ts` and `campaignCamp.ts`
- [x] T005 [US1] Write the evenings, eight farewell scenes and the closing choices in `src/data/content/campaign.json` and `src/data/locales/{en,fr}/campaign.json`
- [x] T006 [US1] Render closing decisions and entries in `src/content/campaignText.ts`, `campaignTextNarrator.ts` and `campaignTextScene.ts`
- [x] T007 [US1] Confirm step and closing cards in `src/components/campaign/decisionPanel/DecisionPanel.tsx`, `choiceCards/ChoiceCards.tsx`, `outcomeView/OutcomeView.tsx`, `scenePage/ScenePage.tsx` and `src/pages/campaign/Campaign.tsx`
- [x] T008 [P] [US1] Engine tests in `src/content/campaign.closing.test.ts` and page tests in `src/pages/campaign/Campaign.closing.test.tsx`

## Phase 4: User Story 2 — An epilogue that remembers (P2)

**Independent test**: over simulated campaigns, every choice of the last act is told, no fact contradicts the state nor reveals a secret, and two epilogues in a row share under one line in ten.

- [x] T009 [US2] Write `src/content/campaignFacts.ts` (typed facts, chapters, weights and budgets)
- [x] T010 [US2] Rework `src/content/campaignEpilogue.ts` (chapters, no repeated line, bonds once per pair, aftermath of a lost company)
- [x] T011 [US2] Write the facts' texts and the wider member epilogues in `src/data/locales/{en,fr}/campaign.json`
- [x] T012 [US2] Show the chapters with `src/components/campaign/epilogueView/EpilogueView.tsx` on the page, in `Journal.tsx`, `SharedArc.tsx` and `src/content/campaignChronicle.ts`
- [x] T013 [P] [US2] Simulation in `src/content/campaign.closing.sim.test.ts` (SC-001, SC-003, SC-004, SC-006), data tests in `src/data/campaign.test.ts`, component test and story in `src/components/campaign/epilogueView/`

## Phase 5: Polish

- [x] T014 Update `CLAUDE.md` and `research.md` (R4)
- [x] T015 Look at the last act and the epilogue on phone and desktop, light and dark, then run every check

## Phase 6: User Story 3 — The world remembers (P3, stage 2)

**Independent test**: with a finished campaign kept in the browser, most new campaigns of three arcs meet at least one
trace of it, under one scene in ten is one, and nothing changes when the finished campaign is deleted.

- [x] T016 Record `src/content/__fixtures__/campaigns-026-rules34.json` on the unchanged engine, then set `PLOT_RULES = 35` and add `hasLegacy` in `src/content/campaignPlot.ts`
- [x] T017 [US3] Add `Trace`, `Arc.legacy`, `when.trace`, `state.traces` and `tuning.legacy` to `src/types/campaign.ts`
- [x] T018 [US3] Write `src/content/campaignLegacy.ts` (`tracesOf`, `tracesFor`, `legacyFoe`, `drawTrace`, `townRemembers`) and hook it in `campaign.ts`, `campaignStart.ts`, `campaignRoad.ts` and `campaignVisit.ts`
- [x] T019 [US3] Store traces (`storedCampaigns.ts`: "An invalid trace is dropped; the arc is kept") and share them (`share.ts`, contract stage 2)
- [x] T020 [US3] Write 21 trace scenes, the former members' own words and the narrator's lines in `src/data/content/campaign.json` and `src/data/locales/{en,fr}/campaign.json`
- [x] T021 [US3] Give finished campaigns' traces to new arcs in `src/contexts/CampaignContext.tsx`
- [x] T022 [US3] Show them: `src/components/campaign/traceChip/TraceChip.tsx`, `introCard/IntroCard.tsx`, `scenePage/ScenePage.tsx`, `journal/Journal.tsx`, `src/pages/campaign/Campaign.tsx`
- [x] T023 [P] [US3] Tests: `src/content/campaign.legacy.test.ts`, `campaign.legacy.sim.test.ts` (SC-005), `src/data/campaign.test.ts`, component, context and page tests
- [x] T024 Update `CLAUDE.md`, `data-model.md`, the contract and `research.md`, look at it on phone and desktop, then run every check

## Phase 7: User Story 4 — A closed book (P4, stage 3)

**Independent test**: open a finished campaign from the list, on a phone and on a computer, and reach the epilogue
without scrolling through the tale.

- [x] T025 [US4] Write `src/content/campaignBook.ts` (`endingWords`, `arcEndingKey`) and use it for the chronicle's subtitle in `src/content/campaignChronicle.ts`
- [x] T026 [US4] Write `src/components/campaign/closedBook/ClosedBook.tsx` (cover, then Epilogue, Tale, Map, People, Company) and `src/components/campaign/chronicleLines/ChronicleLines.tsx`, shared with `SharedArc.tsx`
- [x] T027 [US4] Open finished campaigns as a book, and offer "Close the book" after the epilogue, in `src/pages/campaign/Campaign.tsx`
- [x] T028 [US4] Tell running and finished campaigns apart, with how they ended, in `src/components/campaign/campaignList/CampaignList.tsx`
- [x] T029 [P] [US4] Tests and stories for the book, the lines, the list, the page and the words
- [x] T030 Update `CLAUDE.md`, look at it on phone and desktop, light and dark, then run every check
