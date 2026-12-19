# Feature Specification: Personal stories and the hidden hand

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-18
**Status**: Draft
**Input**: Maintainer's choice after spec 022: "quêtes personnelles, veillées entre membres, cerveau dans l'ombre".
Three stages, each its own PR and rules version: (1) personal quests drawn from each member's depth, (2) camp
conversations between members on the spec 022 talk engine, (3) a campaign-long mastermind behind the arcs' villains.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Each member has a story of their own (Priority: P1)

The company's dwarf ranger carries a secret (she left her clan's hall on the night it burned) and a goal (to find
who set the fire). Partway through an arc, a scene names her: a cousin from that hall recognises her at a ford. The
player picks how she answers. Arcs later, her thread comes back: a step toward the truth, a temptation of her
weakness, a figure from her past. In the end it is resolved (she learns the truth), betrayed (she turns her back on
it for gain), or abandoned (the company never followed it). The epilogue says which.

**Why this priority**: members are now names with skills; their depth (trait, weakness, secret, goal, origin) is shown
on their page but never plays. This gives every campaign stories that belong to its own company.

**Independent Test**: play a campaign of several arcs with a company of three or more; check that at least one
member's thread surfaces in a scene that names them, that a choice there moves the thread, that the journal shows it
as a personal quest with its own page and notebook, and that the epilogue tells its end.

**Acceptance Scenarios**:

1. **Given** a campaign begun under the new rules, **When** it starts, **Then** each member has a personal thread drawn
   from their depth (one of: past, weakness, goal), never shown with a count or a number of steps.
2. **Given** an arc in progress, **When** a scene is drawn, **Then** a personal scene for one member may come instead
   of an ordinary one, more likely the longer that member's thread has slept (graded, never certain, never on a
   fixed turn).
3. **Given** a personal scene, **When** the player chooses, **Then** the outcome moves the thread (advanced, stalled,
   betrayed) and the tale says in words what changed for that member.
4. **Given** a thread advanced far enough (drawn, never a visible step), **When** its resolution scene comes, **Then**
   the member's choice ends it as resolved or betrayed, and a resolved thread may leave a lasting gift (a skill raised,
   an affliction eased, a bond with someone met), a betrayed one a mark (discontent, a curse, a broken bond).
5. **Given** a recruit who joins mid-campaign, **When** they join, **Then** they get a thread of their own.
6. **Given** a member who dies, is captured or leaves, **When** the epilogue is told, **Then** their thread ends as
   abandoned or unfinished in words, never silently dropped.
7. **Given** the journal, **When** it is opened, **Then** each thread once met appears as a **personal quest** in the
   quests tab, next to the main quest: its own title ("The Ashes of the Hall"), the member's name, and a sentence
   ("Brenna still seeks who burned her clan's hall"), with no progress bar, count or step.
8. **Given** a personal quest selected in the journal, **When** its page opens, **Then** it shows, like the main quest,
   what is known (the member's secret once revealed, the figure met), and a notebook by day of every scene of that
   quest in words; an ended quest moves to the accomplished quests with how it ended (seen through, betrayed, let go,
   unfinished).

---

### User Story 2 - The company talks at the fire (Priority: P2)

At a vigil, two members sit by the fire. The paladin reproaches the rogue for robbing a shrine two scenes ago. The
player picks the company's replies in a real conversation: side with one, calm both, push the quarrel, ask the rogue
why. The talk ends with them closer, at odds, or with a secret told. Another night, two members who saved each other
share a confidence.

**Why this priority**: bonds, discontent and secrets already exist but move without the player; these talks make them
something the player shapes.

**Independent Test**: reach a vigil with a company of two or more after a choice that offended one member; check that
a conversation between two named members opens, that it offers several replies, and that its end moves their bond
and, sometimes, eases or worsens a member's discontent or affliction.

**Acceptance Scenarios**:

1. **Given** a vigil or the pause between two arcs, **When** the company has two free members or more, **Then** a camp
   conversation between two of them may open (graded, more likely after an offence, a rescue, a death or a quarrel).
2. **Given** a camp conversation, **When** it opens, **Then** its kind (disagreement, confidence, reconciliation,
   rivalry) follows what happened between those two and their alignments, classes and bond, and its lines name them.
3. **Given** a camp conversation, **When** the player picks replies, **Then** it plays like the road conversations of
   spec 022 (several exchanges, most without a roll, always a way to leave), and the replies speak for the company.
4. **Given** the end of a camp conversation, **When** it is told, **Then** the two members' bond has moved, and it may
   reveal one member's secret, ease or worsen a member's hidden discontent, or ease an affliction; the player sees
   words, never the hidden gauges.
5. **Given** a member's secret revealed in a camp conversation, **When** the character sheet or the journal is opened,
   **Then** the secret is shown as known, and it may wake that member's personal thread.

---

### User Story 3 - A hand behind the villains (Priority: P2)

Over several arcs, the player notices the same black seal on a villain's orders, a beaten villain whispers a name
before dying, a lieutenant admits serving two masters. These hints gather in a separate part of the journal: "someone
stands behind them". When enough is known (never a visible threshold), the hidden hand gets a name, starts acting
against the company on its own (an ally bought, a town turned, an old enemy freed), and a last arc can face it.
Winning, losing or walking away from that arc colours the whole epilogue.

**Why this priority**: arcs are self-contained; this gives a long campaign one thread that ties its villains together.

**Independent Test**: play a long campaign (or a seeded one built for tests) across several arcs; check that hints are
found and listed in words, that the mastermind is named only after some are known, that it then makes moves, and that
a final arc against it can be reached and ends the campaign with its own epilogue lines.

**Acceptance Scenarios**:

1. **Given** a campaign begun under the new rules, **When** it starts, **Then** a mastermind is drawn from the seed
   (who, what they want, their sign), never shown or named at first.
2. **Given** an arc, **When** a villain is beaten, a lieutenant questioned or a clue scene played, **Then** a hint of
   the hidden hand may be found (graded), told in words and listed in the journal's own section.
3. **Given** hints found, **When** each new hint comes, **Then** the chance the mastermind is named rises with what is
   known (graded, hidden ceiling below certainty, no visible count).
4. **Given** a named mastermind, **When** acts change or the company prepares, **Then** the mastermind may make moves of
   its own, told by the narrator, distinct from the arc villain's moves.
5. **Given** a named mastermind, **When** a new arc is drawn, **Then** it may be the final arc against them (graded on
   what is known and how long they have been named); its confrontation is a duel like other climaxes.
6. **Given** the final arc ends, **When** the epilogue is told, **Then** it opens with the mastermind's fate (overthrown,
   escaped, triumphant) and the campaign is over; a campaign retired before that tells the hand as still unknown or
   still at large.

---

### Edge Cases

- A company of one: no camp conversations; personal threads still play.
- A member with no depth (older saved character): their depth is drawn from the character the same way as on their page
  (it already is, seeded), so they always have a thread.
- Two members whose threads both wait: only one personal scene at a time; the longer-sleeping one is favoured, never
  certain.
- A member captured: their thread sleeps; a rescue may wake it.
- A campaign retired mid-arc, or a game over: open threads end "unfinished", the hand "still unknown" or "at large".
- The mastermind is never one of the arc villains already met; a returning villain may be one of its servants.
- Older campaigns and links: arcs begun before each stage replay exactly; a shared arc shows threads, talks and hints
  only from the rules it was played under.
- French: no participle or adjective agreeing with a member's or the mastermind's name; no name after de/que/le…;
  narrow no-break spaces.

## Requirements _(mandatory)_

### Functional Requirements

**General**

- **FR-001**: Each stage MUST be gated by a new rules version; arcs begun earlier MUST replay exactly (recorded
  fixtures).
- **FR-002**: Everything MUST be seeded and replayed from the campaign's inputs; nothing new is stored except what
  inputs already hold (choices).
- **FR-003**: Nothing about odds MUST be shown before a choice; no digits in story lines; no threshold, count, cap or
  certainty the player can feel: every new trigger is a graded chance on its own seeded stream, under a hidden ceiling
  below certainty, or a threshold drawn per campaign or arc.
- **FR-004**: All new texts MUST exist in English and French with the same placeholders and follow the French rules.
- **FR-005**: Everything MUST work without AI, on phone and desktop, in light and dark mode, and through keyboard and
  screen readers like the rest of the play page.

**Stage 1 - Personal quests**

- **FR-010**: Each member (founders and recruits) MUST get a personal thread drawn from their depth: a past (origin or
  secret), a weakness, or a goal; its kind and its figure (a person from their past, a temptation, a place) are seeded
  per member.
- **FR-011**: Personal scenes MUST name the member (and, where fitting, a figure) and offer choices led by that member;
  their outcomes MUST move the thread (advance, stall, betray) and say so in words after the roll.
- **FR-012**: A thread's state MUST be one of: dormant, open, advanced, resolved, betrayed, abandoned, unfinished; how
  far it has advanced is hidden; the resolution scene comes by a graded draw on that progress.
- **FR-013**: A resolved thread MUST leave a lasting gift, a betrayed one a mark, both told in words and visible on the
  member's sheet.
- **FR-014**: The journal MUST show each met thread as a personal quest (title, member, sentence, what is known, a
  notebook by day of its scenes), selectable like the main quest, and ended ones among the accomplished quests with how
  they ended; dormant threads are not shown. The epilogue MUST tell each member's thread end; the chronicles MUST tell
  personal quests, their scenes and endings.
- **FR-015**: There MUST be at least four personal scene families per thread kind (meeting, temptation or step,
  setback, resolution), each with outcomes for every roll result, in both languages.

**Stage 2 - Camp conversations**

- **FR-020**: At vigils and between arcs, a camp conversation between two free members MAY open, by a graded draw
  raised by recent events between them (offence, rescue, death of a friend, quarrel, long silence).
- **FR-021**: Camp conversations MUST use the conversation rules of spec 022 (exchanges, reply kinds, few rolls, always
  a way to leave); speakers are the two members; replies speak for the company.
- **FR-022**: Kinds MUST include disagreement, confidence, reconciliation and rivalry; texts MUST vary with the two
  members' alignments, classes and bond.
- **FR-023**: Endings MUST move the pair's bond and MAY reveal a secret, change hidden discontent, or ease an
  affliction; only words are shown.
- **FR-024**: A revealed secret MUST be shown as known on the sheet and in the journal and MAY open or advance that
  member's personal thread.

**Stage 3 - The hidden hand**

- **FR-030**: A mastermind MUST be drawn per campaign (identity, aim, sign, servants), never named before it is
  revealed.
- **FR-031**: Hints MUST come from beaten villains, questioned lieutenants, clue scenes and some conversations, each by a
  graded draw; they are told in words and listed in their own journal section.
- **FR-032**: Naming MUST come from a graded draw on hints known, under a hidden ceiling; it is told by the narrator.
- **FR-033**: Once named, the mastermind MUST make moves of its own (buy an ally, turn a town, free a beaten foe, send
  an agent), told by the narrator, at most as often as the arc villain's moves.
- **FR-034**: A final arc against the mastermind MUST be reachable by a graded draw once named; its confrontation is a
  duel; its ending ends the campaign and opens the epilogue with the mastermind's fate.
- **FR-035**: A campaign ended another way MUST tell the hand as unknown (never named) or at large (named) in the
  epilogue.

### Key Entities

- **Personal thread**: member, kind (past, weakness, goal), figure, state, hidden progress, history of scenes; replayed.
- **Camp conversation**: two members, kind, exchanges, outcome (bond change, secret revealed, discontent or affliction
  change); an entry in the tale.
- **Mastermind**: identity, aim, sign, servants, hints found, named or not, moves made, fate; replayed per campaign.
- **Hint**: kind (seal, whispered name, double servant, ledger, rumour), text, arc found.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a simulation of many seeded campaigns of four arcs or more, at least 80% of members see their thread
  surface at least once, and at least 30% of threads reach an ending (resolved or betrayed) before the campaign ends.
- **SC-002**: In the same simulation, at least 60% of vigils with two members or more offer a camp conversation after a
  notable event between them, and fewer than 40% offer one without such an event.
- **SC-003**: In campaigns of six arcs or more, the mastermind is named in at least half and faced in at least a quarter;
  never named in an arc where no hint has been found.
- **SC-004**: Every rules version before each stage replays its recorded campaigns exactly (zero digest differences).
- **SC-005**: No story line of the new content contains a digit, and no rendered page or chronicle shows a thread's
  progress, a hint count, a discontent value or a chance before a choice (tests compare renders).
- **SC-006**: Every new text passes the existing French rules checks and exists in both languages with the same
  placeholders.
- **SC-007**: A thousand decisions still replay in well under a tenth of a second.

## Assumptions

- Depth parts (trait, weakness, secret) already exist on every character and are seeded for older ones; goals and
  origins are story fragments already on characters. Recruits from My collection bring theirs; generated recruits are
  seeded characters with depth.
- Bonds, hidden discontent, afflictions, vigils, the talk engine, duels, adversary moves and the epilogue already exist
  and are reused.
- Content is written by a builder kept outside the repository, as for earlier specs.
- The final arc against the mastermind replaces the campaign's natural end only when it is drawn; campaigns can still be
  retired at any arc end.
- Personal scenes count as ordinary scenes for the arc's pace.
