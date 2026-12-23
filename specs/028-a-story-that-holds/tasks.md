# Tasks: spec 028, stage 1 (the pilot arc)

- [x] T001 Record the rules 40 fixture (`src/content/__fixtures__/campaigns-028-rules40.json`) before any engine change
- [ ] T002 Types and data merge: `src/types/campaign.ts`, `src/content/data.ts`, `src/data/content/stories.json`
- [ ] T003 `src/content/campaignStory.ts`: which story, flags, fitting scenes, next scene, roads, world, aftermath
- [ ] T004 Hooks in `campaign.ts`, `campaignRoad.ts`, `campaignVisit.ts`, `campaignVigil.ts`, `campaignOutcome.ts`,
      `campaignStart.ts`, `campaignClues.ts`, `campaignLair.ts`; `PLOT_RULES = 41`
- [ ] T005 `src/content/campaignTextStory.ts` and rendering: conditional sentences, openings, narrator, sources, fates
- [ ] T006 [US1] Write the arc, French first, then English (`src/data/locales/{fr,en}/stories.json`)
- [ ] T007 [US2] Rewrite her confrontation, clues, scheme and fates so that they agree with `sorrowmere.md`
- [ ] T008 [US1] Interface: the reason on a road's card, sources in the journal, open leads
- [ ] T009 [US4a] Aftermath scenes and the roads back
- [ ] T010 [US1] Data tests: every clue has a source and three ways, no dead end, parity, French rules, charter checks
- [ ] T011 [US1] Engine tests and simulation (`src/content/campaign.story.test.ts`): SC-002, SC-002a, SC-002b, SC-006
- [ ] T012 Play and read whole arcs in both languages; fix
- [ ] T013 CLAUDE.md, full checks, pull request
