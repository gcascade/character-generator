# Feature Specification: Themed arenas and tournaments (spec 016)

**Feature Branch**: `claude/cool-keller-vpldvo` · **Created**: 2026-11-28 · **Status**: In progress

**Input**: Maintainer accepted the proposals "themed arenas (frozen, jungle, ruins…: the hazards change)" and "a
tournament mode over several matches with a ranking" (2026-11-28).

## User Scenarios

1. **Themed arenas (P1)**: before a match, the player picks an arena: classic, frozen, jungle, ruins or desert. The
   narrator introduces it; its own events happen (blizzards, quicksand-free jungles of vines and venom, collapsing
   ruins, sun and sand), related events become likelier and its animals roam it. The theme is stored with the roster and
   shared in links.
2. **Tournament (P2)**: the player starts a tournament of 3 or 5 matches with the same roster; each match has its own
   seed; points (victory, foes defeated, survival) build a standings table shown after each match; the champion of the
   tournament is named at the end.

## Requirements

- FR-001: `setup.theme` (optional, absent = classic); theme data: name and introduction in each language, weight
  boosts by event id, its animals; kinds with `themes` only happen in those arenas.
- FR-002: Links carry the theme as an optional element; older links read as classic.
- FR-003: At least 6 own events per theme, in both languages with the French rules.
- FR-004: Tournament: `setup.tournament` = { matches, played }; match n uses the seed `${seed}:${n}`; standings are
  recomputed from the seeds (never stored); points: 5 for a win, 1 per foe defeated, 1 for being in the finale.
