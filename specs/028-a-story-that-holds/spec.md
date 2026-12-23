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

### The cause behind the causes

Maintainer, after reading the first version of this specification: "By making too many random elements that adapt to every
scenario, the narration got lost. Perhaps we could refocus on narrations per campaign or arc?"

- An arc draws an adversary **and**, apart from it, one of eighteen quests: any adversary may have poisoned the wells, broken the
  bell or stolen the reliquary. The quest cannot belong to the one who did it.
- A median arc has twelve scenes. Fewer than two are about the adversary, besides the confrontation; about three are
  personal quests, and the others fit any story.
- A text that must fit every case can name nothing, remember nothing and lead nowhere.

**Decision**: the unit of writing is no longer the scene but the **arc**. Each adversary has a story, written from beginning
to end, with its people, its places and its turns. Chance decides how it goes, no longer what it is about.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An arc is a story (Priority: P1)

The player starts an arc and knows why the company sets out: what happened, who asked for help, and where to begin. The
first scene follows from that. The hermit is sought out because he served the abbess and ran away. When the player learns
something, a person says it, a paper shows it or a trace proves it, in the scene itself, and it leads somewhere: a name,
a place, a next road. When the final confrontation comes, the player can say how the company got there.

The people met have names and come back: the one who asked for help in the first scene is there again when it ends. What the
company does changes the way: questioning the hermit, searching his hut or leaving him alone leads to other scenes, all
of them part of the same story.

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
7. **Given** the same arc played twice with other choices and other rolls, **When** both are read, **Then** they share
   their beginning and their adversary, but not all their scenes, and each reads as complete.
8. **Given** a named person of the arc was helped, betrayed or lost, **When** the arc goes on, **Then** later scenes and
   the ending take it into account.
9. **Given** the company learned little, **When** the confrontation comes anyway, **Then** the text says what forces it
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

### User Story 4 - Arcs that make a campaign (Priority: P2)

The second arc does not start from nothing. Something left open by the first one leads to it: a letter found in the lair,
someone who asks for the company by its reputation, a trace of whoever stands behind it all. Arc after arc, the player
feels that one story is being told, up to the last adversary.

**Why this priority**: it needs arcs worth linking.

**Independent Test**: read the last scene of an arc and the opening of the next one; the second follows from the first.

**Acceptance Scenarios**:

1. **Given** an arc is over, **When** the next one opens, **Then** its opening starts from how the last one ended (won,
   lost, bitter, gone cold) or from someone met in it.
2. **Given** the one behind the adversaries leaves traces, **When** they are found, **Then** each belongs to the arc's
   story, and together they lead to that person.

---

### User Story 4a - One world for every story (Priority: P1)

Every story happens in the same country. The mill, the ferry and the priory are still there three arcs later, and so are
the people who live there, with what happened to them: the miller whose daughter came back greets the company by name; the
one who died at the abbey is in the graveyard, and others speak of him. No story needs anyone who may have died in
another one: someone else plays the part, or the story takes another way.

**Why this priority**: asked for by the maintainer (2026-12-23) before the first arc was written; it decides how people and
places are kept, so it cannot come later.

**Independent Test**: finish the pilot arc, play on, come back to one of its places: what is found there agrees with how
the arc ended and with who lived through it. Play the pilot arc again and again, each time with one of its people already
dead: it always runs to its end, and the dead never speak.

**Acceptance Scenarios**:

1. **Given** an arc is over, **When** the company passes through one of its places in a later arc, **Then** its people are
   there as the arc left them, and say so.
2. **Given** someone died, left or turned against the company, **When** any later story would call on them, **Then**
   another person or another way takes their place, and nobody speaks as if they were alive.
3. **Given** two stories share a person or a place, **When** they are played in either order, **Then** both hold.

---

### User Story 5 - Everything else at the same level (Priority: P2)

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

**The arc**

- **FR-001**: Each adversary MUST have one arc of their own, written as a whole: what they want and do, whom it hurts, why
  the company goes, the people met, the places, the turns, the confrontation and its endings. The quest belongs to the
  adversary and is no longer drawn apart.
- **FR-002**: An arc's opening MUST say what happened, whom it hurts, why the company goes and where the trail begins.
- **FR-003**: Most scenes of an arc MUST belong to its story. The others (personal quests, camp talks, rivals, relics,
  incidents of the road) are interludes: fewer than today, placed where the story leaves room, never between a scene and
  the one it leads to.
- **FR-004**: The story MUST branch: the choices and the rolls of a scene decide which scenes follow, and what people do
  later. No branch is a dead end, and none is shown as the right one.
- **FR-005**: The named people of an arc MUST come back at least once, and the ending MUST say what became of them.
- **FR-006**: A fact about the adversary MUST only be learned in a scene that shows its source, and the source MUST have a
  reason to know it. An interlude never teaches one.
- **FR-007**: Each departure MUST have a reason that the text gives, and the scene found on arrival MUST follow from it.
- **FR-008**: The journal MUST say from whom or from what each clue was learned.
- **FR-009**: What chance still draws MUST be how things go (rolls, wounds, what the adversary answers, which interludes,
  how companions react), and which adversary comes next.
- **FR-009a**: The opening of an arc MUST follow from the end of the one before.
- **FR-009b**: An adversary met recently, in this campaign or in a finished one, MUST be less likely than one never met, so
  that the same story does not come back soon; when it does, other branches make it differ.
- **FR-009c**: Until every adversary has a story, those who have none MUST keep their arcs of today, and those who have one
  MUST be favoured. _(2026-12-23, asked for by the maintainer: arcs without a story are put away for now, by a switch, not
  removed; a campaign with no story left to tell can wait at its arc's end for the next one.)_

- **FR-009d**: Each arc MUST hold far more events, witnesses and people than one play shows, all written for that story and
  agreeing with one another, so that every play is its own.
- **FR-009e**: People and places MUST belong to one world shared by every story: who is dead, gone, grateful or bitter, and
  what became of a place, MUST be kept from arc to arc and told when the company comes back.
- **FR-009f**: No story may require a person: each of its clues and each of its ways forward MUST be reachable whoever is
  dead or gone.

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
- **Arc story**: the scenes, people, places and branches written for one adversary, from the opening to the endings.
- **Named person**: someone of the shared world, called upon by one story or several, who comes back and whose fate is told.
- **Shared world**: the people and places of every story, with what the campaign has done to them.
- **Interlude**: a scene that is not about the arc's story (a personal quest, a camp talk, an incident of the road).
- **Editorial charter**: the rules of writing, with examples, for both languages.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: No clue is learned in a scene without a tie to the adversary (428 outcomes do so today), and every clue in the
  journal names its source.
- **SC-002**: Over many simulated campaigns, every departure and every first scene of an arc has a reason that is told, and
  at least two scenes in three belong to the arc's story.
- **SC-002a**: Two plays of the same arc with other choices differ by at least a third of their story scenes.
- **SC-002b**: With any one person of the shared world dead beforehand, the pilot arc runs to its end every time, every
  clue can still be found, and the dead are never met.
- **SC-003**: No sentence written to fit any scene remains in new arcs, except short lines of travel.
- **SC-004**: The maintainer reads the pilot arc and can say, for every clue, who told it and why; no sentence is marked
  as not understood.
- **SC-005**: On a later sample of thirty scenes drawn at random, the maintainer marks fewer than one sentence in fifty as
  sounding wrong.
- **SC-006**: The share of each kind of ending, the length of arcs and the number of clues found stay within a tenth of
  today's.
- **SC-007**: Every recorded older campaign replays exactly, and replaying stays as fast as before.

## Assumptions

- The rules of play stay as they are (rolls, wounds, duels, towns, camps): this changes what is told, and where clues come
  from, not how the game is played.
- Fewer scenes, better written, are worth more than many weak ones. The price is accepted: an arc's story is known once
  played. With twenty-one adversaries and a few arcs per campaign, several campaigns pass before one comes back.
- Side characters saved in My collection appear in interludes and towns; the people of an arc's story are written with it.
- Campaign texts are shorter once the filler is gone.
- The generator, the arena and the party page are out of scope.
- Delivery in stages, each playable and read by the maintainer:
  1. a **pilot**: the arc of Mother Sorrowmere, written from its opening to its endings, with what is needed to play a
     written story (branches, named people, sources);
  2. the arcs of the other adversaries, a few at a time, each batch read by the maintainer;
  3. arcs that follow from one another, and the one behind them;
  4. interludes, towns, camps, relics, rivals, narrator and epilogues brought to the same level, and the withdrawal of the
     scenes that fit any story.
- The charter's sample was approved by the maintainer on 2026-12-23.
- The outlines of the arcs stay in this folder and are not told in conversation: the maintainer plays them.
