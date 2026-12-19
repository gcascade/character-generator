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
