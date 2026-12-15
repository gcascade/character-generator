# Implementation Plan: Conversations and consequences

**Branch**: `claude/cool-keller-vpldvo` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/022-conversations-consequences/spec.md`

## Summary

Make the people met talk back, make loot real and defeats hurt. Conversations reuse the scene node graph: a
conversation is a situation whose nodes carry the other person's line and offer replies; most replies are `auto`
(no roll) and lead to the next node chosen by the reply and the person's mood; a few replies roll. Loot becomes a
`{ loot }` effect that draws gold or an item. Defeats draw graded consequences per member at the arc's end
(death, capture, loss, injury, affliction) with captives freed by later rescue scenes. Four stages, each its own
rules version and pull request; older arcs replay exactly through recorded fixtures.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19
**Primary Dependencies**: MUI 9, React Router 8 (existing; nothing new)
**Storage**: `localStorage["campaigns"]` (choices only; unchanged format, choices ≤ `MAX_OPTIONS`)
**Testing**: Vitest + Testing Library; data tests in `src/data/campaign.test.ts`; seeded simulations
**Target Platform**: Browsers (GitHub Pages), phone and desktop
**Project Type**: Client-side web application
**Performance Goals**: replay of 1,000 decisions well under 100 ms (conversations add decisions, not cost per step)
**Constraints**: pure seeded engine, no hidden value shown, no odds before a choice, no felt thresholds, en/fr parity
**Scale/Scope**: ~30 conversations (road and town), loot on ~40 options, defeat consequences on every climax

## Constitution Check

- **I. Works Without AI**: all conversations, loot and defeats come from data. Pass.
- **II. Content Is Data**: conversations live in `campaign.json` / locale files, built by the Python builder. Pass.
- **III. Everything Tested**: engine unit tests, data graph tests (every reply path ends), simulations, page tests,
  compat fixtures per rules version. Pass.
- **IV. Validate External Inputs**: stored choices still validated by zod; shared links carry `rules`. Pass.
- **V. Client-Side Only**: no backend. Pass.
- **VI. Keep It Simple**: no new engine for dialogue; the existing node graph plus `auto` outcomes, a mood-based
  `next`, and a new view. Pass.

Re-checked after design: no violation.

## Project Structure

### Documentation (this feature)

```text
specs/022-conversations-consequences/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/conversation-content.md
└── tasks.md
```

### Source Code (repository root)

```text
src/types/campaign.ts                 Result.nextBy, Situation.until / talk, Effect loot / clue told, defeat tuning
src/content/campaign.ts               rules gate, loot, mood-routed next, defeat consequences, captives
src/content/campaignPlot.ts           PLOT_RULES 15..18, hasLoot / hasTalk / hasTownTalk / hasHarshDefeats
src/content/campaignLoot.ts           (stage 1) lootFor: gold or item, rare now and then
src/content/campaignTalk.ts           (stage 2) conversation helpers: speaker, mood, reply kinds
src/content/campaignDefeat.ts         (stage 4) defeatConsequences, captives, rescue leads
src/content/campaignText.ts           clue told in full, loot lines, conversation lines, defeat lines
src/components/campaign/talkView/     (stage 2) TalkView: bubbles + reply list
src/data/content/campaign.json        content (builder)
src/data/locales/{en,fr}/campaign.json
src/content/__fixtures__/campaigns-022-rules<N>.json   compat fixtures, one per stage
```

**Structure Decision**: single web app; new engine modules next to the existing campaign ones.

## Stages

1. **Rules 15 — fixes, loot, clues told**: fix French agreements and the doubled period (all rules, text only);
   `{ loot }` effect on chest/cache/search successes (new `since: 15` option variants or effect rewrite gated by
   rules); a found clue's `found` sentence told in the outcome; stricter French test.
2. **Rules 16 — conversations on the road**: `talk` situations replace one-roll talk scenes for new arcs
   (`Situation.until` hides the old ones from new arcs); `Result.nextBy` routes by mood; `TalkView`.
3. **Rules 17 — conversations in town**: guild, temple, notable and merchant conversations with regard, price and
   door results.
4. **Rules 18 — harsh defeats and captives**: `defeatConsequences` at a lost climax; `captured` members; rescue leads
   and scenes; epilogue and chronicle lines; simulation measuring SC-005.

## Complexity Tracking

No violation to justify.
