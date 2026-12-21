# Data model: Varied quests and camp talks

Nothing new is stored. All new state is replayed from the seed and the choices.

## Content (`src/data/content/campaign.json`)

- **Quest scene** (existing `Situation` with `when.thread`): new ones carry `since: 32`, ids
  `thread-<kind>-<family>-<n>`; optional `when.classes`, `when.alignments`, `when.trait`, `when.weakness`.
  Rule: each kind × family keeps at least one scene without member conditions.
- **Camp talk** (existing `Situation` with `camp`): new ones carry `since: 32`; optional `pair`:
  - `classes?: CharacterClass[]` — one of the pair is of these classes
  - `alignments?: AlignmentPart[]` — one of the pair has one of these parts
  - `bond?: 'close' | 'strained'` — the pair's bond is positive / negative
  - `event?: 'offence' | 'rescue' | 'grief' | 'quarrel' | 'silence'` — counted since the last camp
    Rule: each kind keeps at least two talks without `pair`.
- **Tuning** `tuning.variety`: `fitWeight`, `pairWeight`, `livedWeight`, `firstArc: { base, step }`,
  `unmask: Rising` (`from`, `step`, `power`, `ceiling` < 1).

## State (`CampaignState`, replayed)

- `acquainted?: Record<string, number>` — scenes in which the company met each side character (rules ≥ 32 reads it).

## Rules

- `PLOT_RULES = 32`, `hasVariety(campaign, arc)` = rules ≥ 32. Rules-31 arcs replay through
  `campaigns-025-rules31.json`.
