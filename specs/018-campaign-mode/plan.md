# Implementation Plan: Campaign Mode

**Branch**: `018-campaign-mode` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/018-campaign-mode/spec.md`

## Summary

A new `/campaign` page plays an endless, choice-driven adventure for a company of one to six characters. A campaign
is stored as its inputs (seed, starting company, arcs with their cast and recruits, choices made); everything shown
(chapters, rolls, outcomes, the company's state) is recomputed by a pure, seeded engine, like the arena's matches.
The engine reuses the arena's skills (`rollSkills`, `check`, d100 roll-under), wounds, ailments and items, and adds
campaign scenes, boss fights in steps, villains, goals, recruit scenes and campaign-only items with passives, all as
data in both languages. A composition screen builds a company from saved characters and drawn ones. Cast side
characters mix saved and generated ones on purpose. Arcs can be shared by link (`#g1.`), the whole campaign exported
as a chronicle, and saved characters keep a campaign record on their page.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19

**Primary Dependencies**: MUI 9, React Router 8, zod, in-house i18n; no new dependency

**Storage**: `localStorage["campaigns"]` (inputs only, `{ version: 1, campaigns }`), `localStorage["campaignRecords"]`

**Testing**: Vitest + Testing Library; 1,000-arc simulation tests; data tests for both locales and French rules

**Target Platform**: static site on GitHub Pages, modern browsers, phone widths

**Project Type**: single-page web application (client only)

**Performance Goals**: a chapter resolves instantly; replaying a 300-chapter campaign on load stays under 100 ms

**Constraints**: works without AI; deterministic given the inputs; old campaigns keep loading when content is added
(unknown scene or item ids are replaced, like fragment slugs); French agreement rules

**Scale/Scope**: about 80 scenes, 8 boss fights, 12 villains, 12 goals, 10 recruit scenes, 20 campaign items at first;
one new page with a composition screen and about ten components

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check |
| --- | --- |
| I. Works Without AI | Pass: all content comes from data; AI writing is out of scope (spec assumptions). |
| II. Content Is Data | Pass: scenes, bosses, villains, goals, recruits and items in `src/data/content/campaign.json`, texts in `src/data/locales/<locale>/campaign.json`, gender by selections and per-actor placeholders as in the arena. |
| III. Everything Tested | Pass: every component gets a test and a story; the engine gets unit tests and 1,000-arc invariant tests (quickstart). |
| IV. Validate External Inputs | Pass: stored campaigns, records and `#g1.` links are parsed with zod; unknown ids are repaired. |
| V. Client-Side Only | Pass: localStorage and URL fragments only. |
| VI. Keep It Simple | Pass: the arena's skills, checks, wounds, ailments, items, chronicle and download helpers are reused; the engine is a pure step function; no new library. |

Re-check after design: still passes (data-model.md, contracts/).

## Project Structure

### Documentation (this feature)

```text
specs/018-campaign-mode/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1: stored campaign, engine state, content data
├── quickstart.md        # Phase 1: validation guide
├── contracts/
│   ├── ui.md            # Pages, components, interactions
│   └── share-link-g1.md # Arc share link format
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
  types/campaign.ts                  Campaign inputs, engine state, chapter views
  content/campaign.ts                Engine: startState, nextChapter, resolve (pure, seeded), replay, endings
  content/campaignCast.ts            Cast building (saved + generated mix), attitudes
  content/campaignText.ts            Scene and outcome rendering per locale (reuses fillActorText rules)
  content/campaignChronicle.ts       Chronicle (Markdown, printable HTML), reusing arenaChronicle helpers
  content/storedCampaigns.ts         zod parsing of localStorage["campaigns"]
  content/storedCampaignRecords.ts   Records per saved character
  content/campaignShare.ts           #g1. links
  contexts/CampaignContext.tsx       Campaigns list, current campaign, actions (choose, recruit, retire, save cast)
  hooks/useCampaign.ts
  pages/campaign/Campaign.tsx        List + new campaign; play view at /campaign/:id; shared view at /campaign#g1.
  components/campaign/
    partyComposer/                   Compose a company (saved + drawn, balance, load/save party)
    campaignList/                    Campaigns with title, company, progress, status
    chapterView/                     Scene text, options with ChanceBreakdown
    chanceBreakdown/                 Chance and its modifiers
    outcomeView/                     Who acted, roll, result, consequences
    bossFight/                       Enemy move + answers, step by step
    companySheet/                    Members: condition, wounds, ailments, items, skills progress, revealed secrets
    castPanel/                       Side characters, roles, attitudes, save to My collection
    recruitOffer/                    Accept / decline a newcomer
    campaignRecord/                  Record on character pages
  data/content/campaign.json         Scenes, bosses, villains, goals, recruits, items, tuning
  data/locales/{en,fr}/campaign.json Texts
```

**Structure Decision**: same layout as the arena (pure engine in `src/content`, data in `src/data`, one context, one
page, components per area).

## Complexity Tracking

No violation to justify.
