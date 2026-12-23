# Research: Final confrontations (stage 1)

## R1 — Scenes, not a new system

**Decision**: a confrontation is a `climax` situation with `villain: <id>`, never drawn for anyone else: a `start`
(three ways in, two more opened by clues), an arrival ground `hall`, three more `ground` nodes and a `chase` node.
**Rationale**: the duel (spec 021) already moves between a climax's grounds; only its content was shared.
**Alternatives**: generating confrontations from parts (place × manner): cheaper, but the maintainer asked for fights
that belong to their adversary, and SC-002 needs written ones.

## R2 — Exchanges told with the ground's own words

**Decision**: in these scenes, an exchange is told with its option's own outcome; the shared `duel.exchange` lines only
serve when that very outcome was already told in the fight. No option ends the fight by itself: only resolves do.
**Rationale**: the shared lines are what made every fight read alike.

## R3 — Always there the first time, elsewhere the second

**Decision**: `confrontationOf` gives the adversary's own scene (the boss fight for the five who have one, no longer
half the time) unless an earlier arc of the campaign ended on a confrontation with the same adversary; then the shared
climaxes are drawn, never one already told, and `announce-face-again` recalls the first time.

## R4 — The lair and the map agree

**Decision**: a confrontation names the kind of place it stands in. When the company is elsewhere, it goes there first
(a known place of that kind or a new one, `${seed}:lair:<arc>`, told by `announce-lair-wild`, or `lair-town`).

## R5 — Manners

**Decision**: each adversary has a manner that multiplies the weights of its actions (`tuning.duel.manners`): people,
bargain, place, flight, fury, voices. A new action, `lair`, turns the place against the company (wears it like `press`)
and is told in the adversary's own words; it is only possible in its own confrontation.
**Rationale**: weights lean without making anything certain (graded rules).

## R6 — The chase

**Decision**: when the adversary flees, the next exchange is played on the `chase` node. Lost, the adversary escapes, as
before; won, the fight is over (the adversary's resolve breaks): each chase is written as an ending, and whoever is
caught outside their own lair has nowhere left to fight.

## R7 — Fates

**Decision**: after the narrator's last word on an arc, a line of the adversary's own says what becomes of what they
were doing, by fate (`surrendered` reads `taken`). Rendering only: it serves older arcs too, so it never speaks of the
place of the fight.

## Measures (stage 1)

750 campaigns of up to four arcs with random choices, the same seeds on both rules (share of arc endings):

| Rules | victory | bittersweet | defeat | escape | cold  | late | game over |
| ----- | ------- | ----------- | ------ | ------ | ----- | ---- | --------- |
| 36    | 27.7%   | 13.5%       | 32.6%  | 11.5%  | 11.1% | 2.9% | 1.8%      |
| 37    | 28.2%   | 13.1%       | 34.0%  | 10.4%  | 10.8% | 2.9% | 2.5%      |

Every share stays within a twentieth (SC-005).

## R8 — The hidden way is an arrival, not a bonus (stage 2)

- **Decision**: an own confrontation has a node `way`, opened instead of `start` once the way in is known: its own scene, the clue's option and another one. The clue's hidden odds count only there.
- **Rationale**: the player sees what the clue changed at once, and the help is not given twice (FR-015).
- **Alternatives**: keeping one opener among three cards (stage 1): seen only when it was chosen.

## R9 — Stepping in takes the adversary's turn

- **Decision**: between two exchanges a draw may bring someone in (insider, spared lieutenant, favour, friend, town; or debt, grudge, sworn enemy, hostile town). It moves one side's resolve by one, never ends the fight, and replaces the adversary's action. The chance fades with each one told; weights lean on how much it mattered; each kind and each person at most once.
- **Rationale**: few and strong lines (FR-013), and a fight no longer than before.
- **Rejected**: a list of allies before the fight (gives away what is coming), a card to call them (choosing who acts is not wanted).

## R10 — Nothing that is not known

- Masked traitors and hidden rivals never come: their absence says nothing, since most people met do not come either. A lieutenant never met is not named. An empty preparation is silent.

## R11 — Boss fights become confrontations

- The five adversaries with a boss fight get an own confrontation (`since: 38`); older arcs keep the boss. Roaming bosses are unchanged.

## Measures (stage 2)

Random choices, 750 campaigns of up to four arcs, rules 37 then 38 (share of arc endings):

| Ending      | 37    | 38    |
| ----------- | ----- | ----- |
| victory     | 28.2% | 29.5% |
| bittersweet | 13.1% | 11.3% |
| defeat      | 34.0% | 34.8% |
| escape      | 10.4% | 9.6%  |
| cold        | 10.8% | 11.6% |
| late        | 2.9%  | 2.6%  |

78% of 2,464 confrontations show something from before; 552 opened on the hidden way.

## R12 — Relics are an aside with a memory (stage 3)

- **Decision**: a relic's scenes are drawn apart, like personal quests and traces: no turn, no pace, no crossroads after, no failure cost, and never right after another aside. One story is open at a time: nothing else is found while a relic's story is unfinished or while one is missing.
- **Rationale**: they must not slow the hunt nor count against it (FR-018), and two half-told stories would mix.
- **Rejected**: relics as ordinary scenes (they would eat the arc), a fixed number of scenes between two pieces (a count the player can feel).

## R13 — Whatever the roll, the story moves

- **Decision**: a scene of the story tells its piece whatever the outcome; the roll decides how pleasantly. A bad roll while searching still finds the relic, at a price; only a critical failure or walking away leaves it there. The choice (keep, give back, destroy, pass on) has no roll and four cards alike.
- **Rationale**: a story stopped by a die teaches nothing; the measures showed too many campaigns without a relic otherwise.

## R14 — Losing one

- **Decision**: light costs never take a relic, heavy ones as they take anything else; a bad fall seldom breaks one. Stolen, sold or gone with a member, it is missing, and may be seen again in other hands. Broken, it is over. A dead carrier leaves an heir; a captive's story waits.
- **Rationale**: FR-021: the story follows the object, and a player is told each time it changes hands.

## R15 — What it means to an adversary is only seen

- **Decision**: each relic is feared by some adversaries and wanted by others. It weighs in the confrontation through the stage 2 mechanism, only once a little of its story is known and its carrier is there. Neither the journal nor the item says so.
- **Rationale**: no odds before a choice, nothing undiscovered given away.

## Measures (stage 3)

Random choices, 752 campaigns of up to four arcs (share of arc endings, rules 38 from 750 campaigns):

| Ending      | 38    | 39    |
| ----------- | ----- | ----- |
| victory     | 29.5% | 31.2% |
| bittersweet | 11.3% | 11.7% |
| defeat      | 34.8% | 33.8% |
| escape      | 9.6%  | 8.5%  |
| cold        | 11.6% | 11.8% |
| late        | 2.6%  | 2.2%  |

70% of the campaigns of three arcs or more meet a relic; its scenes are 5.5% of all scenes; 83% of the relics still in
hand two arcs later have had their choice. Relics lost, broken or let go before then (a third of the older ones) are not
counted in that last share.

Personal quests share those evenings: over 800 campaigns, quests seen to their end fell from 34% to 31%. A slightly higher
chance for them (`tuning.threads.relicChance`) brings it to 36%, with the same share of scenes as before (16%).
