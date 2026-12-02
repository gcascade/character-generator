# Contract: Personality Section

## `CharacterDepth` component

Props:

- `trait`, `weakness`, `secret`: rendered texts (strings) for the current locale.
- `secretKey`: a value that changes whenever the secret changes (its id or text); a change hides the secret again.
- `onReroll?(part)`: when given, each part shows a dice button (`trait`, `weakness`, `secret`).

Rendering:

- A section titled "Personality" / "Personnalité" (an `h2` or the level that fits the page), with three labelled
  entries: "Trait" / "Trait de caractère", "Weakness" / "Faiblesse", "Secret" / "Secret" (the same word as for side
  characters).
- The secret entry shows a "Reveal the secret" / "Révéler le secret" button instead of its text; once pressed, the
  text and a "Hide the secret" / "Masquer le secret" button are shown.
- Dice buttons have accessible names "Reroll the trait", "Reroll the weakness", "Reroll the secret" (and French
  equivalents), like the other reroll buttons.

Placement:

- Generator sheet, saved character page, party member view and shared page: once, after the story and before the
  arena record; never repeated in the story text.

UI strings live in `src/data/locales/<locale>/ui.json` (`depth.*`).
