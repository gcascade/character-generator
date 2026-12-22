# Implementation Plan: Campaign endings and legacy

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/026-campaign-endings-legacy/spec.md`

## Summary

Three stages, each its own pull request and playable alone.

1. **The last act and the epilogue** (`PLOT_RULES = 34`): ending a campaign opens a short closing sequence (evening,
   farewell, what the company holds, its future), replayed like any other decision; a lost company gets an aftermath.
   The epilogue becomes chapters built from facts the state already holds.
2. **The legacy** (`PLOT_RULES = 35`): a new arc takes a small snapshot of traces from finished campaigns; trace scenes,
   town lines and returning adversaries tell them.
3. **The closed book** (rendering only): a finished campaign opens on its epilogue; the list tells how each one ended.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: MUI 9, React Router 8, zod; no new dependency
**Storage**: `localStorage["campaigns"]`, inputs only. Stage 1 adds nothing (a reserved choice value); stage 2 adds an
optional `legacy` list to each arc
**Testing**: Vitest + Testing Library; recorded fixtures; simulations; data and French tests
**Target Platform**: browsers, phone and desktop (GitHub Pages)
**Project Type**: single-page web app, client side only
**Performance Goals**: the 1,000-decision replay budget holds, unchanged; an epilogue is composed in a few milliseconds
**Constraints**: seeded and pure engine; older arcs replay exactly; no odds, digits, thresholds or secrets shown
**Scale/Scope**: about 12 farewells, 5 settings, 10 decisions' options, 20 kinds of epilogue facts with 4–8 texts each,
about 20 trace scenes; every text in English and French

## Constitution Check

| Principle                    | This feature                                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| I. Works without AI          | All texts come from `src/data/`. ✅                                                            |
| II. Content is data          | Closings, facts, traces and tuning live in the campaign JSON (Python builder outside repo). ✅ |
| III. Everything tested       | Engine tests, simulations (SC-001, 003–006), fixtures, component tests and stories. ✅         |
| IV. Validate external inputs | `Arc.legacy` is validated by zod in storage and in links; a broken trace is dropped alone. ✅  |
| V. Client side only          | Traces come from this browser only; a link never carries another campaign's id. ✅             |
| VI. Keep it simple           | Reuses decisions, conversations, asides, `happens`/`rising`, announcements, `replay`. ✅       |

No violation; the post-design check is unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/026-campaign-endings-legacy/
├── spec.md
├── plan.md            # this file
├── research.md        # R1–R11 decisions
├── data-model.md      # new fields, facts, traces, tuning
├── contracts/share-link-g1.md   # optional `legacy` element of an arc
├── quickstart.md      # validation guide
└── checklists/requirements.md
```

### Source Code (repository root)

```text
Stage 1
src/content/campaignClosing.ts       new: opening the last act, its steps, the farewell pair, the aftermath
src/content/campaignFacts.ts         new: what the epilogue may tell, weighed, without words
src/content/campaignEpilogue.ts      epilogueChapters: the facts in words; member paragraphs kept
src/content/campaign.ts              CLOSE choice, arcEnd → last act, `closing` decisions, retire
src/content/campaignPlot.ts          PLOT_RULES = 34, hasLastAct
src/components/campaign/epilogueView/   new: chapters (page, Journal, SharedArc)
src/components/campaign/gameBar/        ending asks for a confirmation dialog
src/pages/campaign/Campaign.tsx         last act steps and epilogue
src/content/campaignChronicle.ts        last act and chapters in exports

Stage 2
src/content/campaignLegacy.ts        new: tracesOf (finished campaign → traces), tracesFor (choice for an arc)
src/content/campaign.ts / campaignStart.ts   legacy on new arcs, drawTrace (aside), drawArc with escaped adversaries
src/content/campaignVisit.ts         a town that remembers
src/content/storedCampaigns.ts, share.ts     Arc.legacy schemas
src/contexts/CampaignContext.tsx     finished campaigns handed to start and choose
src/components/campaign/traceChip/      new: where a trace comes from, with a link when it still exists

Stage 3
src/components/campaign/closedBook/     new: cover, then tabs (Epilogue, Tale, Map, People, Company)
src/components/campaign/campaignList/   finished campaigns apart, how each ended
```

**Structure Decision**: existing single-project layout. New rules live in new modules; only the hooks go into
`campaign.ts`, whose hot path (drawing scenes) is left alone.

## Risks

- **Truthfulness of the epilogue**: every fact is read from the state by one function each and tested against
  simulated campaigns (dead or gone people, unmasked or hidden traitors).
- **Repetition between campaigns** (SC-006): common facts, member fates first, need the most variants; measured.
- **Replay time**: traces are only looked at when the arc has some, and are drawn on their own stream.

## Complexity Tracking

None.
