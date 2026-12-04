# Feature Specification: Campaign Mode

**Feature Branch**: `018-campaign-mode`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Campaign mode: a simulated adventure, told as a story, that the user steers. The user starts a campaign from a party (a saved party from My collection, the current party, or a new one). The app generates a campaign without AI, in English and French: a main arc with a villain and a goal (using the party's adventure hook: place, patron, threat), and a sequence of chapters (journeys, encounters, investigations, social scenes, fights, discoveries, rests). At each chapter the user chooses between 2 or 3 options, and the app resolves the choice with seeded dice and the characters' skills (reusing the arena's skills, wounds, items, ailments and d100 roll-under resolution), with consequences that carry over: wounds, items, gold, reputation, bonds and grudges, ties changing, a member captured, dying or leaving. Trait, weakness and secret (spec 017) matter: weaknesses can make characters falter, secrets can be revealed as plot twists. Side characters appear as recurring allies, merchants, informants, rivals or traitors: the cast mixes saved side characters AND newly generated ones on purpose every time (not 'a saved one, otherwise a random one'); generated ones can be saved. The campaign ends with the arc's climax (victory, defeat or bittersweet), can be replayed or shared, is saved in the browser (several campaigns, resumable), can be exported as a chronicle, and survivors keep a record (titles, scars) on their character pages. Everything is seeded and deterministic given the choices."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start a campaign and play its first chapters (Priority: P1)

The user opens the Campaign page and starts a campaign for a party: one saved in My collection, the party currently on
the party generator, or one they compose on the spot (see User Story 1b). The app presents the campaign: a title, the villain, what is at
stake and where it begins (built from the party's adventure hook). The first chapter is told in a few sentences
(where the company is, what happens), then 2 or 3 options are offered ("Bargain with the smugglers", "Board the barge
by night", "Turn back and warn the guard"). The user picks one; the app rolls the dice, shows who acted, the roll and
the result, tells what happened, and moves on to the next chapter. The story never shows chapter numbers or how
long an arc lasts: it reads like a tale, not a progress bar.

**Why this priority**: it is the feature's core loop; everything else builds on it.

**Independent Test**: start a campaign from each kind of party, play three chapters in both languages, and read each
scene, option and outcome.

**Acceptance Scenarios**:

1. **Given** a saved party, **When** the user starts a campaign with it, **Then** the campaign shows a title, a
   villain, a goal and a starting place that reuse the party's adventure hook, and the first chapter with 2 or 3
   options.
2. **Given** a chapter with options, **When** the user picks one, **Then** the app shows which member acted, the
   skill tested, the roll against the target and the outcome (critical success, success, failure or critical
   failure), each told with its own text and its own consequences, then what comes next.
3. **Given** a party event (the whole company faces it), **When** an option is chosen, **Then** the free member with
   the best value in the tested skill acts; **given** a personal event (it names one member), **Then** that member acts.
4. **Given** the options of a chapter, **When** they are shown, **Then** each shows its tested skill, its chance of
   success and the bonuses and penalties behind it (wound, weakness, item, trait).
5. **Given** the same campaign and the same choices, **When** it is played again from the start, **Then** every
   scene, roll and outcome is the same.
6. **Given** the interface in French, **When** a chapter is shown, **Then** every text follows the project's French
   rules and agrees with the characters' genders.

---

### User Story 1c - Four outcomes, each its own story (Priority: P1)

Every test ends in one of four outcomes, and each one is a different turn in the story, not the same text with a
bonus or a malus. A bull charges a member who tries to dodge:

- **Critical success**: something close to a miracle. The member leaps over the bull, which runs into a tree; the
  danger is over and the company gains something it would not have had otherwise (meat, a horn, renown).
- **Success**: the member jumps aside; the bull turns round and the encounter goes on for one to three more
  decisions.
- **Failure**: the member is hurt (a wound), and the encounter goes on.
- **Critical failure**: the member is gored and now lies under the bull, at death's door; a new decision comes at
  once (free yourself, kill the bull, a friend draws it away).

A critical failure is a severe turn that follows logically from the situation. It does not always hit the one who
rolled, and it does not disable them: it can hit the whole company or its standing in the world. A negotiation was
going well? Now the company is an enemy of the kingdom. A cup of tea? The member falls ill. A fight? Death's door.
Critical failures leave the company in a dire state tied to the situation (death's door, outlawed, cursed, gravely
ill, a powerful enemy made...). Two in a row usually lead to the worst (a member dies, the company is hunted down),
but only the death of the last free member ends the campaign: a hunted or outlawed company faces a very hard
situation it can still escape (flee the kingdom, clear its name, change course). The company can recover from a dire state: care, rest and healers for the body, amends, bribes or a deed for
standing, a remedy for a curse.

**Why this priority**: the maintainer wants outcomes that tell different stories; it shapes how every situation is
written.

**Independent Test**: play every situation of the data to each of its four outcomes and read the texts; push a member
to death's door twice in a row.

**Acceptance Scenarios**:

1. **Given** a test, **When** it is resolved, **Then** its outcome is one of four, each with its own text and effects.
2. **Given** a critical success, **When** it is told, **Then** the danger is overcome in an unexpected way and the
   company gains a reward that a plain success would not give.
3. **Given** a success or a failure in a situation that goes on, **When** it is told, **Then** the next decision of
   the same situation follows (one to three more), before the story moves on.
4. **Given** a critical failure, **When** it is told, **Then** its consequence follows logically from the situation
   (a hostile ally, an outlawed company, an illness, death's door in a fight), may hit someone other than the actor or
   the whole company, and where the situation allows a new decision about the immediate danger follows at once.
5. **Given** a member at death's door who keeps acting, **When** they suffer another critical failure in a dangerous
   situation, **Then** they usually die (unless an item, a passive or a companion's help saves them, as the text says).
6. **Given** a dire state (death's door, outlawed, cursed, gravely ill), **When** the company finds the matching remedy
   (care, rest, a healer, amends, a bribe, a deed), **Then** the state is lifted.
7. **Given** a member at death's door, **When** they act, **Then** they still can (a critical failure never disables
   by itself), with the penalties their state gives.

---

### User Story 1d - Days, seasons, supplies and fatigue (Priority: P2)

Time passes in the campaign. Journeys take days, and seasons turn: winter makes the mountain passes deadly, summer
dries up the wells. The company carries supplies that run down as days go by. They are bought in towns, hunted or
found, and running out brings hunger. Members grow tired from long marches, fights and sleepless nights; fatigue makes
their tests harder until they rest. Meanwhile the villain does not wait: the longer the company takes, the further
the threat advances, and the story says so.

**Why this priority**: the maintainer wants a world that moves: managing supplies, rest and time gives weight to the
choices between scenes.

**Independent Test**: play long journeys with and without supplies; rest and not rest; let days pass and check the
season and the villain's advance in the texts.

**Acceptance Scenarios**:

1. **Given** a journey of several days, **When** it is told, **Then** days pass, supplies drop accordingly and the
   date (day and season, never a chapter number) is shown.
2. **Given** the company has no supplies, **When** days pass, **Then** members suffer hunger (harder tests, then
   ailments) until they eat.
3. **Given** a tired member, **When** they take a test, **Then** fatigue lowers the chance, as shown in the breakdown,
   until the company rests.
4. **Given** a season, **When** situations are drawn, **Then** some only happen in that season and some are harder or
   easier in it.
5. **Given** the company dawdles, **When** enough days pass, **Then** the villain's plan advances (a told event, a
   harder climax), and acting fast is rewarded.

---

### User Story 1e - Towns (Priority: P2)

On the road the company reaches towns and villages. A town offers its buildings: a merchant (buy and sell items,
supplies), a blacksmith (repair, improve or forge weapons and armour), a healer or temple (cure wounds, ailments and
death's door for gold or a service), a tavern (rumours that open situations, recruits, rest), and notable buildings
that differ from town to town (a library, a mage's tower, a guild hall, stables, an arena...). Each visit can bring
a situation of its own (a brawl at the tavern, a thief in the market).

**Why this priority**: towns give gold its use, make rest and healing a choice, and anchor the story in places.

**Independent Test**: visit towns of different sizes; buy, sell, forge, heal, listen to rumours; check that each
building does what it says and costs what it shows.

**Acceptance Scenarios**:

1. **Given** the company enters a town, **When** the visit opens, **Then** the town's buildings are listed and the
   user picks where to go, or leaves.
2. **Given** the merchant, **When** the user buys an item, **Then** its price is paid in gold and the item joins a
   member's belongings; selling gives gold back.
3. **Given** the blacksmith, **When** the user improves a weapon, **Then** it gives a better bonus from then on.
4. **Given** the temple, **When** a member at death's door is healed there, **Then** they recover, for the price shown.
5. **Given** the tavern, **When** the user listens to rumours, **Then** a rumour may open a situation later in the arc.

---

### User Story 1f - Alignment tensions (Priority: P2)

Some options clash with some members' alignments: torturing a prisoner, stealing from the poor, abandoning a wounded
stranger, breaking an oath. When the company takes such an option, the members it offends protest: bonds drop, and
if it happens again, a member may leave or turn against the company. A member may refuse to act in a way their
alignment forbids (a lawful good paladin will not lie under oath).

**Why this priority**: it makes the characters' alignments matter and gives weight to dark choices.

**Independent Test**: take clashing options with a mixed company; check protests, refusals, departures.

**Acceptance Scenarios**:

1. **Given** an option that clashes with a member's alignment, **When** it is shown, **Then** nothing tells it
   apart from other options: the clash is a surprise (maintainer feedback).
2. **Given** the company takes it, **When** the outcome is told, **Then** offended members protest and their bonds
   drop.
3. **Given** a member offended repeatedly, **When** their hidden patience runs out, **Then** they leave, or betray
   the company later, as the story tells; nothing shows how close they are.
4. **Given** an option a member's alignment forbids, **When** that member would be the one to act, **Then** another
   member acts or the option is unavailable for them, with the reason shown.

---

### User Story 1g - Choosing the road, reading the tale (Priority: P2)

Between situations the company often chooses where to go: two or three destinations or paths (the snowy pass, the
forest road, the next town), each with its travel time and its dangers. There is no map on screen, but places have
names and come back. The tale is read like the arena's matches: each line types itself (at a chosen speed, at once
with reduced motion), the narrator speaks in a voice (classic, epic, sarcastic, or random), the portraits of the
member acting and of the side characters present stand beside the text, and a journal keeps everything told since
the start of the arc, to read again at any time.

**Why this priority**: choosing the road is a decision of its own (time, supplies, danger); the reading comfort makes
long campaigns pleasant.

**Independent Test**: choose different roads and check their time and dangers; read a situation with each voice and
speed; open the journal.

**Acceptance Scenarios**:

1. **Given** a crossroads, **When** it is shown, **Then** 2 or 3 destinations are offered with their travel time and a
   hint of their dangers, and named places come back later.
2. **Given** a situation, **When** it is told, **Then** the text types itself at the chosen speed (at once with
   reduced motion) in the chosen narrator voice, with the portraits of who is involved.
3. **Given** an arc in progress, **When** the journal is opened, **Then** it shows everything told since the arc began.

---

### User Story 1b - Compose the party (Priority: P1)

Before starting, the user composes the company on a dedicated screen: they pick members among their saved characters
(one to six), can draw new random characters to fill the empty places or replace one, and see the party's balance
(fighting, magic, healing, stealth, talking) as they build it. A saved party can be loaded into this screen and
changed. The composed party can be saved to My collection.

**Why this priority**: today parties can only be drawn by the party generator; a campaign is played with the
characters one cares about, so choosing them is part of starting.

**Independent Test**: compose a party from saved characters, fill one place at random, start a campaign with it;
load a saved party, swap a member, save it.

**Acceptance Scenarios**:

1. **Given** saved characters, **When** the user picks three of them and draws a fourth, **Then** the party has four
   members, the drawn one fits the party's alignment rule, and the balance updates.
2. **Given** a saved party loaded into the screen, **When** the user replaces a member and saves, **Then** My
   collection holds the changed party.
3. **Given** no saved character, **When** the user opens the screen, **Then** they can still fill every place with
   drawn characters.

---

### User Story 2 - Consequences carry over and the party changes (Priority: P1)

What happens in a chapter matters later. A failed climb leaves a member with a wounded leg that makes later
athletic tests harder until they rest or are healed. A chest gives an item the party can use later. Gold and the
party's reputation rise and fall, and some options cost gold or need a reputation. Members grow closer or fall out
after what they live through together; a member can be captured (and rescued in a later chapter), leave the party
after a betrayal or a quarrel, or die. A member's weakness can make them falter in a test it concerns, and a secret
can come out as a twist in the middle of the campaign, changing how the others see them.

**Why this priority**: without lasting consequences, choices would not matter and the campaign would be a list of
unrelated scenes.

**Independent Test**: play campaigns with scripted choices and check that wounds, items, gold, reputation, bonds,
captures, departures and deaths persist and change later chapters.

**Acceptance Scenarios**:

1. **Given** a member wounded in a chapter, **When** a later test uses a skill that wound affects, **Then** the
   target is lower, until the wound is cured by rest, care or a remedy.
2. **Given** the party found an item, **When** a later option can use it, **Then** the option says so and the item
   improves the chance or skips the roll, as items do in the arena.
3. **Given** a member whose weakness concerns a test (for example fear of heights on a cliff), **When** that member
   takes the test, **Then** the roll is harder and the text says why.
4. **Given** a member's secret, **When** a twist chapter reveals it, **Then** the secret is told in the story, the
   other members' bonds with that member change, and the secret is shown as revealed on the campaign sheet.
5. **Given** a member who dies, **When** later chapters are told, **Then** that member never acts again and the
   party mentions their loss; the campaign goes on while at least one member remains free.
6. **Given** every member is dead or captured, **When** the next chapter would start, **Then** the campaign ends in
   defeat.

---

### User Story 2b - Few fights, but memorable ones (Priority: P2)

Most chapters are not fights: they are journeys, investigations, social scenes, discoveries and dilemmas. When a
fight happens, it is a special one (a boss, a monster, an ambush by the villain's lieutenant) told in several steps:
at each step the enemy does something ("the troll throws you into the air") and the user picks how to answer ("cast
a spell to slow the fall", "grab a branch", "shield a friend"), each with its own skill, chance and consequences. The
fight ends when the enemy is beaten, flees, or the party flees or falls.

**Why this priority**: the maintainer wants fights rare and distinctive; a fight that is a single roll would feel
like any other test.

**Independent Test**: play every boss fight in the data with scripted choices; check the steps, the outcomes and
that fights stay rare.

**Acceptance Scenarios**:

1. **Given** a boss fight, **When** it starts, **Then** it is told over several steps, each with the enemy's move and
   2 or 3 answers.
2. **Given** a step's answer fails, **When** the outcome is told, **Then** its consequence (wound, item lost, member
   thrown out of the fight) applies to later steps and chapters.
3. **Given** an arc, **When** its chapters are drawn, **Then** fights are at most one chapter in four, and the arc's
   climax is a boss fight or a decisive scene.

---

### User Story 2c - The company grows: recruits, progress and gear (Priority: P2)

The company changes over a long campaign. New members join only when the story brings them: a prisoner the party
frees, an ally from the cast who decides to follow them, a stranger met while visiting a town, a saved character from
My collection crossed on the road, or a stroke of fate (deus ex machina) when all seems lost. Recruits are not an
automatic replacement for the dead: a recruit scene can happen at any time, more often when the company is small, and
the user may accept or decline. Members get better with what they live through: a notable success or an arc won
raises the skill involved a little, up to a ceiling. Items matter beyond single tests: some give lasting bonuses
while carried (a lucky charm, a sturdy cloak), others unlock passives (sees in the dark, never gets lost, resists
poison) or new options in some scenes.

**Why this priority**: an endless campaign needs a company that can grow and renew itself, and progress makes long
campaigns rewarding.

**Independent Test**: play long scripted campaigns; check recruit scenes appear with a narrative reason, skills rise
within the ceiling, and item passives change chances and options.

**Acceptance Scenarios**:

1. **Given** a recruit scene, **When** it is told, **Then** the newcomer arrives for a reason the story gives (freed,
   met in town, an ally joining, fate), and the user can accept or decline them; the company never exceeds six.
2. **Given** a member dies, **When** the next chapter starts, **Then** no newcomer appears just because of it; a recruit
   needs a recruit scene.
3. **Given** a member succeeds at a notable test, **When** the outcome is told, **Then** the skill may rise by 2 to 5,
   shown in the outcome, never above the ceiling.
4. **Given** a member carries an item with a passive, **When** a scene the passive concerns comes, **Then** the
   chance shown includes the bonus, or a special option is offered, and the text says why.

---

### User Story 3 - Side characters come back (Priority: P2)

The campaign has a cast of side characters: allies, merchants, informants, rivals and a possible traitor. They come
back from chapter to chapter, remember what the party did (helped, cheated, saved) and react to it. Every campaign
deliberately mixes side characters saved in My collection with newly generated ones, so that two campaigns never
show the same faces, even for a user with many saved side characters. A newly generated side character can be saved
to My collection from the campaign.

**Why this priority**: recurring faces make the story feel alive and connect the campaign to the rest of the app,
but the core loop works without them.

**Independent Test**: start several campaigns with and without saved side characters and check the cast mix,
their returns and their reactions.

**Acceptance Scenarios**:

1. **Given** a user with saved side characters, **When** a campaign is created, **Then** its cast contains both saved
   side characters and newly generated ones, in the proportions set by FR-012.
2. **Given** a user with no saved side character, **When** a campaign is created, **Then** its cast is fully
   generated and the campaign is complete.
3. **Given** a side character the party cheated in an early chapter, **When** they return, **Then** their attitude
   is hostile and the options and outcomes reflect it.
4. **Given** a newly generated side character in the cast, **When** the user saves them, **Then** they appear in My
   collection's side characters tab with their occupation and description.

---

### User Story 4 - Resume, replay, share and keep a chronicle (Priority: P2)

A campaign has no fixed end: chapters follow one another, and when an arc ends in victory a new arc begins (a new
villain and goal, linked to what came before), until the company falls (game over) or the user retires it. The user
stops in the middle of a campaign and comes back later: the campaign is where they left it. They can keep
several campaigns at once and see their progress in a list. A finished campaign can be replayed from the start
(same scenes, other choices possible), shared by link (the receiver sees the same campaign and the same choices), and
exported as a chronicle in the two formats the arena offers.

**Why this priority**: campaigns last longer than an arena match; losing progress would make them unusable.

**Independent Test**: play part of a campaign, reload the page, resume; finish it, share it, open the link elsewhere,
export the chronicle.

**Acceptance Scenarios**:

1. **Given** a campaign in progress, **When** the page is reloaded, **Then** the campaign resumes at the same chapter
   with the same state.
2. **Given** several campaigns, **When** the user opens the campaign list, **Then** each shows its title, party,
   chapter reached and status (in progress, victory, defeat, bittersweet).
3. **Given** a campaign, **When** the user shares it and someone opens the link, **Then** they see the same
   campaign and the same choices, in their own language.
4. **Given** a campaign, **When** the user exports it, **Then** the chronicle tells every chapter, choice,
   roll and outcome, and ends with the fate of each member.

---

### User Story 5 - Characters remember their campaigns (Priority: P3)

When a campaign ends, each member who is a saved character keeps a record of it on their character page, like their
arena record: campaigns played and won, titles earned (for example "Slayer of the Ash King"), and lasting scars. A
member who died in a campaign keeps that too ("Fell at the Drowned Gate"), without the saved character being changed
or deleted.

**Why this priority**: it rewards playing with saved characters and ties the modes together, but is not needed to
play.

**Independent Test**: finish a campaign with saved members (one dying), then open each member's page.

**Acceptance Scenarios**:

1. **Given** a finished campaign with saved members, **When** a member's page is opened, **Then** it shows the
   campaign's outcome for them, any title earned and any lasting scar.
2. **Given** the same finished campaign, **When** it is replayed, **Then** the record is not counted twice.

---

### Edge Cases

- A party of one: the campaign works, with options a single character can take; the defeat rule applies when that
  character is dead or captured.
- A party of six: every member can act; tests pick among free members.
- A saved party deleted while a campaign uses it: the campaign keeps its own copy of the members and still plays.
- A saved side character deleted from My collection while in a campaign's cast: the campaign keeps its copy.
- The language is switched mid-campaign: the whole campaign is shown in the new language, with the same events.
- An option that needs gold or reputation the party does not have: it is shown as unavailable with the reason, and
  at least one option is always available.
- A captured member never rescued: they are counted as lost at the end, with their own fate in the chronicle.
- A link to a campaign made with content that no longer exists (an event or text removed later): the link still
  opens, replacing missing parts like character links do.
- Non-binary characters and side characters: neutral phrasing in French, as everywhere else.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The user MUST be able to start a campaign from a saved party, from the party currently on the party
  generator, or from a party composed on a dedicated screen.
- **FR-001b**: The composition screen MUST let the user pick 1 to 6 members among saved characters, draw random
  characters for empty places or to replace a member, show the party's balance, load a saved party, and save the
  composed party to My collection.
- **FR-002**: A campaign MUST be generated without AI, in English and French, as a sequence of arcs: the first arc
  reuses the party's adventure hook (place, patron, threat); each arc has a title, a villain and a goal, and 6 to 12
  chapters ending with a climax.
- **FR-003**: A campaign MUST have no fixed length: after an arc won (or survived), a new arc begins, linked to what
  came before, until game over (no member free to act) or the user retires the company.
- **FR-004**: Chapters MUST come in varied kinds (journey, encounter, investigation, social scene, fight, discovery,
  rest, twist, climax), and a campaign MUST NOT repeat the same scene within one campaign.
- **FR-005**: Each chapter MUST offer 2 or 3 options, at least one always available; each option names the approach
  (for example talk, fight, sneak, flee, investigate) and, when it applies, what it needs or costs.
- **FR-005b**: An event is either a party event, where the free member with the best value in the tested skill acts,
  or a personal event naming one member, who acts.
- **FR-005c**: Before choosing, each option MUST show its tested skill, its chance of success and the bonuses and
  penalties that make it up (wound, ailment, weakness, trait, item, event difficulty).
- **FR-005d**: Fights MUST be rare (at most one chapter in four) and special: told over several steps, each with the
  enemy's move and 2 or 3 answers, with consequences carried to later steps and chapters.
- **FR-006**: The app MUST resolve an option with dice and the members' skills, using the same skills, d100
  roll-under resolution, wounds, items and ailments as the arena; the acting member, skill, target, roll and outcome
  MUST be shown.
- **FR-006b**: A test MUST end in one of four outcomes (critical success, success, failure, critical failure), each
  with its own text and effects; a critical success MUST overcome the danger in an unexpected way and give a reward a
  success would not; a critical failure MUST bring a severe consequence logical to the situation (possibly for another member, the whole
  company or its standing) and MAY open an immediate decision.
- **FR-006c**: Situations MUST be able to span several decisions (an encounter that goes on after a success or a
  failure, a new decision after a critical failure) before the story moves on.
- **FR-006d**: Critical failures MUST leave dire states (death's door, outlawed, cursed, gravely ill, sworn enemy...);
  a second critical failure while a matching dire state holds MUST usually lead to the worst (a member dies, the
  company is hunted down), unless an item, passive or rescue option saves them; every dire state MUST have remedies
  (care, rest, healer, amends, bribe, deed). Dire states never disable a member by themselves.
- **FR-006e**: The story MUST NOT show chapter numbers, arc lengths or a count of remaining steps.
- **FR-006f**: Outcome thresholds on the d100: 1–10 is always a critical success, 91–100 always a critical failure;
  between them, a roll at or under the chance is a success, above it a failure. The chance shown is the chance of
  success or better.
- **FR-006g**: Time MUST pass in days, with seasons; supplies MUST run down with days and be replenished by buying,
  hunting or finding; hunger and fatigue MUST lower chances (shown in the breakdown) until the company eats or rests;
  some situations MUST depend on the season; the villain's plan MUST advance with time.
- **FR-006h**: Towns MUST offer buildings: merchant, blacksmith, healer or temple, tavern, and notable buildings that
  vary by town; each with its prices and services, and its own situations.
- **FR-006j**: Between situations the company MUST often choose among 2–3 destinations or paths, each with travel
  time and a hint of danger; places are named and recur; there is no map.
- **FR-006k**: The tale MUST type itself line by line at a chosen speed (at once with reduced motion), with the
  arena's narrator voices (classic, epic, sarcastic, random), the portraits of the people involved, and a journal of
  the arc.
- **FR-006l**: There is one difficulty; death is final within the campaign. Only the loss of every member (dead,
  captured, gone) ends it: an outlawed or hunted company faces very hard situations it can still escape.
- **FR-006m**: The company MUST start with each member's class equipment (the arena's starting loadouts), some gold and
  a few days of supplies.
- **FR-006n**: The company MAY split: some situations send one member off alone (scouting, a personal errand, a
  secret meeting), and in towns the user MAY send a member on a personal errand while the others visit; the member
  rejoins after their situation, which is told in the same tale.
- **FR-006o**: Retiring the company MUST end the campaign with a short generated epilogue telling what becomes of each
  member, also used for game over (the fate of the fallen and of the survivors).
- **FR-006i**: Options MAY clash with alignments; a clash MUST NOT be shown before choosing (it is told in the
  outcome), offended members' bonds MUST drop, their discontent is a hidden gauge never shown nor guessable, repeated clashes MAY make a member leave or betray, and a member MUST NOT act in a way their alignment
  forbids.
- **FR-007**: Outcomes MUST have lasting consequences: wounds, ailments, items gained or lost, gold, reputation,
  bonds and grudges between members, captures, rescues, departures and deaths, all affecting later chapters.
- **FR-008**: A member's weakness MUST make tests it concerns harder, and a member's trait MAY make some tests easier;
  the text MUST say when it happens.
- **FR-009**: A campaign MUST include at least one twist chapter that reveals a member's secret (when a member has
  one), changing bonds within the party; a revealed secret MUST be shown as revealed afterwards.
- **FR-010**: Each arc MUST end in victory, defeat or a bittersweet ending, depending on the climax and the party's
  state; the campaign MUST end (game over) when no member is free to act, and the user MAY retire the company at any
  time, which ends the campaign.
- **FR-010b**: New members MUST join only through recruit scenes with a narrative reason (freed prisoner, town visit,
  an ally from the cast, a saved character met on the road, fate); recruit scenes MAY come at any time, more often when
  the company is small, never as an automatic replacement; the user MAY decline; the company never exceeds six.
- **FR-010c**: Members MUST progress: a notable success or a won arc raises the skill involved by 2 to 5, up to a
  ceiling; progress is shown in the outcome and on the campaign sheet.
- **FR-010d**: Items MUST be able to give lasting bonuses while carried, unlock passives, and unlock options in some
  scenes; the chance breakdown and the text MUST say when an item counts.
- **FR-011**: Side characters MUST form a recurring cast (allies, merchants, informants, rivals, a possible traitor)
  who come back and react to what the party did to them.
- **FR-012**: Every campaign's cast MUST mix saved side characters and newly generated ones on purpose: when the user
  has saved side characters, at most half of the cast comes from them and at least half is newly generated; the
  saved ones are drawn so that the same ones do not always come back.
- **FR-013**: A newly generated side character from a campaign MUST be savable to My collection.
- **FR-014**: Given the same campaign and the same choices, the campaign MUST always produce the same scenes, rolls
  and outcomes, on every device and in both languages.
- **FR-015**: Campaigns MUST be kept in the browser: several at once, each resumable at the chapter reached, with a
  list showing title, party, progress and status; a campaign MUST be deletable.
- **FR-016**: A campaign MUST be replayable from the start; an arc (the current one or a chosen one) MUST be shareable
  by link, carrying what is needed to show it (the company at the start of the arc, the campaign seed and the arc's
  choices), opening read-only for the receiver; the whole campaign is shared through the chronicle export (FR-017).
- **FR-017**: A campaign MUST be exportable at any time as a chronicle in the arena's two formats (text and printable
  page), telling every chapter, choice, roll and outcome and the fate of each member.
- **FR-018**: Saved characters who took part in a campaign MUST keep, at the end of each arc and of the campaign, a record (outcome, titles, lasting
  scars, fall) shown on their character page; replaying the same campaign MUST NOT count it twice; the saved
  character itself MUST NOT be changed.
- **FR-019**: The campaign MUST be a page of its own in the navigation, with interface texts in both languages.
- **FR-020**: Content MUST grow without AI, with texts of medium length (a scene in 4–6 sentences, an outcome in 2–3);
  by the last stage, at least 80 scenes spread over the chapter kinds (party and
  personal), 8 boss fights of 3 or more steps, 12 villains, 12 goals, and outcome texts for every option, in both
  languages, following the project's French rules.

### Key Entities

- **Campaign**: a party (its own copy of the members), a seed, a length, an arc (title, villain, goal, starting
  place), a cast, the choices made so far and a status; the chapters and the party's state are recomputed from the
  seed and the choices.
- **Situation**: a scene of a given kind, possibly spanning several decisions; each decision has its text and
  options and, once played, the chosen option, the acting member, the roll and one of four outcomes.
- **Option**: an approach, the skill it tests, what it needs or costs, and its four outcomes (critical success,
  success, failure, critical failure), each with a text, effects and possibly a next decision.
- **Party state**: each member's condition (free, wounded, ailing, captured, gone, dead), items, gold, reputation,
  bonds and grudges, revealed secrets.
- **Cast member**: a side character (saved or generated), a role in the campaign and an attitude toward the party
  that changes with what happens.
- **Campaign record**: per saved character, the campaigns played and their outcomes, titles and scars.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can start a campaign and play its first chapter in under one minute.
- **SC-002**: Over 1,000 simulated arcs with random choices, every arc reaches its climax within 12 chapters, and no
  text keeps a placeholder in either language.
- **SC-003**: Over 1,000 simulated arcs, all three endings occur, and no ending happens in more than 60% of arcs.
- **SC-004**: Over 1,000 simulated arcs, no scene appears in more than 25% of them, and fights are at most a quarter of
  chapters.
- **SC-005**: Replaying a campaign with the same choices gives the same result in 100% of cases.
- **SC-006**: For a user with saved side characters, 100% of campaigns include at least one newly generated side
  character.
- **SC-007**: A campaign in progress survives a page reload with no loss in 100% of cases.

## Clarifications

### Session 2026-12-03

- Q: Who acts on an option? → A: Party events use the free member with the best value in the tested skill; personal
  events name the member who acts.
- Q: Are chances shown before choosing? → A: Yes, with the bonuses and penalties that make them up.
- Q: How long is a campaign? → A: Endless: arcs follow one another until game over or retirement; always saved.
- Q: Fights? → A: Few, and special (bosses) over several steps with answers to the enemy's moves.
- Q: Party composition? → A: A dedicated screen to compose a party from saved characters and drawn ones.
- Q: Recruits? → A: Yes, but only through a narrative reason (deus ex machina, town visit, freed prisoner…), not as a
  direct consequence of a death.
- Q: Progression? → A: Yes, skills rise a little; items also give bonuses and unlock passives.
- Q: Sharing an endless campaign? → A: Links share one arc; the chronicle exports the whole campaign.
- Q: Outcome bands? → A: Four: critical success (miraculous, extra reward), success, failure, critical failure (death's
  door; two in a row usually kill; recoverable). Each outcome has its own text and can lead to a different next
  decision (the bull example).
- Q: Show progress? → A: Never show chapter numbers or arc lengths; the story stays immersive.
- Q: Critical thresholds? → A: 1–10 critical success, 91–100 critical failure, whatever the chance.
- Q: Time and resources? → A: Supplies, fatigue, days and seasons.
- Q: Towns? → A: Merchant, blacksmith, healer or temple, tavern and rumours, and other notable buildings.
- Q: Lethality of fixed criticals? → A: Kept as is: 10% critical failures on every test; the campaign is meant to be
  dangerous.
- Q: World and travel? → A: Choice of roads between situations, named recurring places, no map.
- Q: Reading? → A: Typewriter, narrator voices, portraits in the scene, a journal.
- Q: Difficulty? → A: One mode; death is final.
- Q: Can a member at death's door act? → A: Yes. A critical failure never disables by itself; it is a severe
  consequence logical to the situation, which can hit the company or its standing (a friendly NPC turns hostile, the
  kingdom becomes an enemy, tea makes someone ill).
- Q: Delivery? → A: In playable stages (see Delivery stages).
- Q: Text length? → A: Medium: a paragraph of 4–6 sentences per scene, 2–3 per outcome.
- Q: The worst for the company? → A: A very hard situation, not a game over; only losing every member ends it.
- Q: Starting kit? → A: Yes: class equipment, some gold, a few days of supplies.
- Q: Splitting the company? → A: Yes, as personal situations exist: a member can go off alone and rejoin.
- Q: Epilogue? → A: Yes, a short one for each member when the company retires (and at game over).
- Q: Alignment? → A: Yes: options can clash with members' alignments, with protests, departures, betrayals and
  refusals.
- Q: Show clashes and discontent? → A: No. Clashes are not announced before choosing (surprises), and discontent is a
  hidden gauge with a hidden, per-member threshold: nothing lets the player guess when someone will leave.

## Delivery stages

1. Party composition and the core loop: situations with four outcomes and follow-up decisions, dire states, the
   narrator and the journal, saving and resuming.
2. Time: days, seasons, supplies, fatigue, the villain's advance, roads and named places.
3. Towns and their buildings.
4. Boss fights, recruits, progression and item passives, alignment tensions, splitting the company.
5. Side characters cast, arc links, chronicle, records, epilogues.

Each stage is playable and grows the content; the 1,000-arc tests run from stage 1.

## Assumptions

- Skills are rolled for the campaign from its seed, like arena skills from a match seed; they are not stored on
  characters and are shown only inside the campaign.
- Deaths, wounds and departures only exist inside the campaign; saved characters are never altered (FR-018).
- One company per campaign; it changes through recruit scenes (FR-010b).
- AI writing for campaigns is out of scope for this feature; content comes from the generator's data.
- Gold and reputation are counters for the company; items are held by members; supplies are a count of days of food.
- Sharing opens the campaign read-only; the receiver can start their own campaign from the same party.
