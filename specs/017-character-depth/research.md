# Research: Character Depth

## R1. Where the parts live

- **Decision**: three new fragment categories, `trait`, `weakness` and `secret`, in `fragments.json`; their ids are
  stored in `ContentRefs` as `traitId`, `weaknessId`, `secretId`, optional in the type and in stored data.
- **Rationale**: the same pipeline as the origin or the goal: language-independent ids, texts per locale, short slugs in
  links, replacement when an id disappears.
- **Alternatives**: a separate `depth` object on `Character` (rejected: a second content pipeline for the same job);
  free text only (rejected: no language switch, against principle II).

## R2. Fitting a character

- **Decision**: depth fragments may carry `alignments` (a list of alignments) and `classes` (a list of classes); a
  weakness may carry `excludes` (trait ids it contradicts) and `flaw` (an arena flaw id). `fitsDepth(fragment,
  character)` checks lists; `pickDepth` draws a trait, then a weakness that the trait allows, then a secret.
- **Rationale**: existing fragments match one exact alignment; secrets need groups (all good alignments, all evil
  ones), so lists are clearer than duplicating fragments per alignment.
- **Alternatives**: a `moral: good | neutral | evil` field (rejected: some secrets fit lawful characters across
  morals, a list covers both); weights per alignment (rejected: not needed for a first version).

## R3. Older saved characters

- **Decision**: `withDepth(character)` adds missing depth ids with fitting picks drawn from a random stream seeded by the
  character's identity (names, race, class, gender, alignment, age). The same older character therefore always gets
  the same parts, wherever it is loaded (saved characters, history, parties, arena rosters, `c1.` links), with no
  migration step; a character that is saved again stores them.
- **Rationale**: characters are read in five places; a deterministic fill keeps them stable everywhere (FR-008) without
  touching every loader, and the zod schemas stay pure parsers.
- **Alternatives**: filling on load in `DataContext` only (rejected: history, parties and links would draw new parts on
  every visit).

## R4. Share links

- **Decision**: a new version `c2.`: the same positional payload with nine refs (title, origin, training, turning point,
  goal, epithet, trait, weakness, secret) and an optional written depth text. `c1.` (six refs) is still read and gets
  fitting depth parts on open; links are always written as `c2.`.
- **Rationale**: CLAUDE.md asks for a new prefix when the format changes; positional arrays cannot grow silently in
  the middle.
- **Alternatives**: appending an optional tenth element to `c1.` (rejected: the refs array has a fixed length of six).

## R5. Rerolls

- **Decision**: `rerollDepth(character, part)` draws another fitting fragment for that part only (a new weakness also
  respects the trait's exclusions, a new trait drops a weakness it contradicts by redrawing it). Alignment and class
  rerolls call `keepFitting(character)`, which redraws only the parts that no longer fit (FR-007). The sheet gets one
  dice button per part, like side characters.
- **Rationale**: `rerollWithApp` takes `keyof Character`; depth parts are not character properties, so a separate,
  small function is clearer than widening that switch.
- **Alternatives**: locks per part (rejected by the spec's assumptions).

## R6. AI

- **Decision**: the AI answer schema gets an optional `depth: { trait, weakness, secret }` (each 1–300 characters).
  Valid texts are stored as written depth text with the character's `textLanguage`/`textSource`, overriding the
  fragments; a missing or invalid field falls back to the fragment (FR-011). Rerolling a part drops its written text.
- **Rationale**: same rules as the written background: validated, marked as AI, replaced by the app's content when
  rerolled.

## R7. Hiding the secret

- **Decision**: `CharacterDepth` shows the secret's text only after a "Reveal the secret" button is pressed; a "Hide"
  button folds it again. The state is local and keyed by the secret's id (or text), so a new or rerolled secret starts
  hidden. Hidden text is not in the DOM, so screen readers only hear the button.
- **Rationale**: FR-010; nothing to store, nothing to share.
- **Alternatives**: blur with CSS (rejected: the text stays readable by screen readers and in copy-paste).

## R8. Arena flaw

- **Decision**: weakness fragments may name an arena flaw (`flaw: "flaw-glutton"`…). When a character is added to the
  arena (one by one or with a party), `addCharacter` keeps the drawn perk and replaces the drawn flaw by the weakness's
  flaw when it has one; the roster can still change it (FR-014). Random fills (no character content) are unchanged.
  After the change, the 2,000-match balance measurement is run again (FR-015).
- **Rationale**: only the initial loadout changes; the engine and its balance stay as they are, and contestants keep
  their snapshot.

## R9. Content size and rules

- **Decision**: at least 30 traits, 30 weaknesses (at least 11 mapped to the 11 arena flaws) and 40 secrets, written
  with the character builder (outside the repo) and checked by the content tests (same placeholders in both
  languages, French rules) plus a new test: every alignment × class combination draws from at least 10 of each
  (FR-012), and no excluded pair is ever drawn (FR-004).
