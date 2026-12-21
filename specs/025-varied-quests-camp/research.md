# Research: Varied quests and camp talks

## R1 — Reserving quest scenes for some members

- **Decision**: reuse the member conditions `memberFits` already reads (`when.classes`, `when.alignments`,
  `when.trait`, `when.weakness`) on quest scenes; `drawQuest` already keeps only scenes a member fits
  (`fittingMembers`). A scene with at least one of these conditions is "specific".
- **Rationale**: no new condition, no new check in the hot path; fitting is already exact.
- **Alternatives**: a separate `fit` field read only by quests (duplicates `memberFits`); motif-only variants (the
  existing `motif` is per fragment and too narrow to give four meetings per kind).

## R2 — Weights for quest scenes (rules ≥ 32)

- **Decision**: in `drawQuest`, weight = `s.weight` × (specific ? `variety.fitWeight` : 1) × (lived by the member ?
  0.3 : 1) × (lived by anyone in the campaign ? `variety.livedWeight` : 1), where "lived by anyone" is
  `state.told[s.id] !== undefined` (replayed, campaign-wide). Older arcs keep the rules-31 weights. Tuning starts at
  `fitWeight` 2.5 and `livedWeight` 0.15, then is measured (SC-001, SC-003).
- **Rationale**: graded, never zero, nothing felt; `state.told` already exists.
- **Alternatives**: removing lived scenes (could stall a quest when every scene of a stage was lived).

## R3 — Camp talks that fit the pair

- **Decision**: a talk may carry `pair` (`classes`, `alignments` — one of the pair matches —, `bond: 'close' |
'strained'`, `event: CampEvent`). `startCamp` keeps talks of the kind whose `pair` fits (always keeping those
  without `pair`), then weighs specific ones × `variety.pairWeight`, and talks already had in the campaign ×
  `variety.livedWeight` (rules ≥ 32; older arcs keep × 0.3 on told). The events are those `campFor` already counted.
- **Rationale**: camp talks are never drawn by `fits`, so `when` would be the wrong place; `pair` is read only here.
- **Alternatives**: new camp kinds per situation (more kinds would change `campKind` draws and older vigils).

## R4 — First-arc gentleness

- **Decision**: for rules ≥ 32 in arc 0, the graded cold draw uses `rising(stale, G().cold) × gentle`, with
  `gentle = min(1, variety.firstArc.base + variety.firstArc.step × pace.knowledge)` (base 0.35, step 0.25). Later arcs
  unchanged.
- **Rationale**: graded on what the company knows, never a count; still possible.
- **Alternatives**: a minimum number of scenes before cold (a felt threshold).

## R5 — Acquaintance and the traitor

- **Decision**: `state.acquainted[castId]` counts scenes where the company met that side character (incremented where
  `lastSeen` is set; replayed). For rules ≥ 32, `castFit` leaves out an unrevealed traitor for unmasking scenes
  (`when.cast: ['traitor']` without `unmasked`) unless acquainted ≥ 1, and the unmasking scene's weight is
  × `rising(acquainted, variety.unmask)` (never certain). The traitor's first meeting is always as an ally.
- **Rationale**: the unmasking needs a past; grows with dealings, no count felt.
- **Alternatives**: counting history entries each draw (slower in the hot path).

## R6 — Content volume and builder

- **Decision**: the Python builder writes `variety32.py` (idempotent), adding per kind: meetings to four, steps to six,
  setbacks and resolves to four, about a third specific; and three talks per camp kind (two with `pair`). Each scene
  follows the existing quest/talk shapes (placeholders, exits, `{theFigure}` after meeting, French rules).
- **Rationale**: same process as earlier content passes; data tests guard shapes.
