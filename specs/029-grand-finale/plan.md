# Implementation Plan: The grand finale, stage 1

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: spec 029, stage 1 (the first last story, the letters that lead to it, the understanding, the last road, one return per story).
The plot itself is in [finale.md](./finale.md) (spoilers).

## Summary

A last story is a written story (spec 028) marked `finale`. The written-story engine tells it; what is new is how the company gets
there. From rules 43 on, each story's letter is found more surely, a letter left behind catches up with the company between two arcs,
and several letters lead, by a graded draw, to an **understanding**, told once and kept in the journal. Only then may an arc's end offer
a third way: the last road. The finale never goes cold, takes its time, and visits the places of the stories told in this campaign.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19 · **Dependencies**: none new · **Storage**: `localStorage["campaigns"]`,
unchanged shape (the finale is an ordinary `Arc`) · **Testing**: Vitest, Testing Library, Storybook · **Constraints**: replay of 1,000
decisions under 100 ms; arcs begun under rules ≤ 42 replay exactly; no number, threshold or certainty shown to the player.

## Constitution Check

| Principle                     | Gate                                                                                   | Status |
| ----------------------------- | -------------------------------------------------------------------------------------- | ------ |
| Content without AI, bilingual | every text in `en` and `fr`, same placeholders and conditions (data tests)             | pass   |
| Tested                        | unit, page and simulation tests; the rules 42 fixture is recorded before the engine    | pass   |
| Persistence local, compatible | no new stored field; unknown arcs handled as today                                     | pass   |
| Simplicity                    | no second story engine: one flag on `Story`, one option on `arcEnd`, two announcements | pass   |

## Project Structure

```text
src/content/campaignFinale.ts          letters brought, understanding, the last road, which finale (new)
src/content/campaignStory.ts           finales kept out of `untold`; opening of a finale (places visited drawn)
src/content/campaignPace.ts            a finale never goes cold; its own pace
src/content/campaignVigil.ts           `handHint`: letters found at a story's end (rules ≥ 43)
src/content/campaign.ts                arc end option `last`; the arc it draws
src/content/campaign{Hand,Book,Closing,Epilogue,Facts,Intros,Quest}.ts   a finale's adversary in words
src/data/content/stories.json, src/data/locales/*/stories.json           the finale, its villain, its texts
src/components/campaign/decisionPanel/DecisionPanel.tsx                  the third way at an arc's end, confirmed
```

**Structure Decision**: one new engine module, within the import cycle of `campaign.ts` (no module-level value calls into it).
