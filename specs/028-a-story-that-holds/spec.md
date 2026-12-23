# Feature Specification: A story that holds together

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-23
**Status**: Draft
**Input**: Maintainer, after playing: "I really need you to go over everything. The wording is odd. Clues are unlocked
without understanding why. It needs a real coherence pass; in spite of the proofreading, the whole is still weak as
writing." Example: the company searches a hermit's hut. The text says that someone "notices what the hermit keeps by his
bed, and understands why" (what? why?), then that throwing knives were found, then that the adversary cannot cross
running water. Nothing says where that last fact comes from.

## What is wrong today

Measured on the content and on forty played campaigns:

- **Clues from nowhere.** 610 outcomes give a clue; 428 of them (seven in ten) belong to scenes that never mention the
  adversary. Wolves are driven off a flock, and the next sentence reveals what the adversary wants. False papers
  convince a guard, and the next sentence reveals a weakness.
- **Glued pieces.** One scene is made of up to ten texts written apart and drawn apart: weather, a companion's gesture,
  the scene, a sentence of suspense, the outcome, the object, the clue, the cost, an exit, a farewell. None knows what
  the others said.
- **No thread.** The company goes from a burning barn to a baker, then to a mine, without a reason for being there. An arc
  is a list of scenes, not an investigation.
- **Empty sentences.** "Whatever happens, the road that follows depends on it." "The company leaves with a truth about
  the enemy." They fill space and tell nothing.
- **Hints at nothing.** Texts allude to something the reader is never told.
- **French that reads as translated.** English turns of phrase, abstract subjects, jokes that only work in English.
- **Adversaries that contradict themselves.** What an adversary wants, fears and does is told in several places that do
  not always agree.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An investigation that makes sense (Priority: P1)

The player starts an arc and knows why the company sets out: what happened, who asked for help, and where to begin. The
first scene follows from that. The hermit is sought out because he served the abbess and ran away. When the player learns
something, a person says it, a paper shows it or a trace proves it, in the scene itself, and it leads somewhere: a name,
a place, a next road. When the final confrontation comes, the player can say how the company got there.

**Why this priority**: it is the maintainer's first complaint, and no rewording fixes it.

**Independent Test**: play one arc against the pilot adversary, then, for each clue in the journal, say who or what
taught it and why the company was there.

**Acceptance Scenarios**:

1. **Given** a new arc, **When** it opens, **Then** the text says what has happened, whom it hurts, why this company goes,
   and where the trail begins.
2. **Given** an outcome that teaches something about the adversary, **When** it is told, **Then** the scene shows its
   source (a witness, a paper, a trace, words overheard), and the source has a reason to know it.
3. **Given** a scene with no tie to the adversary (wolves, a mine, a broken cart), **When** it goes well, **Then** it
   never teaches a fact about the adversary; it brings something of its own, or someone grateful who names a person or a
   place worth seeing.
4. **Given** someone named a person or a place, **When** the company goes there, **Then** the scene recalls who sent it.
5. **Given** a clue in the journal, **When** the player reads it, **Then** it says from whom or from what it was learned.
6. **Given** several clues about one adversary, **When** they are read together, **Then** they agree with one another,
   with what the adversary is doing and with the final confrontation.
7. **Given** the company learned little, **When** the confrontation comes anyway, **Then** the text says what forces it
   to go, without pointing at what is missing.

---

### User Story 2 - A scene that reads as one text (Priority: P1)

The player reads a scene from its opening to its end without stumbling. The weather appears when it matters to what
happens. The object found is found somewhere, by someone, and belongs in that place. What a failure costs follows from the
failure. The scene ends when it is over.

**Why this priority**: it is what the player meets at every step.

**Independent Test**: read thirty scenes in a row, drawn at random; none holds a sentence that could be moved to another
scene unchanged.

**Acceptance Scenarios**:

1. **Given** any scene, **When** it opens, **Then** place, weather and people come in one continuous text, and nothing
   contradicts the scene.
2. **Given** an outcome with an object, a clue, a wound or a loss, **When** it is told, **Then** each is told by what
   happened, not by an extra sentence that would fit anywhere.
3. **Given** a companion reacts, **When** it is told, **Then** they react to this scene, not to no matter what.
4. **Given** a scene is over, **When** the company leaves, **Then** at most one sentence says so, and only when it tells
   something.
5. **Given** a text alludes to something, **When** the scene ends, **Then** the reader has been told what it was, or it
   is a mystery that a later scene answers.

---

### User Story 3 - Real French, real English (Priority: P1)

The player reads in French and never thinks of a translation. Sentences are concrete, people speak the way people speak,
and a joke is a joke in that language. The English version is held to the same standard.

**Why this priority**: good structure told in awkward sentences still reads badly.

**Independent Test**: the maintainer reads a whole arc in French and marks each sentence that sounds wrong.

**Acceptance Scenarios**:

1. **Given** any text of the campaign, **When** it is read in French, **Then** it follows the editorial charter
   (`editorial-charter.md`).
2. **Given** the same text in English, **When** it is compared, **Then** it tells the same facts, freely worded.
3. **Given** two texts of the same scene, **When** they follow each other, **Then** neither repeats what the other said.

---

### User Story 4 - Everything else at the same level (Priority: P2)

Towns, nights in camp, personal quests, relics, rivals, confrontations and epilogues are reread in the same light, so
that the good parts are not surrounded by weak ones.

**Why this priority**: large, and less broken than the scenes of the road.

**Independent Test**: read a full three-arc campaign; no part stands out as written apart.

**Acceptance Scenarios**:

1. **Given** a town, a camp talk, a personal quest or an epilogue, **When** it is read after a scene of the road, **Then**
   the voice is the same.
2. **Given** a personal quest or a relic scene, **When** it opens, **Then** it says how the company comes upon it now.

### Edge Cases

- A witness who would tell the clue is dead, held hostage or hostile: the source is another one.
- The clue a scene holds is known already: the scene confirms it, deepens it or gives something else, and says so.
- The company fails everything: the trail still leads somewhere, because the adversary's own moves show it.
- A company of one: no text speaks of companions.
- Someone named by a grateful person is reached much later, or never: the lead stays in the journal, then is told cold.
- An adversary who comes back in a later arc: the investigation is not the same one again, and people remember.
- A traitor or a hidden rival is the source: nothing gives them away, and what they say may be true.
- An arc begun before this feature: same events, same draws. A reworded text may be shown, never one that tells
  something else than what happened.

## Requirements _(mandatory)_

### Functional Requirements

**The investigation**

- **FR-001**: Each adversary MUST have one reference sheet (who they are, what they want, what they do, what they fear,
  where they live, who serves them, who suffers from them), and every text about them MUST agree with it.
- **FR-002**: An arc's opening MUST say what happened, whom it hurts, why the company goes and where the trail begins.
- **FR-003**: A fact about the adversary MUST only be learned in a scene that shows its source, and the source MUST have a
  reason to know it.
- **FR-004**: Each adversary MUST have an investigation of their own: for each kind of clue, at least one scene written
  for that adversary in which it can be learned.
- **FR-005**: A scene without a tie to the adversary MUST NOT teach a clue. It MAY give a lead: a person or a place, named
  by someone who has a reason to know.
- **FR-006**: A lead MUST be able to become the company's next road, and the scene found there MUST recall where the lead
  came from.
- **FR-007**: Each departure MUST have a reason that the text gives: a lead, a rumour, the adversary's last move, a
  promise, a need.
- **FR-008**: The journal MUST say from whom or from what each clue was learned.
- **FR-009**: Clues MUST be found about as often as today, so that arcs are neither longer, shorter, easier nor harder.

**The scene**

- **FR-010**: What an outcome gives or costs (object, clue, wound, loss, friendship) MUST be told within the outcome.
- **FR-011**: Sentences that could follow any scene MUST be removed: suspense lines, summaries of what was gained,
  shared exits, farewells that tell nothing.
- **FR-012**: Weather and time MUST be part of the scene's opening, or be left out.
- **FR-013**: A companion's reaction MUST answer the scene, or be left out.
- **FR-014**: No text may allude to something the reader never learns.
- **FR-015**: A scene that cannot be brought to this level MUST be withdrawn from new arcs rather than kept.

**The writing**

- **FR-016**: An editorial charter MUST be agreed with the maintainer on a sample before the texts are rewritten.
- **FR-017**: Every text of the campaign MUST be rewritten or reread against the charter, in both languages; French is
  written first, as French, and English is written from the same facts, not word for word.
- **FR-018**: Mechanical faults of the charter MUST be caught by automatic checks; the others by reading whole played
  arcs, never sentences alone.

**Rules and compatibility**

- **FR-019**: Arcs begun before this feature MUST replay exactly; the current arc keeps its rules until the next one.
- **FR-020**: Nothing about the odds MUST be shown before a choice, nor anything that tells which choice leads to a clue;
  story lines hold no digits; no threshold, count, cap or certainty MUST be felt.
- **FR-021**: Nothing undiscovered MUST be given away: masterminds, traitors, hidden rivals, a relic's past.
- **FR-022**: Everything MUST work without AI, in English and French, on phone and desktop, by keyboard and with a screen
  reader.
- **FR-023**: Using an item from the bag as a choice, choosing who leads an action, a trophy hall and replaying a finished
  company MUST NOT be added.

### Key Entities

- **Reference sheet**: the single truth about an adversary, from which every text about them is written.
- **Source**: who or what teaches a clue in a scene, and why they know it.
- **Lead**: a person or a place named by someone, which can become the next road.
- **Investigation**: the scenes written for one adversary, which hold their clues.
- **Editorial charter**: the rules of writing, with examples, for both languages.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: No clue is learned in a scene without a tie to the adversary (428 outcomes do so today), and every clue in the
  journal names its source.
- **SC-002**: Over many simulated campaigns, every departure and every first scene of an arc has a reason that is told, and
  at least half of the scenes follow from an earlier one (a lead, a move, a promise, a person met again).
- **SC-003**: No sentence written to fit any scene remains in new arcs, except short lines of travel.
- **SC-004**: The maintainer reads the pilot arc and can say, for every clue, who told it and why; no sentence is marked
  as not understood.
- **SC-005**: On a later sample of thirty scenes drawn at random, the maintainer marks fewer than one sentence in fifty as
  sounding wrong.
- **SC-006**: The share of each kind of ending, the length of arcs and the number of clues found stay within a twentieth of
  today's.
- **SC-007**: Every recorded older campaign replays exactly, and replaying stays as fast as before.

## Assumptions

- The rules of play stay as they are (rolls, wounds, duels, towns, camps): this changes what is told, and where clues come
  from, not how the game is played.
- Fewer scenes, better written, are worth more than many weak ones; new arcs may draw from fewer scenes as long as
  repetitions do not come back.
- Campaign texts are shorter once the filler is gone.
- The generator, the arena and the party page are out of scope.
- Delivery in stages, each playable and read by the maintainer:
  1. the charter and a **pilot**: one adversary (Mother Sorrowmere) whose arc is rewritten from the opening to the
     confrontation, with sources and leads;
  2. the investigations of the other adversaries, and no more clues from nowhere;
  3. the scenes of the road, without glued pieces or filler;
  4. towns, camps, personal quests, relics, rivals, narrator and epilogues.
