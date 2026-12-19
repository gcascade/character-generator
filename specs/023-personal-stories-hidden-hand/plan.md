# Implementation Plan: Personal stories and the hidden hand — stage 1, personal quests

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/023-personal-stories-hidden-hand/spec.md` (User Story 1, FR-001–FR-015)

## Summary

Give every member a personal thread drawn from their depth: a **past** (their secret), a **weakness**, or a **goal**.
The thread is replayed from the seed and the choices, never stored. Personal scenes are ordinary personal situations
with a new `when.thread` condition. They name the member as `{actor}`, plus a figure from the motif and an aim or past
phrase from the member's own fragment. Their outcomes carry a `{ thread }` effect that advances, stalls, sets back,
resolves, betrays or abandons the thread. How far a thread has gone stays hidden. The resolution scene comes from a
graded draw on that progress.

A resolved thread leaves a gift and a betrayed one leaves a mark. In the journal each met thread is a **personal
quest** (its own title, the member, a sentence, what is known and a notebook of its scenes), selectable like the main
quest. The sheet shows how a thread ended, and the epilogue and chronicles tell each thread's end. Rules 22. Rules-21 arcs
replay exactly through a recorded fixture. Stages 2 (camp conversations, rules 23) and 3 (the hidden hand, rules 24)
are planned later.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: MUI 9 (existing; nothing new)
**Storage**: `localStorage["campaigns"]`: choices only, format unchanged
**Testing**: Vitest + Testing Library; data tests in `src/data/campaign.test.ts`; seeded simulation
**Target Platform**: browsers (GitHub Pages), phone and desktop
**Project Type**: client-side web application
**Performance Goals**: replay of 1,000 decisions well under 100 ms. Threads are a small map per member and one more
`when` key read in `fits`/`memberFits`.
**Constraints**: pure seeded engine, no hidden value shown, no odds before a choice, no felt thresholds, en/fr parity,
French agreement rules
**Scale/Scope**: 15 motifs (5 per kind) and about 60 personal scenes (4 families per kind, with motif variants where
it matters), plus aim and past phrases for the 40 goals and 42 secrets, in en and fr

## Constitution Check

- **I. Works Without AI**: threads, scenes and phrases are data. Pass.
- **II. Content Is Data**: motifs and fragment-to-motif maps go in `campaign.json`, texts in the locale files, all
  built by the Python builder outside the repo. Pass.
- **III. Everything Tested**: engine unit tests (`campaignThreads.test.ts`), data tests (graphs, parity, French, every
  fragment mapped), a simulation measuring SC-001, page tests (personal quest page, sheet chip, no progress rendered), and a
  compat fixture for rules 21. Pass.
- **IV. Validate External Inputs**: nothing new is stored. Links carry `rules` as before. Pass.
- **V. Client-Side Only**: pass.
- **VI. Keep It Simple**: no new scene engine. One `when` key, one effect, one replayed map, and rendering helpers.
  Pass.

Re-checked after design (research, data model, contract): no violation.

## Project Structure

### Documentation (this feature)

```text
specs/023-personal-stories-hidden-hand/
├── spec.md
├── plan.md
├── research.md          R1–R7 (stage 1)
├── data-model.md        Thread, motifs, effect, entry
├── quickstart.md
├── contracts/thread-content.md
└── tasks.md             (/speckit-tasks)
```

### Source Code (repository root)

```text
src/types/campaign.ts                  Thread, ThreadKind, ThreadState, ThreadChange; when.thread; Effect thread;
                                       Entry.thread; CampaignState.threads; tuning.threads
src/content/campaignThreads.ts         (new) threadFor (seeded kind, motif, figure), threadsAtStart / joinThread,
                                       threadFits, threadWeight, applyThread (progress, resolution draw), threadEnds,
                                       aimOf / pastOf phrases, threadLead
src/content/campaignPlot.ts            PLOT_RULES = 22, hasThreads
src/content/campaign.ts                threads at each arc start and on joining; when.thread in fits / memberFits /
                                       weightOf (WHEN_KEYS, MEMBER_KEYS); { thread } effect; endings on death, capture,
                                       leaving, retirement
src/content/campaignText.ts            {figure}, {aim}, {past} through peopleFor; threadLine after the roll
src/content/campaignQuest.ts           personal: PersonalQuestView[] (title, sentence, known, notebook, ending)
src/components/campaign/questJournal/  "Personal quests" section, selection, PersonalQuestPage (right page)
src/content/campaignEpilogue.ts        thread line per member (own stream), titles resolved:<kind>
src/content/campaignChronicle.ts       leads and thread ends under each arc
src/components/campaign/threadChip/    (new) ThreadChip: how a thread ended, in words (sheets)
src/data/content/campaign.json         motifs, fragment maps, tuning, personal scenes (builder)
src/data/locales/{en,fr}/campaign.json scene texts, threads.{figures,aims,pasts,leads,lines,epilogue,chip}
src/content/__fixtures__/campaigns-022-rules21.json   compat fixture
```

**Structure Decision**: single web app. A new engine module sits next to `campaignMarks.ts` and `campaignDefeat.ts`,
which follow the same pattern (replayed map plus effect plus `when` key).

## Stages

1. **Rules 22: personal quests** (this plan).
2. **Rules 23: camp conversations**: at a vigil or between two arcs, two free members may talk by the fire
   (`src/content/campaignCamp.ts`, eight `camp-<kind>-<n>` conversations on the spec 022 talk engine, research R8–R10,
   contract `contracts/camp-content.md`). Compat fixture `src/content/__fixtures__/campaigns-023-rules22.json`.
3. **Rules 24: the hidden hand**: planned after stage 2 merges.

## Complexity Tracking

No violation to justify.
