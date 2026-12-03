# Implementation Plan: Campaign Mode

**Branch**: `018-campaign-mode` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/018-campaign-mode/spec.md`

## Summary

A new `/campaign` page plays an endless, choice-driven adventure for a company of one to six characters, composed
from saved and drawn characters.

- **Inputs only**: a campaign stores its seed, starting company, arcs (villain, goal, cast and recruit snapshots) and
  choices. A pure, seeded engine recomputes everything shown, like the arena's matches.
- **Rolls**: every test is one d100 with four outcomes (1–10 critical success, 91–100 critical failure, the chance in
  between). Each outcome is its own branch of a small graph of decisions.
- **Critical failures** leave dire states tied to the situation (body, standing, magic). They escalate on a second
  critical failure of the same family and have remedies.
- **Time**: days and seasons pass; supplies, fatigue and a villain's clock weigh on choices.
- **Roads and towns**: roads lead to named places, and towns offer buildings.
- **Company**: alignment tensions, recruits with a narrative reason, progress, item passives and errands change it.
- **Reading**: the tale types itself with the arena's narrator voices, portraits and a journal.
- **Cast**: side characters mix saved and generated ones on purpose.
- **Sharing and records**: arcs are shared by link (`#g1.`), the whole campaign is exported as a chronicle, an epilogue
  ends it, and saved characters keep a campaign record.
- **Reuse**: the arena's skills, checks, wounds, ailments, items, playback and chronicle helpers.
- **Delivery**: five playable stages (spec).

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

**Scale/Scope**: by the last stage about 80 situations (graphs of 1–4 decisions, four outcomes each), 8 bosses, 12
villains, 12 goals, 10 recruit situations, 20 items, 4 building kinds plus 6 notable ones; one page, a composition
screen and about twelve components; five delivery stages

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
    taleView/                        Typed text, voices, portraits
    decisionPanel/                   Options (situations, crossroads, towns, services) with ChanceBreakdown
    journal/                         The arc's entries
    chanceBreakdown/                 Chance and its modifiers
    outcomeView/                     Who acted, roll, result, consequences
    bossFight/                       Enemy move + answers, step by step
    companySheet/                    Members and company: status, wounds, ailments, dire states, fatigue, hunger,
                                     items, progress, revealed secrets; gold, supplies, reputation, date
    castPanel/                       Side characters, roles, attitudes, save to My collection
    recruitOffer/                    Accept / decline a newcomer
    campaignRecord/                  Record on character pages
    epilogue/                        What becomes of each member
  data/content/campaign.json         Scenes, bosses, villains, goals, recruits, items, tuning
  data/locales/{en,fr}/campaign.json Texts
```

**Structure Decision**: same layout as the arena (pure engine in `src/content`, data in `src/data`, one context, one
page, components per area).

## Complexity Tracking

No violation to justify.
