# Feature Specification: Campaign endings and legacy

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-22
**Status**: Draft
**Input**: Maintainer's agreement after the second playtest: "a stronger campaign ending, and what the company leaves
behind". Today a campaign ends flatly: retiring, losing everyone or facing the mastermind leads to one narrator line
and a list of paragraphs, mostly about the members. Nothing of it is ever met again.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A last evening together (Priority: P1)

After her third arc, the player decides that the company has done enough. Instead of a closing line, the company
stops one last time where the road has led it. The narrator sets the evening; two members who went through a lot
together say what they never said; the player decides what becomes of what the company holds, and where the road ends
for the company: it settles, scatters or passes its name on. Then the epilogue opens, and it remembers those choices.

**Why this priority**: the end is the moment a long campaign is judged by, and today it has no scene of its own. This
story alone makes ending a campaign worth playing.

**Independent Test**: play a campaign to an arc's end, choose to end it, play the last act and check that each choice
made there is told again in the epilogue.

**Acceptance Scenarios**:

1. **Given** the end of an arc, **When** the player ends the campaign, **Then** a short last act is played before the
   epilogue: a setting, a farewell between members, a choice about what the company holds, a choice about its future.
2. **Given** the last act, **When** a farewell comes, **Then** it is between members with something to say to each
   other (a strong or broken bond, a rescue, a grief, a quarrel), and its tone follows what they lived.
3. **Given** a choice in the last act, **When** the epilogue is told, **Then** it says what came of that choice.
4. **Given** the last act, **When** a choice is shown, **Then** no roll is asked and nothing says which choice is best.
5. **Given** the arc against the mastermind has ended with members still free, **When** the campaign closes, **Then**
   the last act is played too, and its opening speaks of how that arc ended.
6. **Given** the player ends the campaign in the middle of an arc, **When** the last act opens, **Then** it speaks of
   the hunt left unfinished, and the epilogue tells what the adversary did with that.
7. **Given** nobody is left free, **When** the campaign ends, **Then** there is no evening together: a short aftermath
   without choices tells who learned of the fall and what was found, then the epilogue.

---

### User Story 2 - An epilogue that remembers (Priority: P2)

The epilogue reads like the last chapter of a book. It speaks of the town that shut its gates and the one that sang
the company's name, of the ally who opened an inn, of the rival still looking for revenge, of the adversary who
escaped and was seen again far away, of the debt nobody came to pay, and of the quest a member never finished. Each
member still has their paragraph, now linked to the others.

**Why this priority**: the campaign already keeps all these facts; telling them gives weight to choices made hours
earlier.

**Independent Test**: end campaigns with known facts (a hostile town, a spared adversary, an unpaid debt, an open
personal quest) and check that the epilogue tells each of them, truthfully.

**Acceptance Scenarios**:

1. **Given** a finished campaign, **When** the epilogue is told, **Then** it is grouped in short chapters: the company
   and its choices, the adversaries, the people met, the places, then the members. A chapter with nothing to tell is
   left out.
2. **Given** many facts to tell, **When** the epilogue is composed, **Then** it keeps those that mattered most to this
   campaign and stays readable in a few minutes.
3. **Given** a secret the company never discovered (a traitor never unmasked, a mastermind never named), **When** the
   epilogue is told, **Then** the secret is not given away; at most, a doubt is left.
4. **Given** the same finished campaign, **When** it is opened again, in either language, **Then** the epilogue tells
   the same facts.
5. **Given** an epilogue line, **When** it is compared with the campaign, **Then** it never contradicts it (a dead
   person does not open an inn).

---

### User Story 3 - The next company walks in its footsteps (Priority: P3)

The player starts a new campaign with other characters. In a tavern of a town the first company saved, someone tells
their story, slightly embellished. Later, on the road, a grey-haired woman offers help: it is a member of the first
company, who retired. In a later arc, the adversary who once escaped is back. The player recognises them; the new
company does not.

**Why this priority**: it links campaigns together and rewards long play, but needs the first two stories to have
something to remember.

**Independent Test**: finish a campaign, start another one, play it on, and check that traces of the first one are met
and match its epilogue.

**Acceptance Scenarios**:

1. **Given** at least one finished campaign, **When** a new campaign is played, **Then** traces of it may be met: a tale
   heard, a former member met, a town that remembers, an adversary who escaped.
2. **Given** a member who died, **When** a trace of them is met, **Then** it is a grave, a song or an object, never the
   person.
3. **Given** a trace, **When** it is met, **Then** the page lets the player recognise which finished campaign it comes
   from, and open it.
4. **Given** no finished campaign, **When** a campaign is played, **Then** nothing is missing and nothing points at
   something absent.
5. **Given** a former member who is also in the new company, **When** traces are chosen, **Then** that member is never
   met as someone else.
6. **Given** a finished campaign deleted afterwards, **When** the later campaign is opened again, **Then** it plays and
   reads exactly as before; only the way back to the deleted one is gone.

---

### User Story 4 - A closed book (Priority: P4)

A finished campaign is no longer an unfinished game with a last line. Opened from the list, it shows its title, its
company, how it ended, its epilogue first, then its arcs, its map and its tale. It can be exported and shared as today.

**Why this priority**: it is presentation; the contents exist already.

**Independent Test**: open a finished campaign from the list, on a phone and on a computer, and reach the epilogue
without scrolling through the tale.

**Acceptance Scenarios**:

1. **Given** a finished campaign, **When** it is opened from the list, **Then** the epilogue is the first thing read,
   and the tale, the map, the people and the company remain reachable.
2. **Given** the campaign list, **When** it holds finished and running campaigns, **Then** finished ones are told apart
   in words, with how they ended.
3. **Given** a finished campaign, **When** it is exported, **Then** the last act and the whole epilogue are in it.

### Edge Cases

- A company of one: no farewell between members; the evening is a moment alone, or with a side character they befriend.
- Members captured when the campaign ends: the last act mentions them, and their fate is told in the epilogue.
- The company holds nothing (no gold, no item): the choice about what it holds is replaced or skipped.
- The player closes the page during the last act: it resumes at the same step.
- The campaign was finished before this feature: it keeps its ending, gains the parts of the epilogue its facts allow,
  and can leave traces.
- The running arc began under older rules and the player ends the campaign: it ends as it did before.
- Ending by mistake: the player is told, before the last act, that the campaign will end, and can go back.
- Several finished campaigns: traces come from several of them over time, not always the latest.
- A member who left angry, or a traitor: may be met later, as they were when they left.
- An adversary beaten for good never returns through a trace.
- A shared arc shows no trace the reader cannot understand: it reads as a scene of its own.

## Requirements _(mandatory)_

### Functional Requirements

**The last act**

- **FR-001**: Ending a campaign with at least one free member MUST play a last act before the epilogue: a setting, a
  farewell when two members can speak, a choice about what the company holds, a choice about its future.
- **FR-002**: The last act MUST be short: at most four choices, each with two to four options and no roll.
- **FR-003**: Farewells MUST be chosen by what the members lived together, with several texts for each case, and MUST
  let the player choose the reply.
- **FR-004**: The setting MUST match where the company stands, and how the last arc ended (won, bitter, lost, left
  unfinished, against the mastermind).
- **FR-005**: When nobody is free, a short aftermath without choices MUST take the place of the last act.
- **FR-006**: Before the last act, the player MUST confirm that the campaign ends, and MUST be able to go back.

**The epilogue**

- **FR-007**: The epilogue MUST tell the consequence of each choice of the last act.
- **FR-008**: The epilogue MUST be able to tell the fate of: places that marked the campaign, side characters,
  rivals, adversaries (beaten, spared, escaped, still at large), debts and favours left open, personal quests left
  unfinished, members.
- **FR-009**: When there is more to tell than fits, what mattered most MUST come first; a member's paragraph is never
  left out.
- **FR-010**: The epilogue MUST NOT contradict what happened, nor reveal a secret the company never discovered.
- **FR-011**: The epilogue MUST be the same facts each time it is opened, in both languages.

**Legacy**

- **FR-012**: A new campaign MUST be able to meet traces of the player's finished campaigns: tales, former members,
  towns that remember, adversaries who escaped, graves or objects of the dead.
- **FR-013**: Traces MUST be occasional, drawn by chance, never announced, never promised, and never needed to go on;
  the player MUST NOT be able to feel a count or a rhythm.
- **FR-014**: A trace MUST agree with the finished campaign it comes from, and MUST let the player recognise and open
  that campaign while it exists.
- **FR-015**: Deleting or changing a finished campaign MUST NOT change a later one already under way.
- **FR-016**: A former member met in a trace MUST look and sound like the character they were (name, class, traits,
  portrait).

**The closed book**

- **FR-017**: A finished campaign MUST open on its ending and epilogue, with its tale, map, people and company
  reachable; exports MUST hold the last act and the epilogue.
- **FR-018**: The list MUST tell finished campaigns from running ones, in words, with how they ended.

**Rules and compatibility**

- **FR-019**: Arcs begun before this feature MUST replay exactly; only campaigns whose current arc began under the new
  rules get a last act.
- **FR-020**: Everything MUST work without AI, in English and French, following the French writing rules.
- **FR-021**: Nothing about odds or hidden values MUST be shown; story lines hold no digits; the mastermind is only
  called by name or by sign.
- **FR-022**: Pages MUST work on phone and desktop, with a keyboard, in light and dark mode.

### Key Entities

- **Last act**: the closing sequence of a campaign, with the choices made in it.
- **Epilogue chapter**: a group of facts told after the end (company, adversaries, people, places, members).
- **Trace**: something of a finished campaign that a later one may meet; what it is, whom or what it concerns, and
  which campaign it comes from. A campaign keeps the traces it may meet from its start or from the start of each arc.
- **Finished campaign**: a campaign that has ended, readable as a book, source of traces.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over many simulated campaigns ended by choice, all of them play a last act, and every choice made in it is
  told in the epilogue.
- **SC-002**: Playing the last act takes under five minutes, and reading the epilogue under five more.
- **SC-003**: Over the same campaigns, no epilogue line contradicts the campaign's facts or reveals an undiscovered
  secret, by automatic checks.
- **SC-004**: In nine campaigns out of ten of three arcs or more, the epilogue tells something about at least one place,
  one person met and one adversary.
- **SC-005**: With at least one finished campaign, most campaigns of three arcs meet at least one trace, and few
  scenes overall are traces (under one in ten).
- **SC-006**: Two campaigns ended one after the other share few epilogue sentences (under one in ten, names aside).
- **SC-007**: Every recorded older campaign replays exactly, and replaying stays as fast as before.
- **SC-008**: From the list, a finished campaign's epilogue is read in one step, on a phone too.

## Assumptions

- Ending a campaign stays the player's choice; no number of arcs ends it, apart from the arc against the mastermind.
- Traces come by themselves from the finished campaigns kept on this device; no setting is added to turn them off.
- Traces are taken when a campaign or an arc begins, so what happens later to the finished campaign changes nothing.
- A trace gives story first; it may give a small help or a small trouble like any other scene.
- Playing a finished company again is out of scope (confirmed by the maintainer), and so are painted images made for
  this feature.
- Delivery in stages, each playable: the last act and the epilogue first, then the legacy, then the closed book.
