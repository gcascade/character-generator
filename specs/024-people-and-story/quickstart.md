# Quickstart: People and story (stage 1)

```bash
npx vitest run src/content/campaign.rivals.test.ts src/content/campaign.rivals.sim.test.ts
npx vitest run src/content/campaign.compat.test.ts src/data/campaign.test.ts
npm run typecheck && npm run lint
```

Expected:

- Compat: every recorded rules-26 campaign replays exactly.
- Rivals test: no side character of a rules-27 arc renders as a rival at first meeting; a wronged side character can
  become a rival (announced once, then shown as rival in `CastList`); a hidden rival renders as a stranger until its
  reveal scene; a rival company is glimpsed before `rv-meet` can be drawn.
- Simulation: prints rivals grown per campaign and the wronged / well-treated ratio (≥ 3, SC-002).
- Manual: start a campaign at `/campaign/new`, play an arc, open the journal's Encounters: roles show occupations or
  "Stranger", never "Rival" until the tale says so; nothing shows grievances or numbers.
