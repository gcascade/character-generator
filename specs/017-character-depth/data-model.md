# Data Model: Character Depth

## Depth fragment (`src/data/content/fragments.json`)

| Field | Type | Rules |
| --- | --- | --- |
| `id` | string | `trait-<slug>`, `weakness-<slug>` or `secret-<slug>`; unique; never renamed (links use slugs) |
| `category` | `"trait" \| "weakness" \| "secret"` | |
| `alignments` | CharacterAlignment[] (optional) | absent = every alignment |
| `classes` | CharacterClass[] (optional) | absent = every class |
| `excludes` | string[] (optional, weaknesses) | trait ids this weakness contradicts |
| `flaw` | string (optional, weaknesses) | an arena flaw id (`ARENA.perks` with `flaw: true`) |

Texts: `src/data/locales/<locale>/traits.json`, `weaknesses.json`, `secrets.json`, keyed by id; same placeholders in
every locale (`{firstName}`, `{fullName}`, `{{m|f|n}}` selections). A trait or weakness reads as one sentence; a secret
as one or two.

## Content references (`ContentRefs`)

Existing: `titleId`, `originId`, `trainingId`, `turningPointId`, `goalId`, `epithetId`.

Added (optional in storage, always present after `withDepth`): `traitId`, `weaknessId`, `secretId`.

Invariants:

- each id belongs to its category and fits the character's alignment and class;
- the weakness's `excludes` never contains the current `traitId`.

## Written depth text (AI)

`depthText?: { trait?: string; weakness?: string; secret?: string }` on `Character`, each 1–300 characters, in
`textLanguage`, with `textSource: "ai"`. A written part overrides its fragment; rerolling the part removes it.

## Stored character (`storedCharacter.ts`)

- `content` accepts the three optional ids (trimmed, 1–4000 characters, like the others).
- `depthText` is optional and validated as above.
- Unknown ids are not an error at parse time; `withDepth` replaces any id that no longer exists or no longer fits.

## Arena contestant

No new field: when a character enters the roster, its perks become `[drawn perk, weakness.flaw ?? drawn flaw]`,
normalised by `normalizePerks` as today.

## State transitions

| Event | Trait | Weakness | Secret |
| --- | --- | --- | --- |
| Generate | drawn | drawn, allowed by the trait | drawn |
| Reroll trait | another fitting | redrawn only if the new trait excludes it | kept |
| Reroll weakness | kept | another fitting and allowed | kept |
| Reroll secret | kept | kept | another fitting (shown hidden) |
| Reroll alignment / class | kept if it fits, else redrawn | same | same |
| Load an older character / open a `c1.` link | drawn once | drawn once | drawn once |
