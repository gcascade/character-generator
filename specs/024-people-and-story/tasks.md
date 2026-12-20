# Tasks: People and story

## Stage 1: rivals that grow out of the story (rules 27)

- [x] T001 Record rules-26 campaigns in `src/content/__fixtures__/campaigns-024-rules26.json` and add them to `campaign.compat.test.ts`
- [x] T002 Types: `CastRole` `stranger` (appended), `RivalFortune` `glimpsed`, `Rivalry`, `{ grievance }` effect, `when.hidden`, `when.rival` `glimpsed | none`, announcements, `tuning.rivals` in `src/types/campaign.ts`
- [x] T003 `src/content/campaignRivals.ts`: `storyCast`, `roleOf`, `startAttitudeOf`, `noteRivals`, `unmask`, `raceRival`
- [x] T004 [US1] Engine in `src/content/campaign.ts`: `castFor(..., rules)`, `castFit` by role played, grievance effects, `storyRivals` after each outcome; `PLOT_RULES = 27`
- [x] T005 [US1] Rival company entrance in `src/content/campaignMarks.ts` (`glimpsed`, `none`, first meeting)
- [x] T006 [US1] Role played in `CastList`, adversary candidates, advice; storage accepts `stranger`
- [x] T007 [US1] Content (builder outside the repo): stranger, unmask and glimpse scenes, `rv-meet-27`, narrator lines in every voice, en and fr
- [x] T008 [US1] Tests: `campaign.rivals.test.ts` (cast, roles, grievances, entrance, simulation), `CastList` test and story
- [x] T009 Docs: CLAUDE.md, research measures

## Stage 1b: rival endings (rules 28)

- [x] T010 Plan from research R9–R10 (the rival company at the confrontation, too late, deaths and returns)
- [x] T011 Record rules-27 campaigns in `src/content/__fixtures__/campaigns-024-rules27.json` (recorded on master)
- [x] T012 Types: `RivalFortune` `fallen`, `RivalLair`, `CastFate`, `ArcEnding` `late` / `forestalled`, `{ castFate }`, `when.unmasked` / `lairWon`, `Situation.rivalFight`, `tuning.rivals.lair`
- [x] T013 [US1] Engine: `drawLair`, `rivalAtLair`, the prize fight (`rv-prize`, no duel), `prizeEnd`, `hailRivals`, worn duel foe, `settleCast`; `PLOT_RULES = 28`
- [x] T014 [US1] Content (builder outside the repo): `rv-prize`, three showdowns, narrator lines in every voice, en and fr
- [x] T015 [US1] UI: fate chips in `CastList`, endings counted, titles
- [x] T016 [US1] Tests: `campaign.rivalEnds.test.ts`, `CastList` test and story, data tests
- [x] T017 Docs: CLAUDE.md, research measures

## Stage 2: introductions

- [ ] T020 Plan from research R7

## Stage 3: narration

- [ ] T030 Plan from research R8
