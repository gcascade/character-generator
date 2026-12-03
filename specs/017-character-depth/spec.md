# Feature Specification: Character Depth (Trait, Weakness, Secret)

**Feature Branch**: `017-character-depth`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: User description: "Character depth: add a new part to generated character stories, without AI, in English and French. Each character gets a personality trait (how they behave), a weakness or fear (what can make them falter), and a secret (something they hide, which a game master can use). Like the existing story parts (origin, training, turning point, goal, epithet), each is a fragment id chosen from data, rendered per locale with gendered text, rerollable, lockable like other parts, kept in saved characters, and carried by share links (older characters and older links without them must keep working, getting the new parts filled in). Fragments may depend on alignment or class where it makes sense (an evil character's secret differs from a good one's). The new parts appear on the character sheet in their own section, not repeated elsewhere. AI generation, when enabled, may write them too. Also consider whether side characters (NPCs) already have a secret section and keep wording consistent."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A generated character has a personality, a weakness and a secret (Priority: P1)

A player or game master generates a character. Besides the story (origin, training, turning point, goal), the sheet
now shows a short "Personality" section: one trait that says how the character behaves, one weakness or fear that can
make them falter, and one secret they hide. The three lines read naturally in the chosen language and agree with the
character's gender, and they fit the character: a cruel secret does not land on a saint, and a mage's weakness can be
about magic.

**Why this priority**: it is the feature itself; it makes every character more playable at the table, with no AI.

**Independent Test**: generate characters of every alignment and class in both languages and read the new section.

**Acceptance Scenarios**:

1. **Given** no AI is configured, **When** the user generates a character, **Then** the sheet shows a trait, a
   weakness and a secret, in the interface language, without any placeholder or broken agreement.
2. **Given** a lawful good character, **When** the secret is drawn, **Then** it is never one reserved for evil
   characters (and the reverse for evil characters).
3. **Given** the user switches the language, **When** the sheet is shown again, **Then** the same trait, weakness and
   secret are shown in the other language.

---

### User Story 2 - Each part can be redrawn on its own (Priority: P2)

The user likes the trait but not the secret. They redraw the secret alone; the rest of the character stays as it is.
The new secret still fits the character's alignment and class.

**Why this priority**: the generator is built around rerolling one property at a time; the new parts must behave the
same way.

**Independent Test**: reroll each of the three parts and check that only that part changes and that it still fits.

**Acceptance Scenarios**:

1. **Given** a generated character, **When** the user rerolls the secret, **Then** only the secret changes, to
   another one that fits the character.
2. **Given** the user changes the character's alignment by a reroll, **When** the current trait, weakness or secret no
   longer fits the new alignment, **Then** that part is redrawn to one that fits; parts that still fit are kept.

---

### User Story 3 - Saved and shared characters keep their depth (Priority: P2)

The user saves a character and shares it by link. The saved copy and the person opening the link see the same trait,
weakness and secret. Characters saved and links created before this feature still open; they get a trait, a weakness
and a secret that fit them, drawn once and then kept.

**Why this priority**: losing or changing these parts between sessions or devices would make them useless at the
table.

**Independent Test**: save, reload, share and open a character; open an older saved character and an older link.

**Acceptance Scenarios**:

1. **Given** a saved character, **When** the page is reloaded, **Then** the same three parts are shown.
2. **Given** a share link made after this feature, **When** someone opens it, **Then** they see the same three parts.
3. **Given** a character saved, or a link made, before this feature, **When** it is opened, **Then** it shows three
   parts that fit the character, and a saved character keeps them from then on.

---

### User Story 4 - The secret can stay hidden from the player (Priority: P3)

A game master generates a character for a player but does not want the player to read the secret over their
shoulder. The secret is hidden on the sheet until someone chooses to reveal it with a click; it can be hidden again.
A share link still carries the secret, hidden in the same way until the reader reveals it (clarified 2026-12-02,
option B).

**Why this priority**: a secret is only useful if it can stay secret; but the right behaviour depends on how the
maintainer uses the sheet.

**Independent Test**: generate a character, check how the secret is shown, then share it and open the link.

**Acceptance Scenarios**:

1. **Given** a character with a secret, **When** the sheet is shown, **Then** the secret's text is hidden and a
   "Reveal the secret" control is shown in its place.
2. **Given** the secret is hidden, **When** the user reveals it, **Then** its text is shown and can be hidden again.
3. **Given** a shared character, **When** someone opens the link, **Then** the secret is hidden until they reveal it.
4. **Given** a new character is generated or the secret is rerolled, **When** the sheet is shown, **Then** the secret
   is hidden again.

---

### User Story 5 - AI writes the three parts when enabled (Priority: P3)

With an AI provider enabled, the generated story also comes with a trait, a weakness and a secret written by the AI,
consistent with the rest of the story. If the AI answer lacks them or is invalid, the generator's own parts are used.

**Why this priority**: AI is a bonus; the feature must already be complete without it.

**Independent Test**: generate with a mocked AI answer that includes, then omits, the three parts.

**Acceptance Scenarios**:

1. **Given** AI is enabled and answers with the three parts, **When** the character is shown, **Then** the AI's text
   is used, marked as AI-written like the rest of the story.
2. **Given** AI is enabled but its answer has no valid trait, weakness or secret, **When** the character is shown,
   **Then** the missing parts come from the generator and the character is still complete.

---

### Edge Cases

- A non-binary character: the French text uses neutral phrasing, never a neopronoun or inclusive punctuation.
- A part's text no longer exists in the data (removed later): the character shows another part of the same kind that
  fits, like the other story parts.
- A party of several characters: each member gets their own parts; the party does not need two members with the same
  secret.
- The trait and the weakness must not contradict each other (for example "fearless" and "afraid of everything").
- A character whose weakness has no arena equivalent enters the arena with a flaw drawn as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every generated character MUST have exactly one personality trait, one weakness and one secret, drawn
  from the generator's own content, with no AI needed.
- **FR-002**: Each of the three parts MUST exist in English and French with the same meaning, agree with the
  character's gender, and follow the project's French rules (neutral phrasing for non-binary characters, narrow
  no-break spaces, no elision before a name).
- **FR-003**: Parts MAY be reserved for some alignments or classes; a character MUST only get parts that fit their
  alignment and class.
- **FR-004**: A trait and a weakness that contradict each other MUST NOT be drawn together.
- **FR-005**: The sheet MUST show the three parts together in one section of their own; they MUST NOT be repeated in
  the story text or elsewhere on the sheet.
- **FR-006**: The user MUST be able to reroll each of the three parts on its own; a reroll MUST give a different part
  that fits, or keep the current one with the usual message when no other fits.
- **FR-007**: When a reroll of the alignment or class makes a part no longer fit, that part MUST be redrawn; parts
  that still fit MUST be kept.
- **FR-008**: Saved characters MUST keep their three parts; characters saved before this feature MUST get fitting
  parts the first time they are loaded, then keep them.
- **FR-009**: Share links MUST carry the three parts; links made before this feature MUST still open and show fitting
  parts.
- **FR-010**: The secret MUST be hidden on every sheet (generator, saved characters, party members, shared pages)
  until the user reveals it, and MUST be hidden again for every new or rerolled secret; screen readers MUST announce
  it as hidden, not read it out.
- **FR-011**: With an AI provider enabled, the AI MAY write the three parts; any missing or invalid part MUST fall back
  to the generator's content, and AI-written text MUST be validated like the rest of the AI answer.
- **FR-012**: The content MUST offer, at the start, at least 30 traits, 30 weaknesses and 40 secrets, so that a
  character of any alignment and class can draw from at least 10 of each.
- **FR-013**: The wording MUST be consistent with side characters: the section names "Secret" / "Secret" already used
  for side characters are reused for the character's secret.
- **FR-014**: When a character enters the arena, a weakness that has an arena equivalent (for example gluttony,
  cowardice, a short temper, clumsiness) MUST become their arena flaw, replacing a randomly drawn one; the user can
  still change it in the roster. Weaknesses without an equivalent leave the arena flaw as it is drawn today
  (clarified 2026-12-02, option B).
- **FR-015**: After FR-014, the arena's balance MUST stay within the measured range (class win rates within 13–19%
  over 2,000 matches).

### Key Entities

- **Trait**: how the character behaves (for example "speaks to animals more kindly than to people"); text per locale
  with gender selections; may be reserved for some alignments or classes; may exclude some weaknesses.
- **Weakness**: what can make the character falter (a fear, a vice, a blind spot); same shape as a trait.
- **Secret**: something the character hides that a game master can use; may be reserved for some alignments (good,
  neutral, evil) or classes.
- **Character**: gains a reference to one trait, one weakness and one secret, kept with the other story parts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of characters generated without AI, over 1,000 draws, have a trait, a weakness and a secret that fit
  their alignment and class, with no placeholder left in either language.
- **SC-002**: Every character saved or shared before this feature opens with three fitting parts, and a saved character
  shows the same parts on every later visit.
- **SC-003**: Rerolling one part changes only that part in 100% of cases where another fitting part exists.
- **SC-004**: Over 1,000 characters of the same alignment and class, no single secret appears in more than 15% of
  them.
- **SC-005**: A game master can read the three parts on one screen without scrolling through the story.

## Clarifications

### Session 2026-12-02

- Q: How is the secret shown? → A: Hidden on the sheet until revealed with a click; share links carry it, hidden
  the same way (option B).
- Q: Does the weakness affect the arena? → A: Yes: a weakness with an arena equivalent becomes the arena flaw
  (option B).

## Assumptions

- The new parts are shown on the generator's sheet, saved character pages, party members and shared pages, wherever
  the full character sheet appears.
- Locking: the three parts are not locked individually; like the origin or the goal, they follow the character and can
  be rerolled one by one (locks stay on identity: names, race, class, gender, age, alignment, epithet).
- Side characters keep their own sections (including their secret); only the wording is aligned.
- The arena's skills and perks are unchanged; only the flaw can come from the weakness (FR-014). Characters that never
  had a weakness (contestants added before this feature, random fills) keep today's behaviour.
- Party texts and party depth (ties, roles) are not changed by this feature.
