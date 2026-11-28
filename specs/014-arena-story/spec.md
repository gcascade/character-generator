# Feature Specification: Arena story depth (spec 014)

**Feature Branch**: `claude/cool-keller-vpldvo` · **Created**: 2026-11-28 · **Status**: In progress

**Input**: Maintainer, after a 48-contestant match in teams of 4: "other improvements, not only visual or mechanical
but behind the scenes (e.g. events within a same team)". Seven proposals, all accepted (2026-11-28).

## Clarifications

### Session 2026-11-28

- Q: Which improvements? → A: All seven: team life, story threads and wounds, fewer repeats, dramatic pace,
  popularity, more events per period in big arenas, a record of results.
- Q: Big arenas? → A: 6–9 events per period for 48 contestants (4–6 stays for small arenas).
- Q: Where is the record shown? → A: In the arena, on the roster cards (and on the character's page).

## User Scenarios

1. **Team life (P1)**: teammates argue over loot, keep watch for each other, follow (or ignore) the leader's plan; a
   hidden cohesion per team rises with care and falls with quarrels and losses; a team at low cohesion may break up.
2. **Story threads (P1)**: wrongs are remembered with their cause (a theft, a betrayal, a wound, a fallen friend);
   revenge tells why; the narrator announces an oath of revenge when a teammate falls. Serious blows leave named
   wounds (leg, arm, head) with a malus until treated.
3. **Fewer repeats (P1)**: an event already told becomes much less likely for the rest of the match.
4. **Dramatic pace (P2)**: a calmer start (exploring, meeting), more fights as the match goes on; after periods
   without losses the crowd grows restless (narrator) and fights become likelier.
5. **Popularity (P2)**: the crowd grows fond of brave or showy contestants and boos cruel ones; favourites get more
   gifts and help, booed ones get stones. Cards show it.
6. **Big arenas (P2)**: more events per period as more contestants stand (up to 6–9 for 48).
7. **Record (P3)**: saved characters keep their arena record (matches, wins, opponents defeated), shown on roster cards
   and the character's page; a match counts once, even when replayed.

## Requirements

- FR-001: Cohesion per team (0–10, start 5), changed by team events, care, quarrels and losses; low cohesion makes
  splits likelier. Team events need two members of the same side.
- FR-002: Grudges keep a cause; revenge events are chosen by cause; an `announce-oath` line when a teammate or partner
  falls to someone who is still standing.
- FR-003: Wounds: `leg` (athletics, stealth), `arm` (melee, ranged), `head` (perception, lore), −10 each, given by heavy
  blows that do not defeat; healing events and potions cure one.
- FR-004: A told event kind's weight is divided for each previous use in the match.
- FR-005: Early periods favour exploration over fights; each period without losses makes fights likelier and, from the
  third, the narrator says the crowd is restless (once per lull).
- FR-006: Fame per contestant, changed by notable deeds; gift and help events weigh more for favourites, stone-throwing
  for booed ones; shown on cards from ±3.
- FR-007: Events per period: 4–6 plus one per 10 contestants standing beyond 12 (at most +3).
- FR-008: `localStorage["arenaRecords"]` = `{ version: 1, records, counted }`; a finished own match (not a shared link)
  adds to the records of the saved characters in it, once per match key.
- FR-009: Previous invariants hold; texts in both languages with the French rules.

## Success criteria

- SC-001: In 1,000 matches: team events in most team matches; splits from low cohesion stay rare; wounds given and
  cured; no event kind told more than 3 times in a 12-contestant match in 95% of matches.
- SC-002: A 48-contestant match lasts fewer periods than before (34.7) with everyone seen as often.
