# Tasks: Personal stories and the hidden hand — stage 1, personal quests (rules 22)

**Input**: plan.md, research.md (R1–R7), data-model.md, contracts/thread-content.md, quickstart.md
**Tests**: requested by the constitution (engine, data, simulation, page, compat).

## Phase 1: Setup

- [ ] T001 Record rules-21 arcs in `src/content/__fixtures__/campaigns-022-rules21.json` and add the `rules21` entry in `src/content/campaign.compat.test.ts` (engine still at rules 21)
- [ ] T002 Raise `PLOT_RULES` to 22 and add `hasThreads` in `src/content/campaignPlot.ts`

## Phase 2: Foundational

- [ ] T003 Add `ThreadKind`, `ThreadState`, `ThreadChange`, `Thread`, `when.thread`, option `thread`, effect `{ thread }`, `Entry.thread`, `CampaignState.threads`, `tuning.threads` and `CAMPAIGN.threads` types in `src/types/campaign.ts` and `src/content/data.ts`
- [ ] T004 Write the content builder (scratchpad, outside the repo) producing motifs, `byFragment`, tuning, 15+ personal scenes `since: 22` and locale texts (figures, aims, pasts, generic, titles, sentences, notes, lines, epilogue, chip) in en and fr, per contracts/thread-content.md

## Phase 3: User Story 1 — personal quests (P1)

- [ ] T005 [US1] `src/content/campaignThreads.ts`: `threadFor`, `startThreads`, `threadFits`, `threadWeight`, `applyThread` (progress, setback, resolution draw), `endThread`, `closeThreads`, phrases (`aimOf`, `pastOf`, `figureOf`)
- [ ] T006 [US1] Wire threads into `src/content/campaign.ts`: start at each rules-22 arc start and on joining; `thread` in `WHEN_KEYS` / `MEMBER_KEYS`; `fits`, `memberFits`, `weightOf`; the `{ thread }` effect with gift and mark; secret revealed by a past meeting; unfinished on death, capture, leaving and campaign end
- [ ] T007 [US1] Rendering in `src/content/campaignText.ts`: `{figure}`, `{Figure}`, `{aim}`, `{past}` in `peopleFor`; `threadLine` after the outcome; revealed secret told in full
- [ ] T008 [US1] `questOf(...).personal` (`PersonalQuestView`) in `src/content/campaignQuest.ts`
- [ ] T009 [US1] Journal: "Personal quests" section, selection and `PersonalQuestPage` in `src/components/campaign/questJournal/` (+ ui keys en/fr)
- [ ] T010 [US1] `ThreadChip` in `src/components/campaign/threadChip/` (test + story), shown by `CompanySheet` and `CharacterSheet`
- [ ] T011 [US1] Epilogue thread line (own stream) and titles `resolved:<kind>` in `src/content/campaignEpilogue.ts`; chronicles in `src/content/campaignChronicle.ts`; `SharedArc`
- [ ] T012 [US1] Stub `threadCampaign(family?)` in `test/stubs/Campaign.stubs.ts`
- [ ] T013 [P] [US1] Engine tests `src/content/campaignThreads.test.ts`
- [ ] T014 [P] [US1] Data tests (contract) in `src/data/campaign.test.ts`
- [ ] T015 [P] [US1] Simulation `src/content/campaign.threads.sim.test.ts` (SC-001)
- [ ] T016 [P] [US1] Page tests: personal quest page, ThreadChip, nothing hidden rendered

## Phase 4: Polish

- [ ] T017 CLAUDE.md section; full test run, typecheck, lint, build, Storybook build; PR, CI, merge
