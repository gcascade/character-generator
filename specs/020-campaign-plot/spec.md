# Feature Specification: Campaign plot

**Feature Branch**: `claude/cool-keller-vpldvo`

**Created**: 2026-12-08

**Status**: Draft (layout frozen)

**Input**: User description: "Campaign plot (spec 020): give each campaign arc a clear storyline the player can follow. Each arc runs in three acts: the lead (the company learns of the adversary's scheme and picks up a trail), the hunt (it gathers clues and closes in, the adversary strikes back), the confrontation (it faces the adversary). Clues are gathered through scenes and choices; they make the confrontation easier and unlock better endings; missing them makes it harder. An always-visible quest card shows, in words only (never numbers, chapter counts or arc lengths), the goal, the adversary, the current act, the clues found and what remains unknown. The narrator signposts every act change. Before the confrontation the company reaches a point of no return that the player chooses (go now, or prepare a little more at a cost of time while the adversary advances). The adversary is tied to the story: lieutenants, schemes, places and earlier scenes that refer back to them, and the adversary's own moves between acts. Consequences and transitions are told clearly: every scene ends with an exit line that tells what the outcome means (a failed roll at the miller says what was lost, and the company leaves the miller before a crossroads appears), and narration is richer (three to five lines per scene instead of two). Many new scenes and consequences never developed before (lasting injuries with stories, debts, favours owed, reputation in specific towns, lieutenants who return, rival companies, omens). Also propose page layout and UI mockups for the play page (quest card placement, tale, decisions, company sheet, on phone and desktop). Works without AI, in English and French, light and dark mode; older stored campaigns still open."

## Context

Maintainer feedback after playing the campaign (spec 018, stages 1–5, and the map of spec 019):

- "I struggle to keep the main quest in view, and at some point I am in the final confrontation without
  realising it."
- At a miller's, a failed roll ended with "Ella nods, but the details drift away with the steam of the soup. At
  least the straw is dry." The player could not tell what had been lost. Then a crossroads appeared with no line
  saying that the company left the miller.
- "Two lines of narration each time is too little."
- Add many new events and consequences that were never developed.
- Propose a page layout and mockups.

Today an arc is a run of situations drawn one after another, ending in a climax. The player is never shown how
far along the arc is (by design: no chapter numbers, no arc length), but nothing replaces that information with a
story the player can follow.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An arc tells one story in three acts (Priority: P1)

A player starts an arc and is told what the adversary is doing and what the company sets out to do. The first act
(the lead) puts the company on a trail. The second act (the hunt) has it gather clues while the adversary strikes
back. The third act (the confrontation) brings the company to the adversary. The narrator marks each change of act
with a line of its own. The player always knows which act they are in and never reaches the confrontation without
being told it is coming.

**Why this priority**: This is the core complaint. Without a visible storyline the rest of the feature has nothing
to hang on.

**Independent Test**: Play several arcs from start to end. Each arc goes through the three acts in order. Each act
change is announced by the narrator. The confrontation is announced before it starts.

**Acceptance Scenarios**:

1. **Given** a new arc, **When** it opens, **Then** the tale names the adversary, the scheme the adversary is
   pursuing and the company's goal, and the first act begins.
2. **Given** the lead act, **When** the company picks up the trail, **Then** the narrator announces the hunt in a
   line that names what the company is now after.
3. **Given** the hunt act, **When** the company is close enough, **Then** it reaches the point of no return (Story 3)
   before any confrontation scene.
4. **Given** any arc, **When** it ends, **Then** every scene of the confrontation came after the narrator's
   announcement of the confrontation.
5. **Given** an arc of any length, **When** it is played, **Then** no screen shows a number of acts, scenes,
   chapters or remaining steps.

---

### User Story 2 - The trail and the quest journal keep the main quest in view (Priority: P1)

While playing, the player sees the trail at all times: the act's name and title with a sentence ("The company
follows the bell-ringer's trail to Mother Sorrowmere's lair"), the company's banner on a path to the adversary's
lair, and the clues found as seals on that path. The quest journal (one action away) gives the goal, what is known,
what remains unknown, the adversary's people and latest move. Everything is written in words only.

**Why this priority**: It answers "I struggle to keep the main quest in view" directly, and it is where clues and
acts become visible.

**Independent Test**: Open any arc in progress on phone and desktop. The trail is visible without opening anything,
matches the current act, shows the clues found and no number; the journal lists the clues and unknowns.

**Acceptance Scenarios**:

1. **Given** an arc in progress, **When** the play page is shown on desktop or phone, **Then** the trail is visible
   above the scene without any action.
2. **Given** the quest journal, **When** it is opened (button, tab or J), **Then** it shows the goal, what is known,
   what remains in shadow, the adversary's people and a dated notebook.
3. **Given** a clue just found, **When** the outcome is shown, **Then** a seal appears on the trail with a brief
   highlight, and the journal lists the clue.
4. **Given** the confrontation act, **When** the trail is shown, **Then** it says so plainly ("The confrontation:
   face Mother Sorrowmere at the drowned chapel") and the banner stands at the lair.
5. **Given** any state, **When** the trail or the journal is rendered, **Then** it contains no digit, percentage or
   count of remaining scenes or clues (the notebook's day numbers excepted).

---

### User Story 3 - Clues and the point of no return (Priority: P1)

During the lead and the hunt, some scenes and choices yield clues about the adversary: a weakness, a hidden way in,
an ally inside, the true plan, a lieutenant's name. Before the confrontation the company reaches a point of no
return: the player chooses to strike now, or to prepare a little more (one more scene to look for a clue, to rest,
to resupply) at a cost of time while the adversary's plan advances. Clues found make the confrontation easier and
open better endings; missing them makes it harder and can lead to a costlier victory.

Clues are knowledge, never labels. A clue is written as a fact of the story ("Mother Sorrowmere cannot cross running
water", "the crypt floods at low tide and can be entered from the river"), kept in the quest journal with everything
else learned on the way (rumours heard, advice from the people met, omens, what the watch saw). Facing the adversary,
the player reads the options as written and decides which one their knowledge favours. No card is marked, coloured,
ordered or counted so that the player could tell which of the choices is the best one.

**Why this priority**: It turns the storyline into decisions that matter and makes the final confrontation feel
earned rather than sudden.

**Independent Test**: Play the same arc twice from the same seed, once gathering clues and once avoiding them. The
confrontation is harder without clues, the endings differ, and both runs offered the point of no return.

**Acceptance Scenarios**:

1. **Given** a scene that yields a clue, **When** it is resolved with a success, **Then** the outcome names the
   clue, the trail shows its seal and the journal lists it.
2. **Given** a failed clue scene, **When** the outcome is shown, **Then** the exit line tells what was missed and
   the clue stays among the unknowns (it may be found again later).
3. **Given** the end of the hunt, **When** the point of no return is reached, **Then** the player chooses between
   striking now and preparing more, and each choice says what it costs in words.
4. **Given** "prepare more", **When** it is chosen, **Then** time passes, the adversary makes a move that the
   narrator tells, and one more scene is played before the point of no return comes back.
5. **Given** "prepare more" chosen twice, **When** the point of no return comes back, **Then** only "strike now"
   remains (the adversary will not wait forever).
6. **Given** the confrontation, **When** its options are shown, **Then** each clue found makes at least one option
   easier or opens an option that would otherwise be closed, and no option carries a mark, seal, colour, order or
   wording that tells the player it is helped or that it is the best one; once the dice have rolled, the result names
   the clue among what counted.
7. **Given** a clue found, **When** the quest journal is opened, **Then** the clue is written as a fact the player can
   reason with (what the adversary fears, where the way in is, who will open the gate), next to the other knowledge
   gathered on the way (rumours, advice, omens, what the watch saw).
8. **Given** a clue that opens an option, **When** the confrontation is shown, **Then** the opened option takes the
   place of an ordinary one, so the number of options does not change whether clues were found or not.
9. **Given** the arc's end, **When** it is told, **Then** the ending reflects the clues found (for example all key
   clues: a clean victory is possible; none: a victory is costly at best).

---

### User Story 4 - Every scene ends clearly, with richer narration (Priority: P1)

Every scene ends with an exit line that tells what the outcome means for the company, then a line that takes the
company away from where it was before anything else (a crossroads, a town, the next scene). Each scene's narration
runs three to five lines instead of two: setting, what happens, the outcome, its meaning, the leaving.

**Why this priority**: The miller example: today a failed roll gives a vague line and the company jumps to a
crossroads without leaving the scene. This is the second most visible problem after the storyline.

**Independent Test**: Play scenes with every outcome. Each ends with a line saying what was gained or lost and a
line taking the company away. No crossroads or town appears right after a scene without such a line.

**Acceptance Scenarios**:

1. **Given** the miller's scene failed, **When** the outcome is told, **Then** a line says what was lost (for
   example "Without the miller's directions, the company will have to find the ford alone") and a line tells the
   company leaving the mill.
2. **Given** any scene that ends, **When** a crossroads follows, **Then** the tale shows a leaving line naming the
   place or person left behind before the crossroads text.
3. **Given** any scene, **When** it is told from start to end, **Then** at least three lines of narration are shown
   (opening, outcome, exit), and at most five before the next decision.
4. **Given** each outcome (critical success, success, failure, critical failure), **When** its exit line is shown,
   **Then** the line differs by outcome and states its consequence in words, without numbers.
5. **Given** French, **When** these lines are shown, **Then** they follow the project's French rules.

---

### User Story 5 - The adversary is part of the story (Priority: P2)

The adversary has one or two lieutenants, a scheme with stages, and favourite places. Scenes refer back to them:
a lieutenant met in the lead may return in the hunt or guard the confrontation; a place where the adversary struck
may be visited; between acts the adversary makes a move that the narrator tells and that changes what comes next
(a lieutenant sent after the company, a town turned against it, a hostage taken). An adversary who survives an arc
may come back later.

**Why this priority**: It answers "more ties to the villain" and makes the three acts feel like one story.

**Independent Test**: Over many arcs, count references: each arc names its adversary's lieutenant at least once
before the confrontation and tells at least one move of the adversary between acts.

**Acceptance Scenarios**:

1. **Given** an arc, **When** the lead begins, **Then** the adversary's scheme is told in its first stage.
2. **Given** the change from lead to hunt and from hunt to confrontation, **When** it happens, **Then** the
   adversary makes a move, told by the narrator, that affects the next act.
3. **Given** a lieutenant met and beaten earlier in the arc, **When** the confrontation begins, **Then** that
   lieutenant does not stand guard again; one met and spared or escaped may return.
4. **Given** an adversary who escaped at an arc's end, **When** a later arc begins, **Then** that adversary may
   return with a new scheme, and the tale recalls the earlier meeting.

---

### User Story 6 - New scenes and lasting consequences (Priority: P2)

Many new scenes, and consequences that outlive the scene:

- lasting injuries with a story (a scar told in the epilogue, a limp that slows the road);
- debts and favours owed (a moneylender who comes to collect, a favour called in at the worst time);
- reputation in specific towns (welcome in one, barred from another), separate from the general reputation;
- lieutenants who return;
- rival companies after the same prize;
- omens that foretell a scene or a danger and come true.

**Why this priority**: The maintainer asked for "plenty of new events and consequences never developed"; it makes
long campaigns varied. It builds on Stories 1–5.

**Independent Test**: Over a thousand simulated arcs, every new consequence kind appears, is told when it arises,
is shown on the character sheet or in the journal while it lasts, and comes back at least once in a later scene.

**Acceptance Scenarios**:

1. **Given** a debt taken, **When** the company later visits a town, **Then** the creditor may come to collect,
   and the debt shows on the company sheet until paid or broken.
2. **Given** a favour owed to the company, **When** a hard scene comes, **Then** the player may call it in, and it
   is used up.
3. **Given** a town where the company did harm, **When** it returns, **Then** that town is cold or closed to it,
   while other towns are not.
4. **Given** a rival company met, **When** later scenes are drawn, **Then** the rivals may reappear, race the
   company to a clue or the confrontation, and be told in the epilogue.
5. **Given** an omen told, **When** the matching scene happens later, **Then** the tale recalls the omen.
6. **Given** a lasting injury, **When** the epilogue is told, **Then** the member's paragraph mentions it.

---

### User Story 7 - A game-like play page (Priority: P2)

The play page follows the chosen layout (see "Chosen layout"): a game bar, the trail, the scene as a book page with
choice cards, party frames with a character sheet, a quest journal and an always-visible minimap.

**Why this priority**: The maintainer asked for layout proposals. It is mainly presentation and can follow the
engine work.

**Independent Test**: Compare the page on desktop (1280 px) and phone (390 px) in light and dark mode with the chosen
mockup.

**Acceptance Scenarios**:

1. **Given** desktop, **When** the play page is shown, **Then** the game bar, trail, scene, choice cards, party
   frames and minimap follow the chosen mockup, and the choices are visible without scrolling on a 900 px tall window
   once the scene has been told.
2. **Given** a phone, **When** the page is shown, **Then** the choices are never covered by the tab bar, the journal,
   the character sheet or the map, each of which opens from the tab bar.
3. **Given** a party frame, **When** it is clicked, **Then** the character sheet opens with exact skills, the bag and
   marks, and Escape closes it.
4. **Given** dark mode, **When** the page is shown, **Then** every colour meets the project's contrast rules.

### User Story 8 - The vigil between acts (Priority: P2)

Between two acts the company makes camp for a night. Members talk to each other (a bond grows or sours, a secret
may come out), the player picks who keeps watch (the watch may spot a danger, or doze off), and the company takes
one camp action: tend a wound, mend gear, or study a clue to learn more about the adversary. The vigil is a
breathing space in the story, told in a few lines, before the narrator opens the next act.

**Why this priority**: Maintainer's pick among the proposed improvements. It gives the acts a rhythm and uses bonds,
secrets and clues that already exist.

**Independent Test**: Play an arc to the end: a vigil comes before the hunt and before the confrontation, with one
conversation, a watch choice and one camp action.

**Acceptance Scenarios**:

1. **Given** the end of an act, **When** the next one is about to start, **Then** a vigil scene is played first.
2. **Given** a vigil, **When** members talk, **Then** the tale names two present members and tells how their bond
   changes, or reveals a secret, never showing a hidden gauge.
3. **Given** the watch choice, **When** a member keeps watch, **Then** the night's outcome depends on that member
   (a danger spotted, a quiet night, or a surprise).
4. **Given** the camp action, **When** "study a clue" is chosen, **Then** a found clue reveals one more thing, written in
   the journal as knowledge (how the weakness can be used, a lieutenant's name), never as a mark on a future option.
5. **Given** a company of one, **When** the vigil comes, **Then** it is a solitary night with no conversation.

---

### User Story 9 - Consequences you can see (Priority: P2)

Consequences are shown, not only told, and never as numbers: when a clue is found, a seal flies to the trail; when a
member is hurt, their portrait shakes and takes the pictogram; when gold, rations or reputation change, the game bar
shows it briefly; a red dot on the phone's tab bar says something new happened.

**Why this priority**: Maintainer's pick. It links the story to the interface.

**Independent Test**: Trigger a clue, a wound, a purchase and a reputation change: each shows its animation, and
with reduced motion each shows at once without movement.

**Acceptance Scenarios**:

1. **Given** a clue found, **When** the outcome is shown, **Then** a seal moves to the trail and stays there.
2. **Given** a wound, **When** the outcome is shown, **Then** the member's frame shakes once and shows the wound.
3. **Given** reduced motion, **When** any of these happens, **Then** the change appears without movement.
4. **Given** any of these animations, **When** it plays, **Then** it shows no digit.

---

### User Story 10 - Dialogues with the people met (Priority: P3)

Some scenes with the arc's cast are told as short dialogues: two or three lines in speech bubbles with the side
character's portrait (or emblem) and the member who speaks, instead of a paragraph.

**Why this priority**: Maintainer's pick; it gives faces to the cast of spec 018 stage 5.

**Independent Test**: Over many arcs, cast scenes show bubbles with the right portraits, in both languages.

**Acceptance Scenarios**:

1. **Given** a cast scene marked as a dialogue, **When** it is told, **Then** each line shows the speaker's portrait
   and name, alternating sides.
2. **Given** a side character without a portrait, **When** they speak, **Then** an emblem stands in.
3. **Given** French, **When** dialogue lines are shown, **Then** they follow the French rules (« » with narrow
   no-break spaces, or dashes).

---

### User Story 11 - Weather and time of day (Priority: P3)

Each scene has a time of day (dawn, day, dusk, night) and a weather (clear, rain, fog, storm, snow in winter), shown
in the scene's painted header and woven into the text. Some make certain rolls harder (fog for perception, storm for
athletics, night for anything but stealth), told in words in the scene, never as numbers.

**Why this priority**: Maintainer's pick; atmosphere at little cost, and it builds on seasons.

**Independent Test**: Over many scenes, every weather and time appears, matches the season, and the harder rolls only
come where the scene says so.

**Acceptance Scenarios**:

1. **Given** a scene, **When** it opens, **Then** its header shows the time of day and the weather, and the opening
   lines mention them.
2. **Given** winter, **When** weather is drawn, **Then** snow may appear; never in summer.
3. **Given** fog, **When** a perception roll is made, **Then** it is harder, and the scene said the fog was thick.

---

### User Story 12 - Choosing with the keyboard (Priority: P3)

The player can pick a choice card with keys 1 to 9, open the journal, map and company with J, M and C, and close any
panel with Escape. Keys are announced to screen readers and shown discreetly on the cards.

**Why this priority**: Maintainer's pick; small, and it suits a game-like page.

**Independent Test**: Play a whole scene with the keyboard only.

**Acceptance Scenarios**:

1. **Given** choice cards, **When** the player presses 2, **Then** the second card is chosen (unless the scene is still
   being told or a panel is open).
2. **Given** a text field has focus (renaming the company), **When** a digit is typed, **Then** no card is chosen.

### Edge Cases

- An arc where the company splits up, loses members or has a single member left: acts, clues and the point of no
  return still work; scenes that need two members are skipped.
- A boss situation that would end the arc (spec 018 stage 4): it becomes the confrontation of the third act, never a
  surprise in the hunt.
- Time spent in towns does not move the acts forward; it does move the adversary's clock.
- The company retires mid-arc: the trail and journal show the last act reached; the chronicle tells the acts played.
- A clue that cannot be found any more (its scene's place no longer reachable): another scene may yield it, or it
  stays unknown without blocking the arc.
- "Prepare more" while starving, hunted or with the adversary's clock about to strike: the option says the risk in
  words; it stays available at most twice.
- Older stored campaigns: arcs started before this feature are replayed and shown as they were told; the three acts
  apply from their next arc. Shared links of older arcs still open.
- Shared arcs (read-only) show the trail and the journal as they were at the end of the shared arc.
- The narrator's voices (classic, epic, sarcastic, random) all have the new lines.

## Requirements _(mandatory)_

### Functional Requirements

**Acts**

- **FR-001**: Every arc started after this feature MUST run through three acts in order: lead, hunt, confrontation.
- **FR-002**: Each act MUST contain at least one scene; the lead and the hunt MUST each be long enough for at least
  two scenes and the whole arc MUST stay within the current arc lengths (six to twelve decisions outside towns).
- **FR-003**: The narrator MUST announce each act change with a line that names what the company now pursues; every
  narrator voice MUST have its own lines.
- **FR-004**: No screen, tale line, chronicle or share view MUST show a number of acts, scenes, chapters or
  remaining steps.

**Trail and quest journal**

- **FR-005**: The play page MUST show the quest at all times through the trail (act, title, sentence, clues found,
  the adversary's lair) and, in the quest journal, the goal, what is known, what remains unknown, the adversary's
  people and latest move.
- **FR-006**: The trail MUST be visible without any action on desktop and on a phone; the quest journal MUST open in
  one action (button, tab or J).
- **FR-007**: The trail and the journal MUST contain words only (no digits, percentages or counts; the notebook's days excepted).
- **FR-008**: The shared arc view and the chronicle MUST show the quest (trail, what is known) as it stood at the end of the arc.

**Clues and point of no return**

- **FR-009**: Each arc MUST define three to four clues drawn from its adversary and goal (kinds: weakness, way in,
  inside ally, true plan, lieutenant's name).
- **FR-010**: Clue scenes MUST yield their clue on success or better; a failure MUST leave it unknown and tell what
  was missed; a later scene MAY offer it again.
- **FR-011**: At the end of the hunt, the company MUST reach a point of no return offering "strike now" and "prepare
  more"; "prepare more" MUST pass time, advance the adversary's plan with a told move and play one more scene; it
  MUST be offered at most twice per arc.
- **FR-012**: In the confrontation, each clue found MUST make at least one option easier or open an option; missing
  clues MUST make the confrontation harder. Before a choice, nothing MUST tell the player which option is helped, opened
  or best (no mark, seal, colour, order, count or hint wording on the cards); an opened option replaces an ordinary
  one so the number of options never betrays it. After the roll, the dice result MAY name the clue among its sources.
- **FR-039**: Knowledge gathered during the adventure that bears on success (clues, rumours heard, advice from the
  people met, omens, what the watch saw, what a study at the vigil revealed) MUST be written as facts of the story in
  the quest journal ("What is known"), so the player can reason with it; it MUST never be attached to a specific
  option on screen.
- **FR-013**: The arc's ending MUST depend on the clues found as well as on the confrontation's outcome.

**Transitions and narration**

- **FR-014**: Every scene MUST end with an exit line specific to its outcome that states the consequence in words.
- **FR-015**: Before a crossroads, a town or the next scene, the tale MUST show a leaving line that names the place,
  person or situation left behind.
- **FR-016**: Each scene MUST be told in three to five lines before its next decision (opening, outcome, exit and
  leaving included), in every language.
- **FR-017**: Existing scenes MUST get exit lines for every outcome; vague outcome lines MUST be rewritten so that
  the loss or gain is explicit (the miller's case is the reference).

**Adversary**

- **FR-018**: Each adversary MUST have a scheme in three stages, one or two lieutenants and favourite places; the
  scheme's stage MUST follow the acts and the adversary's clock.
- **FR-019**: Between acts, and on each "prepare more", the adversary MUST make a move that is told and changes the
  next act (a lieutenant sent, a place closed, a hostage, a bounty, a ward, a new ally).
- **FR-020**: Lieutenants MUST be remembered: beaten ones do not return in that arc, spared or escaped ones may.
- **FR-021**: An adversary who escapes MAY return in a later arc with a new scheme; the tale MUST recall the earlier
  meeting.
- **FR-022**: All existing adversaries MUST get schemes and lieutenants; at least six new adversaries MUST be added.

**New scenes and consequences**

- **FR-023**: The feature MUST add at least sixty new scenes across acts, including clue scenes for every clue kind,
  lieutenant scenes, adversary moves, rival company scenes, debt and favour scenes, omen scenes and town reputation
  scenes.
- **FR-024**: New consequence kinds MUST be added and shown while they last: lasting injury with a story, debt (to a
  named creditor), favour owed to or by the company, town standing (welcome or barred in one town), rival company,
  omen.
- **FR-025**: Each consequence kind MUST come back in at least one later scene (a debt collected, a favour called in,
  a barred town refusing entry, rivals racing the company, an omen fulfilled, an injury slowing the road).
- **FR-026**: The epilogue MUST mention lasting injuries, unpaid debts, rivals and the adversary's fate.

**Page layout**

- **FR-027**: The play page MUST follow the chosen layout (section "Chosen layout"): game bar with Journal, Map,
  Company and More; trail with the act; scene as a book page; choice cards; party frames and character sheet drawer;
  quest journal; minimap with full map; phone tab bar.
- **FR-028**: The layout MUST work in light and dark mode, on phone and desktop, keep the choices visible and never
  covered, and offer keyboard shortcuts (J, M, C, Escape) that are announced to screen readers.
- **FR-032**: The trail MUST NOT show steps, ticks or a count; the company's banner moves by act and found clues only.
- **FR-033**: Places heard of through rumours MAY appear greyed on the map; untaken destinations MUST still never
  appear (spec 019).

**Improvements chosen by the maintainer**

- **FR-034**: A vigil MUST be played before the hunt and before the confrontation, with one conversation between two
  present members (bond change or secret), a watch choice and one camp action (tend, mend, study a clue).
- **FR-035**: Clues found, wounds, conditions and changes of gold, rations and reputation MUST be shown by a short
  animation on the trail, the party frames or the game bar, without digits, and without movement under reduced motion.
- **FR-036**: Cast scenes MAY be told as dialogues: speech bubbles with the speaker's portrait (or emblem) and name.
- **FR-037**: Each scene MUST have a time of day and a weather fitting the season, shown in its header and told in its
  text; some weathers and times make given skills harder, said in words.
- **FR-038**: Choice cards MUST be selectable with keys 1–9; J, M, C open the journal, map and company; Escape closes
  panels; no shortcut fires while a text field has focus or while the scene is being told.

**Compatibility and quality**

- **FR-029**: Everything MUST work without AI, in English and French, with the same placeholders in every language
  and the project's French rules.
- **FR-030**: Stored campaigns MUST still open; arcs started before this feature MUST replay as they were told, and
  the acts apply from their next arc. Older share links MUST still open.
- **FR-031**: The hidden discontent and tolerance gauges MUST still never be shown, and clashes never before a
  choice.

### Key Entities

- **Act**: one of lead, hunt, confrontation; each arc is in exactly one at a time. Told as a sentence, never as a
  number.
- **Clue**: something the company can learn about its adversary (kind, text written as a fact of the story);
  found or unknown; secretly makes confrontation options easier or opens them, never shown on the options.
- **Knowledge**: what the company has learned on the way (clues, rumours, advice, omens, the watch's findings), listed
  in the journal as facts.
- **Scheme**: what the adversary pursues, in three stages that follow the acts.
- **Lieutenant**: a named servant of the adversary; met, beaten, spared or escaped.
- **Adversary move**: what the adversary does between acts or while the company prepares; changes the next act.
- **Point of no return**: the decision between striking now and preparing more.
- **Exit line / leaving line**: the end of a scene: what the outcome means, then the company leaving.
- **Consequence** (new kinds): lasting injury, debt, favour, town standing, rival company, omen; each with what
  brings it back later.
- **Trail**: the always-visible path of the arc (act, title, clues as seals, the adversary's lair), never in steps.
- **Vigil**: the night's camp between two acts: a conversation, a watch, one camp action.
- **Weather and time of day**: the sky and hour of a scene, drawn to fit the season.
- **Quest journal**: the book opened from the game bar: quests, what is known, what remains in shadow, the adversary's people, a dated notebook.

## Chosen layout _(FR-027, frozen 2026-12-08)_

The maintainer chose this first draft ("Franchement c'est top ! Figeons ce premier jet"). Mockups (French, texts
invented, not final content):

| Screen              | Mockup                                   |
| ------------------- | ---------------------------------------- |
| Play page, desktop  | ![Play page](mockups/d-main.webp)        |
| Quest journal (J)   | ![Quest journal](mockups/d-journal.webp) |
| Character sheet (C) | ![Character sheet](mockups/d-sheet.webp) |
| Full map (M)        | ![Map](mockups/d-map.webp)               |
| Play page, phone    | ![Phone](mockups/p-main.webp)            |

Each element was rethought on its own rather than moved around:

1. **Game bar (HUD)** across the top: company name, gold, rations, reputation in words ("Well regarded"), season and
   day; on the right Journal (J), Map (M), Company (C) and More (narrator, share, export, retire). The page's
   former toolbar and folded sections disappear into it.
2. **Trail instead of a timeline**: the act's name and title with one sentence, and a winding path from the company's
   banner to the adversary's lair. No steps, no ticks; the path darkens near the lair; found clues are seals laid on
   the path where they were found; the number of remaining clues is never shown. The banner moves forward by act and
   clue, roughly, never in countable steps.
3. **Scene as a book page**: a painted header (the place's icon, its name, season, a "Dangerous place" seal); the
   previous scene folded to one line ("At the Willow ford — the company crossed before the flood…") that unfolds;
   prose with a drop cap; the outcome as a wax seal; the consequence in colour; a dashed line before the leaving
   line; the narrator speaks in a dark bubble.
4. **Choices as cards** with the leading member's portrait, the approach and, for roads, the kind, days and danger
   of the destination. Nothing about the odds.
5. **Party frames** (right rail): one framed portrait per member with condition pictograms (wound, fatigue, curse,
   dire state). A click opens the **character sheet** drawer: large portrait, exact skills (arena grid), the bag as
   inventory slots (empty slots shown), bonds and marks; thumbnails switch members.
6. **Quest journal** (button or J): an open book. Left page: quests in progress, accomplished quests with their
   ending ("Bitter victory"), side leads (debts, rivals). Right page: what is known, what remains in shadow, the
   adversary's people, a dated notebook. Tabs: Quests, Tale (the former Journal), Encounters (the cast), Company.
7. **Map always visible**: a minimap in the right rail centred on the current place, edges in fog, a compass;
   "Expand" (or M) opens the full map with each arc's itinerary. Places only heard of (rumours) show greyed in the
   fog. On a phone the minimap becomes a round medallion that expands on a tap.
8. **Phone**: compact game bar, act and trail on top with the map medallion, the scene and choice cards, and a bottom
   tab bar (Tale, Journal, Company, Map) with a red dot when something new happened (a wound, a clue).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In 1,000 simulated arcs, 100% go through lead, hunt and confrontation in order, with the narrator's act
  lines, and 100% of confrontation scenes come after the point of no return.
- **SC-002**: In 1,000 simulated arcs, at least one clue is found in 80% of arcs and all clues in at least 15%; the
  confrontation's average chance of success is at least 15 points higher with all clues than with none.
- **SC-003**: Every scene, old and new, has an exit line for each of its outcomes in both languages (checked by a
  content test), and no crossroads, town or next scene follows a scene without a leaving line.
- **SC-004**: A scene is told in three to five lines before the next decision in at least 95% of scenes in the
  simulations.
- **SC-005**: At least sixty new scenes and six new adversaries exist in both languages, and every new consequence
  kind appears and comes back at least once in 1,000 simulated arcs.
- **SC-006**: The trail, the journal and every new screen contain no digit, in both languages (checked by tests on the
  rendered text).
- **SC-007**: All campaigns stored before the feature open, and their earlier arcs replay to the same journal.
- **SC-008**: Replaying a campaign of 1,000 decisions stays under the current limit (well under 100 ms).
- **SC-009**: The maintainer, playing an arc, can tell at any time which act they are in and what is left to find,
  and is never surprised by the confrontation.
- **SC-010**: In 1,000 simulated arcs, every arc that reaches the confrontation played two vigils, and every weather
  and time of day appears in every season it fits.
- **SC-011**: For every confrontation in 1,000 simulated arcs, the cards shown with all clues and with none have the
  same number of options and no difference in marks, colours or order; only their texts differ where a clue opened an
  option.

## Later _(not in this spec)_

- Scene illustrations painted with AI (as the map icons were), with the place's painted icon as a fallback.
- A trophy hall shared by all campaigns: adversaries defeated, titles, famous scars.
- Not kept: choosing who leads an action, using an item from the bag as a choice, a "previously…" recap when a
  campaign is reopened, an "immersion" setting that hides the dice.

## Assumptions

- The arc lengths, the villain's clock, towns, recruits, cast, bosses and the map from spec 018 and 019 stay; the
  acts are laid over them. Boss climaxes become confrontations.
- Act boundaries are drawn from the seed like today's arc length and twist, never shown.
- Clue counts (three to four per arc) and the "prepare more" limit (twice) are defaults that can be tuned after
  playtests.
- Town visits do not count as scenes for the acts, as today.
- The new content is written in English and French with the existing builder kept outside the repository, and
  follows the existing French rules (no placeholder names after elidable words, narrow no-break spaces).
- Mockups are rendered as images for review; the chosen one is noted in the plan before page work starts.
- The vigil, dialogues, weather and keyboard choices join the stages that need them (vigil with the acts, weather
  with richer narration, dialogues with the adversary's ties, animations and keys with the layout).
- The work can be delivered in stages (acts and trail, then clues and point of no return, then transitions and
  narration, then adversary ties, then new consequences, then layout), each with its own pull request.
