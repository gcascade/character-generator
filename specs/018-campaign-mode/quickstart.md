# Quickstart: validating Campaign Mode

Prerequisites: `npm install`, `npm start`, open `http://localhost:5173/character-generator/campaign`.

## Automated (from stage 1, extended at each stage)

- `npm run test:run`:
  - **Engine**:
    - determinism (same inputs, same states);
    - the outcome thresholds: 1–10 critical success, 91–100 critical failure, the chance in between;
    - each outcome follows its own branch;
    - who acts (the best free member for party situations, the named one for personal situations, never a member
      whose alignment forbids the option);
    - modifiers in the breakdown;
    - dire states: escalation on a second critical failure of the same family, remedies;
    - only losing every member ends the campaign.
  - **Time (stage 2)**: days and seasons, supplies per member per day, hunger and fatigue penalties, the villain's
    clock, roads and recurring places.
  - **Towns (stage 3)**: services cost what they show, the blacksmith raises an item's level, prices change with
    reputation and outlawed.
  - **Stage 4**:
    - boss graphs, with pressure and its threshold;
    - recruits only from recruit situations, and never more than six members;
    - progress capped at base + 20 and at 95;
    - passives;
    - alignment clashes, discontent and departures;
    - away members do not act.
  - **Stage 5**:
    - cast mix: at most half saved, at least half generated;
    - `g1.` round trips and repairs;
    - records counted once;
    - an epilogue for every member.
  - **1,000-arc simulations with random choices**:
    - every arc reaches its climax;
    - all endings occur, none above 60%;
    - no situation above 25% of arcs, fights at most a quarter of situations;
    - no placeholder left in either locale;
    - replaying 1,000 decisions takes under 100 ms.
  - **Data**: every reference exists, every option has its four outcomes, every situation is reachable, French
    rules hold.
  - **Components**: one test each.
- `npm run typecheck`, `npm run lint`, `npm run build`.

## Manual (1280 px and 390 px, EN and FR)

1. Compose a company from two saved characters and one drawn character, then start. Check the title, the villain,
   the goal and the date. No chapter number appears anywhere.
2. Play a situation to each of its four outcomes (replay or use a test seed). Check that the texts differ and that a
   critical failure has a logical consequence, sometimes for the whole company.
3. Check the chance breakdown on several options. Get a member wounded or tired and see the chance drop.
4. Reload mid-situation: the tale resumes at the same decision.
5. Stage 2 and later: choose roads, watch days and supplies, rest, and visit a town's buildings.
6. Stage 4 and later: fight a boss, accept a recruit, take an option that offends a member, send a member on an errand.
7. Stage 5: save a generated side character, share an arc, export the chronicle, retire the company and read the
   epilogue, then open a member's page.
