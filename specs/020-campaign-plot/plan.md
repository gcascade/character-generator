# Implementation Plan: Campaign Plot

**Branch**: `020-campaign-plot` (work happens on `claude/cool-keller-vpldvo`) | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/020-campaign-plot/spec.md`

## Summary

Each arc becomes one story in three acts (lead, hunt, confrontation) laid over the existing arc engine. The act
boundaries, clues, weather, adversary moves and new consequences are all **derived during replay** from the seed and
the choices, like everything else in the campaign. The only stored addition is a number on each arc, `rules`, which
says which plot rules the arc was started with: arcs started before this feature (no `rules`) replay exactly as they
were told, and each delivery stage raises `PLOT_RULES` so that an arc keeps the rules it began with.

A pure "quest view" (`questOf`) turns the state into words for the trail, the quest journal, the shared arc and the
chronicle. Exit and leaving lines are text added to the content and rendered for every arc, old and new, since they
change no decision. The play page is rebuilt last, following the frozen layout (game bar, trail, book-page scene,
choice cards, party frames and sheet, quest journal, minimap, phone tab bar, keys).

Delivery in six stages, each its own pull request (merged after green CI, as before):

| Stage | Content                                                                                                           | Rules       | Stories                       |
| ----- | ----------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------- |
| 1     | Acts, act announcements, vigil skeleton, simple trail, compatibility (`Arc.rules`, fixtures)                      | 1           | US1, US2 (trail), US8         |
| 2     | Clues, point of no return, endings by clues, clue seals on the trail, knowledge in the journal (no mark on cards) | 2           | US3, US2                      |
| 3     | Exit and leaving lines (all scenes), richer narration (3–5 lines), weather and time of day                        | 3           | US4, US11                     |
| 4     | Schemes, lieutenants, adversary moves, returning adversaries, six new adversaries, dialogues                      | 4           | US5, US10                     |
| 5     | New consequences (lasting injuries, debts, favours, town standing, rivals, omens) and 60+ new scenes              | 5           | US6                           |
| 6     | The chosen game-like layout, visible consequences, keyboard                                                       | (no change) | US7, US9, US12, US2 (journal) |

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19

**Primary Dependencies**: MUI 9 (Drawer, Dialog, Tabs, BottomNavigation, Tooltip through `HintChip`), no new dependency

**Storage**: `localStorage["campaigns"]` unchanged in shape and version; arcs gain an optional `rules` number (zod,
clamped to `0..PLOT_RULES`). Nothing else is stored: acts, clues, moves, weather and consequences are replayed.

**Testing**: Vitest + jsdom + Testing Library; content tests (`src/data/campaign.test.ts`) for exits, leavings, parity
and French rules; simulations over 1,000 arcs (`campaign.plot.sim.test.ts`); replay fixtures of pre-feature campaigns
(`campaign.compat.test.ts`); words-only render tests (no digit) for the trail, the journal and every new screen.

**Target Platform**: browsers (GitHub Pages), phone (390 px) and desktop (1280 px), light and dark

**Project Type**: single-page web application

**Performance Goals**: replay of 1,000 decisions well under 100 ms (SC-008, today's limit, measured in the existing
perf test); `questOf` under 1 ms; animations under 600 ms

**Constraints**: deterministic (every new draw on its own seed key), no digit on the trail, journal and new screens
(day numbers in the notebook excepted), nothing about odds before a choice, hidden gauges never rendered, theme tokens
only, WCAG AA, reduced motion respected, French rules (U+202F, no placeholder after an elidable word)

**Scale/Scope**: ~10 new engine helpers, one new module per concern (`campaignPlot.ts`, `campaignQuest.ts`,
`campaignSky.ts`, `campaignAdversary.ts`, `campaignMarks.ts`), ~12 new components (stage 6), content: exit lines for
139 scenes × 4 outcomes, leaving lines, 60+ new scenes, 6 new adversaries, schemes/lieutenants/clues for 18, in two
languages (Python builder outside the repo)

## Constitution Check

| Principle                    | Status                                                                                                                                                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I. Works Without AI          | Pass: all plot content comes from `src/data/`; no AI path is added.                                                                                                                                                                                          |
| II. Content Is Data          | Pass: acts, clues, schemes, lieutenants, moves, weather, exits, leavings and new scenes live in `campaign.json` and the locale files; tuning in `campaign.json` `tuning`; UI strings in `ui.json`. Gendered text uses the existing `{{m\|f\|n}}` selections. |
| III. Everything Tested       | Pass: unit tests per helper, simulations for SC-001/002/004/005/010, compatibility fixtures for SC-007, content tests, a test + story for every new component.                                                                                               |
| IV. Validate External Inputs | Pass: `Arc.rules` validated and clamped by zod in storage and in `#g1.` links; nothing else new is read from outside.                                                                                                                                        |
| V. Client-Side Only          | Pass: pure functions and React; no network.                                                                                                                                                                                                                  |
| VI. Keep It Simple           | Pass with one justified addition (see Complexity Tracking): a per-arc rules number gates new behaviour instead of a migration. No library for animations (CSS keyframes) or keys (one hook).                                                                 |

Re-check after design: still passing. Storage shape and link prefix unchanged (one optional element each).

## Project Structure

### Documentation (this feature)

```text
specs/020-campaign-plot/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── plot-engine.md        engine functions, decisions, announcements, seed keys
│   ├── quest-view.md         questOf: the words shown by trail, journal, shared arc, chronicle
│   ├── share-link-g1.md      addendum: the arc entry's optional `rules` element
│   └── play-page.md          layout, components, keys, animations (stage 6)
├── checklists/requirements.md
├── mockups/                  frozen layout (d-main, d-journal, d-sheet, d-map, p-main)
└── tasks.md                  (/speckit-tasks)
```

### Source Code (repository root)

```text
src/types/campaign.ts                     Act, Clue, Move, Vigil, Sky, Mark types; Arc.rules; state additions; Decision kinds
src/content/campaign.ts                   acts in stageAt/drawSituation, vigil and point-of-no-return decisions, hooks for clues,
                                          moves, sky modifiers, marks; rules gates (`rulesOf(campaign, arc)`)
src/content/campaignPlot.ts (+ test)      PLOT_RULES, rulesOf, actPlan (seeded act boundaries), actOf, vigil helpers
src/content/campaignClues.ts (+ test)     cluesFor (seeded per arc), clue effects, confrontation modifiers, ending by clues
src/content/campaignSky.ts (+ test)       skyOf (time of day + weather by season), sky modifiers
src/content/campaignAdversary.ts (+ test) schemeStage, lieutenants, movesFor, returning adversaries
src/content/campaignMarks.ts (+ test)     lasting injuries, debts, favours, town standing, rivals, omens
src/content/campaignQuest.ts (+ test)     questOf(campaign, state, locale): words for trail, journal, share, chronicle
src/content/campaignText.ts               exit and leaving lines, sky lines, act and move lines, dialogue lines
src/content/campaignChronicle.ts          acts, clues, quest, marks in Markdown and HTML
src/content/campaignEpilogue.ts           injuries, debts, rivals, the adversary's fate
src/content/storedCampaigns.ts            arc `rules` (optional, clamped)
src/content/share.ts                      arc entry's optional `rules` element (g1)
src/content/campaign.plot.sim.test.ts     1,000 arcs: acts, vigils, point of no return, clues, consequences, sky
src/content/campaign.compat.test.ts       pre-feature campaigns replay to the same journal (fixtures)
src/content/__fixtures__/campaigns-pre-020.json   inputs + journal digests recorded before stage 1
src/data/content/campaign.json            tuning (acts, clues, sky, moves, marks), situations (`acts`, `since`, clue/lieutenant/
                                          mark effects), villains (scheme, lieutenants, places, clues, moves)
src/data/locales/{en,fr}/campaign.json    exits, leavings, act lines, vigil lines, clue texts, schemes, lieutenants, moves,
                                          sky lines, dialogues, marks, new scenes, new adversaries
src/data/locales/{en,fr}/ui.json          campaign.quest.*, campaign.vigil.*, campaign.act.*, campaign.hud.*, campaign.keys.* …
src/data/campaign.test.ts                 exits for every outcome, leavings, parity, French rules, gated content
src/components/campaign/trail/            Trail (stage 1 simple, stage 6 painted path + seals)
src/components/campaign/vigilPanel/       VigilPanel (talk, watch, camp) – stage 1, restyled in stage 6
src/components/campaign/decisionPanel/    point of no return (stage 2), dialogue bubbles (stage 4)
src/components/campaign/gameBar/          GameBar (stage 6)
src/components/campaign/scenePage/        ScenePage: painted header, folded previous scene, drop cap, seal, exit, leaving (stage 6)
src/components/campaign/choiceCards/      ChoiceCards (stage 6)
src/components/campaign/partyFrames/      PartyFrames + CharacterSheet drawer (stage 6)
src/components/campaign/questJournal/      QuestJournal (quests, tale, encounters, company tabs) (stage 6)
src/components/campaign/miniMap/          MiniMap (+ phone medallion) reusing mapOf (stage 6)
src/components/campaign/tabBar/           phone TabBar with the "new" dot (stage 6)
src/hooks/useCampaignKeys.ts (+ test)     1–9, J, M, C, Escape (stage 6)
src/pages/campaign/Campaign.tsx           play page assembled from the above (stage 6)
test/stubs/Campaign.stubs.ts              actCampaign(act), clueCampaign(found), vigilCampaign(), marksCampaign()
```

**Structure Decision**: follows the campaign's existing layout: pure engine modules in `src/content/`, one component
per folder in `src/components/campaign/`, content in `src/data/`. `campaign.ts` (3,100 lines) gets only the hooks; new
logic lives in the new modules so that it stays reviewable.

## Stage outlines

Each stage ends with: tests, typecheck, lint, build, build-storybook green; CLAUDE.md section updated; small
screenshots (desktop and phone) for the maintainer; PR, CI, squash merge, sync.

1. **Acts and vigils** (rules 1). `actPlan` splits the arc's situations: lead ≥ 2, hunt ≥ 2, confrontation = the
   climax. Act changes play a vigil (talk, watch, camp: tend or mend), the act announcement (every voice), then the
   next act's first situation. Boss climaxes are the confrontation; roaming bosses only in the hunt. The simple trail
   (act name, title, sentence, lair) goes above the tale; the chronicle and the shared arc tell the acts. Fixtures of
   pre-feature campaigns are recorded first, then `Arc.rules` gates everything.
2. **Clues and the point of no return** (rules 2). 3–4 clues per arc from the adversary's list; clue effects on
   existing investigation, discovery and social outcomes (no-ops under older rules), new clue scenes for every kind;
   the point of no return (strike now / prepare more, at most twice); confrontation modifiers and opened options;
   endings by clues; "study a clue" at the vigil; seals on the trail; quest section in the Journal.
3. **Transitions, narration, sky** (rules 3 for the sky; text for every arc). Exit lines per scene and outcome (option
   overrides where the option changes the meaning), leaving lines per scene with fallbacks per place kind and person,
   vague outcome lines rewritten (the miller as reference), a setting line per scene; time of day and weather per
   scene, their modifiers (words in the scene, source `sky` after the roll).
4. **The adversary** (rules 4). Schemes in three stages following acts and clock; 1–2 lieutenants with fates; a move
   between acts and on each "prepare more"; returning adversaries; six new adversaries; dialogue scenes with the cast.
5. **Lasting consequences** (rules 5). Marks: lasting injuries, debts, favours, town standing, rivals, omens; each
   with its scenes, its way back, its place on the sheet/journal and in the epilogue; 60+ new scenes in total (counted
   with stages 2 and 4).
6. **The play page**. The frozen layout, components above, visible consequences (CSS keyframes, reduced motion),
   keyboard hook, phone tab bar; the folded sections and the toolbar move into the game bar and the journal.

## Complexity Tracking

| Addition                                                  | Why Needed                                                                                                 | Simpler Alternative Rejected Because                                                                                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Arc.rules` and gates in the engine (`rulesOf(...) >= n`) | FR-030 / SC-007: arcs started before each stage must replay as told, while the feature lands in six stages | A storage migration cannot rewrite choices for a different story; changing behaviour for every arc (as stages of spec 018 did) breaks the requirement |
| `since` on new situations                                 | New scenes must not change the draws of older arcs                                                         | Freezing a copy of the content per stage would duplicate thousands of lines                                                                           |
