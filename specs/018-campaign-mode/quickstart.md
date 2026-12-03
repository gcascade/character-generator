# Quickstart: validating Campaign Mode

Prerequisites: `npm install`, `npm start`, open `http://localhost:5173/character-generator/campaign`.

## Automated

- `npm run test:run`:
  - engine: determinism (same inputs give the same states), the three outcome bands, who acts (best free member for
    party scenes, named member for personal ones), wounds and ailments changing chances, item passives, progress
    capped, recruits only from recruit scenes, the company never above six, defeat when no one is free;
  - 1,000-arc simulations with random choices:
    - every arc reaches its climax within 12 chapters;
    - all three endings occur, none above 60%;
    - no scene above 25% of arcs, fights at most a quarter of chapters;
    - no placeholder left in either locale;
  - cast: at most half saved and at least half generated (with and without saved side characters);
  - storage and links: round trips, repair of unknown ids, `g1.` decoding;
  - data: every effect, condition, item, passive and boss reference exists, French rules hold;
  - components: one test each.
- `npm run typecheck`, `npm run lint`, `npm run build`.

## Manual (1280 px and 390 px, EN and FR)

1. Compose a company from two saved characters and one drawn character, then start. Check the arc's title, villain
   and goal.
2. Play five chapters. On each option, check the chance breakdown. Get a member wounded and check that their next
   matching chance drops.
3. Reach a boss fight. Play its steps, and check the pressure gauge and a member thrown out of the fight.
4. Reload mid-chapter: the campaign resumes at the same place.
5. Accept a recruit from a recruit scene; decline another.
6. Save a generated side character from the cast panel, then find it in My collection.
7. Win an arc, start the next one, share the arc and open the link in a private window. Export both chronicle formats.
8. Open a saved member's page and check the campaign record.
