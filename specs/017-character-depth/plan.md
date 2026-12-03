# Implementation Plan: Character Depth (Trait, Weakness, Secret)

**Branch**: `017-character-depth` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/017-character-depth/spec.md`

## Summary

Every character gets three new story parts: a personality trait, a weakness and a secret. They are fragments, like
the origin or the goal: ids stored in the character's content, texts per locale with gender selections, chosen by
alignment and class. They are shown together in a "Personality" section, the secret hidden until revealed. Each part
rerolls on its own; alignment and class rerolls redraw only the parts that no longer fit. Saved characters and older
share links get fitting parts once, then keep them; a new link version (`c2.`) carries them. AI may write them,
validated and with fallback. A weakness with an arena equivalent becomes the contestant's arena flaw.

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19

**Primary Dependencies**: MUI 9, zod (validation), in-house i18n; no new dependency

**Storage**: `localStorage` (saved characters, current character, party members), through the existing zod schemas

**Testing**: Vitest + Testing Library; content tests in `src/data/content.test.ts`; 1,000-draw tests in `src/content`

**Target Platform**: static site on GitHub Pages, modern browsers

**Project Type**: single-page web application (client only)

**Performance Goals**: generation and rerolls stay instant (a few filters over a few hundred fragments)

**Constraints**: works without AI; old saved data and old links keep working; French agreement rules

**Scale/Scope**: about 30 traits, 30 weaknesses and 40 secrets at first, per locale; one new sheet section; one link version

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check |
| --- | --- |
| I. Works Without AI | Pass: the three parts come from data; AI only overrides them, with fallback (research R6). |
| II. Content Is Data | Pass: fragments in `src/data/content/fragments.json`, texts in `src/data/locales/<locale>/{traits,weaknesses,secrets}.json`, gender by selections, never duplicated per gender. |
| III. Everything Tested | Pass: the new section component gets a test and a story; generation, rerolls, storage, links, AI fallback and arena flaws get unit tests (quickstart). |
| IV. Validate External Inputs | Pass: stored characters, links (`c2.`) and AI answers are parsed with zod; unknown ids are replaced by fitting ones. |
| V. Client-Side Only | Pass: nothing leaves the browser; the secret is hidden in the UI, not encrypted (it is a game aid, not a security feature). |
| VI. Keep It Simple | Pass: the existing fragment, reroll and link mechanisms are extended; no new library, no new store. |

Re-check after design: still passes (see data-model.md and contracts).

## Project Structure

### Documentation (this feature)

```text
specs/017-character-depth/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1: fragments, refs, stored shapes
├── quickstart.md        # Phase 1: validation guide
├── contracts/
│   ├── share-link-c2.md # The character link, version 2
│   └── ui.md            # The Personality section and its controls
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── types/character.ts                 # ContentRefs gains traitId, weaknessId, secretId (optional)
├── content/
│   ├── data.ts                        # DepthFragment fields (alignments, classes, excludes, flaw)
│   ├── depth.ts                       # NEW: pickDepth, fitsDepth, withDepth, rerollDepth
│   ├── generate.ts                    # pickContent fills depth; alignment/class rerolls keep fitting parts
│   ├── character.ts                   # renderCharacter returns depth texts (fragments or written)
│   ├── storedCharacter.ts             # optional depth ids and written depth text
│   ├── share.ts                       # c2. payload with nine refs; c1. still read
│   └── arena.ts                       # addCharacter/addParty: weakness flaw replaces the drawn flaw
├── ai/schemas.ts, prompts.ts, generate.ts  # optional depth in the answer, validated, with fallback
├── components/character/
│   ├── characterDepth/                # NEW: CharacterDepth (trait, weakness, hidden secret) + test + story
│   └── characterDetail/, characterBackground/  # show CharacterDepth once
├── contexts/DataContext.tsx           # withDepth on load (like withIds), saved back
└── data/
    ├── content/fragments.json         # trait, weakness, secret fragments
    └── locales/{en,fr}/traits.json, weaknesses.json, secrets.json, ui.json
```

**Structure Decision**: single project; the feature extends the existing character content pipeline
(fragments → content refs → render → sheet) and adds one module (`depth.ts`) and one component (`CharacterDepth`).

## Complexity Tracking

No constitution violation to justify.
