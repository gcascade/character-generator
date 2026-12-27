# Quickstart: the grand finale, stage 1

```bash
npx vitest run src/content/campaign.compat.test.ts      # rules 42 and older replay exactly
npx vitest run src/content/campaign.finale              # letters, understanding, last road, the finale played, simulation
npx vitest run src/data/stories.test.ts                 # texts: parity, sources, leads
npm run storybook                                       # Decision panel → "LastRoad"
```

By hand: play a campaign of several stories; letters appear in the journal; after some of them an entry compares them; at an arc's end the last
road stands beside the others and asks to confirm; the finale leads back to places of earlier stories and ends in the last evening.
