# Research: Campaign Mode

## R1 — Store inputs, recompute everything

- **Decision**: a campaign stores only its inputs: seed, starting company (character snapshots), arcs (villain, goal,
  cast snapshots, recruit snapshots offered), and the list of choices. The engine replays them with a pure step
  function `resolve(state, choice) → state`; the context keeps the last state in memory and steps it forward, and
  replays from scratch only on load.
- **Rationale**: same model as the arena (match recomputed, never stored): small storage, determinism (FR-014),
  shareable arcs, and content fixes apply to old campaigns.
- **Alternatives**: storing every chapter's text (large, frozen, language-bound); storing state snapshots (drift
  between engine versions).

## R2 — What cannot be recomputed is snapshotted

- **Decision**: things that depend on the user's collection (saved side characters in the cast, saved characters met
  as recruits, the starting company) are copied into the campaign when they enter it. Generated side characters and
  recruits are generated from the arc's seed stream and also stored as snapshots, so later content changes do not
  rewrite them.
- **Rationale**: the user's collection changes (deletions, edits); a campaign must keep playing (spec edge cases).

## R3 — Reuse of the arena's mechanics

- **Decision**: skills from `rollSkills` seeded by `${seed}:skills:${memberId}`; tests with `check` (d100
  roll-under, 5–95); wounds (leg, arm, head: −10 on two skills) and a subset of ailments (poisoned, sick, cursed,
  exhausted, frightened) with the arena's ids and labels; items from `ARENA.items` plus campaign items.
- **Rationale**: one set of rules across the app, shown by the same chips (`stateNotes`, `HintChip`).

## R4 — Four outcomes, each a branch

- **Decision**: chance = clamp(skill + difficulty + modifiers), shown with its breakdown. The roll gives one of four
  outcomes: critical success, success, failure, critical failure (thresholds: see the open question in the spec's
  clarifications). Each outcome of each option has its own text, its own effects and an optional `next` decision of
  the same situation, so a situation is a small graph of decisions (1 to 4 deep).
- **Rationale**: maintainer's ask: each outcome is a different story (the bull example), not a shared text with a
  modifier.
- **Alternatives**: three bands with partial success (rejected by the maintainer).

## R5 — Who acts

- **Decision**: party scenes pick the free member with the highest effective value (ties: least recently featured);
  personal scenes pick their member when the scene is drawn, preferring the least recently featured member who fits
  the scene's conditions (class, weakness, secret...).
- **Rationale**: maintainer's answer (Q1); spreading personal scenes keeps everyone present.

## R6 — Chapter drawing

- **Decision**: each arc has 6–12 chapters planned by stage (opening, middle, twist, climax). Scenes are drawn by
  weight among those whose conditions hold (kind, stage, company state, items, gold, reputation, cast roles), never
  twice in one arc and rarer when told in the last arcs; fights (boss scenes) at most one chapter in four; the climax
  is the arc's boss fight or decisive scene.
- **Rationale**: SC-004; same "told kinds get rarer" idea as the arena.

## R7 — Boss fights in steps

- **Decision**: a boss fight is a situation like the others, longer and with a boss-specific graph; a boss has 3–5 steps; each step is an enemy move with 2–3 answers (skill, difficulty, effects per
  band); successes add to `pressure` against the boss; it is beaten at its threshold, flees at a lower one after the
  last step, or wins when no member can fight. Members thrown out of the fight (failure effects) skip later steps.
- **Rationale**: maintainer's ask (fights rare and special, with several outcomes per enemy move).

## R8 — Recruits with a narrative reason

- **Decision**: recruit scenes (freed prisoner, town visit, ally joins, collection character met on the road, fate)
  are ordinary scenes with a `recruit` effect; their weight grows when the company is small (×3 at one member, ×2 at
  two) and they never trigger from a death; the user accepts or declines (a choice like any other). Fate scenes only
  come when every member is captured or wounded, at most once per arc.
- **Rationale**: maintainer's answer (Q1): recruits need a reason in the story.

## R9 — Progress and item passives

- **Decision**: a success on a scene marked `notable` and an arc won raise the skill involved by 2–5 (seeded), up to
  the skill's base + 20 and never above 95. Campaign items have `bonuses` (while carried) and `passives` (tags such as
  `darkvision`, `pathfinder`, `poison-ward`); scenes give bonuses per passive (`bonusFor`) or options needing one
  (`needs.passive`).
- **Rationale**: maintainer's answer (Q2).

## R10 — Cast mix

- **Decision**: each arc gets a cast of 4–6 side characters with roles (ally, merchant, informant, rival, traitor). When
  the user has saved side characters, at most half of the cast comes from them, chosen by a seeded draw weighted
  against those used in the user's recent campaigns (a usage count kept with the campaigns); the rest, at least half,
  is generated with the side character generator from the arc's seed. Attitudes (−3..+3) change with effects.
- **Rationale**: maintainer's rule: deliberate mix every time, never "saved, otherwise random".

## R11 — Sharing and chronicle

- **Decision**: a `#g1.` link carries one arc: the company at the arc's start (members as character payloads plus
  their campaign state: skills progress, wounds, items), the arc record (villain, goal, cast) and the arc's choices,
  deflate-raw + base64url like arena links. The chronicle covers the whole campaign (Markdown and printable HTML).
- **Rationale**: maintainer's answer (Q3); endless campaigns would make whole-campaign links too long.

## R12 — Generated side characters need a seed

- **Decision**: `generateNpc` and the character generator draw from `Math.random`; the cast and recruits are generated
  once inside a seeded scope (`withSeededRandom(seed, fn)`, the helper tests already use as `seededRoster`) and
  snapshotted (R2), so determinism does not depend on replaying the generators.
- **Rationale**: avoids rewriting the generators to take a `Random`.

## R13 — Content builder

- **Decision**: scenes and texts are produced by a Python builder kept outside the repo, as for the arena, with data
  tests in the repo (placeholders, French rules, every effect and condition id exists, every scene reachable).
- **Rationale**: about 300 texts per locale; the builder checks consistency before writing.
