# Quickstart: Validating the Campaign Plot

Run these checks at the end of each stage. Details of what is checked live in [contracts/](contracts/) and
[data-model.md](data-model.md).

## Prerequisites

```bash
npm ci
```

## Every stage

```bash
npm run test:run
```

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm run build && npm run build-storybook
```

All green before the PR. Then small screenshots (desktop 1280 px and phone 390 px, light and dark) of the play page with
`vite preview` and a seeded `localStorage["campaigns"]`.

## Compatibility (every stage)

- `src/content/campaign.compat.test.ts` replays the pre-feature fixtures: every arc's journal digest is unchanged
  (SC-007).
- A campaign saved before the stage, opened in the app: the current arc ends as it would have; the next arc starts with
  the lead (stage 1) and the newer rules.
- An old `#g1.` link (no `rules` element) opens and shows the arc as it was told.

## Stage 1 — acts and vigils

- Start a campaign: the opening names the adversary, the scheme in words and the goal; the trail reads "The lead".
- Play on: after a few scenes, a vigil (talk naming two members, watch choice, camp action), then the narrator's hunt
  line; the trail reads "The hunt". Later: vigil, confrontation line, then the confrontation.
- A company of one: the vigil is a solitary night.
- `campaign.plot.sim.test.ts`: 1,000 arcs, acts in order, two vigils per completed arc, lengths unchanged (SC-001,
  SC-010 first half).
- No digit in the trail (render test).

## Stage 2 — clues and the point of no return

- A clue scene succeeded: the outcome names the clue, the trail shows a seal, the journal's quest section lists it.
  Failed: the clue stays in shadow.
- End of the hunt: "Strike now" / "Prepare more", costs in words; after two "prepare", only "Strike now".
- Confrontation cards look the same with or without clues (same number, no mark, order or colour); the journal
  states the clues as facts; after the roll the dice list the clue.
- Simulation: SC-002 rates; 100 % of confrontations after the point of no return.

## Stage 3 — transitions, narration, sky

- The miller's failure: the exit line says what was lost; a leaving line ("The company leaves the mill…") comes before
  the crossroads.
- Each scene: 3–5 lines before the next decision (SC-004 in simulation); the header shows the time and the weather; fog
  hardens perception and the scene says so.
- Content test: exits for every outcome of every scene, in both languages (SC-003).

## Stage 4 — the adversary

- Act changes tell a move; a lieutenant is named before each confrontation; a beaten lieutenant never comes back; an
  escaped adversary may return later with a recalled meeting.
- A cast scene told as a dialogue shows bubbles with portraits (or emblems).
- Six new adversaries in both languages.

## Stage 5 — lasting consequences

- Each mark (injury, debt, favour, town standing, rival, omen) appears, shows on the sheet or in the journal, comes back
  in a later scene, and the epilogue mentions injuries, unpaid debts, rivals and the adversary's fate (SC-005 in
  simulation; ≥ 60 new scenes counted by the content test).

## Stage 6 — the play page

- Desktop 1280 × 900: game bar, trail, scene, cards, party frames, minimap as in `mockups/d-main.webp`; cards visible
  without scrolling once the scene is told.
- Phone 390 px: tab bar never covers the cards; journal, company and map open from it; red dot after a wound or a clue.
- Keyboard only: 1–9 choose, J/M/C open, Escape closes; nothing fires while renaming the company.
- Reduced motion (emulated): seals, shakes and glows appear without movement.
- Dark mode: palette contrast test stays green.
