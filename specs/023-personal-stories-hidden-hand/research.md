# Research: Personal stories and the hidden hand — stage 1

## R1. Where a thread comes from

- **Decision**: each member gets one thread when the campaign starts, or when they join. Its kind is drawn on
  `${seed}:thread:${memberId}` among the kinds their depth supports:
  - `past` needs a secret that is not yet revealed;
  - `weakness` needs a weakness;
  - `goal` needs a goal.

  Weights come from `tuning.threads.kinds`. A character without `content` (legacy text) draws a kind and a motif
  directly, and its texts use the motif's generic phrase.

- **Rationale**: depth is already seeded for every character (`withDepth`), so the same company always gets the same
  threads. One thread per member keeps the journal readable.
- **Alternatives**: several threads per member (too much noise); threads chosen by the player at start (adds a setup
  step the spec does not ask for).

## R2. Motifs instead of one storyline per fragment

- **Decision**: 15 motifs, 5 per kind, and every fragment maps to one (`CAMPAIGN.threads.motifs`, `byFragment`):
  - **past**: hunted (a false name, a hunted heir, a deserter…), crime (a theft, a poisoning, a burned village…), bond
    (a lost child, a secret love, a promise…), dark (a pact, a curse, a cult…), debt (a debt, a hidden fortune, a map…);
  - **weakness**: appetite, fear, temper, trust, body;
  - **goal**: seek (a relic, a book, a true name…), justice (revenge, a witness, redemption…), kin (a sibling, home, a
    teacher…), build (a tavern, a school, a ship…), glory (a legend, a crown, a cure…).

  Scenes are written per kind and family, with motif variants where the situation differs (a hunter for `hunted`, a
  creditor for `debt`). Each motif has 3–4 figures, role nouns drawn on the thread's seed ("an old comrade-in-arms",
  "un ancien compagnon d'armes"). Each goal and each secret has a short phrase (`aims.<goalId>`, `pasts.<secretId>`)
  so that scenes name the member's own aim.

- **Rationale**: 114 fragments cannot each get four scenes. Motifs give themed scenes, and the phrases keep each
  member's own story visible.
- **Alternatives**: generic scenes with `{aim}` only (too flat); per-fragment scenes (too much content to keep in two
  languages).

## R3. Progress, families and resolution (graded)

- **Decision**:
  - **Families**: `meet` (the thread is dormant), `step` and `setback` (it is open), and `resolve` (only when a
    resolution draw succeeded).
  - **Progress** (hidden): success +1, critical success +2, failure +0, critical failure −1 (a setback, and the
    thread may sleep).
  - **When resolution comes**: after each advance, `happens(${seed}:thread:${member}:${index}, progress,
tuning.threads.resolve)` (`rising`, hidden ceiling < 1) may set `due`. Only then can a `resolve` scene be drawn.
  - **Weight**: personal scenes weigh `threadWeight × rising(sleep)`, where sleep counts the member's finished
    scenes since their last thread scene. They weigh little right after one.
- **Rationale**: the project's graded rule: no step count, no fixed turn, no certainty.
- **Alternatives**: a fixed number of steps (forbidden, the player would feel it).

## R4. Ends and what they leave

- **Decision**:
  - **resolved** (the `resolve` option succeeds): `progress` on the skill the thread used most, hidden discontent −2,
    title `resolved:<kind>`; a weakness thread also lifts a fear affliction of the same family when one is carried.
  - **betrayed** (a `betray` option, auto, often gold or an easy way out): hidden discontent +2, reputation −1 for a
    past or goal thread, and an affliction draw for a weakness thread (the weakness wins).
  - **abandoned** (an option to let it go, auto): nothing is gained; the epilogue tells it.
  - **unfinished**: computed at the end only, when the member died, was captured, left, or the campaign ended with the
    thread open or dormant.
  - Every end is told after the outcome (`threadLine`) and shown by `ThreadChip`. The epilogue adds one line from
    `threads.epilogue.<kind>.<end>` on its own stream `${seed}:epilogue:thread:${id}`, so earlier epilogue draws do
    not move.
- **Rationale**: FR-013 and FR-014; using its own stream keeps older epilogues unchanged.

## R5. The past and secrets

- **Decision**: a `meet` scene of a past thread reveals the member's secret (`state.revealed`), told in full after
  the outcome, like found clues. The old `old-face` scene keeps working. Past threads only start on secrets that are
  not yet revealed. If the secret gets revealed some other way, the thread goes on, and its scenes no longer reveal
  anything.
- **Rationale**: the secret is the most story-rich part of depth, and revealing it is the natural first step.

## R6. Rules gate and compatibility

- **Decision**: `PLOT_RULES = 22`, `hasThreads` = rules ≥ 22. `state.threads` stays empty in older arcs. New scenes
  carry `since: 22`. A campaign whose current arc is rules 22 starts threads at that arc's start; members get their
  thread then, even if they joined earlier. Rules-21 arcs are recorded in `campaigns-022-rules21.json`.
- **Rationale**: same pattern as every earlier stage.

## R7. Personal quests in the journal (maintainer feedback)

- **Decision**: a met thread is a **personal quest** in the journal's quests tab, not a one-line lead.
  - **Left column**: under the quest in progress, a "Personal quests" section lists each open one. Each shows its
    title (`threads.titles.<motif>`, one of 2–3 drawn per thread: "The Ashes of the Hall"), the member's name and
    portrait, and the kind as a word (past, weakness, goal).
  - **Ended quests**: they join "Accomplished" with their ending word (seen through, betrayed, let go, unfinished).
  - **Selection**: picking a personal quest swaps the right page, which shows the main quest by default.
  - **The right page**: title, the sentence (`threads.sentences.<kind>.<motif>` with `{name}` and `{aim}` / `{past}`),
    "What is known" (the member's secret once revealed, the figure met), and a notebook by day of every scene of
    that quest (`threads.notes.<change>.<kind>`, words only).
  - `questOf` gains `personal: PersonalQuestView[]`. The component is `PersonalQuestPage`, and keyboard and
    screen-reader access works like the main quest's.
  - Dormant threads are not shown. `ThreadChip` on the sheets shows only ends. Progress, `due` and sleep are never
    rendered (a page test compares renders).
  - Chronicles list personal quests with their notes and ending under each arc, and `SharedArc` shows them read-only.
- **Rationale**: the maintainer asked for threads to be real quests in the journal ("en mode quête personnelle"). The
  journal already has the shape of a quest (title, sentence, known, notebook), so reusing it makes a personal quest
  read like the main one.
- **Alternatives**: a line among the side leads (first draft; too thin for a story that spans arcs); a separate journal
  tab (hides them from the main quest).

## R8. When the company talks by the fire (stage 2)

- **Decision**: at each vigil (and at each arc start after the first), the engine looks at what happened between every
  pair of free members since the last camp (`state.campAt`): an offence (one offended by the other's choice), a rescue
  (one freed by the other), a friend lost (a member either was bonded to died), a quarrel (their bond fell), a silence
  (no scene together). Each weighs (`tuning.camp.events`); the pair with most to say talks, with chance
  `rising(1 + weight, tuning.camp.chance)` on `${seed}:camp:${arc}:${act | 'arc'}`. Without any event, the member least
  heard from and someone drawn.
- **Rationale**: graded (no count the player can feel), never certain, and drawn on its own streams so an older
  vigil's talk is untouched. A silence is weak on purpose: it is not a "notable event" for SC-002.
- **Alternatives**: a talk at every vigil (too many, and the vigil's short line would disappear); a fixed trigger
  ("after two offences"), refused by the graded rule.

## R9. Who speaks and what about

- **Decision**: the player speaks as the first of the pair (`actor`); the other answers in bubbles on the left (the
  dialogue line's `side`). The kind is drawn by weights: disagreement (offences, quarrels, opposed alignment parts),
  confidence (rescues, grief, a warm bond, a secret still kept), reconciliation (a bond below zero, quarrels), rivalry
  (same class, shared ideals, silence). The opening mood is the bond's sign, drifting by one either way.
- **Rationale**: the talk engine of spec 022 is reused unchanged (exchanges `open`, `guarded`, `tells`, replies by
  kind, few rolls, a way out at every exchange); only who sits where changes. Texts vary with alignment, class and bond
  through the kind drawn, the mood and the route the talk takes.
- **Alternatives**: a third member speaking for the company (a mediator): unnatural when only two are awake.

## R10. What a talk leaves

- **Decision**: when the talk ends (any way), the pair's bond moves by the sign of the mood's change, else of the mood,
  else as their ideals lean (`closerChance`). Outcomes may reveal a secret (`{ reveal: 'other' | 'actor' }`), ease a
  carried affliction (`{ overcome: true }`: the other's first, then the actor's), or ease hidden discontent
  (`{ discontent: n, who }`, never told). A secret revealed by the fire wakes that member's past quest (met) or moves it
  (advanced). Then the night goes on to the watch, or the arc begins.
- **Measured** (`campaign.camp.sim.test.ts`, 120 campaigns of four arcs): after a notable event, 71% of vigils with two
  members or more open a talk; without one, 33%. Every kind is played; some secrets come out by the fire.

## R11. Councils and remarks on the arc (maintainer feedback, rules 24)

The maintainer asked whether camp talks could also speak of the arc: describe it, recall what happens, perhaps give an
idea or a clue.

- **Decision (remarks)**: rendering only, in every camp talk (every rules version). In a talk's last exchange (`tells`),
  or as a council opens, the member spoken to adds one line about the arc, drawn on `${seed}:remark:<index>` among the
  sources the arc's entries give before that index: the adversary's last move (weight 3), the latest clue found (2),
  the weakness or the way in still missing (1 each), a lieutenant met (2), the adversary (1). Two lines per source in
  `camp.remarks`. Same words on the page (a bubble on the left, and "Name: “…”" in the text) and in the journal.
- **Decision (council)**: a fifth camp kind, `council` (appended to `CAMP_KINDS`, so rules-23 draws keep their order).
  At a vigil (not at an arc's start), `councilWeight(stale, missing)` = `base + stale × pace.stale + missing × (weakness
and way in still unknown)`: it is the council's kind weight and, times `draw`, adds to the talk's chance (both 0
  before rules 24). Its last exchange gives ideas through the other member: `{ hint: 'lead' }` (a clue kind still
  unknown, drawn on `${seed}:hint:<index>`, kept in `state.leads`; its clue scenes weigh ×`leadWeight` for the rest of
  the arc), `{ hint: 'timing' }` (strike when the weakness or way in is known, hurry when the scheme is advanced, with a
  draw, else search), or working it through (`lore`): a clue on a critical success, a lead on a success, a day lost on a
  critical failure. Ideas are told in words flavoured by the member's class (lore, tracks, people).
- **Measured** (`campaign.camp.sim.test.ts`, 120 campaigns): personal talks 68% after an event between two members, 36%
  without (was 71% / 33%); councils are 27% of talks when the hunt has stalled for two scenes or more, 11% otherwise.
- **Alternatives**: a fixed "stalled after N scenes" trigger (a threshold the player can feel); hints as numbers or
  chances (never shown).

## R12. The hidden hand (stage 3, rules 25)

- **Decision (who)**: three masterminds are villains with `hand: true` (`since: 25`), each with its own last goal
  (`Goal.hand`), clues, lieutenants, scheme and sign. One is drawn per campaign on `${seed}:hand`; ordinary draws
  (`drawArc`) never take them. The last arc is an ordinary arc whose villain is the mastermind, so nothing new is stored
  (`isFinalArc` reads the villain's flag); links and storage carry it like any arc.
- **Decision (traces)**: a beaten or spared lieutenant, a clue found, a conversation ending warm (not a camp talk) and an
  arc won against a villain may each leave a trace: chance `sources[source] × fade^known` (under 0.95), drawn on
  `${seed}:hand:hint:<index>:<source>`. Five kinds (seal, whisper, double, ledger, rumour), two lines each, told in
  words after what revealed them and listed in the journal ("Someone behind them").
- **Decision (name)**: each new trace may get the hand named: `happens(${seed}:hand:name:<index>, traces, name)`, never
  certain; the narrator tells it (`announce-hand-named`, every voice) and the journal names it.
- **Decision (moves)**: once named, after each adversary move (act changes, "prepare"), one draw under `move` (so never
  more often than the adversary): buy an ally (a side character met turns hostile), turn a known town (standing −1),
  free a beaten lieutenant (escaped), or an agent (the villain's clock +1); told by `announce-hand-<move>`.
- **Decision (last arc)**: once named, each next arc may be the last: `happens(${seed}:hand:final:<n>, traces + arcs
  since the naming, final)`. It opens with `announce-hand-final`; its arc end offers only "End the campaign". Fates
  (`handFateOf`): won → overthrown (bargained → escaped), lost → triumphant, else escaped; never faced → at large
  (named) or unknown (traces only). The epilogue opens with it (`hand.epilogue`).
- **Measured** (`campaign.hand.sim.test.ts`, 80 campaigns up to six arcs, random choices): traces in 95%, named in 65%,
  faced in 47%, moves in 46%; never named without a trace.
- **Alternatives**: a fixed number of traces to name the hand (a threshold the player can feel); a stored "final" flag
  on the arc (a new stored field when the villain already says it).
