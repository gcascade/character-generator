# Research: Campaign Mode

## R1 — Store inputs, recompute everything

- **Decision**: a campaign stores only its inputs:
  - the seed and the starting company (character snapshots);
  - its arcs (villain, goal, cast and recruit snapshots);
  - the list of choices.

  The engine replays them with a pure step function `resolve(state, choice) → state`. The context keeps the last
  state in memory and steps it forward; it replays from scratch only on load.
- **Rationale**: same model as the arena (the match is recomputed, never stored). It gives small storage, determinism
  (FR-014) and shareable arcs, and content fixes reach old campaigns.
- **Alternatives**:
  - storing every chapter's text: large, frozen, tied to one language;
  - storing state snapshots: drift between engine versions.

## R2 — What cannot be recomputed is snapshotted

- **Decision**: what depends on the user's collection is copied into the campaign when it enters it: the starting
  company, saved side characters in the cast, and saved characters met as recruits. Generated side characters and
  recruits are generated inside a seeded scope (R13) and snapshotted too.
- **Rationale**: the collection changes (deletions, edits), and a campaign must keep playing.

## R3 — Reuse of the arena's mechanics

- **Decision**:
  - skills come from `rollSkills`, seeded by `${seed}:skills:${memberId}`;
  - each roll is one d100 (`random.roll()`), read against the chance;
  - wounds (leg, arm, head) and ailments use the arena's ids, labels and chips (`stateNotes`, `HintChip`);
  - items come from `ARENA.items` plus campaign items;
  - starting kit: each member's class loadout (`STARTING_ITEMS`), plus starting gold and supplies (FR-006m).
- **Rationale**: one set of rules across the app.

## R4 — Four outcomes, each a branch

- **Decision**: the chance is clamp(skill + difficulty + modifiers), shown with its breakdown, and one d100 roll is
  read as follows:

  | Roll | Outcome |
  |------|---------|
  | 1–10 | critical success |
  | 11 to the chance | success |
  | above the chance, up to 90 | failure |
  | 91–100 | critical failure |

  The chance shown is the chance of a success or better: max(chance, 10), capped at 90. Each outcome of each option
  has its own text, its own effects and an optional `next` decision in the same situation. A situation is therefore a
  small graph of decisions, 1 to 4 deep (the bull).
- **Rationale**: the maintainer's rules (fixed thresholds kept even though they are lethal; each outcome tells a
  different story).

## R5 — Dire states

- **Decision**: critical-failure effects may set a dire state, on a member (`deathsDoor`, `gravelyIll`, `cursed`) or on
  the company (`outlawed`, `hunted`, `sworn enemy of <cast or faction>`).
  - Each dire state has a family: body, standing or magic.
  - A critical failure in a situation of the same family while the state holds escalates to that family's worst: a
    member dies (body), the company is hunted down (standing), a curse takes hold (magic).
  - Dire states never disable a member; they give penalties and change which situations come.
  - Remedies are effects of situations and buildings: care, rest, healer (body); amends, bribe, deed (standing);
    remedy, priest (magic).
  - Only the loss of every member ends the campaign.
- **Rationale**: the maintainer's clarification: a critical failure is a logical severe turn, possibly for the whole
  company; two in a row lead to the worst, and recovery stays possible.

## R6 — Who acts

- **Decision**:
  - party situations pick the free member with the highest effective value for the option's skill (ties: the least
    recently featured);
  - personal situations name their member when drawn, preferring the least recently featured member who fits their
    conditions (class, weakness, secret, alignment);
  - a member whose alignment forbids an option never acts on it (R12).
- **Rationale**: the maintainer's answer.

## R7 — Time, seasons, supplies, fatigue, the villain's clock

- **Decision**:
  - The state has `day` (from 1), and the season is derived from it (4 seasons of 90 days, starting at a seeded season).
  - Roads and situations cost days.
  - `supplies` is counted in person-days: each day costs one per free member. At 0, hunger rises, as in the arena
    (penalties, then ailments).
  - `fatigue` (0–5) per member rises with marches, fights and nights without rest, gives −5 per level, and drops with
    rest.
  - Situations may need or favour seasons.
  - The villain has a clock: past day thresholds per arc, the threat advances (told events, harder climax), and
    finishing early gives a reward.
  - The date is shown as day and season, never as a chapter count.
- **Rationale**: the maintainer's answer (supplies, fatigue, days and seasons).

## R8 — Roads and named places

- **Decision**:
  - between situations, a crossroads decision often offers 2–3 destinations; each has a kind (road, forest, mountain,
    marsh, river, town), a travel time and a danger hint, and decides the kinds of situations drawn next;
  - places get names drawn from per-kind name parts (data) and are kept in the arc state, so they come back;
  - there is no map.
- **Rationale**: the maintainer's answer (choice of roads, no map).

## R9 — Towns and buildings

- **Decision**:
  - a town visit is a decision listing the town's buildings: merchant, blacksmith, healer or temple, tavern, plus 0–2
    notable buildings drawn from data (library, mage tower, guild hall, stables, arena, shrine);
  - each building offers services with prices (buy or sell items and supplies, repair or improve gear, heal, rest,
    rumours, recruits) and may start a situation of its own;
  - a rumour is a flag that unlocks a later situation;
  - prices depend on reputation and on dire states (outlawed: no temple, higher prices).
- **Rationale**: the maintainer's answer.

## R10 — Alignment tensions

- **Decision**: options may carry `clashes` (alignment components: lawful, chaotic, good, evil).
  - Nothing marks a clashing option before choosing; the offended members protest in the outcome (maintainer
    feedback: surprises).
  - Taking the option lowers their bonds with the actor and adds to their `discontent`.
  - Discontent is a hidden gauge with a hidden per-member tolerance; past it, a member may leave or, if evil, may later betray (a situation).
  - A member never acts on an option their alignment forbids (`forbids`, for example a lawful member and `lie`).
- **Rationale**: the maintainer's answer (tensions).

## R11 — Boss fights in steps

- **Decision**: a boss fight is a longer situation with a boss-specific graph of 3–5 steps.
  - Each step is an enemy move with 2–3 answers.
  - Successes add `pressure`; the boss is beaten at its threshold.
  - Critical outcomes have their own texts (a miraculous blow, a member thrown out of the fight).
  - Fights stay rare, at most one situation in four; the arc's climax is its boss fight or a decisive scene.
  - Pressure is described in words, never as a gauge with numbers.
- **Rationale**: the maintainer's ask (fights rare and special, immersion).

## R12 — Recruits, progress, item passives, splitting

- **Decision**:
  - **Recruits** come only from recruit situations (freed prisoner, town tavern, an ally joining, a collection
    character met on the road, fate).
    - Their weight rises when the company is small; they never trigger from a death.
    - The user accepts or declines; the company never exceeds six.
  - **Progress**: a success or a critical success on a `notable` option, or a won arc, raises the skill used by 2–5,
    up to base + 20 and never above 95.
  - **Items** have `bonuses` while carried and `passives`. Options have `bonusFor[passive]` or `needs.passive`. The
    blacksmith improves an item's bonus by one step.
  - **Splitting**: personal situations may send their member `away` for one or more decisions; in towns, the user may
    send a member on an errand (a personal situation) while the others visit. Away members do not act in party
    situations until they rejoin.
- **Rationale**: the maintainer's answers.

## R13 — Seeded generation of side characters and recruits

- **Decision**: `generateNpc` and the character generator draw from `Math.random`. The cast and recruits are generated
  once inside `withSeededRandom(seed, fn)`, which temporarily swaps `Math.random` and `crypto.getRandomValues` (like the
  tests' `seededRoster`), and are snapshotted (R2).
- **Rationale**: avoids rewriting the generators to take a `Random`.

## R14 — Cast mix

- **Decision**: each arc gets a cast of 4–6 side characters with roles (ally, merchant, informant, rival, traitor).
  - When the user has saved side characters, at most half of the cast comes from them, drawn with weights against those
    used recently (a usage count kept with the campaigns).
  - The rest, at least half, is generated.
  - Attitudes range from −3 to +3, and critical failures can turn them hostile.
- **Rationale**: the maintainer's rule: a deliberate mix every time.

## R15 — Reading: typewriter, voices, portraits, journal

- **Decision**:
  - lines are typed with `useTypewriter`, at the arena's speeds and reduced-motion rules;
  - narrator lines have voices (`texts.voices[voice][id]`), resolved with `voiceFor(choice, seed)`; scene and outcome
    texts have a classic version and, optionally, voice variants for narrator asides;
  - portraits: the actor and the cast members involved;
  - the journal lists the arc's `log` (texts already rendered), folded on phones.
- **Rationale**: the maintainer's answer; reuses the arena's playback settings (`arenaPlayback`) for speed and voice.

## R16 — Sharing, chronicle, epilogue

- **Decision**:
  - a `#g1.` link carries one arc: the company and state at its start, the arc record and its choices (deflate-raw +
    base64url);
  - the chronicle covers the whole campaign;
  - an epilogue (one paragraph per member: fate fragments by status, alignment, bonds and titles) ends the campaign on
    retirement and on game over.
- **Rationale**: the maintainer's answers.

## R17 — Content builder and delivery

- **Decision**: scenes and texts come from a Python builder kept outside the repo, as for the arena, with data tests in
  the repo:
  - placeholders and French rules;
  - every effect, condition, item, passive, state, building and boss reference exists;
  - every situation reachable;
  - every option has all four outcomes.

  Texts are medium length (a scene in 4–6 sentences, an outcome in 2–3). Content grows over the five delivery stages
  (spec).
- **Rationale**: about 600 texts per locale by the last stage.

## R18 — Performance

- **Decision**: the engine is a step function; replay on load is linear in the number of choices. Rendering builds
  text only for the current decision and the journal, and the chronicle renders everything on demand. Target: under
  100 ms to replay 1,000 decisions.
- **Rationale**: endless campaigns.
