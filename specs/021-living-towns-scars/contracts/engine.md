# Contract: engine (spec 021)

Pure functions over `(campaign, state)`, replayed. Rules gates: each behaviour runs only when
`rulesOf(campaign, state.arc) ≥` its level; below it, the code path of spec 020 runs unchanged.

## Seed keys (new)

| Key                               | Use                                                | Rules |
| --------------------------------- | -------------------------------------------------- | ----- |
| `${seed}:lead:${arc}:${turn}`     | does the lead end now                              | 6     |
| `${seed}:cold:${arc}:${turn}`     | does the trail go cold now                         | 6     |
| `${seed}:duel:${arc}:${n}`        | adversary action after exchange n                  | 7     |
| `${seed}:fate:${arc}`             | victory fate among the villain's `fates`           | 7     |
| `${seed}:cost:${index}`           | cost kind and item for entry `index`               | 8     |
| `${seed}:affliction:${index}`     | affliction kind gained at entry `index`            | 9     |
| `${seed}:ruler:${town}`           | the town's ruler (or none), per campaign           | 10    |
| `${seed}:ruler:${town}:${n}`      | the ruler after the n-th fall                      | 10    |
| `${seed}:tie:${arc}`              | whether, and which ruler, the adversary is tied to | 10    |
| `${seed}:townscene:${index}:${b}` | town scene drawn in building `b`                   | 10    |

## Pace — `src/content/campaignPace.ts` (rules 6)

| Function                    | Returns                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------- |
| `startPace()`               | a fresh `Pace` at arc start                                                               |
| `notePace(state, entry)`    | updates `run`, `stale`, `knowledge`, `clock` after an entry (mutates the replay copy)     |
| `schemeStage(pace)`         | 0–3 from `clock` and `tuning.pace.schemeAt`                                               |
| `canStrike(pace, state)`    | true when `knowledge ≥ strikeKnowledge` and the last offer is `strikeEvery` scenes behind |
| `paceStep(campaign, state)` | `'go' \| 'hunt' \| 'strikeOffer' \| 'forced' \| 'cold'` after a finished scene            |

`finishSituation` calls `paceStep` instead of comparing `turn` with `length` for rules ≥ 6. `'forced'` tells
`announce-scheme-complete`; `'cold'` ends the arc with `ending: 'cold'`, fate `escaped`, `announce-trail-cold`.
`questOf(...).progress` for the trail comes from `pace` (words and drawn position only).

## Duel — `src/content/campaignDuel.ts` (rules 7)

| Function                           | Returns                                                                      |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `startDuel(campaign, state)`       | `Duel` with starting resolves                                                |
| `wear(duel, outcome, knew)`        | the duel after an exchange's outcome (weakness, ward, reinforcement applied) |
| `adversaryAction(campaign, state)` | `DuelAction`, weighted by `foe / company`                                    |
| `duelDecision(campaign, state)`    | the next `duel`, `bargain` or `surrender` decision                           |
| `duelEnd(campaign, state)`         | `undefined` while both stand, else `{ ending, fate }`                        |
| `fightWords(duel)`                 | `FightWord` (for `Entry.duel` and `DuelPanel`)                               |

A victory's fate is never `escaped`; a fight ending in flight is ending `escape` (not `victory`). Arc-end texts:
`end-<ending>-<fate>` and `arcEnd.title.<ending>.<fate>` (spec 020 mechanism) gain the new fates.

## Costs — `src/content/campaignCosts.ts` (rules 8)

| Function                                                     | Returns                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `costOf(campaign, state, situation, option, outcome, index)` | `Cost \| undefined` (kind, heavy, item, effects to apply)                 |
| `applyCost(state, cost)`                                     | removes the item (`state.lost`), lowers attitude, adds a debt or standing |

Called by `resolveOutcome` after the outcome's own effects. Critical failures always cost; failures cost when they
left no lasting effect and the draw passes `failureChance`, always when `run ≥ costRun`.

## Afflictions — `src/content/campaignAfflictions.ts` (rules 9)

| Function                                             | Returns                                                        |
| ---------------------------------------------------- | -------------------------------------------------------------- |
| `afflictionsOf(state, member)`                       | open afflictions (spec 020 injuries mapped to handicaps)       |
| `leaderFor(campaign, state, option)`                 | `{ member, burdened?, blocked?: { member, kind }, breaks? }`   |
| `gainAffliction(state, member, kindOrFamily, index)` | adds one (respects `MAX_AFFLICTIONS`; a third becomes a wound) |
| `overcome(state, member, kind)`                      | closes it, remembered for titles and the epilogue              |

`leaderFor` replaces the leader choice in `renderDecision` and `resolveOption` for rules ≥ 9. A burdened leader rolls
twice and keeps the worse (the cursed path), told by `Entry.afflicted`.

## Towns — `src/content/campaignTowns.ts` (rules 10)

| Function                                        | Returns                                                                                   |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `townProfile(place)`                            | the town's `TownProfile` (people, districts, factions, ruler weights)                     |
| `rulerOf(campaign, state, place)`               | the current ruler or `undefined` (drawn per campaign, redrawn after falls), standing, tie |
| `standingWith(state, who)`                      | `Standing` for a people, a faction or a ruler                                             |
| `townRefusal(campaign, state, place, building)` | `undefined` or a reason (`shunned`, `faction`, `ruler`, plus spec 020's)                  |
| `townMood(campaign, state, place)`              | a mood key (`moods.<temper>.<rule>`) and the company's welcome word                       |
| `memberWelcome(campaign, state, place)`         | members welcomed or watched on entry                                                      |

`enterTown` uses them for rules ≥ 10: toll and watcher for hostile rulers, persecuting-ruler scenes (none where no one rules), members' welcome
line, building situations counted by the pace (`notePace`). Spec 020's per-town standing (`standingOf`) still applies.

## Hubs — `src/content/campaignHubs.ts` (rules 11)

| Function                             | Returns                                                          |
| ------------------------------------ | ---------------------------------------------------------------- |
| `placesFor(campaign, arc, kind)`     | the place list for draws, filtered by `since` (all draws use it) |
| `districtDecision(campaign, state)`  | the `district` decision (none for single-district places)        |
| `incidentAt(campaign, state, index)` | an incident situation or `undefined`                             |
| `lairTownOf(campaign, state)`        | the town of a town-lair arc                                      |

## Side quests — `src/content/campaignSideQuests.ts` (rules 12)

| Function                                 | Returns                                           |
| ---------------------------------------- | ------------------------------------------------- |
| `boardOffers(campaign, state, index)`    | 1–3 offers                                        |
| `takeSide(state, offer)` / `abandonSide` | the side quest list after the choice              |
| `sideScenes(campaign, state)`            | weights for side-quest scenes in the current draw |
| `endSide(state, id, status)`             | status change, reward or standing cost            |

## Quest kinds — `src/content/campaignQuests.ts` (rules 13)

| Function                            | Returns                                                         |
| ----------------------------------- | --------------------------------------------------------------- |
| `questKindOf(campaign, arc, state)` | `Quest`, drawn from `${seed}:quest:${arc}`                      |
| `questAdversary(campaign, quest)`   | the villain, the ruler, the faction's head or a personal figure |
| `personalMarkOf(quest)`             | the lasting mark at the arc's end                               |

New seed keys: `${seed}:incident:${index}`, `${seed}:lair:${arc}`, `${seed}:board:${index}`, `${seed}:quest:${arc}`,
`${seed}:personal:${arc}`.

## Rendering (all rules)

- `campaignText.ts`: `duelLine(action, voice)`, `fightLine(words)`, `costLine(cost)`, `afflictionLine(kind, what)`,
  `moodLine(mood)`, `refusedLine` gains the new reasons. Placeholders as today (`{actor}`, `{villain}`,
  `{lieutenant}`, `{npc}`, `{place}`, plus `{ruler}` / `{Ruler}` (title and name, `{{ruler:m|f|n}}`), `{faction}`, `{item}`). Never after de/que/le….
- `campaignView.ts`: words for every new hidden value; no digit.
