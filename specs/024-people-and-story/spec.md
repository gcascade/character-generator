# Feature Specification: People and story

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-19
**Status**: Draft
**Input**: Maintainer's playtests (`specs/BACKLOG.md`, "Spec 022: people and story"). Three stages, each its own PR and
rules version: (1) rivals that grow out of the story, (2) introductions for the people who matter, (3) longer
narration assembled from seeded beats.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Rivals come from what happened (Priority: P1)

The company meets a guide at a ford. Nothing says she is anyone's rival: she is a guide. Two scenes later the company
haggles her down, leaves without paying what it promised and wins the race to the ruins she was hired to reach. A
later scene shows her again, colder: she now works against the company, and the journal calls her a rival. Elsewhere,
a cheerful informant turns out to have been selling the company's road to a rival band all along, revealed by a scene
like the traitor. The rival company itself is first seen at a distance (an entrance scene) before it ever crosses the
company's path again, and whether it is ahead or behind moves with what the company does.

**Why this priority**: today a side character is labelled "Rival" at first meeting, which steers the player before
anything has happened, and the rival company appears from nowhere. This is the most felt problem of the three.

**Independent Test**: play arcs under the new rules; check that no side character is shown as a rival at first
meeting, that a side character treated badly may become one (and one treated well rarely does), that a hidden rival
can be revealed by a scene, and that the rival company is introduced before its first real encounter.

**Acceptance Scenarios**:

1. **Given** an arc begun under the new rules, **When** its side characters are met, **Then** none is shown or named as
   a rival (role labels, chips, journal and cards show their occupation or another role only).
2. **Given** a side character the company has wronged (hostile attitude, an unpaid debt to them, an affront, a race
   lost to the company, a broken promise), **When** a scene ends, **Then** that person may become a rival through a
   seeded draw whose chance grows with what happened, never certain, never on a fixed count; the tale says so in words.
3. **Given** a side character drawn as a hidden rival, **When** a revealing scene comes, **Then** the tale reveals it
   once (like the traitor), and from then on the journal and sheets show the person as a rival.
4. **Given** a rival company in a new arc, **When** it is first met, **Then** an entrance scene (seen from afar, heard
   of, its tracks found) comes before any scene where it competes with the company.
5. **Given** a rival company in the race, **When** the company succeeds or fails at scenes that matter to the race
   (speed, finds, people won over), **Then** its standing (ahead, behind) may move, in words only, by a graded draw.
6. **Given** an arc begun under older rules, **When** it is replayed, **Then** it plays exactly as before.

---

### User Story 2 - The people who matter are introduced (Priority: P2)

The first time the company meets the villain, a lieutenant, a rival, an ally or the hidden hand, a card introduces
them: how they look, how they carry themselves, what is known for sure and what is only rumoured. The card stays in
the journal's Encounters, where every person who matters keeps their introduction, with an image slot (the race
emblem today, a painted portrait later).

**Why this priority**: the people who drive the story are names in a sentence; players lose track of who is who. A
first-meeting card makes them memorable without new mechanics.

**Independent Test**: play an arc; on first meeting each person who matters, an introduction appears once (never
again for the same person), in words only; the journal's Encounters lists every introduced person with their card.

**Acceptance Scenarios**:

1. **Given** the first scene naming the villain, a lieutenant, a revealed rival, an ally or the named hidden hand,
   **When** it is shown, **Then** an introduction card appears with look, manner, what is known and what is rumoured.
2. **Given** the same person met again, **When** a later scene names them, **Then** no new card appears.
3. **Given** a person introduced, **When** the player opens the journal's Encounters, **Then** their card is there,
   with what was learned of them since (fates, attitude in words), and the rumoured part never states a hidden value.
4. **Given** a person of a known race, **When** the card is shown, **Then** the image slot shows that race's emblem
   (or a neutral emblem), never a broken image; a painted portrait could replace it later without changing the card.
5. **Given** a card, **When** its description is assembled, **Then** it comes from seeded fragments (same person, same
   words, in both languages), and never hints at odds, hidden attitudes, traitors not yet revealed or the hand's name
   before it is named.

---

### User Story 3 - Scenes read like a story (Priority: P3)

A scene used to be three or four sentences. Now it opens with the place and the sky, a member reacts in character
(the cautious ranger checks the ground, the vain bard straightens a collar), the person met is shown, and what is at
stake is said before the choice. Two or three short paragraphs, assembled the same way for every scene.

**Why this priority**: largely content; it deepens every scene but changes no rule, so it can come last.

**Independent Test**: play scenes under the new rules; each scene shows two or three paragraphs built from place and
sky, a member's reaction drawn from their trait, weakness or class, the person met when there is one, and the stake;
the same scene replayed shows the same words.

**Acceptance Scenarios**:

1. **Given** a scene, **When** it is shown, **Then** it has two or three paragraphs: setting (place, sky, season), the
   scene's own text, and a reaction or stake beat.
2. **Given** a scene with a company member present, **When** a reaction beat is drawn, **Then** it fits that member's
   trait, weakness or class and names them without French agreement problems.
3. **Given** the same campaign replayed or shared, **When** a scene is shown again, **Then** its paragraphs are
   identical.
4. **Given** the journal and the chronicles, **When** they tell a scene, **Then** they use the same assembled text.

---

### Edge Cases

- A company of one: reaction beats name the only member; no beat needs `{other}`.
- A side character already hostile at first meeting: they may become a rival, but not at the moment of meeting.
- A person who becomes a rival after being introduced as an ally: the card keeps its first description and adds that
  they turned.
- A hidden rival who dies, leaves the story or is never revealed: nothing is ever shown about the hidden part.
- The rival company beaten or gone before its entrance scene: no entrance scene is played.
- The villain met at the confrontation only (no earlier scene): the introduction comes right before the confrontation.
- Several people met in one scene: one card per person, in the order they are named.
- A person from the player's saved side characters: the card uses their own look and occupation.
- Phone width: cards and paragraphs fit without horizontal scroll; reduced motion shows them without animation.
- Shared arcs and chronicles show the same introductions and paragraphs; links stay readable by older versions.

## Requirements _(mandatory)_

### Functional Requirements

**Rivals (stage 1)**

- **FR-001**: Under the new rules, no side character MUST be labelled or shown as a rival when first met.
- **FR-002**: A side character MUST be able to become a rival after a scene, through a seeded draw whose chance grows
  with what the company did to them (hostile attitude, an unpaid debt, an affront, a race they lost to the company, a
  broken promise); the chance MUST never reach certainty and MUST not hang on a fixed count.
- **FR-003**: Some side characters MAY be drawn as hidden rivals at the arc's start; a scene MUST reveal them once,
  after which they are shown as rivals; before that, nothing on screen MUST tell them apart.
- **FR-004**: A rival MUST act against the company in later scenes (scenes that require a rival), and MAY be won back
  by amends (an easing draw), never certainly.
- **FR-005**: A rival company MUST get an entrance scene before its first competing scene in an arc.
- **FR-006**: The rival company's standing (ahead, behind) MUST move by graded draws after scenes that matter to the
  race, shown in words only.
- **FR-007**: Becoming a rival, being revealed and the company's standing MUST be told in the tale, the journal and
  the chronicles, in words.

**Introductions (stage 2)**

- **FR-010**: On first meeting the villain, a lieutenant, a rival (revealed or become), an ally or the named hidden
  hand, the page MUST show an introduction card once per person per campaign.
- **FR-011**: A card MUST hold look, manner, what is known and what is rumoured, assembled from seeded fragments that
  fit the person's race, role and (for saved side characters) their own description.
- **FR-012**: The journal's Encounters MUST list every introduced person with their card and what has been learned of
  them since (in words).
- **FR-013**: Each card MUST have an image slot showing the race emblem (or a neutral one), replaceable later by a
  painted portrait built from visible traits only.
- **FR-014**: Cards MUST never reveal odds, hidden attitudes, an unrevealed traitor or rival, or an unnamed hand.

**Narration (stage 3)**

- **FR-020**: Every scene MUST be told in two or three paragraphs assembled from seeded beats: setting (place, sky,
  season), the scene's own text, a member's reaction (from trait, weakness or class) and/or the stake.
- **FR-021**: The assembly MUST be the same for every scene, MUST change no rule outcome, and MUST be identical when
  replayed, shared or exported.
- **FR-022**: Reaction beats MUST exist for every trait, weakness and class family in both languages.

**Across all stages**

- **FR-030**: Everything MUST work without AI, in English and French, with matching placeholders.
- **FR-031**: French texts MUST never make a participle or adjective agree with a name of unknown gender, and never put
  a name placeholder after an elidable word or a place-like placeholder after à/de/le…; tests MUST check it.
- **FR-032**: Arcs begun under older rules MUST replay exactly; each stage that changes the engine MUST bump the rules
  number and record a replay fixture of the previous rules.
- **FR-033**: Nothing about the odds MUST appear before a choice; no digits MUST appear in story lines; no threshold,
  count, cap or certainty MUST be felt by the player.
- **FR-034**: All new state MUST be replayed from the campaign's choices, never stored.
- **FR-035**: New views MUST work on phone and desktop, in light and dark mode (AA contrast), and with reduced motion.

### Key Entities

- **Rivalry**: a side character's turn against the company: who, why (attitude, debt, affront, race, promise, hidden),
  when it began, revealed or not, eased or not. Replayed.
- **Rival company standing**: met (after its entrance), ahead or behind, beaten. Replayed.
- **Introduction**: a person who matters, met once: kind (villain, lieutenant, rival, ally, hand), fragments for look,
  manner, known and rumoured, image slot. Derived from the seed and the person.
- **Beat**: a seeded piece of narration (setting, reaction, stake) attached to a scene when it is told. Rendering only.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In simulated campaigns under the new rules, no side character is shown as a rival at first meeting
  (100%).
- **SC-002**: In simulated campaigns, side characters the company wronged become rivals clearly more often than those
  it treated well (at least three times as often), and at least one rival grows out of the story in a majority of
  four-arc campaigns.
- **SC-003**: Every rival company encountered in a new arc has an entrance scene before its first competing scene.
- **SC-004**: Every person who matters gets exactly one introduction per campaign, and the journal lists all of them.
- **SC-005**: Every scene under the new narration has two or three paragraphs; a scene replayed shows the same text.
- **SC-006**: All arcs recorded under older rules replay exactly.
- **SC-007**: Data tests find no French agreement or elision error, no missing translation and no digit in story text.

## Assumptions

- Builds on existing side characters (cast, attitudes, traitor reveal), marks (debts, favours, rival company), the
  adversary's lieutenants, the hidden hand, the sky, character depth and the journal's Encounters tab.
- The cast role "rival" stays in older arcs; new arcs draw no visible rival role at the start.
- An "affront" and a "broken promise" come from outcomes tagged as such in scene content (new or retagged scenes).
- Introductions are rendering derived from the seed and the person, so stage 2 may need no rules bump unless the
  engine must record a first meeting it does not track yet.
- Narration beats are rendering only; stage 3 needs a rules bump only if it changes draws (it should not).
- Painted portraits for side characters are out of scope; only the image slot is delivered.
- Content is built by the Python builder kept outside the repo, like earlier campaign content.
