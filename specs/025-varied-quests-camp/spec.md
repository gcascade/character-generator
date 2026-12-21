# Feature Specification: Varied quests and camp talks

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-21
**Status**: Draft
**Input**: Maintainer's playtest (rules 31 report, "not fixed" items). Personal quests and camp talks repeat: each quest
kind has one meeting scene, two steps, one setback and one resolve, shared by every member, and each camp talk kind has
two conversations. Two pacing faults found in play: the first arc can go cold before the company has learned anything,
and a traitor can be unmasked at the company's first meeting with them.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Each member's quest is their own (Priority: P1)

A company of five plays four arcs. The dwarf fighter's past, the elf mage's weakness and the human rogue's goal each
open on a different scene, shaped by who they are: the fighter's old comrade waits at a mustering field, the mage's
fear meets them in a flooded library, the rogue's goal goes through a gambling den. When a second member also has a
"past" quest, their meeting scene is another one, not the fighter's with a new name. Steps, setbacks and endings vary
the same way. A scene that someone in the company has already lived comes back only rarely.

**Why this priority**: the maintainer saw the same quest scene return for each member; it is the most visible
repetition in a long campaign and breaks the feeling that the quests are personal.

**Independent Test**: simulate many four-arc campaigns of four to six members under the new rules; count how often
two members of one campaign live the same quest scene, and check each member's scenes fit them.

**Acceptance Scenarios**:

1. **Given** a campaign under the new rules, **When** a member's quest opens, **Then** its meeting scene is drawn among
   several for that quest kind, favouring scenes that fit the member (class, alignment, trait, weakness) and leaving
   aside scenes another member has already lived in this campaign unless nothing else fits.
2. **Given** two members with quests of the same kind, **When** both quests advance, **Then** their steps, setbacks and
   endings are usually different scenes; a repeated scene weighs much less, never zero, so the quest never stalls.
3. **Given** a scene written for a class, alignment, trait or weakness, **When** a member who does not fit it has a
   quest, **Then** that scene is not drawn for them (scenes for everyone remain available).
4. **Given** an arc begun under an older rules version, **When** it is replayed, **Then** it plays exactly as before.

---

### User Story 2 - Camp talks that do not repeat (Priority: P2)

At a vigil, the paladin and the warlock argue about a bargain struck with a spirit. Two vigils later they argue again:
not the same quarrel word for word, but a new one about what was promised to a merchant. A confidence between two old
friends reads differently from one between near strangers; a reconciliation after a rescue differs from one after a
quarrel. A talk the company has already had is not drawn again while others fit.

**Why this priority**: with two talks per kind, the same quarrel came back within one arc; this is the second most
visible repetition.

**Independent Test**: simulate campaigns; count how often a camp talk is repeated within a campaign, and check that a
talk's conditions (the pair's classes, alignments, bond, what happened between them) fit the pair.

**Acceptance Scenarios**:

1. **Given** a camp talk of a kind, **When** it is drawn, **Then** it is chosen among several for that kind, favouring
   those that fit the pair (their classes, alignments, how close they are, what happened between them).
2. **Given** a talk the company has already had in this campaign, **When** another of that kind fits, **Then** the one
   already had weighs much less (never zero).
3. **Given** a council (advice when the trail is thin), **When** it comes, **Then** it too is chosen among several.

---

### User Story 3 - The first arc does not end before it begins (Priority: P3)

A new player starts a campaign, travels a few days and loses the adversary's trail before having found a single lead.
Under the new rules, the first arc of a campaign is gentler: the trail grows cold more slowly while the company has
learned little, so the first arc usually reaches its hunt. It can still go cold: nothing is certain.

**Why this priority**: an early cold trail in the very first arc makes a bad first impression, but it is rarer than the
repetitions above.

**Independent Test**: simulate many first arcs under old and new rules; compare how often they go cold before any
clue is found.

**Acceptance Scenarios**:

1. **Given** the first arc of a campaign under the new rules, **When** scenes pass without progress, **Then** the
   chance that the trail goes cold grows more slowly than in later arcs, the more so the less the company knows; the
   player never sees a count or a threshold.
2. **Given** a later arc, **When** scenes pass without progress, **Then** the trail goes cold as before.

---

### User Story 4 - A traitor is someone the company knows (Priority: P3)

A side character who is secretly a traitor is unmasked only after the company has met them at least once: the
betrayal has weight because the company trusted them. The more the company has dealt with them, the likelier the
unmasking scene can come; it is never tied to a fixed number of meetings.

**Why this priority**: an unmasking at first meeting makes the twist meaningless, but it is rare.

**Independent Test**: simulate arcs with traitors under the new rules; check no traitor is unmasked by a scene that is
the company's first meeting with them.

**Acceptance Scenarios**:

1. **Given** a traitor the company has never met, **When** the twist would unmask them, **Then** the unmasking does not
   happen in that scene (another twist or scene comes instead).
2. **Given** a traitor met before, **When** the twist comes, **Then** the unmasking may happen, with a chance that grows
   with how much the company has dealt with them, never certain.

### Edge Cases

- A company of one member: quests still draw among scenes for everyone; camp talks need two members, so none come.
- A member who fits no specific scene (no depth, unusual class): scenes for everyone are always available.
- Every scene of a kind already lived: a lived scene can still be drawn (weights never reach zero), so quests never
  stall.
- A recruit joining mid-campaign: their quest draws like the others, leaving aside scenes already lived.
- A traitor never met before the arc ends: they are simply never unmasked in that arc.
- A campaign whose first arc was played under older rules: its first arc keeps the older cold-trail behaviour.
- Shared arc links and chronicles of older arcs replay and render exactly as before.

## Requirements _(mandatory)_

### Functional Requirements

**Personal quests**

- **FR-001**: Each quest kind (past, weakness, goal) MUST offer several meeting scenes, several steps, several setbacks
  and several resolve scenes (at least four of each kind and stage, steps at least six), in English and French.
- **FR-002**: A quest scene MAY be reserved for members of some classes, alignments, traits or weaknesses; a member is
  never given a scene they do not fit; each kind and stage MUST keep scenes that fit everyone.
- **FR-003**: Among the scenes a member fits, those matching the member MUST weigh more, and a scene already lived by
  anyone in the company in this campaign MUST weigh much less (never zero).
- **FR-004**: New quest scenes keep the rules of the existing ones: asides (no turn, no pace), the member's quest
  placeholders, the quest's progress, setbacks and endings, and the journal's notebook.

**Camp talks**

- **FR-005**: Each camp talk kind (disagreement, confidence, reconciliation, rivalry, council) MUST offer several
  conversations (at least five per kind), in English and French.
- **FR-006**: A talk MAY ask for something about the pair (classes, alignments, a bond close or strained, an event
  between them such as a rescue, an offence, a grief or a quarrel); talks that fit the pair MUST weigh more, and each
  kind MUST keep talks that fit any pair.
- **FR-007**: A talk the company has already had in this campaign MUST weigh much less (never zero).
- **FR-008**: New talks keep the rules of the existing ones: conversation exchanges with reply kinds, mood, the bond
  moved at the end, hidden discontent, remarks and council hints.

**Pacing fixes**

- **FR-009**: In a campaign's first arc, the chance that the trail goes cold MUST grow more slowly while the company
  knows little (graded on what it knows, never a fixed count), and MUST stay possible.
- **FR-010**: A traitor MUST NOT be unmasked in a scene that is the company's first meeting with them; once met, the
  unmasking MAY come with a chance that grows with how much the company has dealt with them, never certain.

**Rules and compatibility**

- **FR-011**: The changes apply only to arcs begun under a new rules version; arcs begun earlier MUST replay exactly
  (a recorded fixture of the previous version is replayed by the compatibility test).
- **FR-012**: Nothing about the odds is shown before a choice; no story line holds a digit; no threshold, count or cap
  the player can feel; nothing new is stored (everything is replayed from the seed and the choices).
- **FR-013**: Every new text MUST follow the French rules (no agreement with names of unknown gender, U+202F before
  `: ; ! ?` and inside « », placeholders never after elidable words or à/de/le…, no English words) and keep the same
  placeholders in both languages; scene texts four to six sentences, outcome texts two to three.
- **FR-014**: Pages, journal and chronicles show the new scenes and talks like the existing ones, on phone and desktop,
  in light and dark mode; no new interface is needed.

### Key Entities

- **Quest scene**: a scene of a quest kind and stage (meet, step, setback, resolve), optionally reserved for some
  classes, alignments, traits or weaknesses, with a weight that drops once someone in the company has lived it.
- **Camp talk**: a conversation of a camp kind, optionally asking for something about the pair, with a weight that
  drops once the company has had it.
- **First-arc gentleness**: how much slower the trail goes cold in the first arc, by what the company knows.
- **Acquaintance**: how much the company has dealt with a side character (scenes met), which the traitor's unmasking
  reads.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over 150 four-arc campaigns of four to six members, two members of one campaign live the same quest scene
  in under 15% of campaigns (today almost every campaign with two quests of a kind).
- **SC-002**: Over the same campaigns, a camp talk is repeated within a campaign in under 10% of campaigns.
- **SC-003**: Quest scenes and camp talks keep their share of play: the number of quest scenes and camp talks per
  campaign stays within 10% of today's, and quests end as often (within 5 points).
- **SC-004**: First arcs that go cold before any clue is found drop by at least half; later arcs go cold as often as
  before (within 5 points).
- **SC-005**: No traitor is unmasked at the company's first meeting with them in 1,000 simulated arcs with traitors.
- **SC-006**: Every arc recorded under the previous rules replays exactly, and the replay budget still holds.

## Assumptions

- "Several" is read as at least four meeting, setback and resolve scenes and six steps per quest kind, and five talks
  per camp kind; the builder may write more.
- Fitting a member uses what a character already has (class, alignment, trait, weakness); no new character data.
- "Already lived" is counted over the whole campaign (replayed), not only the arc.
- The first-arc gentleness uses what the company knows (clues, studied clues, friendly allies), like the pace's
  knowledge.
- Content is written by the Python builder kept outside the repository, like earlier content passes.
- The scheduled painting of the remaining campaign images is separate from this spec.
