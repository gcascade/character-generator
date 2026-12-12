# Feature Specification: Living towns and lasting scars

**Feature Branch**: `claude/cool-keller-vpldvo` (spec directory `specs/021-living-towns-scars`)

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Living towns and lasting scars (spec 021), campaign mode, from the maintainer's playtest. (1) No
fixed counts anywhere the player can feel them: arcs no longer have a length drawn in advance; an arc ends when the
story brings it there. Confrontations have no fixed number of steps either: they end when one side breaks, and the
villain acts between turns. A victory never ends with the villain simply fleeing. (2) Harsher, more varied failures.
(3) Lasting afflictions that are not stats: phobias, handicaps, vows, blood curses, nightmares. (4) Living towns: a
dominant people, districts, factions, standing per people and faction, town scenes that advance the arc. Without AI,
English and French, seeded and replayed, older campaigns unchanged, nothing about the odds before a choice, no digits in
story lines, phone and desktop, light and dark."

## Context

The maintainer played a full arc on the stage 6 page (spec 020) and reported:

- **The end is predictable.** After about a dozen scenes the player knows the confrontation is coming. The arc length is
  drawn in advance (6–12 scenes), so the plot does not respond to how well or badly the company plays.
- **The final confrontation is flat.** A single successful roll in a chase scene ended the arc ("the villain flees… it is
  done"), while a fight against a lieutenant over several rolls felt right. The maintainer explicitly rejected a fixed
  number of steps ("forcing a number forces an ending").
- **Failures cost too little.** Nine failed rolls out of twelve mostly gave "the encounter ends without much gain" or a
  point of reputation.
- **Towns do not move the story.** A town visit never advances the arc or reveals anything about the adversary; towns
  are a list of shops.
- **Wanted:** lasting afflictions that are not numbers (a phobia, a handicap…) with scenes tied to them, and towns that
  react to who the company is (a people that rejects the company, shops that refuse it).
- **Towns as hubs** (second message): in role-playing games, towns are hubs where many quests begin and where the story
  happens. Wanted: towns, villages and cities of different sizes with districts (merchant, magic, slums…); side quests
  found in town; an adventurers' guild in the capital; incidents in town that move the main quest (the adversary's lair
  could be in a town; the main quest itself could be to bring down a town's ruler); and main quests tied to the
  company's own members (a member turns out to be bound to an enemy, cursed, the reincarnation of a god…).

This spec builds on spec 018 (campaign engine, towns, cast), 019 (map) and 020 (acts, clues, adversary, marks, play
page). Spec 020's injuries, debts, favours, town standing, rivals and omens stay; this spec extends them rather than
replacing them.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The story decides when the arc ends (Priority: P1)

A player can no longer count scenes to know when the confrontation comes. The arc moves toward its end when the story
does: the company has learned enough and chooses to strike, the adversary's scheme is complete and forces the
confrontation, or the trail goes cold and the adversary slips away. Playing well (finding clues, gaining allies) brings
the end sooner; failing often makes the arc longer, harder and more dangerous.

**Why this priority**: the predictability of the end was the maintainer's main complaint, and every other story here
relies on an arc whose pace responds to play.

**Independent Test**: simulate many arcs with the same company and different choices; arcs vary in length according to
how play went, and the end is reached by one of the three story causes, each told in words.

**Acceptance Scenarios**:

1. **Given** a company that finds every clue quickly, **When** it chooses to strike, **Then** the confrontation begins
   without waiting for a set number of scenes.
2. **Given** a company that fails most rolls and finds nothing, **When** the adversary's scheme reaches its last stage,
   **Then** the adversary forces the confrontation, and the narrator says why it comes now.
3. **Given** a company that keeps failing and never closes in, **When** the trail goes cold, **Then** the arc ends with
   the adversary out of reach, told as such (not as a victory), and the adversary may return later.
4. **Given** two arcs of the same campaign, **When** the player compares them, **Then** nothing on the page (no count,
   bar or number) told in advance how many scenes were left.

---

### User Story 2 - A confrontation that lasts as long as the fight does (Priority: P1)

The final confrontation is a fight of wills with no fixed number of exchanges. The adversary has a resolve and the
company has its own; each exchange wears one side down. Between exchanges the adversary acts: it calls reinforcements,
tries to flee, bargains, surrenders, sacrifices a lieutenant or turns on its own allies. The fight ends when one side
breaks, which may take two exchanges or seven. The ending tells exactly what happened to the adversary.

**Why this priority**: the maintainer found the single-roll ending flat and the lieutenant fight right; this is the
moment the whole arc leads to.

**Independent Test**: play confrontations in simulation; their length varies with the rolls, the adversary takes actions
between exchanges, and every ending names the adversary's fate.

**Acceptance Scenarios**:

1. **Given** a confrontation where the company wins every exchange decisively, **When** the adversary's resolve breaks
   early, **Then** the fight ends after only a few exchanges with a clear victory.
2. **Given** a confrontation that goes back and forth, **When** neither side breaks, **Then** the fight goes on, and the
   adversary's actions change the situation (new foes arrive, an escape is attempted, a deal is offered).
3. **Given** the adversary tries to flee during the fight, **When** the company fails to stop it, **Then** the arc does
   not end as a plain victory: the ending says the adversary escaped, and what the company gained anyway.
4. **Given** the company wins, **When** the ending is told, **Then** it says what became of the adversary (taken, slain,
   banished, surrendered, broken), never "the adversary flees" followed by "it is done".
5. **Given** the adversary offers a bargain, **When** the player accepts or refuses, **Then** each answer changes the
   ending, and accepting may leave a lasting mark (a debt, a vow, a grudge).

---

### User Story 3 - Failures that cost something (Priority: P1)

A failed roll leaves a mark more often, and the marks are varied: an item or a relic is lost (stolen, broken, left
behind in a flight, confiscated), an ally turns away, a debt is taken on, the company's name spreads for the wrong
reasons. A run of failures makes things worse: the next failure costs more, and danger rises.

**Why this priority**: without real costs, choices do not matter; the maintainer failed nine rolls out of twelve and
felt no pressure.

**Independent Test**: simulate arcs; compare how often failures leave a lasting consequence and how much worse a run of
failures is, against today's figures.

**Acceptance Scenarios**:

1. **Given** a member carrying a relic, **When** a scene fails badly in a way the scene names (a theft, a fall, a
   flight), **Then** the relic can be lost, the tale says how, and it disappears from the bag.
2. **Given** a company that has just failed two rolls in a row, **When** it fails again, **Then** the consequence is
   heavier than a first failure would have been.
3. **Given** a failure in a scene with an ally present, **When** it goes badly, **Then** the ally may turn cold or leave,
   and later scenes reflect it.
4. **Given** any consequence of a failure, **When** it is shown, **Then** it is told in words, with no digits in the
   story lines.

---

### User Story 4 - Lasting afflictions that are not numbers (Priority: P2)

A member can carry a lasting affliction: a phobia (fire, deep water, the undead, heights, crowds, closed spaces), a
handicap (a lost hand, a bad eye, muteness, a limp from spec 020), a vow (never to lie, never to draw first blood), a
blood curse, recurring nightmares. Each one changes the game in a way the player can feel without reading a number:
some choices are closed to that member or play differently, some scenes appear because of it, and the member's sheet
says what they carry. Afflictions come mostly from critical failures, lost fights and dark bargains. Some can be
overcome through scenes built for that (facing the fear, keeping the vow at a cost, lifting the curse).

**Why this priority**: the maintainer asked for permanent consequences that are not stats; they give each member a
story.

**Independent Test**: give a member a phobia of fire; scenes with fire show the effect on that member's choices; a scene
to face the fear exists and can end the phobia.

**Acceptance Scenarios**:

1. **Given** a member afraid of deep water, **When** a scene asks someone to swim or dive, **Then** that member cannot
   lead that option (the card says why in words), or leads it with the fear told in the outcome.
2. **Given** a mute member, **When** the company must talk its way through, **Then** that member cannot lead spoken
   options, and the sheet explains it.
3. **Given** a member bound by a vow never to lie, **When** a deception option comes up, **Then** taking it with that
   member breaks the vow, with a lasting consequence the tale tells.
4. **Given** a member with an affliction, **When** a scene built around it is drawn (a nightmare at camp, a fire in a
   town), **Then** the scene names the member and its outcome can deepen or ease the affliction.
5. **Given** a member who overcomes a phobia through its scene, **When** the sheet is opened, **Then** the phobia is gone
   and the member keeps a title or a line in the epilogue that remembers it.

---

### User Story 5 - Towns with a people, districts and factions (Priority: P2)

Each town has a dominant people (one of the playable races, or mixed), districts (a market, a harbour, a temple quarter,
a noble hill, a slum…), factions (a guild, a temple, a watch, a criminal ring, a noble house) and often someone who rules it. Who rules
depends on the place: a village may have an elder or a mayor, a town a reeve, a mayor or a council, a city a lord, a
prince or a merchant council; some places have no one in charge at all. A ruler has a temper toward strangers
(welcoming, wary or hostile) and a way of ruling (loved by the townsfolk, feared, or persecuting them); a hostile ruler
taxes and watches the company, a persecuting ruler's town is full of fear, informers and people asking for help. Who
rules, and how, is drawn per campaign: nothing guarantees a kind ruler or a tyrant in a given campaign; luck decides. The company has a standing with each people and each faction, built by its deeds across the campaign. In a town whose people or faction
shuns the company, some buildings refuse it, prices change, a guard follows it, and members of that people inside the
company may be welcomed or shunned on their own.

**Why this priority**: the maintainer asked to develop towns; this is the frame for every town story.

**Independent Test**: lower the company's standing with dwarves; in a dwarven town, some shops refuse the company and say
why, and a scene with a watchman following the company can occur.

**Acceptance Scenarios**:

1. **Given** the company is rejected by the dwarves, **When** it enters a dwarven town, **Then** the town header says how
   the town sees the company in words, some buildings are shut with a reason, and a guard may follow it.
2. **Given** a company with an elf among its members, **When** it enters an elven town where the company itself is
   unknown, **Then** the elf may be welcomed (a better price, a rumour, a door opened) in a way the tale tells.
3. **Given** the company helped a faction, **When** it returns to a town where that faction holds a district, **Then**
   the faction's people treat it better there, and the change is told.
4. **Given** a town whose ruler persecutes the townsfolk, **When** the company visits, **Then** the town's mood shows it
   (shut doors, frightened people, informers), and scenes can ask the company to help the townsfolk or to serve the ruler,
   with lasting consequences on its standing with both.
5. **Given** a town whose ruler is friendly and loved, **When** the company has a good name there, **Then** the ruler can
   receive the company, offer help against the adversary or a favour, and the townsfolk are open with it.
6. **Given** a village with no one in charge, **When** the company visits, **Then** nothing refers to a ruler, and the
   town's mood comes from its people and factions alone.
7. **Given** standing changes, **When** the player opens the journal, **Then** the company's standing with peoples and
   factions it has met is listed in words, never in numbers.

---

### User Story 6 - Towns that move the story (Priority: P2)

A town visit can now advance the arc. Town scenes can reveal clues about the adversary, bring the adversary's people into
the town (a lieutenant in disguise, a spy, a purchased guard), let the company recruit help for the confrontation, or
pay debts and settle grudges. Time spent in town counts toward the adversary's scheme, so lingering has a cost.

**Why this priority**: the maintainer felt the plot could not progress in towns.

**Independent Test**: simulate arcs; a share of clues is found in towns, and town scenes appear in the arc's progress
like other scenes.

**Acceptance Scenarios**:

1. **Given** the company is in a town during the hunt for the adversary, **When** it visits a building, **Then** a scene
   tied to the adversary can occur there and give a clue.
2. **Given** the company spends many days in town, **When** it leaves, **Then** the adversary's scheme has advanced, as
   the narrator says.
3. **Given** the adversary's people are in town, **When** the company is careless (a failure in a town scene), **Then**
   the adversary learns of the company, and later scenes show it.

---

### User Story 7 - Town life tied to who the company is (Priority: P3)

New town events draw on everything the company carries: its standing with peoples and factions, members' afflictions,
members' race and class, debts and rivals. A member afraid of crowds struggles at the market; a member of the town's
people is recognised; a creditor's men wait at the gate; the temple offers to lift a curse at a price.

**Why this priority**: it makes towns feel alive and ties the new systems together, but the earlier stories stand
without it.

**Independent Test**: play a town with a member who has an affliction and a company with a debt; at least one event
tied to each can occur and names the right member.

**Acceptance Scenarios**:

1. **Given** a member afraid of crowds, **When** the company goes to a market district, **Then** an event about that
   member's fear can occur.
2. **Given** a cursed member, **When** the company enters a temple district, **Then** an offer to lift the curse can be
   made, with a price or a task.

---

### User Story 8 - Towns as hubs, with districts and incidents (Priority: P2)

A town is a place to explore, not a list of shops. Places come in several sizes: hamlets with a single well and an inn,
villages, towns, cities, and a capital with many districts (a merchant quarter, a magic quarter, the slums, the
harbour, a temple quarter, a noble hill, the guild row). The company moves from district to district. Each district has
its own buildings, people and kind of trouble. While the company is in town, incidents can break out: a fire, a riot, a
murder, a festival, a plague, a raid, a public execution. Some of them have nothing to do with the main quest; others
move it forward (the adversary's agents start the fire, the murdered man knew the way into the lair). The adversary's
lair can itself be in a town, in a district the company must reach.

**Why this priority**: this is what makes towns hubs, the frame for the side quests and town-bound main quests below.

**Independent Test**: enter a capital; several districts are listed with their own buildings; moving between them takes
time; an incident can occur and, in some arcs, gives a clue or leads to the confrontation.

**Acceptance Scenarios**:

1. **Given** a capital, **When** the company enters, **Then** it chooses a district to go to; each district lists its
   own buildings and can have its own scenes and incidents.
2. **Given** a hamlet, **When** the company enters, **Then** there are no districts, only the few places a hamlet has.
3. **Given** an incident breaks out, **When** the company chooses to act or to stay out of it, **Then** each choice has
   consequences (standing, wounds, clues, side quests) told in the tale.
4. **Given** an arc whose adversary hides in a town, **When** the company has learned enough, **Then** the confrontation
   takes place in that town's district, and the town reacts to its outcome.

---

### User Story 9 - Side quests found in town (Priority: P2)

Towns are where side quests begin: a notice on a board, a request from a townsperson, a faction's errand, a contract from
the adventurers' guild (found in the capital and in some cities). A side quest has someone who gives it, a goal (find,
deliver, escort, hunt, clear, investigate, protect) and its own scenes woven among the main quest's scenes, wherever the
company goes. It ends when its goal is reached or lost, not after a set number of scenes. It pays in gold, items,
standing, favours, sometimes a clue or an ally; failing it or leaving it costs standing with whoever gave it. Side
quests take time, and the main adversary's scheme does not wait.

**Why this priority**: side quests are what most players expect from towns, and they give towns a reason to be visited.

**Independent Test**: take a contract at the adventurers' guild; its scenes appear among the arc's scenes; finishing it
pays and is remembered; leaving it unfinished at the arc's end has a consequence.

**Acceptance Scenarios**:

1. **Given** the company is in a town, **When** it reads the notice board or speaks with townsfolk, **Then** it may be
   offered side quests, and it can take or decline each.
2. **Given** a side quest is taken, **When** the company travels, **Then** the side quest's scenes can occur along the
   way, and the journal lists the quest, who gave it and what is known, in words.
3. **Given** a side quest is completed, **When** the company returns to the giver, **Then** it is rewarded and the giver's
   standing rises.
4. **Given** the company takes too many side quests, **When** days pass, **Then** the main adversary moves on regardless.
5. **Given** a side quest is still open when the arc ends, **When** the next arc begins, **Then** it can carry on, or end
   as failed if its goal could only be met in that arc.
6. **Given** a side quest with a deadline (a caravan leaves before the new moon, a prisoner hangs at the end of the
   week), **When** the deadline passes before the goal is met, **Then** the quest fails, the tale says what happened
   without the company, and the giver remembers it. The deadline is told in words, never as a count of days.

---

### User Story 10 - Main quests born from towns and from the company itself (Priority: P2)

The main quest is not always "stop this villain's plan". A new arc's quest can come from a town (bring down a
persecuting ruler, free a town from a guild that strangles it, defend a town under siege) or from one of the company's
members: a member turns out to be bound to an enemy (a sibling, a former master, a debt of blood), carries a curse that
must be lifted, is the heir to a lost house, or the reincarnation of a forgotten god. Such quests are revealed through
scenes, often in towns (a stranger recognises the member, an old book names them, a temple's oracle speaks). The quest
then has its own adversary or obstacle, clues and confrontation like any arc. None of this is guaranteed: some
campaigns get personal quests early, others never; a member's secret (spec 017) makes a fitting personal quest more
likely.

**Why this priority**: it ties the campaign to the company's own members and to the towns, as the maintainer asked.

**Independent Test**: simulate many campaigns; arcs of every quest kind occur; a personal quest names the right member
and draws on their secret when one fits; a quest to bring down a ruler ends in that town.

**Acceptance Scenarios**:

1. **Given** a member whose secret ties them to a dark past, **When** a personal quest is drawn for them, **Then** a
   revelation scene names the member, and the arc's adversary is tied to that past.
2. **Given** a town under a persecuting ruler, **When** a quest to bring the ruler down begins, **Then** the clues, the
   allies and the confrontation are in and around that town, and the ruler's fate changes the town.
3. **Given** a member who is revealed as the reincarnation of a god, **When** the arc ends, **Then** the member keeps a
   lasting mark of it (a title, a new affliction or gift, scenes in later arcs).
4. **Given** a personal quest's member leaves or falls, **When** the arc goes on, **Then** the quest changes (the company
   finishes it in the member's name, or it ends) and the tale says so.

---

### Edge Cases

- A campaign started before this spec: its arcs keep their drawn length, their confrontations and their failures exactly
  as they were; only arcs begun after the update use the new rules (as with spec 020's rules gate).
- An arc that would never end (the company keeps failing and never strikes): the adversary's scheme still advances with
  time, so every arc reaches an end; there is a firm ceiling far above normal play, never shown.
- A confrontation that would never end: each exchange wears both sides down, so it always ends; a ceiling exists, never
  shown.
- A company of one: the confrontation still works; the adversary's actions adapt (no "turns on its allies" against a
  lone hero if it makes no sense).
- Every member has an affliction that closes an option: at least one option of every decision stays open to someone, or
  the scene offers a way out.
- A relic that is needed for a clue or a weakness is lost: the clue or weakness can still be reached another way.
- The company's standing with a people is low and every town on the map is of that people: some service (supplies, a
  bed) stays available somewhere, at a higher price or a worse place.
- A member of the town's dominant people is also hated by that people for a past deed: the personal grudge wins, and the
  tale says so.
- A town where nothing happens: incidents and side quests are drawn, never guaranteed; a quiet visit is possible.
- A personal quest drawn for a member with no fitting secret: the quest gives them a new secret, revealed in the arc.
- A side quest whose giver dies or turns hostile: the quest ends or changes hands, and the journal says so.
- A company that never reads a notice or speaks to townsfolk: it gets no side quests, and nothing forces any on it.
- A ruler brought down in an earlier arc: the town has a new ruler (or none) in later arcs, and remembers the company.
- A non-binary or unknown-gender name in French texts: no agreement with names of unknown gender.

## Requirements _(mandatory)_

### Functional Requirements

**Rules gate and compatibility**

- **FR-001**: Arcs begun after this update MUST use the new rules; arcs begun before MUST replay exactly as they were
  told, including their length, confrontations and failures.
- **FR-002**: Campaigns MUST remain fully reconstructible from their stored inputs (seed and choices); no new state is
  stored beyond inputs.
- **FR-003**: Shared arc links MUST keep working for arcs of every rules version.

**Arc pace (US1)**

- **FR-010**: New arcs MUST NOT have a length decided in advance; the move to the confrontation MUST come from the story:
  the company chooses to strike once it knows enough, the adversary's scheme completes, or the trail goes cold.
- **FR-011**: Finding clues, gaining allies and succeeding MUST bring the confrontation sooner; failing and losing time
  MUST delay it and raise the danger of the scenes in between.
- **FR-012**: The adversary's scheme MUST advance with time and with the company's failures, so that every arc reaches an
  end; a hidden ceiling MUST prevent endless arcs.
- **FR-013**: The page MUST NOT show any count, gauge or number that lets the player predict how many scenes remain; the
  trail (spec 020) shows the hunt's progress only in words and drawn position.
- **FR-014**: When the trail goes cold, the arc MUST end with an ending that says so, and the adversary MUST be able to
  return in a later arc.

**Confrontations (US2)**

- **FR-020**: A new arc's confrontation MUST have no fixed number of exchanges; it MUST end when the adversary's resolve
  or the company's breaks.
- **FR-021**: Each exchange MUST wear down one side or both, depending on the outcome; criticals wear more.
- **FR-022**: Between exchanges, the adversary MUST be able to act: call reinforcements, try to flee, bargain, surrender,
  sacrifice or turn on its own people; the choice MUST depend on the fight so far (losing adversaries flee or bargain
  more, winning ones press).
- **FR-023**: The player MUST see the state of the fight in words (the adversary falters, the company holds), never as
  numbers.
- **FR-024**: Every confrontation ending MUST name the adversary's fate; a victory MUST NOT be told as the adversary
  fleeing; an escape during the fight MUST end the arc as an escape, with what the company gained.
- **FR-025**: A bargain accepted during a confrontation MUST change the ending and MAY leave a lasting mark (debt, vow,
  grudge).
- **FR-026**: Clues found during the arc MUST keep weighing on the confrontation (spec 020 stage 2): known weaknesses wear
  the adversary faster, a known way in avoids reinforcements, and so on.

**Failures (US3)**

- **FR-030**: Failures and critical failures in new arcs MUST leave a lasting consequence more often than today, measured
  by simulation (see SC-004).
- **FR-031**: A failure MUST be able to cost an item or a relic (stolen, broken, left behind, confiscated) when the scene
  makes it plausible; the tale MUST say how, and the item MUST leave the bag.
- **FR-032**: A failure MUST be able to cost an ally (attitude falls, the ally leaves), bring a debt, or worsen the
  company's standing with a people or faction.
- **FR-033**: Consecutive failures MUST make the next consequence heavier and the scenes more dangerous, until a success
  breaks the run.
- **FR-034**: Every consequence MUST be told in words after the roll; no digits appear in story lines (gold, rations and
  the day in the game bar stay as today).

**Afflictions (US4)**

- **FR-040**: A member MUST be able to carry lasting afflictions of these kinds: phobias (fire, deep water, the undead,
  heights, crowds, closed spaces), handicaps (lost hand, bad eye, muteness, and spec 020's limp, scar, blind eye and stiff
  hand), vows, blood curses and nightmares.
- **FR-041**: Each affliction MUST change play without numbers: it closes options to that member (the card says why in
  words), changes how an option is told, or brings scenes of its own; it MUST NOT be a plain skill malus only.
- **FR-042**: Afflictions MUST come mostly from critical failures, lost fights and bargains; each scene that can give one
  MUST say which.
- **FR-043**: Some afflictions MUST be overcome through scenes (facing a fear, lifting a curse, keeping a vow at a cost);
  an overcome affliction MUST be remembered (a title or an epilogue line).
- **FR-044**: A member MAY carry any number of afflictions (never the same one twice); a member is never made
  unplayable by them, because options stay available (FR-045) and a burdened member can still lead.
- **FR-045**: At least one option of every decision MUST stay available to someone in the company.
- **FR-046**: The member's sheet MUST list afflictions in words with an explanation, and the chronicle and epilogue MUST
  mention them.

**Towns (US5, US6, US7)**

- **FR-050**: Each town MUST have a dominant people (one of the playable races, or mixed), districts drawn from a fixed
  set, and factions; towns MUST keep their names and sizes from spec 018.
- **FR-050a**: A town MAY have a ruler, whose kind fits its size (village: elder, headman, mayor; town: reeve, mayor,
  council; city: lord or lady, prince, merchant council), with a name (for a person), a people, a temper toward
  strangers (welcoming, wary, hostile) and a way of ruling (loved, feared, persecuting). Whether there is a ruler, which
  kind, and its temper and way of ruling MUST be drawn per campaign from the seed, with no guarantee that any kind,
  temper or way of ruling appears in a given campaign. The ruler MUST shape the town's mood, prices, guards, refusals and
  scenes, and MUST be told in words in the town header and the journal; a town with no ruler MUST work without one.
- **FR-050b**: The company MUST be able to win or lose a ruler's favour; siding with persecuted townsfolk against a
  persecuting ruler, or serving such a ruler, MUST change standing with the ruler, the townsfolk and the factions
  involved, and can lead to the ruler's fall or a lasting enmity. A ruler MAY be tied to the adversary (an ally, a
  puppet, a victim).
- **FR-051**: The company MUST have a standing with each people and each faction it has dealt with, in words (from hated
  to honoured), built by its deeds; spec 020's per-town standing MUST keep working beside it.
- **FR-052**: In a town, the company's standing with the town's people and factions MUST change which buildings serve it,
  at what price, and which events occur (a guard following the company, a faction's envoy, a refusal).
- **FR-053**: Each member's people MUST matter in towns: a member of the dominant people may be welcomed or recognised,
  a member of a people the town distrusts may be refused or watched.
- **FR-054**: Town scenes MUST be able to advance the arc: give clues, bring the adversary's people into the town, help
  prepare the confrontation; days spent in town MUST count toward the adversary's scheme.
- **FR-055**: New town events MUST draw on standing, afflictions, members' race and class, debts and rivals, and MUST
  name the members concerned.
- **FR-056**: The town header MUST show the town's people, the current district and how the town sees the company, in
  words; the journal MUST list standing with peoples and factions met.

**Hubs, incidents, side quests, main quests (US8, US9, US10)**

- **FR-070**: Places MUST come in sizes hamlet, village, town, city and capital; larger places MUST have more
  districts; existing towns keep their size (new sizes go to new places, which only appear in new arcs).
- **FR-071**: In a place with districts, the company MUST be able to move between districts; each district MUST have
  its own buildings and scenes; moving MUST take time that counts toward the adversary's scheme.
- **FR-072**: Incidents MUST be able to break out in town, drawn by chance and shaped by the town (its ruler, people,
  factions, season); the company MUST be able to act or stay out; incidents MAY advance the main quest (a clue, the
  adversary's agents, the way to the lair).
- **FR-073**: The adversary's lair MAY be in a town district; the confrontation then takes place there and the town
  reacts to its outcome.
- **FR-074**: Side quests MUST be offered in towns (notice board, townsfolk, factions, the adventurers' guild in the
  capital and some cities); the company MUST be able to take or decline each, with no limit on how many are open.
- **FR-075**: A side quest MUST have a giver, a goal kind and its own scenes drawn among the arc's scenes; it MUST end
  when its goal is met or lost, never after a set count of scenes; it MUST be able to cross arcs.
- **FR-075a**: A side quest MAY have a deadline (by chance and by goal: an escort leaves on a set day, a prisoner is to
  hang); when it passes before the goal is met, the quest MUST fail and the tale MUST say what happened. Deadlines MUST
  be told in words tied to the calendar (before the new moon, by the end of the week, before the first snow), never as
  a count of days. Too many quests at once is its own punishment: deadlines are missed and the adversary moves on.
- **FR-076**: Side quests MUST pay (gold, items, standing, favours, sometimes a clue or an ally) and MUST cost standing
  with the giver when failed or abandoned; the time they take MUST count toward the adversary's scheme.
- **FR-077**: A new arc's main quest MUST be able to be of several kinds: an adversary's scheme (as today), a town's
  trouble (bring down a ruler, free a town, defend it) or a member's personal quest (bound to an enemy, cursed, lost heir,
  reincarnation of a god, and similar). The kind MUST be drawn by chance, weighted by the company and the places it has
  been, with no kind guaranteed in a campaign.
- **FR-078**: A personal quest MUST name its member, MUST be revealed through a scene, MUST draw on the member's secret
  (spec 017) when one fits, and MUST leave a lasting mark on the member at its end.
- **FR-079**: The adventurers' guild MUST offer contracts and MAY offer recruits; the company's name with the guild MUST
  be told in words.

**Cross-cutting**

- **FR-060**: Everything MUST work without AI, from shipped content in English and French with the same scenes in both.
- **FR-061**: French texts MUST follow the project's rules: narrow no-break space before `: ; ! ?` and inside « »,
  no name after an elidable word, and no participle or adjective agreeing with a name whose gender varies.
- **FR-062**: Nothing about the odds MUST be shown before a choice; cards keep the same shape whatever lies behind them
  (spec 020).
- **FR-063**: The new elements MUST work on phone and desktop, in light and dark mode, with the stage 6 page; animations
  MUST respect reduced motion.
- **FR-064**: Hidden values (resolve, scheme progress, ceilings, standing scores, discontent) MUST NOT be rendered; a test
  MUST compare renders to check it.
- **FR-065**: New names (peoples' towns, factions, districts) MUST NOT come from existing settings.
- **FR-066** (maintainer playtest, after stage 2): From stage 3 on, every new mechanism MUST offer choices that need no
  roll where the story allows it (what to give up after a failure, paying or refusing a debt, keeping a vow or breaking
  it, accepting a town's terms, who takes the blame): the choice itself has consequences, and the card looks like any
  other.
- **FR-067** (maintainer playtest, after stage 2): The vigil's watch MUST stop telling the same thing: a night on watch
  draws an event (a noise in the dark, a visitor, a thief, a beast, the weather, a member who cannot sleep, a sign of
  the adversary), told with variants, some asking a choice without a roll; failures may cost an item or rations
  (stage 3), nightmares and afflictions colour the night (stage 4).

### Key Entities

- **Arc pace**: how close the arc is to its end, driven by what the company has learned, the adversary's scheme and the
  run of failures; replayed, never shown as a number.
- **Confrontation**: the final fight of a new arc: both sides' resolve, the exchanges so far, the adversary's actions,
  and the fate it ends with.
- **Failure run**: how many rolls the company has failed in a row; it raises the cost of the next failure and the danger.
- **Lost item**: an item or relic that left the bag, with how (stolen, broken, left behind, confiscated) and by whom;
  some can be recovered.
- **Affliction**: a lasting condition on a member (kind, origin, scenes it brings, options it closes, whether it can be
  overcome, whether it was).
- **People standing / faction standing**: how a people or a faction sees the company, from hated to honoured, with the
  deeds that shaped it.
- **Town profile**: a town's dominant people, districts and factions, added to spec 018's town (name, size, buildings).
- **Ruler**: who rules a town, if anyone: kind (elder, mayor, reeve, council, lord, prince…), name for a person, people,
  temper toward strangers, way of ruling, standing with the company, and possibly a tie to the adversary; drawn per
  campaign; can change within a campaign (a ruler who falls is replaced, or leaves the town with no one in charge).
- **District**: a part of a town (market, harbour, temple quarter, noble hill, slums, guild row…) with its buildings,
  faction and events.
- **Faction**: a guild, temple, watch, criminal ring or noble house, present in some towns, with its own standing.
- **Place size**: hamlet, village, town, city or capital, which sets the districts, buildings and rulers a place can have.
- **Incident**: an event that breaks out in town (fire, riot, murder, festival, plague, raid…), possibly tied to the
  main quest.
- **Side quest**: a giver, a goal kind, its scenes, its state (open, done, failed, abandoned) and its reward.
- **Quest kind**: what an arc's main quest is about: an adversary's scheme, a town's trouble, or a member's personal
  quest (with the member and the revelation).
- **Adventurers' guild**: a building of the capital and some cities offering contracts and recruits.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over 1,000 simulated new arcs, arc lengths are spread widely and depend on play: arcs where the company
  found every clue are on average clearly shorter than arcs where it found none, and no single length holds more than a
  fifth of arcs.
- **SC-002**: Over 1,000 simulated confrontations, the number of exchanges ranges from two to at least seven, the
  adversary acts between exchanges in most of them, and every one ends with a named fate.
- **SC-003**: No confrontation victory in simulation is told with the adversary fleeing; every escape ends as an escape.
- **SC-004**: In simulation, at least half of the failures and nearly all critical failures in new arcs leave a lasting
  consequence (item, ally, debt, standing, affliction, injury), against today's figure measured before the change.
- **SC-005**: Over many simulated arcs, at least one clue in five is found in a town.
- **SC-005a**: Over many simulated campaigns, every kind of ruler, every temper and every way of ruling occurs, as does a
  town with no ruler, while a single campaign may have none of a given kind; a persecuting ruler's town shows at least
  one scene of its own on most visits.
- **SC-005b**: Over many simulated campaigns, every main-quest kind occurs, side quests are completed, failed and abandoned,
  and incidents occur on a share of town visits; in single campaigns, some kinds never appear.
- **SC-005c**: Every side quest and every personal quest in simulation ends (done, failed, abandoned or carried on) and
  is listed in the journal in words.
- **SC-006**: Every affliction kind can be given, shows its effect on at least one kind of scene, and every affliction
  that can be overcome has at least two scenes to do it, in both languages.
- **SC-007**: In every simulated decision, at least one option is available to someone, whatever the company's
  afflictions.
- **SC-008**: Campaigns recorded before this update replay to identical arcs (100%), and their shared links still open.
- **SC-009**: No rendered page, journal, chronicle or link of a new arc contains a hidden value (resolve, scheme progress,
  failure run, standing score) or a digit in story lines.
- **SC-010**: The maintainer, playing one arc, does not know in advance when the confrontation will come, and finds the
  confrontation and the failures more tense than before.

## Later _(not in this spec)_

- Painted town district illustrations.
- Afflictions shared across campaigns for a character saved in My collection.
- Trading relics between members, or a relic's own story across arcs.
- Painted icons for hamlets and the capital on the map (they use the village and city icons until painted).

## Assumptions

- Spec 020 stays: acts, vigils, clues, the point of no return, the adversary's schemes and lieutenants, marks (injuries,
  debts, favours, per-town standing, rivals, omens) and the stage 6 page. Acts remain as the arc's shape (lead, hunt,
  confrontation) but no longer have lengths drawn in advance.
- The point of no return (strike or prepare) stays the player's way to choose to strike; it is offered once the company
  knows enough, instead of after a set number of scenes.
- The adversary's scheme (three stages, spec 020 stage 4) becomes the clock that forces the confrontation.
- Spec 020's injuries (limp, scar, blind eye, stiff hand) become handicaps of the affliction system, keeping their
  effects for older arcs.
- The twelve towns of spec 018 keep their names and sizes; their people, districts and factions are new data.
  Rulers are not fixed per town: they are drawn per campaign (weights by town size in the data), and may change through
  the campaign's events.
- Nothing in this spec is forced to appear in a campaign for variety's sake: draws are weighted, and luck decides.
- Content (scenes, afflictions, districts, factions) is generated by the Python builder kept outside the repo, as before.
- Delivered in stages, each its own PR, as with spec 020; the plan decides the cut.
