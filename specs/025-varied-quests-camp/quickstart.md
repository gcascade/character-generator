# Quickstart: validating spec 025

## Prerequisites

`npm ci`; the content builder `variety32.py` has been run from the repository root and the three campaign JSON files
formatted with prettier.

## Checks

1. `npx vitest run src/data/campaign.test.ts` — new scenes and talks: shapes, parity, French rules, pair conditions,
   every kind × stage keeps open scenes, minimum counts (four meetings, six steps, four setbacks, four resolves per
   kind; five talks per camp kind).
2. `npx vitest run src/content/campaign.compat.test.ts` — every recorded arc (rules 0–31) replays exactly.
3. `npx vitest run src/content/campaign.variety.test.ts` — fit and lived weights, pair fit, first-arc gentleness,
   traitor never unmasked unmet.
4. `npx vitest run src/content/campaign.variety.sim.test.ts` — SC-001 (shared quest scenes < 15% of campaigns),
   SC-002 (repeated talk < 10%), SC-003 (counts within 10%, endings within 5 points), SC-004 (early cold first arcs
   halved, later arcs within 5 points), SC-005 (no unmet traitor unmasked over 1,000 arcs).
5. `npx vitest run src/content/campaign.sim.test.ts -t "replays 1,000"` — the replay budget holds.
6. Full suite, `npm run typecheck`, `npm run lint`, `npm run build`, Storybook build.

## Manual

Start a campaign of five members, play two arcs: quest scenes differ between members; the journal shows each quest's
notebook; camp talks differ from one vigil to the next; in phone and desktop widths, light and dark mode.
