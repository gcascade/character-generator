# Tasks: spec 028, stage 1 (the pilot arc)

- [x] T001 Record the rules 40 fixture (`src/content/__fixtures__/campaigns-028-rules40.json`) before any engine change
- [x] T002 Types and data merge: `src/types/campaign.ts`, `src/content/data.ts`, `src/data/content/stories.json`
- [x] T003 `src/content/campaignStory.ts`: which story, flags, fitting scenes, next scene, roads, world, aftermath
- [x] T004 Hooks in `campaign.ts`, `campaignRoad.ts`, `campaignVisit.ts`, `campaignVigil.ts`, `campaignOutcome.ts`,
      `campaignStart.ts`, `campaignClues.ts`, `campaignLair.ts`; `PLOT_RULES = 41`
- [x] T005 `src/content/campaignTextStory.ts` and rendering: conditional sentences, openings, narrator, sources, fates
- [x] T006 [US1] Write the arc, French first, then English (`src/data/locales/{fr,en}/stories.json`)
- [x] T007 [US2] Rewrite her confrontation, clues, scheme and fates so that they agree with `sorrowmere.md`
- [x] T008 [US1] Interface: the reason on a road's card, sources in the journal, open leads
- [x] T009 [US4a] Aftermath scenes and the roads back
- [x] T010 [US1] Data tests: every clue has a source and three ways, no dead end, parity, French rules, charter checks
- [x] T011 [US1] Engine tests and simulation (`src/content/campaign.story.test.ts`): SC-002, SC-002a, SC-002b, SC-006
- [x] T012 Play and read whole arcs in both languages; fix
- [x] T013 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 2 (the second story, and written stories only)

- [x] T014 Ordinary arcs put away (`storyShare.ordinary`), the arc's end when no story is left
- [x] T015 Outline of the second story (`winter.md`, spoilers)
- [x] T016 [US1] Write it, French first, then English: forty-three scenes, clues, acts, rumours, fight, fates
- [x] T017 Several stories: builder, `Story.clues`, flags of clues and acts kept per story, `Story.season`
- [x] T018 [US4a] A road back to an older story in the middle of another (`tuning.stories.back`)
- [x] T019 Every test and simulation run for each story, and for one after the other
- [x] T020 Play and read whole arcs in both languages; fix
- [x] T021 CLAUDE.md, full checks, pull request
