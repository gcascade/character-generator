# Quickstart: Validating Character Depth

## Prerequisites

`npm ci`, then `npm start` (http://localhost:5173/character-generator/). No AI provider needed.

## Automated checks

```bash
npm run test:run
npm run typecheck
npm run lint
```

They must cover:

1. **Content** (`src/data/content.test.ts`): every trait, weakness and secret has text in both locales with the same
   placeholders; French rules hold; at least 30 / 30 / 40; every alignment × class can draw at least 10 of each.
2. **Generation** (1,000 draws): every character has the three parts, each fitting its alignment and class, never an
   excluded trait/weakness pair; no secret above 15% for one alignment and class (SC-004).
3. **Rerolls**: rerolling one part changes only that part; alignment and class rerolls keep fitting parts.
4. **Storage**: an older saved character (no depth ids) loads with three fitting parts and keeps them after a reload.
5. **Links**: a `c2.` link round-trips the three parts; a `c1.` link opens with fitting parts.
6. **AI**: a mocked answer with depth text is used and marked as AI; a mocked answer without it falls back.
7. **Component**: `CharacterDepth` hides the secret, reveals and hides it, hides it again when `secretKey` changes,
   and calls `onReroll` with the right part.
8. **Arena**: a character whose weakness maps to a flaw enters the roster with that flaw; the 2,000-match balance
   measurement stays within 13–19% per class.

## Manual walkthrough

1. Generate a character: the Personality section shows a trait, a weakness and "Reveal the secret".
2. Reveal the secret, then reroll it: the new secret is hidden again.
3. Switch to French: the same three parts, in French, with the right agreements.
4. Save the character, reload: same parts. Share it, open the link in a private window: same parts, secret hidden.
5. Add the character to the arena: if the weakness is, say, gluttony, the roster shows the Glutton flaw.
