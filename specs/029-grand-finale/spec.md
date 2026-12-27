# Feature Specification: The grand finale

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-26
**Status**: Draft
**Input**: Maintainer: "Prepare the grand finale." A written last story against the person behind the adversaries, told like
the eighteen others (spec 028), with the people met on the way and what became of them.
Maintainer, after reading the first version (2026-12-27): "I think there should be several possible finales. But start with
one. And to decide to go to the finale, there must be enough clues to know that there is a problem."

> This file gives away nothing of the plot. The outline, [finale.md](finale.md), does: the maintainer plays to find out.

## What is missing today

- **No end.** Since ordinary arcs were put away (2026-12-23), the last arc was put away with them. A campaign can only stop:
  the company retires, or waits for a story that will not come once all eighteen are told.
- **Letters that lead nowhere.** Each of the eighteen stories leaves behind a letter from the same person, under the same
  sign. Reading them, the player expects to meet who wrote them.
- **An old last arc below the others.** The one that exists was made of pieces that fit any adversary: what spec 028 set out
  to replace.
- **Too few traces.** Measured on forty-eight long campaigns of up to ten arcs: some have found no letter after eight arcs,
  many only one, and one company in five that survives never learns a name. The finale cannot hang on luck alone.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A last story worth the road (Priority: P1)

After some stories, the player learns enough to go and find the person behind them. The company sets out for that reason, and
the story that begins is a whole one: an opening, people who want something, witnesses, places, turns, nights, a
confrontation of its own and several ways to end. It is longer than the others, and it feels like the last.

**Why this priority**: without it there is no finale.

**Independent Test**: from a campaign where a few stories were told, start the last one and play it to its end; for each
clue in the journal, say who or what taught it.

**Acceptance Scenarios**:

1. **Given** the last story begins, **When** it opens, **Then** the text says what has happened, what the company knows of the
   person, from which letter or whose mouth, and where to begin.
2. **Given** a clue is learned, **When** it is told, **Then** its scene shows its source, and the clue says no more than the
   scene showed.
3. **Given** two plays of the finale, **When** both are read, **Then** they share the beginning and the person, and not all
   of their scenes.
4. **Given** the player learns who this person is and why the letters were sent, **When** the eighteen letters are read
   again, **Then** each of them makes sense, and none contradicts it.
5. **Given** the confrontation, **When** it opens, **Then** what the company learned, and whom it brought, is seen there.

---

### User Story 2 - The country remembers (Priority: P1)

The people of the earlier stories are in the last one, as this campaign left them. Those the company helped come and do
something only they can do. Those it failed say so. The dead are missed by name, and someone else stands in their place.
A company that lived through three stories meets people of those three, never of the fifteen others as though it knew them.

**Why this priority**: it is what makes this end the end of _this_ campaign, and what the maintainer asked for.

**Independent Test**: play the finale after the same three stories, once with all of them won, once with all of them lost and
one person dead in each: compare who comes, what they say and what they do.

**Acceptance Scenarios**:

1. **Given** a story was told in this campaign, **When** the finale is played, **Then** something of it can come back: a
   person, a place or an object, in agreement with how it ended.
2. **Given** someone was helped, wronged or lost, **When** they are spoken of, **Then** the text says what happened to them
   here, and nobody speaks as if the dead were alive.
3. **Given** a story was never told in this campaign, **When** the finale needs one of its people, **Then** they are
   introduced as strangers, or do not appear.
4. **Given** a company that has made only enemies, **When** it plays the finale, **Then** it can still be finished, and the
   text makes something of that solitude.
5. **Given** an adversary of an earlier story who is alive and free, **When** the finale calls on them, **Then** what they do
   follows from how that story ended.

---

### User Story 3 - Knowing that there is someone (Priority: P1)

One letter proves nothing: an odd note under an odd sign. Two or three, laid side by side, do: the same paper, the same way of
speaking, the same sign, and every time a present that made things worse. That is when the company understands that there is
a problem behind the problems, and only then does the end of an arc offer one more road: go and find who writes them. The
player takes it, or goes on with other stories first; it can come again. A company that missed the letters is brought them
by people who kept them, and sees for itself, before any road is offered.

**Why this priority**: asked for by the maintainer: nobody sets out against someone they have no reason to believe in.

**Independent Test**: play a long campaign to the end of an arc where the road is offered: the journal holds what makes it
reasonable. Refuse it, play another story, take it. Do the same with a campaign that found no letter by itself.

**Acceptance Scenarios**:

1. **Given** the company has found no letter, or a single one, **When** an arc ends, **Then** the last road is not offered.
2. **Given** it has several, **When** it compares them, **Then** a text says what they have in common and what that means,
   from what the letters show, and the journal keeps it.
3. **Given** the company has understood, **When** an arc ends, **Then** the last road may be among the choices, worded as a
   reason to go, beside going on with other stories and retiring.
4. **Given** the player goes on with other stories, **When** a later arc ends, **Then** nothing reproaches it, and the road can
   come again.
5. **Given** the last road is chosen, **When** the player is asked, **Then** it is clear in words that it is the last one,
   before anything is decided.
6. **Given** no story is left and too few letters were found, **When** the arc ends, **Then** people of the earlier stories
   bring what they had kept, the company understands, and then the last road is offered.
7. **Given** a campaign already waiting with no story left, **When** the app is updated and it is opened, **Then** the same
   happens there.

---

### User Story 4 - An end that is told (Priority: P2)

Won, lost, bitter or bargained, the last story closes everything: what becomes of the person, of the country and of those met
on the road, then the company's last evening, the epilogue and the closed book. A defeat is told with as much care as a
victory.

**Why this priority**: the last evening, epilogue and closed book exist (spec 026) and work; they need texts worthy of what
comes before.

**Independent Test**: reach each ending of the finale and read from the last blow to the closed book.

**Acceptance Scenarios**:

1. **Given** any ending of the finale, **When** the epilogue is read, **Then** it says what became of the person, of the
   country and of the main people met, without contradicting any earlier story.
2. **Given** the finale is lost, **When** it ends, **Then** the text tells a full ending and not a failure to reach one.
3. **Given** the campaign is over, **When** its book is opened, **Then** the cover, the tale and the people show the finale.
4. **Given** the player starts another campaign later, **When** its finale comes, **Then** it may be another person and another
   story; if it is the same, the people who come back and part of the scenes differ.

### Edge Cases

- A campaign with one story told, or eighteen: the finale holds, and is not a parade of everyone met.
- A company of one: no text speaks of companions; a company where nobody of the first story is left: no text says "you were
  there" to those who were not.
- The company never found a letter, or found all of them.
- The person was already named in an earlier arc of the campaign, under the rules of before: the finale agrees with the name
  and the sign the campaign gave.
- Captives, open personal quests, a relic's story, debts, wounds and lasting ills reach the finale unfinished.
- Everyone dies or is taken in the finale: the campaign ends there, and says what follows for the country.
- The company fails everything in the finale: it does not peter out. The person's plan goes ahead, and the confrontation
  comes to the company.
- Campaigns begun before written stories, with only ordinary arcs behind them: the finale is offered and holds without any
  written story to remember.
- A shared link of the last story: replays as it was played.
- A campaign already in the old last arc: it goes on and ends as before.

## Requirements _(mandatory)_

### Functional Requirements

**The story**

- **FR-001**: A last story MUST be written against one person and held to everything spec 028 asks of a story: a cause
  for each departure, a source for each clue, named people who want something, branches, no dead end, a confrontation of
  its own, and the editorial charter.
- **FR-001a**: Several last stories MUST be possible, each with another person and another truth behind the same letters. One is
  written first; the others come later, one at a time, without changing the campaigns that ended on the first.
- **FR-001b**: A campaign has one of them, which nothing lets the player foresee; one already played in a finished campaign MUST
  come less often than one never seen.
- **FR-002**: Each MUST hold whatever the sign and the name the campaign has followed so far, and agree with them.
- **FR-003**: In each, who the person is and why the letters were sent MUST explain the eighteen existing letters as they are written
  today; none of them is rewritten to fit.
- **FR-004**: It MUST be longer than the other stories, and hold more scenes, witnesses and turns than one play shows.
- **FR-005**: It MUST NOT end by a trail gone cold: a company that fails is found by the confrontation instead.
- **FR-006**: The person MUST be someone whose reasons can be understood, and MUST be faced in a way that is not only a
  fight: as in the other stories, words count as much as blows.

**The people and places of before**

- **FR-007**: Each of the eighteen stories MUST have at least one return in the finale: a person, a place or an object,
  written for each way that story can have ended and for whoever is dead.
- **FR-008**: How many come back in one play MUST stay measured: the finale's own scenes remain the greater part.
- **FR-009**: What was done for someone, or to them, MUST be able to change what happens in the confrontation, by what they do
  there and not by a number shown.
- **FR-010**: Nobody MUST be required: every clue and every way forward can be reached whoever is dead, gone or never met.
- **FR-011**: The finale MUST NOT assume a meeting, a visit or a knowledge that this campaign does not hold.

**The road**

- **FR-012**: The last road MUST be offered at the end of an arc, beside the others and never instead of them, and MUST say in
  words that it is the last.
- **FR-013**: It MUST NOT be offered before the company has understood that someone is behind its adversaries, and it can only
  understand it from several letters it holds, told by a text that says what they have in common.
- **FR-013a**: Past that, when the understanding and the road come MUST depend on what the company has learned, by draws that
  grow, with no number, threshold or count the player could feel.
- **FR-014**: When no story is left to tell, a company that survives MUST always end up with the letters, the understanding and the
  road, including in campaigns that are waiting today.
- **FR-015**: Letters found MUST be readable again in the journal in their own words, with the story each comes from.
- **FR-016**: A company with few letters MUST be brought others, by people of its earlier stories who have a reason to have kept
  them.
- **FR-017**: Refusing the last road MUST cost nothing and be held against nobody.

**The end**

- **FR-018**: After the finale the campaign MUST end, by the last evening, the epilogue and the closed book of spec 026, with
  texts that belong to this story.
- **FR-019**: Each ending (won, bitter, bargained, lost, and the company lost) MUST be written whole, with what becomes of the
  person, the country and the people met.

**What does not change**

- **FR-020**: Arcs already begun, the old last arc included, MUST replay exactly; older campaigns and links stay valid.
- **FR-021**: Before the finale nothing MUST give the person away: no portrait, no name on a card, no title. The words "the
  hidden hand" are never shown in the game.
- **FR-022**: Nothing about the odds MUST be shown before a choice; story lines hold no digits; no choice is marked as right.
- **FR-023**: Everything MUST exist in French and English (French written first), without AI, on phone and desktop, by
  keyboard and with a screen reader.
- **FR-024**: Using an item from the bag as a choice, choosing who leads an action, a trophy hall and replaying a finished
  company MUST NOT be added.

### Key Entities

- **Last story**: the written arc that ends a campaign, with its people, places, clues, confrontation and endings.
- **Letter**: what the person left with an adversary; found or not, tied to one story, read again in the journal.
- **Understanding**: the moment the company, comparing its letters, sees that one person wrote them all.
- **Last road**: the choice, at the end of an arc, to go and find the person; it needs the understanding.
- **Return**: a person, place or object of an earlier story in the finale, told as that story ended in this campaign.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Every campaign can reach a finale: over simulated campaigns that go on as long as they can, all those whose
  company survives are offered the last road, half of them by the end of their sixth story, and none without the
  understanding, nor the understanding without at least two letters.
- **SC-002**: The finale is about half as long again as another story, and at least two of its scenes in three are its own.
- **SC-003**: Played after three stories, the finale shows returns from at least two of them in nine plays out of ten; over
  many plays, every one of the eighteen stories comes back in each of the ways it can end.
- **SC-004**: With any one person of the world dead, and with every one of them dead, the finale runs to its end, every clue
  can still be found, and the dead are never met.
- **SC-005**: No scene of the finale speaks of something the campaign did not live, checked automatically over many plays.
- **SC-006**: Between half and two thirds of finales are won or won at a price; the others are lost, never abandoned halfway.
- **SC-007**: Two plays of the finale differ by at least a third of their scenes.
- **SC-008**: The maintainer reads a whole finale in French and can say who taught each clue and why the person wrote each
  letter; no sentence is marked as not understood.
- **SC-009**: Every recorded older campaign replays exactly, and opening a campaign that went through all the stories and the
  finale stays as quick as opening one today.

## Assumptions

- **Several last stories, one first** (maintainer, 2026-12-27). The first is written so as to fit whichever sign and name a
  campaign has, so that every campaign has an end as soon as it is delivered; the next ones are then drawn beside it.
- **The player decides when**, once the company knows enough to have a reason. The finale ends the campaign, so it is offered,
  never imposed; retiring stays possible at any
  time, as today.
- The rules of play stay as they are (rolls, wounds, exchanges, nights, towns).
- The old last arc and ordinary arcs stay put away, not deleted; whether to delete them is the maintainer's decision.
- The person's own portrait may be repainted; it is shown only from the finale on.
- The mastermind of a finished campaign stays out of the legacy left to later ones, as today.
- Generator, arena and party page are out of scope.
- Delivery in stages, each playable:
  1. the **first finale**, from opening to endings, with the letters that lead to it, the understanding and the last road, and
     a first return for each of the eighteen stories;
  2. **around it**: more returns, the last evening, epilogue and
     closed book in the words of this story;
  3. **whole campaigns played** from the first story to the closed book, read through and corrected;
  4. the **other finales**, one at a time.
