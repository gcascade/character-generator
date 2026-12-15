# Feature Specification: Conversations and consequences

**Feature Branch**: `claude/cool-keller-vpldvo`
**Created**: 2026-12-15
**Status**: Draft
**Input**: Maintainer's playtest of the campaign mode (shared arc "La Compagnie des Bottes Mouillées"): meeting
someone resolves in one roll; a chest opened successfully gave "nothing"; a lost confrontation, with a member at
death's door, cost nothing lasting; talking to people in towns felt the same as on the road.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Talk with the people met (Priority: P1)

The company meets a hermit who once served the adversary. Instead of picking "Ask what he knows" and seeing one
roll decide everything, the player opens a conversation: the hermit says something, the player picks a reply among
several (flatter, press, lie, promise, threaten, stay silent, leave), the hermit answers in turn according to his
mood, what he knows and what he wants, and so on for a few exchanges. Some replies call for a roll (a lie, a
threat, a promise someone must believe); most do not. The conversation ends on something the player can name: a
clue told in full, a favour, a grudge, a lead to a place, an item handed over, or a door closed for good.

**Why this priority**: it is the maintainer's first complaint ("ça manque d'interaction") and touches every arc.

**Independent Test**: start a campaign, reach any scene with a "talk" option, play the conversation through to its
end both by being kind and by being harsh, and check that the endings differ and that each says what was gained or
lost.

**Acceptance Scenarios**:

1. **Given** a scene with a person and a talk option, **When** the player picks it, **Then** a conversation opens
   with the person's first line and two to five replies, and no roll has happened yet.
2. **Given** an open conversation, **When** the player picks a reply that needs no persuasion, **Then** the person
   answers with a line that depends on that reply and on their mood, and new replies are offered.
3. **Given** a reply that asks the other to believe, fear or trust the company, **When** it is chosen, **Then** a
   roll decides how it lands, the dice show the numbers after the choice only, and the conversation goes on from the
   outcome.
4. **Given** a conversation, **When** it ends, **Then** the tale says in words what came of it (clue in full, favour,
   grudge, lead, item, closed door, or nothing because the company walked away) and the person's attitude has moved.
5. **Given** a conversation, **When** the player picks "leave", **Then** it ends at once without a roll, and the
   person remembers how it went.
6. **Given** a person already offended in this arc, **When** the company speaks to them again, **Then** their first
   line and the replies offered reflect it.

---

### User Story 2 - Talk in towns (Priority: P1)

In a town, guild masters, temple priests, notables at a dinner and merchants are people to talk to, not one roll:
negotiating terms, asking for help, being introduced. Conversations in town can move the standing with the town, a
people or a faction, open or shut a building, or lower or raise a price.

**Why this priority**: the maintainer met the same lack of interaction "en parlant à quelqu'un dans une ville".

**Independent Test**: enter a town with a guild hall or a temple, start its scene, talk through it, and check the
town's regard or a building's door changes with the conversation.

**Acceptance Scenarios**:

1. **Given** a town scene whose option was a single "discuss terms" roll, **When** played under the new rules,
   **Then** it opens a conversation with the guild, temple, notable or merchant concerned.
2. **Given** a conversation in town that goes badly, **When** it ends, **Then** the company's regard with that group
   may drop and a building may refuse it later; a good one may raise regard or lower a price, with no certainty.

---

### User Story 3 - Loot that is real (Priority: P2)

When the company opens a chest, finds a cache or searches a room and succeeds, it gets something it can see in its
bags or purse: gold, a useful item, now and then a rare one; a critical success is richer. When what is found is a
clue, the tale tells the clue in full at once ("the ledger shows the guardian buys every debt of the valley to claim
them on one day"), not "a truth about the enemy".

**Why this priority**: the playtest's chest "gave nothing" from the player's point of view; cheap to fix and visible.

**Independent Test**: play scenes with chests and searches to success and critical success; check the item or gold
appears in the company sheet and in the tale, and that clues are told in full when found.

**Acceptance Scenarios**:

1. **Given** a chest or search scene, **When** it succeeds, **Then** the company gains gold or an item (shown in the
   tale and on the sheet); a clue may come too.
2. **Given** a success that reveals a clue, **When** the outcome is told, **Then** the clue's own sentence is part of
   the tale at that moment.
3. **Given** a full bag, **When** an item is found, **Then** the tale says it was left behind or sold on the spot.

---

### User Story 4 - Defeats that hurt (Priority: P2)

Losing a confrontation is not only "the adversary holds the land". A member may die (more likely when already at
death's door, gravely ill or wounded, never certain), be taken captive (the next arc can free them, or they are lost
for good), lose an item or a relic, or an ally may turn away; the company may also flee with a lasting mark. What
happened is told at the arc's end and in the epilogue.

**Why this priority**: the maintainer expected harsher consequences after the defeat ("mort par ex.").

**Independent Test**: play many seeded confrontations to defeat; check the spread of consequences (deaths, captures,
losses) and that each is told and shown on the sheet and in the chronicle.

**Acceptance Scenarios**:

1. **Given** a lost confrontation with a member at death's door, **When** the arc ends, **Then** that member may die,
   and the chance is clearly higher than for an unhurt member (measured over many seeds), never certain.
2. **Given** a member taken captive, **When** the next arc starts, **Then** they are away, a rescue lead is listed,
   and a rescue scene can bring them back; if never rescued, the epilogue says what became of them.
3. **Given** a lost confrontation, **When** it ends, **Then** at least one lasting consequence is told in most cases
   (death, capture, loss, ally turned, injury or affliction), without any rule the player can count on.

---

### User Story 5 - Text fixes (Priority: P3)

French lines never make an adjective or participle agree with a member's name ("{actor} revient fatigué"); progress
lines never end with a double period; a stricter test catches these.

**Independent Test**: data tests pass; a search for the old lines finds nothing.

**Acceptance Scenarios**:

1. **Given** the French texts, **When** the data tests run, **Then** no line puts a gendered adjective right after
   `{actor}` + verb of state without a gender selection.
2. **Given** a growth line in the consequences, **When** shown, **Then** it ends with exactly one period.

### Edge Cases

- A conversation with someone who has nothing to tell: it still ends on something (a rumour, goodwill, a grudge).
- The company has one free member: that member speaks; replies needing someone else are not offered.
- A member speaking is afflicted (muteness, phobia of crowds…): their replies are limited, someone else may speak.
- The company is hunted or outlawed: some people refuse to talk, or call the guard.
- Loot with no room left and no gold to gain (relics only): the tale says what was left.
- A defeat with nobody free left: the campaign ends (game over), as today.
- A captive member when the campaign is retired: the epilogue tells their fate.
- Older arcs (rules ≤ 14) replay exactly, with their one-roll talk options and old defeats.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Under the new rules, talk options in scenes (asking, negotiating, hailing, persuading) MUST open a
  conversation instead of resolving in one roll.
- **FR-002**: A conversation MUST be a series of exchanges: a line from the other person, then two to five replies.
- **FR-003**: Replies MUST include kinds such as flatter, press, lie, promise, threaten, offer (gold or an item),
  stay silent and leave; which kinds are offered depends on the person, the scene and the company.
- **FR-004**: The other person's answer MUST depend on the reply chosen, their mood (attitude), their role and what
  they want; the same reply to two people may be received differently.
- **FR-005**: Only some replies MUST call for a roll (those that ask to be believed, feared or trusted); the roll
  uses the speaking member's skill, the dice show after the choice, and nothing about the odds shows before.
- **FR-006**: A conversation MUST end with a named result: a clue (told in full), a favour, a grudge, a lead, an
  item, gold, a regard change, a price change, a closed door, or nothing; the tale MUST say it in words.
- **FR-007**: How long a conversation lasts MUST NOT be a fixed count the player can learn; it ends when the people
  in it end it (agreement, refusal, a door shut, a leave).
- **FR-008**: The person's attitude MUST move with the conversation, and later meetings MUST reflect it.
- **FR-009**: Town scenes with guilds, temples, notables and merchants MUST use conversations under the new rules;
  their results MAY move town standing, a people's or a faction's regard, prices and doors (graded, no certainty).
- **FR-010**: Conversations MUST be shown as dialogue (who speaks, what they say) with the replies as choices, on
  phone and desktop, keyboard-playable, in light and dark mode, and told in the journal and the chronicles.
- **FR-011**: Successful chest, cache and search options MUST give gold or an item (better on a critical success,
  rare items now and then, never a fixed rule); found items go to a member with room or are told as left behind.
- **FR-012**: When a clue is found, the outcome MUST tell the clue's own sentence at once.
- **FR-013**: A lost confrontation MUST draw lasting consequences: death (chance rising with the member's state:
  death's door, gravely ill, wounded), capture, loss of an item or relic, an ally turning away, an injury or an
  affliction; each graded, none certain, at least one in most defeats.
- **FR-014**: A captured member MUST be away from the company; the next arcs MUST offer a lead and rescue scenes;
  rescued members rejoin; the epilogue tells the fate of those never rescued.
- **FR-015**: Arc endings, the company sheet, the epilogue and the chronicles MUST tell these consequences in words.
- **FR-016**: French texts MUST never make an adjective or participle agree with a member's name, a person met or a
  place of unknown gender; a data test MUST catch common forms ("{actor} revient fatigué").
- **FR-017**: Effect lines MUST never end with a doubled period.
- **FR-018**: Everything MUST work without AI, in English and French, with the same placeholders per line.
- **FR-019**: Every draw MUST be seeded and replayed; nothing new is stored beyond the choices.
- **FR-020**: Arcs started under earlier rules MUST replay exactly as before (recorded fixtures).
- **FR-021**: No story line may hold digits; no hidden value (attitude number, tolerance, conversation progress) may
  be shown.

### Key Entities

- **Conversation**: a sequence of exchanges with one person (side character, lieutenant, creditor, townsperson,
  group spokesperson), started from a scene's talk option; ends with a result.
- **Exchange**: the person's line, then the replies offered; a reply may roll.
- **Reply**: kind (flatter, press, lie, promise, threaten, offer, silent, leave), who speaks, what it asks for.
- **Conversation result**: clue, favour, grudge, lead, item, gold, regard, price, closed door, nothing.
- **Loot**: gold and items found by a scene's success.
- **Defeat consequence**: death, capture, loss, ally turned, injury, affliction; captive members with a rescue lead.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a simulated arc under the new rules, the player makes on average at least three times as many
  choices in scenes with people as before.
- **SC-002**: Every conversation in the content can be played to an end along every reply path, and every path ends
  on a named result (checked over all conversations).
- **SC-003**: At least four distinct results are reachable in most conversations, so two plays of the same meeting
  can end differently.
- **SC-004**: 100% of successful chest, cache and search outcomes give gold or an item.
- **SC-005**: Over 1,000 simulated defeats, at least 80% leave a lasting consequence, deaths are at least three
  times as likely for members at death's door as for unhurt ones, and no consequence is certain.
- **SC-006**: All earlier recorded campaigns replay identically.
- **SC-007**: Data tests show no French agreement with a name placeholder and no doubled period.

## Assumptions

- Delivered in stages, each its own pull request and rules version: (1) text fixes, loot and clues told in full;
  (2) the conversation engine and its view, with the road's people; (3) conversations in towns; (4) harsh defeats
  and captives.
- Conversations reuse the existing people (cast, lieutenants, creditors, rivals, town rulers and factions) and
  attitude scale; no new kind of character is introduced.
- Conversation content is written by the Python builder kept outside the repository, like other campaign content.
- Rolls keep the existing d100 and critical bands; only when a roll happens changes.
- "Leave" is always offered, so a conversation can be ended at any time.
