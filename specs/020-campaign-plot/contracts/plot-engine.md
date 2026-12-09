# Contract: Plot Engine

Pure functions in `src/content/`, all deterministic from the campaign's seed and choices. The UI and the chronicle only
read their results; nothing here is stored except `Arc.rules`.

## Rules and acts — `campaignPlot.ts` [stage 1]

| Function                 | Returns                                                                                                                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PLOT_RULES`             | Current rules number (1 after stage 1, then 2…5). New arcs are stamped with it.                                                                                                    |
| `rulesOf(campaign, arc)` | `campaign.arcs[arc]?.rules ?? 0`                                                                                                                                                   |
| `actPlan(seed, arc)`     | `{ huntAt, confrontAt }`: turns where the hunt and the confrontation begin (`${seed}:acts:${arc}`); `huntAt ≥ leadMin`, `confrontAt − huntAt ≥ huntMin`, `confrontAt = length − 1` |
| `actOf(state)`           | `state.act` (`undefined` under rules 0)                                                                                                                                            |

Engine hooks in `campaign.ts`: `stageAt` reads the act for rules ≥ 1; `drawSituation` filters by act (`acts` or the
default mapping) and by `since`; `finishSituation` plays the act change (vigil → move → announcement) instead of a
crossroads when an act ends; `step` handles the `watch`, `camp` and `noReturn` decisions.

## Seed keys (new streams only; existing keys unchanged)

| Key                           | Use                                           | Stage |
| ----------------------------- | --------------------------------------------- | ----- |
| `${seed}:acts:${arc}`         | act boundaries                                | 1     |
| `${seed}:vigil:${arc}:${act}` | the talk (pair, bond or secret)               | 1     |
| `${seed}:clues:${arc}`        | the arc's clues                               | 2     |
| `${seed}:sky:${arc}:${turn}`  | time of day and weather                       | 3     |
| `${seed}:leave:${index}`      | leaving-line variant                          | 3     |
| `${seed}:move:${arc}:${n}`    | the adversary's n-th move in the arc          | 4     |
| `${seed}:lieutenant:${arc}`   | which lieutenant comes first                  | 4     |
| `${seed}:marks:${index}`      | mark variants (injury, creditor, rival, omen) | 5     |

Rolls (watch, confrontation) go through `campaignDice.stream` like every roll, so tests can mock them.

## Clues — `campaignClues.ts` [stage 2]

| Function                                              | Returns                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| `cluesFor(campaign, arc)`                             | `Clue[]` (3–4, `weakness` first), `[]` under rules < 2        |
| `foundClues(state)` / `unknownClues(campaign, state)` | ids, in the arc's order                                       |
| `clueModifiers(campaign, state, option)`              | `Modifier[]` with sources `clue:<kind>` and `clues` (missing) |
| `clueOpens(campaign, state, option)`                  | whether `needs.clue` is met                                   |
| `endingWithClues(ending, campaign, state)`            | the ending adjusted by clues (R4)                             |

## Point of no return [stage 2]

`noReturnDecision(state)` → `{ kind: 'noReturn', options: [strike, prepare] }`; `prepare.available` is false after
`prepareMax`. Choosing `prepare`: `passDays(prepareDays)`, villain clock `+prepareVillain`, a move (stage 4),
`state.prepared += 1`, then one hunt situation; then the decision again.

## Sky — `campaignSky.ts` [stage 3]

`skyOf(campaign, state)` → `Sky`; `skyModifiers(sky, skill)` → `Modifier[]` (source `sky`), applied for rules ≥ 3 and
outside town buildings.

## Adversary — `campaignAdversary.ts` [stage 4]

| Function                            | Returns                                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `schemeStage(state)`                | 0, 1, 2 (by act)                                                                         |
| `lieutenantsOf(campaign, arc)`      | ids with fates from the state                                                            |
| `moveFor(campaign, state)`          | the next `MoveId` (seeded), applied by `applyMove`                                       |
| `drawArc(seed, n, previous, foes?)` | as today, with escaped villains weighed ×`returnWeight` when `foes` is given (rules ≥ 4) |

## Marks — `campaignMarks.ts` [stage 5]

`applyMark(ctx, effect)`, `marksOf(state)`, `markFits(state, when)`, `markWeight(state, situation)`,
`limpDays(state, destination)`, `standingOf(state, place)` (word: welcome, neutral, cold, barred).

## Narration — `campaignText.ts` [stages 1, 3, 4]

| Function                                           | Returns                                                           |
| -------------------------------------------------- | ----------------------------------------------------------------- |
| `actLine(campaign, state, act, voice, locale)`     | the act announcement                                              |
| `vigilLines(campaign, entry, locale)`              | the talk, watch and camp lines                                    |
| `exitLine(situationId, optionId, outcome, locale)` | the exit (option override first) [3]                              |
| `leavingLine(campaign, state, entry, locale)`      | the leaving line (scene's `leave`, else the fallback by kind) [3] |
| `settingLine(sky, place, locale)`                  | the setting line [3]                                              |
| `dialogueOf(campaign, entry, locale)`              | `{ speaker: 'npc' \| memberId, text }[]` or `undefined` [4]       |

## Invariants (tested over 1,000 arcs)

- Rules ≥ 1: acts in order lead → hunt → confrontation; each act has ≥ 1 situation, lead and hunt ≥ 2; every
  confrontation situation comes after `act-confrontation`; a vigil precedes each act change; arc length unchanged.
- Rules ≥ 2: the point of no return precedes every confrontation; `prepare` ≤ 2; ≥ 1 clue in 80 % of arcs, all clues
  in ≥ 15 %; mean confrontation chance with all clues ≥ 15 points above none.
- Rules ≥ 3: every scene has a sky fitting its season; sky modifiers only where the scene's setting names them.
- Rules ≥ 4: each arc names a lieutenant before its confrontation and tells ≥ 1 move; beaten lieutenants never return.
- Rules ≥ 5: every mark kind appears and comes back at least once.
- Rules 0: fixtures replay to the same journals.
- 1,000 decisions replay in under 100 ms.
