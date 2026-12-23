# Implementation Plan: Final confrontations and storied relics

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/027-final-confrontations-relics/spec.md`

## Summary

Three stages, each its own pull request and playable alone.

1. **A confrontation of their own** (`PLOT_RULES = 37`): the thirteen ordinary adversaries without one, and the three
   masterminds, get a written confrontation (an approach, four grounds, a chase), a manner of fighting and their own
   words for each fate. The first time an adversary is faced, it is always there.
2. **What was prepared** (`PLOT_RULES = 38`): clues, people, lieutenants' fates, debts and towns play a part on the spot;
   the five boss fights are brought to the same shape.
3. **Storied relics** (`PLOT_RULES = 39`): relic stories told apart like personal quests, their choice, their traces.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: MUI 9, React Router 8, zod; no new dependency
**Storage**: `localStorage["campaigns"]`, inputs only; stage 1 adds nothing to it nor to links
**Testing**: Vitest + Testing Library; recorded fixtures; simulations; data and French tests
**Target Platform**: browsers, phone and desktop (GitHub Pages)
**Project Type**: single-page web app, client side only
**Performance Goals**: the 1,000-decision replay budget holds, unchanged
**Constraints**: seeded and pure engine; older arcs replay exactly; no odds, digits, thresholds or secrets shown
**Scale/Scope**: stage 1: sixteen confrontations of about seventy texts each, in English and French

## Constitution Check

| Principle                    | This feature                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| I. Works without AI          | All texts come from `src/data/`. ✅                                                                     |
| II. Content is data          | Confrontations live in their own JSON files, merged with the campaign's; manners are tuning data. ✅    |
| III. Everything tested       | Fixture, engine tests, a simulation (SC-001, 003, 005), data and French tests over the merged texts. ✅ |
| IV. Validate external inputs | Nothing new is stored or shared in stage 1. ✅                                                          |
| V. Client side only          | Unchanged. ✅                                                                                           |
| VI. Keep it simple           | The duel engine is kept: new scenes, a filter, weights and one more action. ✅                          |

No violation; the post-design check is unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/027-final-confrontations-relics/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
└── checklists/requirements.md
```

### Source Code (repository root) — stage 1

```text
src/data/content/confrontations.json              new: the sixteen scenes, and each adversary's manner
src/data/locales/{en,fr}/confrontations.json      new: their texts, lines in the fight, fates
src/content/data.ts                               merges them into CAMPAIGN and CAMPAIGN_TEXTS
src/content/campaignPlot.ts                       PLOT_RULES = 37, hasOwnConfrontation
src/content/campaignLair.ts                       confrontationOf, facedBefore, the way to a lair
src/content/campaign.ts                           the climax's draw
src/content/campaignDuel.ts, campaignFight.ts     manner weights, the `lair` action, the chase node
src/content/campaignText.ts, campaignTextNarrator.ts   own exchanges, own lines, fates
```

### Source Code (repository root) — stage 2

```text
src/content/campaignPrepared.ts                   new: the hidden arrival, lieutenants, those who step in
src/content/campaignPlot.ts                       PLOT_RULES = 38, hasPrepared
src/content/campaign.ts, campaignFight.ts         when they are called; campaignLair.ts: boss fights replaced
src/content/campaignClues.ts                      hidden help replaced by what is seen
src/content/campaignTextNarrator.ts               preparedLine
src/data/content/, src/data/locales/{en,fr}/      five more confrontations, `way` nodes, `prepared` texts
```

### Source Code (repository root) — stage 3

```text
src/content/campaignRelics.ts                     new: finding, telling, choosing, losing, the state of each relic
src/data/content/relics.json, src/data/locales/{en,fr}/relics.json   new: twelve relics, their scenes and words
src/content/campaignPlot.ts                       PLOT_RULES = 39, hasRelics
src/content/campaign.ts, campaignOutcome.ts, campaignCosts.ts, campaignVisit.ts   when it is drawn, given, taken
src/content/campaignPrepared.ts, campaignLegacy.ts   in the confrontation, and in a later campaign
src/content/campaignQuest.ts, campaignFacts.ts, campaignEpilogue.ts, campaignChronicle.ts   journal and endings
src/components/campaign/                          questJournal, companySheet, characterSheet, sharedArc, closedBook
```

## Complexity Tracking

None.
