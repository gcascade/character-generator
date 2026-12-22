# Quickstart: validating spec 026

## Prerequisites

`npm ci`; the content builders have been run and the campaign JSON files formatted with prettier.

## Stage 1

1. `npx vitest run src/content/campaign.compat.test.ts`: every recorded arc (rules 0–33) replays exactly.
2. `npx vitest run src/data/campaign.test.ts`: closing texts, facts in both locales, French rules, no digits.
3. `npx vitest run src/content/campaign.closing.test.ts`: the last act from an arc's end, mid-arc, after the
   mastermind; alone; with nothing held; reload in the middle; a lost company; an arc with older rules.
4. `npx vitest run src/content/campaign.closing.sim.test.ts`: SC-001, SC-003, SC-004 and SC-006 over simulated campaigns.
5. `npx vitest run src/content/campaign.sim.test.ts -t "replays 1,000"`: the replay budget holds.

By hand: end a campaign at an arc's end and another in mid-arc, on a phone and a computer, in both modes; go back from the
confirmation; reload during the last act; export the chronicle.

## Stage 2

1. `npx vitest run src/content/campaign.legacy.test.ts`: traces of a finished campaign, exclusions, storage, links.
2. `npx vitest run src/content/campaign.legacy.sim.test.ts`: SC-005; no trace without a finished campaign.

By hand: finish a campaign, start another with other characters, play three arcs; follow a trace to its campaign; delete
the first campaign and open the second again.

## Stage 3

`npx vitest run src/components/campaign/closedBook src/components/campaign/campaignList`; open a finished campaign from
the list with the keyboard only.

## Every stage

Full suite, `npm run typecheck`, `npm run lint`, `npm run build`, Storybook build. Limits are in the
[spec's success criteria](spec.md#success-criteria-mandatory); fields are in [data-model.md](data-model.md).
