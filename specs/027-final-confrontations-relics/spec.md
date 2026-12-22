# Feature Specification: Final confrontations and storied relics

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-22
**Status**: Draft
**Input**: Maintainer's choice among three proposals after the third playtest: "final fights and relics interest me, not
the trophy hall". Today eighteen ordinary adversaries share six final confrontations; five have one of their own, met
about half the time, and an adversary who waits in a town has only three shared ones left. Rare items are found, used and
sold, but have no story.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An end that belongs to this adversary (Priority: P1)

The player has hunted the Tithe-Taker for a whole arc. The confrontation does not take place on just any bridge: it is
in his counting house, among the sacks taken from the farms, with collectors at the doors. He fights the way he lives:
he has others fight for him and names a price when things go badly. When he falls, the story tells what becomes of the
tithe. In the next arc, against another adversary, nothing in the last fight looks like this one.

**Why this priority**: it is the moment a whole arc leads to, and where the content is thinnest. It is worth playing
without the other two stories.

**Independent Test**: play an arc to its end against each adversary, and check that the place, the grounds, the way of
fighting and the ending are theirs, and that no text could be moved to another adversary unchanged.

**Acceptance Scenarios**:

1. **Given** an arc against an adversary never faced before, **When** the confrontation opens, **Then** it is their
   own: a lair that follows from what they are after, several grounds in it, and texts written for them.
2. **Given** a confrontation, **When** the adversary acts between two exchanges, **Then** what they do fits them: one
   bargains early, one sends their people first, one turns the place against the company, one would rather flee.
3. **Given** the confrontation ends, **When** the outcome is told, **Then** their fall, their flight or their victory is
   told in words of their own, and says what becomes of what they were doing.
4. **Given** an adversary whose lair is in a town, **When** they are faced, **Then** the place belongs to a town, and
   the town may take part.
5. **Given** an adversary who escaped and comes back in a later arc, **When** they are faced again, **Then** the
   confrontation is not the same one again: another place, and words that recall the first time.
6. **Given** the arc against the mastermind, **When** the confrontation opens, **Then** it too is written for that
   adversary, and nothing about it was given away before.
7. **Given** several exchanges in one confrontation, **When** the fight moves from one ground to another, **Then** the
   grounds follow one another without the same text being told twice.

---

### User Story 2 - What was prepared is seen there (Priority: P2)

The player spent days finding the hidden way in, won over a clerk who no longer sleeps at night, and spared a
lieutenant. In the confrontation, the company arrives by the cellar and not by the gate; the clerk has left a door
unbolted; the spared lieutenant is there, hesitates, and lowers their blade. In another campaign, without any of this,
the company goes in by the front and the lieutenant fights to the end.

**Why this priority**: preparation counts today, but mostly in hidden ways. Seeing it on the spot rewards the whole arc.
It needs confrontations with a place of their own.

**Independent Test**: reach the same confrontation with and without each kind of preparation, and compare what is told
and what may be done.

**Acceptance Scenarios**:

1. **Given** a clue about the way in, **When** the confrontation opens, **Then** the company arrives another way and the
   opening says so.
2. **Given** a side character who is a friend, or who owes the company a favour, **When** the confrontation is under
   way, **Then** they may step in, once, in a way that suits their trade and their character.
3. **Given** a lieutenant who was beaten, spared, escaped or never met, **When** the confrontation is told, **Then**
   their absence, hesitation, revenge or presence is told accordingly.
4. **Given** something the company left behind (a promise broken, a debt, a town turned hostile), **When** the
   confrontation is under way, **Then** it may turn against the company there.
5. **Given** the company comes with nothing prepared, **When** the confrontation opens, **Then** it is complete and can
   be won, and no text points at what is missing.
6. **Given** a preparation that opens a way to act, **When** the choices are shown, **Then** nothing in their number,
   order or look tells which one is best.
7. **Given** a side character who is secretly a traitor or a rival, **When** they could step in, **Then** nothing gives
   them away, unless this is the moment the story unmasks them.

---

### User Story 3 - A relic with a past (Priority: P3)

In a chest, the company finds a blade with a name scratched out on the guard. Someone in the company carries it and it
serves like any other. Two scenes later an old armourer goes quiet on seeing it. In the next arc a stranger offers a
good price, too good. Piece by piece the player learns whose blade it was, what was done with it, and who still wants it
back. Then comes the day to decide: keep it, give it back, destroy it, or put it in safe hands.

**Why this priority**: it gives arcs a thread that does not depend on one member or one adversary. It stands apart from
the first two stories.

**Independent Test**: play campaigns in which a relic is found, follow it to its choice, and check that its story holds
together and that each of the four ends has a consequence that is told.

**Acceptance Scenarios**:

1. **Given** a storied relic is found, **When** it joins the company, **Then** its look hints that it has a past, without
   telling it.
2. **Given** the company carries a relic, **When** the campaign goes on, **Then** scenes about it come from time to
   time and tell its story piece by piece: its former owner, what it was used for, who wants it.
3. **Given** enough of its story is known, **When** the time comes, **Then** the player chooses: keep, give back,
   destroy, or pass on; each end is told at once, and again in the epilogue.
4. **Given** a relic was passed on, **When** a later campaign is played, **Then** that campaign may come across it, with
   what the first company did with it.
5. **Given** a relic tied to the adversary of an arc, **When** they are faced, **Then** the relic may matter there: they
   know it, want it or fear it.
6. **Given** a relic is stolen, lost, broken or sold before its story ends, **When** the campaign goes on, **Then** its
   story follows: whoever has it now, or an end that says it is gone.
7. **Given** a relic in the company, **When** the player opens the journal or the carrier's sheet, **Then** they read
   what is known of it so far, and only that.

### Edge Cases

- The rival company reaches the lair first: what they did there is told in the adversary's own place.
- The adversary leaves in the middle of the fight: the chase leaves the lair, and the place no longer plays a part.
- The company won the confrontation but someone died: the ending is still bitter, in the adversary's own words.
- A side character who could step in is dead, held hostage, gone, or far away: they do not.
- A company of one: grounds and texts never speak of several companions.
- A preparation helps and another harms at the same time: both are told, without contradiction.
- The arc is played by a company that already knows this adversary from a finished campaign: the player may recognise
  them, the company does not.
- The relic's carrier dies, leaves or is captured: the relic passes to someone else, or its story says where it went.
- Two relics in one company: their stories do not come one on top of the other.
- The company settles or falls with a relic whose story is not over: the last act or the epilogue says what becomes of
  it, without telling what was never discovered.
- A member's personal quest or an old company's trace comes at the same time as the relic: one is told at a time.
- An arc shared by link: the confrontation and the relic read the same for the person who receives it.

## Requirements _(mandatory)_

### Functional Requirements

**Final confrontations**

- **FR-001**: Every ordinary adversary, and every mastermind, MUST have a final confrontation of their own, with their
  own place, at least four grounds to fight on, and choices that belong to that place.
- **FR-002**: The first time a company faces an adversary, it MUST be in their own confrontation, unless the story takes
  it elsewhere (the rival company won, or came too late).
- **FR-003**: Each adversary MUST have a manner of fighting that can be told from the others by what they do between
  exchanges; it leans on chance and never makes an action certain.
- **FR-004**: The fall, the flight and the victory of each adversary MUST be told in words of their own, consistent with
  what they were after and with every fate they may have.
- **FR-005**: An adversary faced again after escaping MUST be faced in another place than the first time, and the
  opening MUST recall it.
- **FR-006**: The confrontation MUST agree with where it takes place: a town's place for a lair in a town, the wild
  otherwise.
- **FR-007**: The five confrontations that exist already MUST meet the same requirements as the new ones.
- **FR-008**: The words that tell how each side is holding, and the adversary's last move, MUST stay available as today.

**What was prepared**

- **FR-009**: Clues found, side characters won over or offended, favours, debts, promises, lieutenants' fates and a
  town's feelings MUST be able to change what happens in a confrontation: how it opens, who is there, what may be done.
- **FR-010**: Each preparation that plays a part MUST be told when it does, in a sentence that names what it was.
- **FR-011**: Someone who steps in MUST do so in keeping with who they are, MUST be available at that moment, and MUST
  risk something.
- **FR-012**: What the company neglected or broke MAY turn against it, told in the same way.
- **FR-013**: Few preparations MUST be told in one confrontation, those that mattered most first; the player MUST NOT be
  able to feel a count or a rule.
- **FR-014**: A confrontation without any preparation MUST be complete, winnable, and silent about what is missing.
- **FR-015**: What the preparations change MUST replace hidden help already given for the same reason, not add to it, so
  that confrontations are neither easier nor harder overall.

**Storied relics**

- **FR-016**: Some rare items MUST be storied relics: a look, a former owner, a past told in several pieces, someone who
  wants it, and four possible ends. A campaign starts with none.
- **FR-017**: A relic MUST serve its carrier as such an item does today; carrying it is never required to go on.
- **FR-018**: Scenes about a relic MUST be occasional and drawn by chance, and MUST NOT slow the hunt of the arc nor
  count against it.
- **FR-019**: The relic's choice MUST offer to keep, give back, destroy or pass on, without a roll and without telling
  which is best; each MUST have a consequence that is told and that later scenes respect.
- **FR-020**: A relic passed on MUST be able to appear in a later campaign, by the same rules as other traces of
  finished campaigns: drawn by chance, recognisable, unchanged by a later deletion.
- **FR-021**: The journal and the carrier's sheet MUST show what is known of a relic, and nothing of what is not.
- **FR-022**: What becomes of a relic MUST be told in the epilogue.
- **FR-023**: A relic lost before its choice MUST keep a story: found again, seen in other hands, or gone for good.

**Rules and compatibility**

- **FR-024**: Arcs begun before this feature MUST replay exactly; the current arc keeps its rules until the next one.
- **FR-025**: Everything MUST work without AI, in English and French, following the French writing rules.
- **FR-026**: Nothing about odds or hidden values MUST be shown before a choice; story lines hold no digits; no
  threshold, count, cap or certainty MUST be felt.
- **FR-027**: Nothing undiscovered MUST be given away: masterminds, traitors, hidden rivals, a relic's past.
- **FR-028**: Pages MUST work on phone and desktop, with a keyboard, in light and dark mode; every picture is doubled by
  words.
- **FR-029**: Using an item from the bag as a choice, choosing who leads an action, and a trophy hall MUST NOT be added.

### Key Entities

- **Confrontation**: the last scene of an arc, tied to one adversary: a place, its grounds, its choices, its endings.
- **Manner**: how an adversary fights; what they are inclined to do when winning, holding or losing.
- **Preparation**: something the company did or left undone that plays a part in a confrontation, and how it shows there.
- **Storied relic**: a rare item with a past; what is known of it, who carries it or has it, and how its story ended.
- **Relic trace**: a relic passed on by a finished campaign that a later one may meet.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over many simulated campaigns, every adversary faced for the first time is faced in their own
  confrontation, and no confrontation is met twice in the same campaign.
- **SC-002**: Shown a confrontation with the names hidden, a reader who knows the adversaries can tell whose it is, for
  every one of them (checked by the maintainer on a sample).
- **SC-003**: Over the same campaigns, no sentence of a confrontation is told twice in one fight, and two confrontations
  in a row share under one sentence in ten.
- **SC-004**: In at least two confrontations out of three, something the company did earlier is seen on the spot; every
  sentence that tells it is true to the campaign, by automatic checks.
- **SC-005**: The share of confrontations won, bitter, lost and escaped stays within a twentieth of what it is today.
- **SC-006**: Most campaigns of three arcs or more come across at least one storied relic, fewer than one scene in ten is
  about a relic, and at least half of the relics kept for two arcs reach their choice.
- **SC-007**: No text gives away an undiscovered secret, by automatic checks over the simulated campaigns.
- **SC-008**: Every recorded older campaign replays exactly, and replaying stays as fast as before.

## Assumptions

- The six shared confrontations stay: older arcs need them, and they serve adversaries who come back after escaping.
- Masterminds are included, although the proposal spoke of ordinary adversaries: the last fight of a long campaign
  should not be the only one that is not written for its adversary.
- The fight itself keeps its shape (exchanges, the adversary's moves, bargains, surrender, flight): this feature changes
  what fills it, not how it is played.
- Relics are existing or new rare items; there are about a dozen stories, enough for several campaigns without the same
  one coming back.
- Passing on a relic during a campaign puts it in safe hands; it is met again only once that campaign is finished, like
  every trace.
- No new painted pictures are needed; those that exist are used, with their usual fallbacks.
- Delivery in stages, each playable: first the adversaries (and masterminds) without a confrontation of their own, then
  what was prepared, which also brings the five existing ones to the same level, then the relics.
