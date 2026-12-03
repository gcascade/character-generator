---

description: "Tasks for spec 017: character trait, weakness and secret"
---

# Tasks: Character Depth (Trait, Weakness, Secret)

**Input**: Design documents from `/specs/017-character-depth/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: required by the constitution (principle III): every component gets a test and a story, logic gets unit tests.

**Organization**: by user story, in priority order.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1–US5)

## Phase 1: Setup

- [x] T001 Add the depth fragment fields to the fragment type in src/content/data.ts: `category` gains `"trait" | "weakness" | "secret"`; optional `alignments: CharacterAlignment[]`, `classes: CharacterClass[]`, `excludes: string[]` (trait ids a weakness contradicts) and `flaw: string` (an arena flaw id); load `traits.json`, `weaknesses.json`, `secrets.json` per locale like the other fragment texts
- [x] T002 [P] Add `traitId`, `weaknessId`, `secretId` (optional) to `ContentRefs` and `depthText?: { trait?: string; weakness?: string; secret?: string }` to `Character` in src/types/character.ts

## Phase 2: Foundational (content, blocking every story)

- [x] T003 Write at least 30 traits, 30 weaknesses (11 or more mapped to the arena flaws `flaw-gullible`, `flaw-clumsy`, `flaw-glutton`, `flaw-coward`, `flaw-hothead`, `flaw-beast-fear`, `flaw-loud`, `flaw-frail`, `flaw-greedy`, `flaw-unlucky`, `flaw-heavy-sleeper`) and 40 secrets in English and French with the character builder (scratchpad, outside the repo): ids `trait-<slug>`, `weakness-<slug>`, `secret-<slug>` appended to src/data/content/fragments.json, texts in src/data/locales/{en,fr}/traits.json, weaknesses.json, secrets.json; French agreement-free or with three-form selections, narrow no-break spaces, no elision before a name; `excludes` for contradictory pairs; `alignments` / `classes` where the text needs them
- [x] T004 Extend the content tests in src/data/content.test.ts: the three new files exist in both locales with the same keys and placeholders; at least 30 / 30 / 40; every `excludes` id is a trait and every `flaw` an arena flaw; every alignment × class combination can draw at least 10 traits, 10 weaknesses and 10 secrets (FR-012)
- [x] T005 Create src/content/depth.ts: `fitsDepth(fragment, character)`, `pickDepth(character, random)` (trait, then a weakness the trait allows, then a secret), `withDepth(character)` (fills missing or unfitting ids with a stream seeded by `${firstName}|${lastName}|${race}|${characterClass}|${gender}|${alignment}|${age}`), `keepFitting(character)` (redraws only parts that no longer fit) and `rerollDepth(character, part)`; a new trait redraws a weakness it excludes; rerolling a part drops its `depthText` entry
- [x] T006 [P] Unit tests in src/content/depth.test.ts: fitting by alignment and class, exclusions never drawn together, `withDepth` is deterministic and keeps valid ids, `rerollDepth` changes only its part, `keepFitting` keeps fitting parts

## Phase 3: User Story 1 — a character has a personality, a weakness and a secret (P1) 🎯 MVP

**Goal**: every generated character shows the three parts in a Personality section, in both languages.

**Independent test**: generate characters of every alignment and class in both languages; read the section.

- [x] T007 [US1] Fill the depth ids in `pickContent` and run `withDepth` in `contentOf` in src/content/generate.ts
- [x] T008 [US1] Return `depth: { trait, weakness, secret }` from `renderCharacter` in src/content/character.ts (written `depthText` in the character's text language first, else the fragment text with the usual placeholders and gender selections; missing ids filled by `withDepth`)
- [x] T009 [P] [US1] Create src/components/character/characterDepth/CharacterDepth.tsx per contracts/ui.md: a "Personality" section with Trait, Weakness and Secret entries; the secret's text is not rendered until "Reveal the secret" is pressed, "Hide the secret" folds it, and a change of `secretKey` hides it again; optional `onReroll(part)` dice buttons
- [x] T010 [P] [US1] Test src/components/character/characterDepth/CharacterDepth.test.tsx (hidden by default, reveal and hide, hidden again on a new `secretKey`, accessible names, `onReroll` called with the right part) and story CharacterDepth.stories.tsx
- [x] T011 [US1] Add the UI strings `depth.title`, `depth.trait`, `depth.weakness`, `depth.secret`, `depth.reveal`, `depth.hide`, `reroll.trait`, `reroll.weakness`, `reroll.secret` to src/data/locales/{en,fr}/ui.json (French "Secret" as for side characters)
- [x] T012 [US1] Show `CharacterDepth` once after the story in src/components/character/characterBackground/CharacterBackground.tsx (generator) and src/components/character/characterDetail/CharacterDetail.tsx (saved, party member, shared), never inside the story text
- [x] T013 [US1] 1,000-draw test in src/content/generate.test.ts: three fitting parts, no excluded pair, no placeholder left in either language, no secret above 15% for one alignment and class (SC-001, SC-004)

## Phase 4: User Story 2 — each part rerolls on its own (P2)

**Goal**: one dice per part; alignment and class rerolls keep fitting parts.

**Independent test**: reroll each part; reroll alignment and class.

- [x] T014 [US2] Call `keepFitting` after the alignment and class cases of `rerollWithApp` in src/content/generate.ts
- [x] T015 [US2] Add a `rerollDepth(part)` action next to the other rerolls in the character context (src/contexts/CharacterContext.tsx and src/hooks/useCharacterGenerator.ts) with the "nothing else fits" message when no other part fits, and pass it as `onReroll` from CharacterBackground
- [x] T016 [P] [US2] Tests: reroll of each part and of alignment/class in src/content/generate.test.ts; dice buttons on the generator page in the existing page or component test

## Phase 5: User Story 3 — saved and shared characters keep their depth (P2)

**Goal**: storage and links carry the parts; older data gets stable, fitting parts.

**Independent test**: save, reload, share, open; open an older character and a `c1.` link.

- [x] T017 [US3] Accept the optional `traitId`, `weaknessId`, `secretId` in `content` (trimmed, 1–4000 characters) and `depthText` (each 1–300 characters) in src/content/storedCharacter.ts
- [x] T018 [US3] Share links per contracts/share-link-c2.md in src/content/share.ts: write `c2.` with nine refs and optional depth text; read `c1.` (six refs, depth filled by `withDepth`) and `c2.`
- [x] T019 [P] [US3] Tests: stored round trip and older character without depth (same parts on two loads) in src/content/storedCharacter.test.ts; `c2.` round trip and `c1.` decoding in src/content/share.test.ts

## Phase 6: User Story 4 — the secret stays hidden (P3)

**Goal**: hidden on every sheet until revealed (FR-010).

**Independent test**: open the generator, a saved character, a party member and a shared link.

- [x] T020 [US4] Pass a `secretKey` that changes with the secret (id or written text) wherever `CharacterDepth` is used, and check in the Share page test (src/pages/share/Share.test.tsx) that the secret is hidden until revealed

## Phase 7: User Story 5 — AI writes the three parts (P3)

**Goal**: optional AI text, validated, with fallback.

**Independent test**: mocked AI answers with and without depth.

- [x] T021 [US5] Add an optional `depth: { trait, weakness, secret }` (each 1–300 characters) to the answer schemas in src/ai/schemas.ts, ask for it in src/ai/prompts.ts, and store valid texts as `depthText` in src/ai/generate.ts (invalid or missing parts fall back to fragments)
- [x] T022 [P] [US5] Tests in src/ai/schemas.test.ts and src/ai/generate.test.ts: a valid depth is kept and marked as AI, a missing or invalid part falls back

## Phase 8: Arena flaw (FR-014, FR-015)

- [x] T023 When a character enters the roster (`addCharacter`, `addParty` in src/content/arena.ts), replace the drawn flaw by the weakness's `flaw` when it has one, normalised by `normalizePerks`
- [x] T024 [P] Test in src/content/arena.test.ts: a character whose weakness maps to a flaw enters with it; others keep a drawn flaw; then run the 2,000-match balance measurement and keep class win rates within 13–19%

## Phase 9: Polish

- [ ] T025 Update CLAUDE.md (story parts, `depth.ts`, `c2.` links, hidden secret, arena flaw)
- [ ] T026 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, and walk through quickstart.md with screenshots at 1280 and 390 px

## Dependencies

- Phase 1 → Phase 2 → US1 (MVP). US2, US3, US4, US5 and the arena phase depend on US1 only and can follow in any order.

## Parallel examples

- After T005: T006 and T009/T010 (different files).
- After US1: T016, T019, T022 and T024 (separate test files).

## Implementation strategy

Ship US1 with US2 and US3 (a character must keep and reroll its parts before it is useful), then US4, the arena flaw
and US5 in the same pull request if the diff stays readable; otherwise split after US3.
