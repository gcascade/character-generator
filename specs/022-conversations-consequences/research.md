# Research: Conversations and consequences

## R1. How to model a conversation

- **Decision**: reuse situations and nodes. A conversation is a situation with `talk: true`; each node is one
  exchange (the person's line in the locale `dialogue`, the replies as options). Replies without a roll have only an
  `auto` outcome; persuasion replies roll like any option. A result may route by mood with
  `nextBy: { hostile?, wary?, friendly? }` (attitude word of the scene's person) besides `next`.
- **Rationale**: replay, storage, keys, dice, outcomes, costs and journal already work on nodes and options; a
  conversation is a scene with more, cheaper decisions.
- **Alternatives**: a separate dialogue tree engine (new state, storage, replay rules: more code for the same
  result); AI-written dialogue (violates "works without AI").

## R2. Replacing one-roll talk scenes without breaking older arcs

- **Decision**: `Situation.until` (rules at which a scene stops being drawn) on the old talk scenes; their
  conversation versions carry `since`. Older arcs keep drawing the old ones; fixtures prove it.
- **Alternatives**: rewriting the old scenes in place (breaks replay of older arcs).

## R3. Loot

- **Decision**: effect `{ loot: 'small' | 'good' | 'rich' }` drawn on `${seed}:loot:<index>`: gold within a band, or
  an item from `STARTING_ITEMS` (rare from the arena's rare items with a small rising chance on `rich`); the item goes
  to the member with room, else is sold on the spot for half its price (told). Successes of chest/cache/search
  options get `loot` from rules 15 (`lootFrom` on the option, read only when rules ≥ 15, so older arcs keep their
  effects).
- **Alternatives**: fixed items per scene (predictable, the player learns them).

## R4. Clues told in full

- **Decision**: when an entry found a clue, the outcome view and the tale add the clue's `found` sentence (already
  written per villain). Rendering only, so every rules version gets it; no replay change.

## R5. Harsh defeats

- **Decision**: at a climax ending `defeat` (rules ≥ 18), each free member draws on `${seed}:defeat:<arc>:<id>`:
  death with `rising(severity)` (death's door, gravely ill, wounds, injuries add up; hidden ceiling < 1), else
  capture, else an injury or affliction, else nothing; the company may also lose an item or an ally. At least one
  consequence in most defeats is a measured outcome, never a rule.
- **Captives**: status `captured` (exists); the next arcs add a `rescue` lead and rescue scenes (`when.captive`);
  rescued members rejoin with an injury drawn; never rescued → epilogue line.
- **Measured** (stage 4): 404 played defeats, 96% leave a lasting mark (death, captive, injury, item, ally,
  nightmare), never all; game overs over three arcs rise on rules 18 (4.3%, 8.7% and 10% of campaigns in the costs,
  afflictions and towns simulations, where rules 17 stays under 2.3%, 4.1% and 5.7%): the maintainer asked for
  defeats that can kill.

## R6. Stricter French test

- **Decision**: flag `{actor|other|npc|...} <verb of state> <adjective ending in é/i/u/t without e>` patterns for
  common verbs (revient, reste, semble, est, paraît, repart, rentre, sort, arrive) unless a `{{x:m|f|n}}` selection
  follows; list of allowed invariable words.
