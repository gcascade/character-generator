# Tasks: Final confrontations and storied relics

**Input**: `specs/027-final-confrontations-relics/` (spec, plan, research, data model, quickstart)
**Tests**: requested by the spec (success criteria measured by simulation; project rule: everything tested).
One pull request per stage. Stages 2 and 3 get their tasks when they are launched.

## Phase 1: Setup (stage 1, rules 37)

- [x] T001 Record the rules-36 fixture on the unchanged engine: `src/content/__fixtures__/campaigns-027-rules36.json`, registered in `src/content/campaign.compat.test.ts`

## Phase 2: Foundational

- [x] T002 Set `PLOT_RULES = 37` and add `hasOwnConfrontation` in `src/content/campaignPlot.ts`
- [x] T003 Add the types (`villain`, `chase`, manner, `lair` action, announcements) to `src/types/campaign.ts` and merge the new files in `src/content/data.ts`

## Phase 3: User Story 1 — An end that belongs to this adversary (P1)

**Independent test**: every adversary faced for the first time is faced in their own confrontation, at a place of the right kind, in their own words.

- [x] T004 [US1] Draw the confrontation and the way to its lair in `src/content/campaignLair.ts` and `src/content/campaign.ts`
- [x] T005 [US1] Manners, the `lair` action and the chase node in `src/content/campaignDuel.ts` and `src/content/campaignFight.ts`
- [x] T006 [US1] Own exchanges, prompts, bargains, surrenders and fates in `src/content/campaignText.ts`, `src/content/campaignTextNarrator.ts`, `src/content/campaignChronicle.ts` and `src/pages/campaign/Campaign.tsx`
- [x] T007 [US1] Write the thirteen confrontations of ordinary adversaries in `src/data/content/confrontations.json` and `src/data/locales/{en,fr}/confrontations.json`
- [x] T008 [US1] Write the three masterminds' confrontations in the same files
- [x] T009 [P] [US1] Data tests in `src/data/campaign.test.ts`, engine tests and simulation in `src/content/campaign.confrontations.test.ts`

## Phase 4: Polish

- [x] T010 Read played fights in both languages, fix what reads badly
- [x] T011 Update `CLAUDE.md`; full suite, typecheck, lint, build, Storybook

## Dependencies

T001 → T002–T003 → T004–T006 → T007–T008 → T009 → T010–T011. T007 and T008 only need T003.

# Stage 2 — What was prepared is seen there (rules 38)

**Independent test**: in two confrontations out of three, something the company did earlier is seen on the spot, and each line is true to the campaign.

- [x] T012 Record the rules-37 fixture on the unchanged engine: `src/content/__fixtures__/campaigns-027-rules37.json`, registered in `src/content/campaign.compat.test.ts`
- [x] T013 Set `PLOT_RULES = 38` and add `hasPrepared` in `src/content/campaignPlot.ts`; types in `src/types/campaign.ts`; tuning `duel.prepared` in `src/data/content/campaign.json`
- [x] T014 [US2] Hidden arrival, lieutenants before the fight and those who step in: `src/content/campaignPrepared.ts`, called from `src/content/campaign.ts` and `src/content/campaignFight.ts`
- [x] T015 [US2] Replace the hidden help of the same clue in `src/content/campaignClues.ts`
- [x] T016 [US2] Tell it in `src/content/campaignTextNarrator.ts` (`preparedLine`) and `src/content/campaignText.ts`
- [x] T017 [US1] Five more own confrontations, for the adversaries who had a boss fight, in `src/data/content/confrontations.json` and `src/data/locales/{en,fr}/confrontations.json`
- [x] T018 [US2] A `way` node for the twenty-one adversaries, a line for each insider, and the `prepared` texts, in the same files
- [x] T019 [P] [US2] Tests in `src/content/campaign.prepared.test.ts`, `src/content/campaign.confrontations.test.ts` and `src/data/campaign.test.ts`
- [x] T020 Measure the endings, read played fights in both languages, update `CLAUDE.md`, full checks

## Phase 5: User Story 3 — Storied relics (stage 3, rules 39)

- [x] T021 Record the rules-38 fixture (`src/content/__fixtures__/campaigns-027-rules38.json`) and replay it in `src/content/campaign.compat.test.ts`; `PLOT_RULES = 39`, `hasRelics` in `src/content/campaignPlot.ts`
- [x] T022 [US3] Types (`src/types/campaign.ts`) and tuning (`tuning.relics` in `src/data/content/campaign.json`)
- [x] T023 [P] [US3] Twelve relics and their scenes in `src/data/content/relics.json` and `src/data/locales/{en,fr}/relics.json`, merged by `src/content/data.ts`
- [x] T024 [US3] Engine: `src/content/campaignRelics.ts` (finding, telling, choosing, losing, seeing again), drawn in `src/content/campaign.ts`; loot, costs and effects in `campaignVisit.ts`, `campaignCosts.ts`, `campaignOutcome.ts`
- [x] T025 [US3] A relic in the confrontation (`src/content/campaignPrepared.ts`) and in the legacy (`src/content/campaignLegacy.ts`, `share.ts`, `storedCampaigns.ts`)
- [x] T026 [US3] Words: people, lines, narrator, journal, epilogue and chronicle (`campaignText*.ts`, `campaignQuest.ts`, `campaignFacts.ts`, `campaignEpilogue.ts`, `campaignChronicle.ts`)
- [x] T027 [US3] Screens: `QuestJournal`, `CompanySheet`, `CharacterSheet`, `SharedArc`, `ClosedBook`, with stories
- [x] T028 [P] [US3] Tests: `src/content/campaign.relics.test.ts`, `src/data/campaign.test.ts`, `src/pages/campaign/Campaign.relics.test.tsx` and the component tests
- [x] T029 Measure, read played stories in both languages, update `CLAUDE.md`, full checks
