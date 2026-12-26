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

# Tasks: spec 028, stage 3 (the third story)

- [x] T022 Outline of the third story (`voices.md`, spoilers)
- [x] T023 [US1] Write it, French first, then English: forty-three scenes, clues, acts, rumours, fight, fates
- [x] T024 Every clue says no more than the scene that gives it; everybody is introduced where they are first met
- [x] T025 Play and read whole arcs in both languages, and campaigns of the three stories in a row; fix
- [x] T026 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 4 (the fourth story)

- [x] T027 Outline of the fourth story (`orchard.md`, spoilers)
- [x] T028 [US1] Write it, French first, then English: forty-eight scenes, clues, acts, rumours, fight, fates
- [x] T029 A story may keep its own weather (`weathers`, `settings`) and leave out the company's scenes that would
      contradict it (`without`), with a test
- [x] T030 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (options worded by
      what was known then, in the journal too; the trace an adversary's end leaves, in the story's own words)
- [x] T031 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 5 (the fifth story)

- [x] T032 Outline of the fifth story (`rust.md`, spoilers)
- [x] T033 [US1] Write it, French first, then English: fifty scenes, clues, acts, rumours, fight, fates
- [x] T034 A story's bargain may ask for an oath and nothing else (`oath`); a sleepless companion is never the one who
      watches (rules 42)
- [x] T035 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix
- [x] T036 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 6 (the sixth story)

- [x] T037 Outline of the sixth story (`mask.md`, spoilers)
- [x] T038 [US1] Write it, French first, then English: forty-nine scenes, clues, acts, rumours, fight, fates
- [x] T039 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (clues that said more
      than their scenes, people named before they were met)
- [x] T040 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 7 (the seventh story)

- [x] T041 Outline of the seventh story (`moths.md`, spoilers)
- [x] T042 [US1] Write it, French first, then English: fifty scenes, clues, acts, rumours, fight, fates
- [x] T043 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (options and lines
      that supposed a meeting or a clue the company may not have; a bargain that leaves a burden of its own, `burden`)
- [x] T044 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 8 (the eighth story)

- [x] T045 Outline of the eighth story (`tithe.md`, spoilers)
- [x] T046 [US1] Write it, French first, then English: fifty-two scenes, clues, acts, rumours, fight, fates
- [x] T047 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (a bargain that is a
      debt and nothing else, `debt`; lines about people the company never met)
- [x] T048 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 9 (the ninth story)

- [x] T049 Outline of the ninth story (`reel.md`, spoilers)
- [x] T050 [US1] Write it, French first, then English: fifty-four scenes, clues, acts, rumours, fight, fates
- [x] T051 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (clues that said more
      than their scenes; an ending told with the marks of its conditions, in this story and in the second)
- [x] T052 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 10 (the tenth story)

- [x] T053 Outline of the tenth story (`hedges.md`, spoilers)
- [x] T054 [US1] Write it, French first, then English: fifty-six scenes, clues, acts, rumours, fight, fates
- [x] T055 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (a village under the
      name it has on the map; options that supposed a clue the company may not have; endings that did not fit a lost fight)
- [x] T056 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 11 (the eleventh story)

- [x] T057 Outline of the eleventh story (`salt.md`, spoilers)
- [x] T058 [US1] Write it, French first, then English: fifty-seven scenes, clues, acts, rumours, fight, fates
- [x] T059 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (people named before
      they were introduced; an aftermath that contradicted a bargain; failures that left too many members ill)
- [x] T060 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 12 (the twelfth story)

- [x] T061 Outline of the twelfth story (`map.md`, spoilers)
- [x] T062 [US1] Write it, French first, then English: fifty-eight scenes, clues, acts, rumours, fight, fates
- [x] T063 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (a fault pointed out in
      the fight that the company could not know of; a weather the story says never comes; an aftermath that contradicted a
      bargain)
- [x] T064 Repaint six portraits that did not look like the adversaries of their stories
- [x] T065 Repaint the portrait of the twelfth story's adversary
- [x] T066 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 13 (the thirteenth story)

- [x] T067 Outline of the thirteenth story (`hands.md`, spoilers)
- [x] T068 [US1] Write it, French first, then English: fifty-eight scenes, clues, acts, rumours, fight, fates
- [x] T069 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (a last fight that was
      won too often; an ending told twice; an aftermath that contradicted a later scene; a line that supposed a clue)
- [x] T070 Repaint the portrait of its adversary, who can't look like that in this story
- [x] T071 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 14 (the fourteenth story)

- [x] T072 Outline of the fourteenth story (`statues.md`, spoilers)
- [x] T073 [US1] Write it, French first, then English: fifty-nine scenes, clues, acts, rumours, fight, fates
- [x] T074 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (options that knew
      more than the company did, a fight that was lost too often)
- [x] T075 Repaint the portrait of its adversary, too old for this story
- [x] T076 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 15 (the fifteenth story)

- [x] T077 Outline of the fifteenth story (`slates.md`, spoilers)
- [x] T078 [US1] Write it, French first, then English: sixty scenes, clues, acts, rumours, fight, fates
- [x] T079 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (an ending that knew
      the right way without saying how, news of people nobody had heard of, a fight that was won too often)
- [x] T080 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 16 (the sixteenth story)

- [x] T081 Outline of the sixteenth story (`coat.md`, spoilers)
- [x] T082 [US1] Write it, French first, then English: fifty-nine scenes, clues, acts, rumours, fight, fates
- [x] T083 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (a fight that was
      lost too often, a line that named somebody the company may not have met, wild beasts in the middle of a city)
- [x] T084 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 17 (the seventeenth story)

- [x] T085 Outline of the seventeenth story (`lantern.md`, spoilers)
- [x] T086 [US1] Write it, French first, then English: sixty-one scenes, clues, acts, rumours, fight, fates
- [x] T087 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (somebody named
      before being introduced, grave wounds that the text did not account for, the same line said twice in the last fight)
- [x] T088 CLAUDE.md, full checks, pull request

# Tasks: spec 028, stage 18 (the eighteenth story)

- [x] T089 Outline of the eighteenth story (`choir.md`, spoilers)
- [x] T090 [US1] Write it, French first, then English: sixty-one scenes, clues, acts, rumours, fight, fates
- [x] T091 Play and read whole arcs in both languages, and campaigns of several stories in a row; fix (a last evening told
      as two different days, names already borne by somebody else, a line about somebody who may be dead)
- [x] T092 Repaint the portrait of its adversary, and the three that were still waiting
- [x] T093 CLAUDE.md, full checks, pull request
