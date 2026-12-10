# Quickstart: Living towns and lasting scars

How to check each stage once it is built. Commands run from the repository root.

## Every stage

```bash
npm run test:run
```

```bash
npm run typecheck && npm run lint && npm run build && npm run build-storybook
```

- `campaign.compat.test.ts` must stay green: arcs of every earlier rules level replay to the same journal (SC-008).
- Words-only tests: render the trail, journal, sheet, town header and duel panel with different hidden values; the
  output must be identical and contain no digit in story lines (SC-009).

## Stage 1 — pace

- `campaign.pace.sim.test.ts` (1,000 arcs): lengths spread (no length > 20% of arcs); arcs with every clue found are
  shorter on average than arcs with none; every arc ends (scheme, strike, cold, or ceiling); a share ends cold.
- In the browser (`npm start`, `/campaign/new`): start a campaign, play an arc twice from the same seed with different
  choices; the confrontation arrives at different moments; the trail's banner moves without numbers.

## Stage 2 — confrontation

- `campaign.duel.sim.test.ts` (1,000 duels): exchanges from 2 to ≥ 7; an adversary action in most; every end has a
  fate; no `victory` with fate `escaped` (SC-002, SC-003).
- Storybook `Campaign/DuelPanel` stories: holds, falters, fleeing, bargain, surrender.
- In the browser: reach a confrontation (stub `duelCampaign('flee')` in a story), lose the chase: the arc ends as an
  escape.

## Stage 3 — failures

- Baseline first (research R8), then `campaign.costs.sim.test.ts`: share of failures with a lasting consequence ≥ 50%,
  critical failures ~100%; runs make costs heavier; lost items leave the bag.

## Stage 4 — afflictions

- `campaign.afflictions.test.ts`: every kind can be gained and shows its effect; each overcomable kind has ≥ 2 scenes
  in both locales; in simulation every decision keeps an available option (SC-006, SC-007).
- Storybook: `ChoiceCards` with a blocked leader; `CharacterSheet` with afflictions.

## Stage 5 — towns

- `campaign.towns.test.ts`: over many campaigns every ruler kind, temper and rule appears, and towns with no ruler too (no campaign is forced
  to show any); a persecuting ruler's town draws its
  scenes on most visits; a shunned company is refused with reason `shunned`; a share of clues is found in towns
  (SC-005, SC-005a).
- In the browser: a town's header shows people, ruler (if any), district and mood in words, on phone (390 px) and desktop, light
  and dark.

## Stage 6 — hubs

- Older arcs still draw the same places (compat fixtures). A capital lists its districts; a hamlet has none; moving
  costs time; incidents occur on some visits and a share of them give clues; a town-lair arc's duel plays in a district.

## Stage 7 — side quests

- `campaign.side.sim.test.ts`: side quests are offered, taken, done, failed and abandoned; every one ends or carries on;
  none is ever forced on the company; there is no cap on open quests; quests with a deadline fail when it passes and say
  so in words (no digit); the journal lists them in words.

## Stage 8 — quest kinds

- `campaign.quests.sim.test.ts`: over many campaigns every quest kind occurs, some campaigns have none of a kind;
  personal quests name their member, draw on fitting secrets, and leave a mark; a topple quest ends in its town.

## Stage 9 — town life

- A member afraid of crowds triggers a market event; a cursed member gets the temple's offer; the journal lists
  standing with peoples, factions and rulers in words.
- Balance pass over 2,000 arcs: arc and duel lengths, cost rates; numbers written into `research.md`.
