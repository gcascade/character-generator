---

description: "Tasks for spec 018, stage 1: party composition and the core loop"
---

# Tasks: Campaign Mode — Stage 1 (party composition and core loop)

**Input**: Design documents from `/specs/018-campaign-mode/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Scope**: delivery stage 1 of the spec:
- party composition;
- situations with four outcomes and follow-up decisions;
- dire states;
- the narrator and the journal;
- saving and resuming;
- endless arcs with a decisive climax, and retiring the company.

Later stages (time and roads, towns, bosses, recruits, progress, alignment tensions, cast, links, chronicle, records,
epilogues) get their own tasks. Stage-1 data and types MUST NOT block them:
- the optional fields of data-model.md are kept in the types;
- the engine ignores what it does not handle yet.

**Tests**: required by the constitution (principle III): every component gets a test and a story, logic gets unit
tests, and the 1,000-arc simulations start at this stage.

**Organization**: by user story of the spec. Stage 1 covers:

| Story | Topic |
|-------|-------|
| US1 | start and play |
| US1c | four outcomes, dire states |
| US1b | compose the party |
| US1g | reading: typewriter, voice, portraits, journal; partial, no roads yet |
| US4 | resume and list; partial: no links, no chronicle |

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves

## Phase 1: Setup

- [x] T001 Create the campaign types in src/types/campaign.ts from data-model.md:
  - `Campaign`, `Member`, `Arc`, `CampaignState`, `MemberState`, `Decision`, `OptionView`, `Outcome`, `Entry`,
    `DireState`;
  - the content types `Situation`, `Node`, `SceneOption`, `Result`, `Effect`, `Who`, `Villain`, `Goal`, `Tuning`;
  - later-stage fields stay optional;
  - `Outcome` = `'critical-success' | 'success' | 'failure' | 'critical-failure' | 'auto'`;
  - `Campaign.company` holds 1–6 members.
- [x] T002 [P] Add `withSeededRandom(seed, fn)` in src/content/random.ts. It swaps `Math.random` and
  `crypto.getRandomValues` for a `createRandom(seed)` stream while `fn` runs and always restores them (research R13).
  Unit test in src/content/random.test.ts: same seed, same characters from `generateRandomCharacter`; globals restored
  after a throw.
- [x] T003 [P] Add the UI strings for stage 1 to src/data/locales/en/ui.json and src/data/locales/fr/ui.json:
  - `nav.campaign`, `page.campaign`;
  - list, composer, play view, outcome names (`campaign.outcome.<outcome>`), dire state names and hints, breakdown
    sources, journal, retire, arc end, empty states, errors;
  - French typography (narrow no-break spaces) and "Campagne".

## Phase 2: Foundational (content and engine, blocking every story)

- [x] T004 Write the stage-1 content with the Python builder (scratchpad, outside the repo):
  - **Situations**: at least 24, kinds journey, encounter, investigation, social, discovery, rest and twist, mixing
    `party` and `personal` scopes. No cast, no town, no season, no time yet: side characters are unnamed (an old
    ferryman).
  - **Graphs**: each situation is a graph of 1–4 nodes. Each node has 2–3 options, and each option has all four
    outcomes, each with its own text, effects and optional `next` (the bull pattern).
  - **Critical failures**: logical to the situation, sometimes hitting `other` or `all` or the company's standing.
    They set dire states from the three families: body (`deathsDoor`, `gravelyIll`), standing (`outlawed`,
    `swornEnemy`), magic (`cursed`).
  - **Remedies**: at least 6 situations offer them (rest, a healer on the road, amends, a hermit's remedy).
  - **Arcs**: 6 villains, 6 goals and 6 climax situations (decisive scenes, no boss yet).
  - **Narrator lines**: arc opening, arc end, dire state, death, game over, in the classic, epic and sarcastic voices.
  - **Texts**: medium length (a scene in 4–6 sentences, an outcome in 2–3). French rules: neutral phrasing for
    non-binary characters, narrow no-break spaces, `{actor}` never after an elidable word, per-actor selections
    `{{actor:m|f|n}}`.
  - **Files**: ids in src/data/content/campaign.json, texts in src/data/locales/en/campaign.json and
    src/data/locales/fr/campaign.json.
- [x] T005 Load the campaign data in src/content/data.ts. Export `CAMPAIGN` (situations, villains, goals, climaxes,
  tuning) and `CAMPAIGN_TEXTS[locale]`, typed with src/types/campaign.ts.
- [x] T006 [P] Data tests in src/data/campaign.test.ts:
  - both locales have the same keys and placeholders;
  - every option has its four outcomes (or `auto`), and every `next` points to a node of the same situation;
  - every node is reachable from `start`;
  - every effect references an existing dire state, wound, ailment or item;
  - every dire family has at least one remedy situation;
  - at least 24 situations, 6 villains, 6 goals, 6 climaxes;
  - French rules (narrow no-break spaces, no `{actor}` after de/que/le…, neutral non-binary forms);
  - scene texts have 4–6 sentences and outcomes 2–3.
- [x] T007 Create the engine in src/content/campaign.ts (pure, seeded, research R1–R6):
  - **Start**:
    - `startCampaign(company, seed)` returns a `Campaign` with arc 0 (villain and goal drawn from the seed; the first
      arc's place reuses the party's hook when there is one);
    - `startState(campaign)`: skills from `rollSkills` with `${seed}:skills:${memberId}`, items from each member's
      class loadout (`STARTING_ITEMS` via the arena's loadout rules), `tuning.startGold`.
  - **Drawing**:
    - `nextDecision(state)` draws the next situation by weight among those whose `when` and `stages` hold;
    - never twice in an arc, rarer if told in the last two arcs;
    - stages: an arc has 6–12 situations from `${seed}:arc:${n}`, with a twist after the middle and a climax at the
      end.
  - **Who acts**: the best free member by effective value for party situations (ties: least recently featured); the
    named member for personal situations, chosen when drawn (least recently featured among those who fit).
  - **Chance**:
    - `optionView` computes the chance = clamp(skill + difficulty + modifiers) and the breakdown;
    - modifiers: wound −10 on the skills it affects, ailments, dire states (body −10, standing −5 on social skills,
      magic: the worse of two rolls, shown as a note), weakness or trait `bonusFor`, item bonuses;
    - the chance shown is "success or better" = max(chance, 10), capped at 90;
    - `needs` and `cost` set `available` and `reason`.
  - **Resolution**: `resolve(state, choice)` rolls one d100 from the state's stream: 1–10 critical success, 91–100
    critical failure, ≤ chance success, else failure. It applies the outcome's effects, follows `next` or ends the
    situation, and appends an `Entry` to `log`.
  - **Dire states** (research R5): a second critical failure in a situation of the same family while a state of that
    family holds applies the family's worst:
    - body: the targeted member dies, unless an item or passive saves them;
    - standing: the company becomes `hunted`, a very hard state with its own situations, not a game over;
    - magic: the curse takes hold and lowers every skill until cured.

    Remedies remove states, and a dire state never disables a member.
  - **Arc end and game over**:
    - after the climax, the arc ends in victory, bittersweet or defeat by outcome and company state; a decision
      `arcEnd` offers "next arc" or "retire";
    - a new arc keeps the company's state and draws a new villain and goal;
    - game over when no member is free.
  - **Replay**: `replay(campaign)` folds every choice from `startState`, and `step(state, campaign, choice)` advances
    one choice; both are deterministic.
- [x] T008 [P] Text rendering in src/content/campaignText.ts:
  - `renderDecision(state, campaign, locale, voice)` and `renderEntry(entry, ...)` fill `{actor}`, `{other}`,
    `{company}`, `{villain}`, `{place}` and `{item}`, with the arena's per-actor selection rules (reuse
    `fillActorText` helpers from src/content/arenaText.ts);
  - narrator lines use `voiceFor(choice, seed)` from src/content/storedPlayback.ts;
  - no chapter number or length is ever rendered (FR-006e).
- [x] T009 Engine unit tests in src/content/campaign.test.ts:
  - determinism: same campaign and choices, same states;
  - thresholds: mocked rolls 1, 10, 11, chance, chance+1, 90, 91 and 100 give the expected outcomes, and the shown
    chance is clamped to 10–90;
  - each outcome follows its own branch and `next`;
  - who acts, for party and personal situations;
  - breakdown sources for a wound, an ailment, a dire state, a weakness and an item;
  - dire escalation per family, and remedies;
  - a member at death's door still acts;
  - game over only when no member is free;
  - arc end, then a next arc keeping the state;
  - an unknown situation id in stored choices is skipped safely.
- [x] T010 1,000-arc simulations in src/content/campaign.sim.test.ts (split if slow, like the arena's heavy tests):
  - with random choices from seeded companies of 1–6 members;
  - every arc reaches its climax or a game over within 12 situations;
  - the three arc endings all occur, none above 60%;
  - no situation above 30% of arcs (25% is out of reach with 46 situations: 27% measured);
  - no placeholder left in either locale;
  - replaying 1,000 decisions takes under 100 ms (best of three after a warm-up).

## Phase 3: User Story 1b — Compose the party (P1)

**Goal**: build a company of 1–6 members from saved characters and drawn ones; load and save parties.

**Independent test**: compose three saved members and one drawn member, check the balance, save as a party, load a
saved party, swap a member.

- [x] T011 [P] [US1b] Add the composition helpers in src/content/party.ts:
  - `composeParty(characters, alignmentMode)` builds a `Party` with ties, roles and hook through the existing
    `completeParty`;
  - `drawMember(others, constraints, alignmentMode)` draws a member that fits the alignment rule and repeats no first
    name;
  - unit tests in src/content/party.test.ts.
- [x] T012 [US1b] Add `saveComposedParty(party)` (and loading a saved party into the composer) to
  src/contexts/PartyContext.tsx and src/hooks/useParty.ts, with tests in the context test file.
- [x] T013 [P] [US1b] Create src/components/campaign/partyComposer/PartyComposer.tsx per contracts/ui.md:
  - six places, each with a searchable picker of My collection's characters, "Draw", "Remove" and "Replace";
  - "Fill at random", "Load a party" and "Save as a party";
  - live `PartyBalance`, and "Start the campaign" (at least one member);
  - mobile layout: one place per row.
- [x] T014 [P] [US1b] Test src/components/campaign/partyComposer/PartyComposer.test.tsx (picking, drawing,
  filling, loading, saving, start disabled when empty) and story PartyComposer.stories.tsx.

## Phase 4: User Story 1 + 1c — Play: situations, four outcomes, dire states (P1) 🎯 MVP

**Goal**: start a campaign and play situations with their four outcomes, follow-up decisions and dire states; arcs
follow one another.

**Independent test**: start a campaign, play several situations in both languages, reach each outcome, a dire state
and its remedy, an arc end and a next arc.

- [x] T015 [US1] Create src/contexts/CampaignContext.tsx and src/hooks/useCampaign.ts:
  - campaigns list, current campaign and its state (replayed once on load, then stepped);
  - actions `start(company, partyId?)`, `choose(index)`, `retire()`, `remove(id)`;
  - the hook throws without its provider.
  - Add `CampaignProvider` to the app's providers.
- [x] T016 [P] [US1] Create src/components/campaign/companySheet/CompanySheet.tsx:
  - members with portrait, status, wounds, ailments and dire states as `HintChip`s, items, and revealed secret;
  - the company's gold and dire states;
  - folded on phones;
  - test and story.
- [x] T017 [P] [US1c] Create src/components/campaign/chanceBreakdown/ChanceBreakdown.tsx: the chance of success or
  better, its sources and values, and a note for the magic family's worse-of-two roll. Test and story.
- [x] T018 [P] [US1] Create src/components/campaign/decisionPanel/DecisionPanel.tsx:
  - 2–3 option buttons with the approach, the actor, the skill and the chance;
  - each opens a `ChanceBreakdown`;
  - unavailable options are disabled with their reason;
  - test and story.
- [x] T019 [P] [US1c] Create src/components/campaign/outcomeView/OutcomeView.tsx:
  - who acted, the roll against the chance, the outcome with its own colour token and icon (add tokens in
    src/themes/palette.ts and keep src/themes/palette.test.ts green);
  - the told outcome, and the consequences as chips;
  - `aria-live="polite"`;
  - test and story.
- [x] T020 [US1] Create src/pages/campaign/Campaign.tsx with routes in src/routes.tsx:
  - `/campaign`: list and new; `/campaign/new`: the composer; `/campaign/:id`: play.
  - The play view shows a header (arc title, villain, goal; no chapter number), `CompanySheet`, the tale,
    `DecisionPanel`, `OutcomeView` and the arc-end and game-over screens.
  - Add the navigation item in src/components/navigation/drawerMenu/DrawerMenu.tsx, between Arena and My
    collection, with an icon.
- [x] T021 [US1] Page test src/pages/campaign/Campaign.test.tsx:
  - compose and start;
  - play a situation with mocked rolls, see each outcome's text;
  - a follow-up decision;
  - a dire state chip, then its remedy;
  - arc end, then next arc;
  - retire;
  - French texts;
  - no "chapter" number in the page.

## Phase 5: User Story 1g — Reading (P2, the stage-1 part)

**Goal**: the tale types itself in the chosen voice with portraits, and a journal keeps the arc.

**Independent test**: read a situation at each speed and voice, with reduced motion, and open the journal.

- [x] T022 [P] [US1g] Create src/components/campaign/taleView/TaleView.tsx:
  - lines typed with `useTypewriter` (move it from src/components/arena/roundView/ to src/hooks/useTypewriter.ts,
    updating the arena's imports);
  - speed and voice from the arena's playback settings; text at once with reduced motion;
  - portraits of the actor (and of `other` when named);
  - test and story.
- [x] T023 [P] [US1g] Create src/components/campaign/journal/Journal.tsx (the arc's entries rendered, folded, newest
  last), with test and story.
- [x] T024 [US1g] Wire `TaleView`, the voice picker (reuse `NarratorPicker`) and `Journal` into the play view in
  src/pages/campaign/Campaign.tsx, and extend the page test.

## Phase 6: User Story 4 — Save, resume and list (P2, the stage-1 part)

**Goal**: several campaigns kept in the browser, resumed at the same decision.

**Independent test**: play part of a campaign, reload, resume; keep two campaigns and switch; delete one.

- [x] T025 [US4] Create src/content/storedCampaigns.ts:
  - zod schema for `{ version: 1, campaigns, npcUse }` and for each `Campaign`, field by field;
  - an invalid campaign is dropped, unknown situation, villain or goal ids are repaired from the seed;
  - at most 20 campaigns;
  - `parseStoredCampaigns`, `saveCampaigns`.

  Load and save in `CampaignProvider` (lazy `useState` initializer, effect on change).
- [x] T026 [P] [US4] Tests in src/content/storedCampaigns.test.ts: round trip, invalid entries dropped, unknown ids
  repaired, replay after reload gives the same state.
- [x] T027 [P] [US4] Create src/components/campaign/campaignList/CampaignList.tsx:
  - each campaign shows its title (the current arc's), company portraits, the date of the last play, a status
    (in progress, retired, game over) and "Resume" and "Delete" (two-click confirmation);
  - empty state;
  - uses `CardGrid`;
  - test and story.

## Phase 7: Polish

- [x] T028 Update CLAUDE.md: a Campaign section (spec 018, stage 1) covering types, engine, data, storage key
  `campaigns`, outcome thresholds, dire families, `withSeededRandom` and the moved `useTypewriter`.
- [ ] T029 Run `npm run test:run`, `npm run typecheck`, `npm run lint` and `npm run build`. Walk through quickstart.md
  (stage-1 items) with screenshots at 1280 px and 390 px in EN and FR.

## Dependencies

- Phase 1 → Phase 2 (T004 content before T005–T010; T007 before T008–T010).
- US1b (Phase 3) depends on Phase 1 only and can run alongside Phase 2.
- US1/US1c (Phase 4) depend on Phase 2 and on US1b (start from a composed party).
- US1g and US4 depend on Phase 4.

## Parallel examples

- After T001: T002, T003 and T011 (different files).
- After T007: T008, T009 and T010.
- In Phase 4: T016, T017, T018 and T019 (separate components).

## Implementation strategy

- Ship stage 1 as one pull request once Phases 1–7 are done: it is the first playable campaign.
- If the diff grows too large, split it after Phase 4 (engine and play view) and land reading and storage in a second
  pull request.
- Later stages each get a tasks section appended to this file before they start.
