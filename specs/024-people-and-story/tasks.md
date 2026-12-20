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

- [x] T020 Plan from research R7: first meetings are derived from the replayed history (entries' `cast`,
  `lieutenant`, `announce`, arc boundaries at `arcEnd`) and the pending scene, so no rules bump; rendering only
- [X] T021 [US2] `src/content/campaignIntros.ts`: `meetingsOf(campaign, state)` (villain at its first arc's start,
  lieutenants, allies and traitors still hidden as allies at their first naming, rivals at first naming or when they
  turn / are unmasked, the mastermind when named; one per person per campaign), `introOf` (look, manner, known,
  rumoured from seeded fragments `${seed}:intro:<key>`; side characters use their own look and rumour), `introsAt`
- [X] T022 [US2] Content (builder outside the repo): locale `intros` (villain looks, lieutenant faces, manners, known
  and rumoured lines per kind), en and fr, French rules
- [X] T023 [US2] `IntroCard` (image slot: painted portrait when it exists, else the race emblem), test and story
- [X] T024 [US2] Page: cards under the tale for people met now; Journal: cards at their first meeting; Encounters tab:
  every card with what was learned since; chronicles: who was met, per arc; `SharedArc`
- [X] T025 [US2] Tests: once per person, never a hidden role or the mastermind before it is named, data tests
- [X] T026 Docs: CLAUDE.md

## Stage 3: narration

- [X] T030 Plan from research R8: rendering only, no rules bump; beats drawn on `${seed}:beat:<decision index>`
- [X] T031 [US3] `src/content/campaignBeats.ts`: `presentAt` (members with the company at a history position),
  `beatsAt` / `pendingBeats` (reaction by trait, weakness or class; stake by scene kind; at least one beat per opening
  scene; none while a scene goes on, in climaxes, bosses, errands or camp talks; no stake in conversations or towns)
- [X] T032 [US3] Content (builder outside the repo): locale `beats` (two reactions per trait and weakness, three per
  class, four stakes per kind), en and fr, French rules
- [X] T033 [US3] Page (setting and reaction in one paragraph, the scene, then the stake), Journal, chronicles,
  `SharedArc` through the chronicle
- [X] T034 [US3] Tests: same members as the engine, same words waiting and told later, coverage, page test
- [X] T035 Docs: CLAUDE.md
