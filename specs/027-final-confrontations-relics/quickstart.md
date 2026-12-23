# Quickstart (stage 1)

```bash
npx vitest run src/content/campaign.compat.test.ts            # older arcs replay exactly
npx vitest run src/content/campaign.confrontations.test.ts    # engine, texts and simulation
npx vitest run src/data                                       # parity, French rules
```

By hand: start a campaign, play until the point of no return, strike. The confrontation takes place in the adversary's
lair; the header names a place of the right kind; each exchange is told with the ground's own words; the arc's end says
what becomes of what the adversary was doing.

# Quickstart (stage 2)

1. `npx vitest run src/content/campaign.prepared.test.ts src/content/campaign.confrontations.test.ts`: all pass.
2. Play an arc and find the clue about the way in: the confrontation opens on the hidden arrival.
3. Make a friend, or break a promise, then fight: someone may come, and the line says why.
4. Open an older campaign in its last arc: its confrontation is unchanged.

# Quickstart (stage 3)

1. `npx vitest run src/content/campaign.relics.test.ts src/content/campaign.compat.test.ts`: all pass.
2. Play an arc or two: something odd may be found on the road or in a chest. The journal has a "Relics" section with what is known.
3. Play on until its choice, choose, then finish the campaign: the epilogue tells what became of it.
4. Pass one on, finish, start another campaign: it may turn up there with what the first company did.
5. Open an older campaign: no relic in it before its next arc.
