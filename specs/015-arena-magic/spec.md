# Feature Specification: Arena magic, ailments, companions and figures (spec 015)

**Feature Branch**: `claude/cool-keller-vpldvo` · **Created**: 2026-11-28 · **Status**: In progress

**Input**: Maintainer: "I don't see magic classes casting spells"; "can pets die, change master, avenge their
master?"; "more debuffs (poisoned, sick, blind, unable to cast…)"; "can we bring our side characters into this mode?"

## Clarifications

### Session 2026-11-28

- Q: Side characters? → A: As figures of the arena only (no fighting): saved side characters appear by name in events
  that fit their occupation.
- Q: The rest (spells, companions, ailments)? → A: Yes, all of it. Themed arenas and a tournament follow (spec 016).

## User Scenarios

1. **Spells (P1)**: casters are seen casting: spell duels (fire, frost, lightning), illusions, curses, blinding
   flashes, counterspells that silence, divine heals and wards, a druid's roots, a bard's song. Casters favour them.
2. **Ailments (P1)**: poisoned (loses hit points each period), sick (endurance and athletics, may spread to a
   teammate), blinded (perception and ranged, two periods), silenced (no spells, three periods), frightened (attacks no
   one for a period), bleeding (two periods), exhausted (physical skills, until rest), cursed (rolls twice, keeps the
   worse, until blessed). Events inflict them; care, potions, antidotes, prayers and rest cure them; cards show them.
3. **Companions (P2)**: a companion can be killed (fighting for its master, or by a hunter); when its master falls, it
   stays as a stray for a few periods: a contestant may adopt it (easier for a teammate or a beast friend), or it hunts
   down its master's killer.
4. **Figures (P2)**: saved side characters can be added as figures of the arena (up to 6), or drawn at random; events
   name them by occupation (the merchant sells, the priest heals, the innkeeper feeds, the guard watches…). They never
   fight and are kept in the roster, the storage and share links.

## Requirements

- FR-001: `ailments` per contestant with an optional end round; a tick each period applies damage and ends them;
  `inflict` on an event kind gives one to whoever undergoes it; cures through care events and items.
- FR-002: Silenced casters cannot use magic; frightened contestants start no fight; cursed checks roll twice.
- FR-003: At least 20 spell events, most for casters, some per class.
- FR-004: Companions die in events (`killed`), become strays when their master falls, can be adopted or take revenge.
- FR-005: `setup.figures` (name, gender, occupation, source id), validated in storage and links; events with
  `figure` occupations need a matching figure and use `{npc}`; without figures nothing changes.
- FR-006: Texts in both languages, with the French rules; previous invariants hold.
