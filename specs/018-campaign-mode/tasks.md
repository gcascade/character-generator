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
- [x] T029 Run `npm run test:run`, `npm run typecheck`, `npm run lint` and `npm run build`. Walk through quickstart.md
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

---

# Tasks: Campaign Mode — Stage 2 (time and roads)

**Scope**: delivery stage 2 of the spec, "Time: days, seasons, supplies, fatigue, the villain's advance, roads and
named places":
- US1d (all of it);
- the roads part of US1g: crossroads with 2–3 destinations, recurring named places, no map;
- FR-006g, FR-006j, research R7 and R8.

Towns and their buildings (R9, stage 3) stay out. `town` can appear as a destination kind, but it leads to ordinary
situations of that kind, with no buildings.

**Already in place from stage 1**:
- state: `day` (starts at 1), `supplies` (`startSupplies`), and `fatigue` per member (0–5, −5 per level in
  `skillBreakdown`);
- effects: `days`, `supplies`, `fatigue`, `rest`;
- types: `Campaign.startSeason?`, `Situation.places` / `seasons`, `needs.season`, `Arc.placeId?`, `PlaceKind`;
- the header already shows the day.

**Stage-2 rules (from R7 and R8, fixed here so that implementation has no open choice)**:
- **Date and seasons**:
  - season = `(startSeason + floor((day − 1) / seasonDays)) mod 4`, with `seasonDays` = 90;
  - the seasons are spring, summer, autumn and winter;
  - `startSeason` is drawn from `${seed}:season` when the campaign starts;
  - older campaigns without it get the same draw on load.
- **Supplies**:
  - every day passed (a `days` effect, a travel time, a cost) costs one supply per free member;
  - supplies never go below 0.
- **Hunger**:
  - each day without food raises every free member's `hunger` by 1;
  - from 2, a hunger modifier of −5 per level over 1 applies to all skills (source `hunger`, shown in the breakdown);
  - from 4, each further day gives the `exhausted` ailment, then `gravelyIll` (body family, so escalation applies);
  - eating (a `supplies` gain that leaves supplies > 0, or a `rest` with supplies) resets hunger to 0;
  - situations with `when.noSupplies` (hunting, foraging, begging) weigh ×3 while supplies are 0.
- **Fatigue**:
  - +1 per travel day over 2 in one go, and +1 after a fight (option skill `melee` or `ranged` that ends in failure
    or critical failure), on top of the existing `fatigue` effects;
  - `rest` clears it, as in stage 1.
- **Villain clock**:
  - `villainClock` = days spent in the arc, plus `{ villain: n }` effects;
  - each threshold of `tuning.villainDays` (e.g. `[12, 24, 36]`) passed once tells an `announce-villain-<n>` narrator
    line (a journal entry, no decision) and adds −5 per threshold to the climax's options (source `villain`);
  - an arc whose climax starts before the first threshold gives a reward (`tuning.swiftReward`: gold and
    reputation +1, told by `announce-swift`).
- **Crossroads**:
  - between two situations (not inside one, not before the climax, and not twice in a row), a crossroads decision
    comes up with probability `tuning.crossroadsChance` (≈ 0.6), seeded by `${seed}:road:${arc}:${turn}`;
  - it offers 2–3 destinations of distinct kinds (never the current place's kind twice), sometimes a known place of
    the arc (≈ 1 in 3 when one exists);
  - each option has `cost.days` (1–4 by kind), a danger hint (`low` | `medium` | `high`, from the kind's weight of
    encounter situations), the kind and the place name;
  - choosing moves `state.place`, adds it to `state.places` if new, applies the days, and draws the next situation
    among those whose `places` include the kind (or that have no `places`).
- **Place names**:
  - drawn from per-kind name parts in the locale texts (`places.<kind>.first` / `.second`, or full names);
  - stored in the state as part indexes, so they render in both languages;
  - seeded by `${seed}:place:${arc}:${n}`;
  - arc 0's first place comes from the party hook's place when it has one (`Arc.placeId`).
- **Seasons in situations**:
  - `seasons` restricts a situation;
  - `bonusFor` with a season id (`season.winter`) is applied as a modifier with source `season`;
  - `needs.season` greys an option out with a reason.

Every rule is a pure function of the state and seeded streams, so `replay` stays exact. Choices at a crossroads are
recorded in `choices` like any other decision.

**Tests**: as for stage 1. Unit tests for the engine, a test and a story per changed component, and the 1,000-arc
simulations extended to check time.

| Story | Topic |
|-------|-------|
| US1d | time: date, seasons, supplies, hunger, fatigue, the villain's clock |
| US1g | roads: crossroads, named places (stage-2 part) |

## Phase 8: Setup (stage 2)

- [x] T030 Add the stage-2 tuning to `src/data/content/campaign.json` and its type in `src/types/campaign.ts`:
  - `seasonDays` (90), `villainDays`, `swiftReward`, `crossroadsChance`, `hungerFrom` (2), `starveFrom` (4);
  - `travel` days per `PlaceKind` (min–max);
  - `danger` per kind.
- [x] T031 [P] Add the stage-2 types to `src/types/campaign.ts`:
  - `Season` (`'spring' | 'summer' | 'autumn' | 'winter'`) and `Place` (`{ id; kind; name: number[] }`);
  - state fields `place`, `places`, `villainClock` and `thresholds` (passed), and member `hunger`;
  - the `crossroads` `Decision` and its option view (`destination: { kind; placeId; known }`, `cost.days`,
    `danger`);
  - `Entry` kinds `crossroads` and `announcement` (narrator id).
- [x] T032 [P] Add the UI strings to `src/data/locales/{en,fr}/ui.json`:
  - the date (`campaign.date`: day and season);
  - season names, hunger (chip and hint), the `hunger` / `season` / `villain` breakdown sources;
  - danger hints, destination kinds, travel time ("{days} days" / "1 day");
  - the crossroads prompt, "known place", "out of season" reasons, and the supplies chip as days of food.

## Phase 9: Foundational (stage 2)

**Blocks every story of stage 2.**

- [x] T033 Write the stage-2 content in the Python builder (scratchpad `campaign/`, new `s10.py`…) and rebuild
  `src/data/content/campaign.json` and `src/data/locales/{en,fr}/campaign.json`:
  - place name parts per kind (8 kinds, ≥ 12 names or parts each, no names from existing settings);
  - `places` on the existing situations where they fit;
  - ≥ 16 new road situations spread over the kinds;
  - ≥ 8 seasonal situations (≥ 2 per season) and seasonal `bonusFor` on ≥ 10 options;
  - ≥ 4 `noSupplies` situations (hunt, forage, fish, beg);
  - ≥ 3 rest situations (camp, inn, shelter) with `rest` and costs;
  - crossroads texts (prompt per current kind, destination lines);
  - narrator lines `announce-villain-1..3`, `announce-swift`, `announce-hungry`, `announce-season-<id>` in every
    voice;
  - French rules as in stage 1 (U+202F, no `{place}` after de/à/le…: place names carry their own article form).
- [x] T034 Extend `src/data/campaign.test.ts`:
  - place parts exist per kind and locale with the same counts;
  - every `seasons`, `places`, `bonusFor` season id and `needs.season` is known;
  - every kind has ≥ 2 situations reachable at every stage that is not the climax;
  - narrator lines exist in every voice;
  - French rules hold for `{place}` and `{season}`.
- [x] T035 Add the calendar to `src/content/campaign.ts`:
  - `seasonOf(campaign, day)`;
  - `startSeason` drawn in `startCampaign`, and filled for older campaigns in `src/content/storedCampaigns.ts`
    (optional in zod, seeded fill);
  - one `passDays(state, campaign, days)` used by every `days` effect and travel cost. It handles supplies, hunger,
    starvation, the villain's clock and threshold announcements, and returns the entries to log.
- [x] T036 Add hunger and seasons to `skillBreakdown` in `src/content/campaign.ts`:
  - the `hunger` modifier (per T030 thresholds);
  - the `season` modifier from `bonusFor`;
  - the `villain` modifier on climax options;
  - `needs.season` availability with a reason;
  - the `seasons` filter and the `noSupplies` weight in `fits` / the situation draw. Keep the `BY_STAGE` fast path,
    so replay stays under 100 ms.
- [x] T037 Add places and crossroads to `src/content/campaign.ts`:
  - `placeName` draws, with the first place from the hook;
  - `crossroadsFor(state, campaign)` builds 2–3 destinations (distinct kinds, known places, days, danger);
  - the step that resolves a crossroads choice;
  - `places` used as a filter (with a fallback to place-free situations when none fits);
  - crossroads inserted between situations per the rules above.
- [x] T038 Add `renderPlace` and the crossroads and announcement rendering to `src/content/campaignText.ts`:
  - `{place}` and `{season}` placeholders;
  - `renderDecision` for `crossroads` (options labelled with kind, name, days, danger);
  - `renderEntry` for crossroads and announcement entries.

## Phase 10: User Story 1d — time (Priority: P2)

**Goal**: days pass, seasons turn, food runs out, the company tires, and the villain does not wait.

**Independent test**:
- play an arc and watch the date and supplies drop;
- starve the company and see the hunger modifier, then the ailments, then recovery after eating;
- tire a member and see the fatigue modifier until a rest;
- see a seasonal situation only in its season;
- dawdle past the villain's thresholds and see the announcements and a harder climax, or finish early and get the
  reward.

- [x] T039 [P] [US1d] Engine tests in `src/content/campaign.test.ts`:
  - season from day and start (wraps after 360 days);
  - supplies drop by free members per day;
  - hunger rises at 0 supplies, shows in the breakdown, brings `exhausted` then `gravelyIll`, and resets on eating;
  - travel and failed fights add fatigue, and rest clears it;
  - seasonal filter and `bonusFor`, `needs.season` reason;
  - villain thresholds tell once each and weigh on the climax;
  - the swift reward;
  - replay still equals play.
- [x] T040 [P] [US1d] Extend `src/content/campaign.sim.test.ts`:
  - every arc's days are > 0 and its supplies never negative;
  - ≥ 1 % of arcs see hunger and ≥ 5 % pass a villain threshold, but ≤ 50 % reach the last one;
  - every season is played somewhere;
  - the swift reward happens and stays below 40 %;
  - endings still within 60 %;
  - replay of 1,000 decisions still under 100 ms.
- [x] T041 [US1d] Show the date as day and season in the page header in `src/pages/campaign/Campaign.tsx`:
  - never a chapter number or an arc length;
  - update `src/pages/campaign/Campaign.test.tsx`.
- [x] T042 [P] [US1d] Show time in `src/components/campaign/companySheet/CompanySheet.tsx`, with its test and story:
  - hunger chips with a hint;
  - supplies as days of food for the free members;
  - fatigue already shown.
- [x] T043 [P] [US1d] Add the `hunger`, `season` and `villain` sources to
  `src/components/campaign/chanceBreakdown/ChanceBreakdown.tsx`, with its test and story.
- [x] T044 [P] [US1d] Show the days and supplies chips in `src/components/campaign/outcomeView/OutcomeView.tsx`
  (hunger and starvation consequences, season reason for greyed options in
  `src/components/campaign/decisionPanel/DecisionPanel.tsx`), with tests and stories.
- [x] T045 [P] [US1d] Show announcement entries (villain advance, swift, hunger, new season) in
  `src/components/campaign/taleView/TaleView.tsx` and `src/components/campaign/journal/Journal.tsx`, typed like
  narrator lines, with tests and stories.

## Phase 11: User Story 1g — roads (Priority: P2, stage-2 part)

**Goal**: the company often chooses where to go next; places have names and come back.

**Independent test**:
- reach a crossroads, see 2–3 destinations with kind, travel time and danger, and pick one;
- the next situation fits that kind;
- a named place met earlier in the arc is offered again by name.

- [x] T046 [P] [US1g] Engine tests in `src/content/campaign.test.ts`:
  - crossroads appear between situations only, never twice in a row nor before the climax;
  - 2–3 distinct kinds, days within the kind's range;
  - the chosen kind filters the next situation;
  - known places come back with the same name in both locales;
  - arc 0 starts at the hook's place;
  - unknown place ids in stored data are redrawn.
- [x] T047 [P] [US1g] Extend `src/content/campaign.sim.test.ts`:
  - ≥ 1 crossroads in ≥ 80 % of arcs;
  - every place kind visited;
  - no placeholder in crossroads texts;
  - no arc stuck (a situation always fits after a crossroads).
- [x] T048 [US1g] Render crossroads in `src/components/campaign/decisionPanel/DecisionPanel.tsx`:
  - one card per destination: kind icon (MUI named imports), place name, "known place" mark, travel time and danger
    hint (`HintChip`);
  - no chance or roll, and keyboard reachable;
  - test and story (`test/stubs/Campaign.stubs.ts` gets a `crossroadsCampaign()`).
- [x] T049 [P] [US1g] Show the current place (name and kind) under the date in `src/pages/campaign/Campaign.tsx` and
  in `src/components/campaign/journal/Journal.tsx` entries (the road taken), with tests.

## Phase 12: Polish (stage 2)

- [x] T050 [P] Update CLAUDE.md ("Campaign (spec 018, stage 2)"): calendar, supplies and hunger, fatigue, the
  villain's clock, crossroads and place names, the seeds (`${seed}:season`, `:road:`, `:place:`).
- [x] T051 [P] Check the `quickstart.md` stage-2 scenario by hand: choose roads, watch days and supplies, rest.
  Take screenshots in EN and FR at 1280 and 390 px (crossroads, hungry company, villain announcement).
- [x] T052 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build` and the Storybook build.
  Check the palette contrast test if a colour was added (danger chips use existing tokens).
- [x] T053 Mark T030–T052 done here and open the pull request.

## Dependencies (stage 2)

- T030 and T031 come before everything else. T032 runs alongside them.
- T033 (content) needs T030 and T031. T034 needs T033.
- T035 → T036 → T037 → T038: they touch the same engine file in that order.
- US1d (T039–T045) needs T035, T036 and T038.
- US1g (T046–T049) needs T037 and T038. The two stories can then run side by side, except T041 and T049 (same page)
  and T044 and T048 (same panel), which go one after the other.

## Parallel examples (stage 2)

- At the start: T031 and T032.
- After T038: T039, T040, T042, T043, T045, T046 and T047.

## Implementation strategy (stage 2)

- One pull request once T030–T053 are done.
- If it grows too large, land US1d first (time, without crossroads: situations still drawn as in stage 1), then US1g.
- Tuning (thresholds, chances) is checked with the simulations before the UI work, so balance changes stay in
  `campaign.json`.

## Implementation notes (stage 2)

Balance was set with the simulations (500 campaigns of two arcs, random choices), and changed a few rules above:
- **Starving** gives `exhausted`, then `sick`, every other day from `starveFrom` (5). It never gives `gravelyIll`:
  that made hunger the first cause of death. The hunger penalty stops at −20.
- **Days**:
  - a situation takes no day of its own (`situationDays` 0): days come from roads and `days` effects;
  - arcs start 20 days apart (`arcGapDays`), with at least 10 days of food per member (`restockDays`).
- **The villain's clock** is `[8, 13, 18]` days, which gives these shares of arcs:

  | Event | Arcs |
  |-------|------|
  | first threshold passed | 69 % |
  | last threshold passed | 9 % |
  | swift reward | 31 % |
  | hunger | 31 % |
- **Place names** are whole names per kind, 12 per kind. French names carry their article, so `{place}` never follows
  à or de.
- **Place-free situations**:
  - place-free twists (`intercepted-letter`, `old-face`) weigh 0.35, so they do not crowd every place;
  - situations that fit the current place weigh ×1.5.

---

# Tasks: Campaign Mode — Stage 3 (towns)

**Scope**: delivery stage 3 of the spec, "Towns and their buildings":
- US1e (all of it);
- FR-006h, research R9.

**Out of scope** (stage 4): recruits at the tavern, the blacksmith's item passives beyond skill bonuses, errands
(splitting the company in town). The tavern and the notable buildings do not offer recruits yet.

**Already in place from stages 1 and 2**:
- `town` is a place kind with 12 names per locale, reached through crossroads;
- `gold`, `reputation`, `supplies`, `rumours` (with `when.rumour` and the `rumour` effect) and member `items`
  (arena item ids, with `bonuses`) exist in the state;
- the dire states `outlawed`, `swornEnemy` and `hunted`, and the `cure` effect;
- situations placed in towns (`tavern-brawl`, `market-day`, `pickpocket`…).

**Stage-3 rules (from R9, fixed here so that implementation has no open choice)**:
- **Entering a town**:
  - choosing a crossroads destination of kind `town` opens a `town` decision instead of drawing a situation;
  - the first decision of an arc stays a situation, even when the arc starts in a town;
  - a town visit is not a situation: it does not count toward the arc's `turn` or `length`, and it is not a
    crossroads (the "never twice in a row" rule ignores it).
- **The town**:
  - each town name has a fixed size and a fixed list of buildings in `campaign.json` (`towns`, one entry per name
    index), so a town that comes back has the same buildings, in both languages;
  - sizes are `village`, `town` and `city` (4, 5 and 3 of the 12 names); the size sets the merchant's stock and the
    town's description, not its buildings;
  - buildings vary from town to town (maintainer feedback): any of `merchant`, `blacksmith`, `healer`, `temple`,
    `tavern`, and the notable `library`, `mageTower`, `guildHall`, `stables`, `arena` and `shrine`. A village has
    2–4 buildings, a town 4–6, a city 6–8. Every town has a tavern or a merchant, every core building is missing
    from at least two towns, and at least one town has neither healer nor temple;
  - the town decision lists the buildings in that order (core buildings first), then "Leave the town".
- **Buildings and services**:
  - choosing a building opens a `service` decision: its services (each with its price and availability), then
    "Back to the town";
  - a service applies its effects at once, logs a `service` entry, and returns to the same building's decision,
    so the user can buy several things;
  - "Leave the town" logs a `town` entry and draws the next situation, as after a crossroads (place `town`).
- **Merchant**:
  - sells supplies by 5 rations (`tuning.supplyPack`, price 5);
  - its stock is 4 items in a village, 5 in a town and 6 in a city, drawn from `STARTING_ITEMS` by
    `${seed}:stock:${arc}:${place.name}`, so the stock stays the same during an arc. A city adds 1 rare item;
  - an item bought goes to the free member who gains the most from it (the highest skill it boosts; ties in company
    order) among those carrying fewer than `MAX_ITEMS` (3). With nobody able to carry it, the option is greyed out
    (reason `full`);
  - it buys one item per distinct item carried by a free member, at half its base price, rounded down.
- **Prices**:
  - base prices are in `campaign.json` (`prices`: one per item id, and one per service);
  - the price shown is `round(base × (1 − 0.05 × reputation))`, at least 1;
  - it is ×1.5 while the company is `outlawed` or `hunted`;
  - an option the company cannot afford is greyed out (reason `gold`).
- **Blacksmith**:
  - improves a weapon or a protection carried by a free member, by one level, up to level 2;
  - each level adds +3 to the item's skill (`forge`: item id → skill in `campaign.json`, for every weapon and
    protection, bonuses or not). The breakdown shows it as part of the item's modifier (`item.<id>`);
  - levels live in `MemberState.upgrades` (item id → level). A level is dropped when the member no longer carries
    the item;
  - the price is `forgePrice × level reached` (`tuning.forgePrice`, 15);
  - it forges a rare item when a free member carries both items of an arena `craft` recipe (`craft.from`): both are
    replaced by `craft.to`, for `tuning.craftPrice` (40).
- **Healer and temple**:
  - the healer and the temple both cure a wound (10), an ailment (8), `deathsDoor` or `gravelyIll` (30);
  - one option per cure available in the company, naming the member;
  - only the temple lifts `cursed` (40);
  - the temple refuses an `outlawed` company (reason `outlawed`); the healer does not.
- **Tavern**:
  - **Rest**: `tuning.innPrice` per free member (3). It takes 1 day (through `passDays`), feeds everyone without
    using supplies, and clears fatigue;
  - **Listen to rumours**: 5 gold. It adds a rumour (from `rumours` in `campaign.json`, drawn by
    `${seed}:rumour:${index}` among those not yet heard), which unlocks the situations whose `when.rumour` names it.
    Those situations weigh ×3 and drop the rumour once told;
  - with no rumour left to hear, the option is greyed out (reason `rumours`).
- **Notable buildings**:
  - **library**: a rumour (as the tavern, 3 gold) and a study service: +5 on the next `lore` test (company flag
    `studied`, used once, source `study`);
  - **mageTower**: lifts `cursed` (35) and sells 1 rare magic item (`item-panacea`, `item-fire-bomb`… drawn like the
    stock);
  - **guildHall**: buys at full price (instead of half), and sells `item-map` and `item-rope`;
  - **stables**: a cart (12 gold): the next road takes 1 day fewer, at least 1 (company flag `cart`);
  - **arena**: a prize fight (its own situation);
  - **shrine**: a blessing (6 gold): +5 on the next test of every free member's (company flag `blessed`, source
    `blessing`) and cures `exhausted`.
- **Building situations**:
  - entering a building starts one of its situations with probability `tuning.buildingSituationChance` (0.25),
    seeded by `${seed}:visit:${index}`, at most once per building per visit;
  - when that situation ends, the company comes back to the town decision (`state.town` keeps the visit);
  - the arena's prize fight is an option, not a chance.
- **Hunted and sworn enemies**: entering a town while `hunted` starts a guard situation (`town-guards`) with
  probability 0.5 before the town decision.
- **New state**:
  - `state.town` holds the visit: `{ place, building?, visit }` (visit = how many town visits in the campaign);
  - `state.flags` holds `cart`, `studied` and `blessed`;
  - `MemberState.upgrades`.
  Everything stays recomputed from the choices, so `replay` stays exact.

**Tests**: as in stages 1 and 2. Unit tests for the engine, a test and a story per changed component, and the
1,000-arc simulations extended to towns. In the simulations, a random policy in towns leaves with probability 1/3
at each town or building decision, so visits end.

| Story | Topic |
|-------|-------|
| US1e | towns: buildings, services, prices, rumours, building situations |

## Phase 13: Setup (stage 3)

- [x] T054 Add the stage-3 tuning and data shapes to `src/data/content/campaign.json` and `src/types/campaign.ts`:
  - `supplyPack`, `forgePrice`, `craftPrice`, `innPrice` and `buildingSituationChance` in the tuning;
  - `prices` (item id or service id → base gold);
  - `forge` (item id → skill);
  - `towns` (per name index: `size`, `buildings`);
  - `buildings` (kind → `services` and `situations`);
  - `rumours` (ids).
- [x] T055 [P] Add the stage-3 types to `src/types/campaign.ts`:
  - `TownSize`, `BuildingKind` (`merchant`, `blacksmith`, `healer`, `temple`, `tavern`, and the six notable ones),
    and `ServiceKind`;
  - the `town` and `service` `Decision`s. Their option views carry `building`, `service`, `item`, `member` and
    `price`, plus the reasons `gold`, `full`, `outlawed` and `rumours`;
  - `Entry` kinds `town` and `service`;
  - the `AppliedEffect`s `bought`, `sold`, `upgraded`, `forged` and `flag`;
  - `CampaignState.town` and `flags`, and `MemberState.upgrades`.
- [x] T056 [P] Add the UI strings to `src/data/locales/{en,fr}/ui.json`:
  - town sizes and building names;
  - service labels (with `{item}`, `{member}` and `{level}`), the price chip and "Back to the town" / "Leave the
    town";
  - the new reasons and flags (cart, studied, blessed) with hints;
  - the breakdown sources `study` and `blessing`;
  - the effect chips (bought, sold, upgraded, forged).

## Phase 14: Foundational (stage 3)

**Blocks the story.**

- [x] T057 Write the stage-3 content in the Python builder (scratchpad `campaign/`, new `s14.py`, `meta3.py`…) and
  rebuild `src/data/content/campaign.json` and `src/data/locales/{en,fr}/campaign.json`:
  - the 12 towns' sizes and buildings, and a description per size and per town;
  - building texts: a short scene when entering each building kind, varied by size, in every narrator voice;
  - building situations: ≥ 2 per core building (tavern brawl, card game, a thief at the market, a forged blade, a
    false healer…) and 1 per notable building (the arena's prize fight among them), with `town-guards`. Reuse the
    existing town situations where they fit;
  - ≥ 10 rumours, each with its tavern text and a situation it unlocks (`when.rumour`), spread over the place kinds
    and stages;
  - service texts for the outcome view ("{member} has the blade reforged…");
  - the same French rules as before.
- [x] T058 Extend `src/data/campaign.test.ts`:
  - every town name index has a size and known buildings, with 4/5/3 sizes and the variety rules above;
  - every building and service has texts in both locales;
  - every price, `forge` item and rumour is known, and each rumour unlocks a situation;
  - building situations exist and are placed in towns;
  - French rules hold for the new texts.
- [x] T059 Add towns to `src/content/campaign.ts`:
  - `townOf(place)` gives the size and buildings;
  - `townDecision(state, campaign)`, `serviceDecision(state, campaign, building)`, `priceOf(state, base)`,
    `stockOf(campaign, state)` and the receiver rule for bought items;
  - the steps that resolve a town choice, a service and "back" / "leave";
  - arrival through a crossroads to a town opens the town;
  - the `hunted` guards;
  - building situations come back to the town when they end. Keep replay under 100 ms.
- [x] T060 Add the services' effects to `src/content/campaign.ts`:
  - buy and sell; upgrade and forge (`upgrades`, with `item.<id>` modifiers raised by 3 per level);
  - cures and the temple's refusal;
  - inn rest through `passDays`;
  - rumours (heard, ×3, dropped once told);
  - flags `cart`, `studied` and `blessed` read by the travel days and `skillBreakdown` (sources `study` and
    `blessing`) and cleared once used.
- [x] T061 Render towns in `src/content/campaignText.ts`:
  - `renderDecision` for `town` (scene text by size and town, building labels) and `service` (entering text,
    labels with price, item and member);
  - `renderEntry` for `town` and `service` entries.

## Phase 15: User Story 1e — Towns (Priority: P2)

**Goal**: towns give gold its use, make rest and healing a choice, and anchor the story in places.

**Independent test**:
- reach a town through a crossroads, see its buildings, and leave;
- buy an item and see it on the member who gains most, and gold go down by the price shown; sell it back for half;
- improve a weapon at the blacksmith and see the bonus rise in the breakdown;
- heal a member at death's door at the temple; see the temple refuse an outlawed company;
- listen to a rumour at the tavern and meet its situation later in the arc;
- come back to the same town and find the same buildings.

- [x] T062 [P] [US1e] Engine tests in `src/content/campaign.town.test.ts`:
  - a crossroads to a town opens the town decision, and leaving draws a situation;
  - each town's own buildings (a town without a temple offers none);
  - a returning town keeps its buildings, and the stock stays the same during an arc;
  - prices change with reputation and the outlawed/hunted factor;
  - the receiver rule, `full` and `gold` reasons;
  - selling (half price, full at the guild hall);
  - upgrades: +3 per level, max 2, dropped with the item. Forging replaces both items;
  - cures, the temple's refusal, the mage tower;
  - inn rest takes a day and feeds without supplies;
  - rumours unlock their situation (weighted ×3, dropped once told);
  - flags apply once;
  - building situations return to the town;
  - town visits do not count as turns;
  - replay equals play.
- [x] T063 [P] [US1e] Extend `src/content/campaign.sim.test.ts`:
  - towns are visited in ≥ 30 % of arcs and every building kind is entered;
  - gold is spent in ≥ 50 % of visits;
  - no arc gets stuck in a town;
  - no placeholder in town or service texts;
  - endings still within 60 % and situations still within 30 %;
  - replay of 1,000 decisions still under 100 ms.
- [x] T064 [US1e] Render the town and service decisions in
  `src/components/campaign/decisionPanel/DecisionPanel.tsx`:
  - building cards with icons (MUI named imports) and the town's size;
  - service rows with a price chip (`HintChip`) and greyed reasons;
  - "Back" and "Leave" buttons, all keyboard reachable;
  - test and story (`townCampaign()` in `test/stubs/Campaign.stubs.ts`).
- [x] T065 [P] [US1e] Show service results in `src/components/campaign/outcomeView/OutcomeView.tsx`:
  - bought, sold, upgraded, forged, cured, rested and the gold spent;
  - no roll row;
  - test and story.
- [x] T066 [P] [US1e] Show upgrade levels on items and the flags (cart, studied, blessed) in
  `src/components/campaign/companySheet/CompanySheet.tsx`, and the sources `study` and `blessing` in
  `src/components/campaign/chanceBreakdown/ChanceBreakdown.tsx`, with tests and stories.
- [x] T067 [P] [US1e] Show `town` and `service` entries in `src/components/campaign/journal/Journal.tsx`, with its
  test and story.
- [x] T068 [US1e] Show the town in the page header and tale in `src/pages/campaign/Campaign.tsx`:
  - the town's name and size, and the building entered;
  - update `src/pages/campaign/Campaign.test.tsx` with a page test that enters a town, buys something and leaves.

## Phase 16: Polish (stage 3)

- [x] T069 [P] Update CLAUDE.md with a section "Campaign stage 3: towns (spec 018)":
  - towns, buildings, services, prices, rumours and flags;
  - the seeds `:stock:`, `:visit:` and `:rumour:`.
- [x] T070 [P] Check the `quickstart.md` stage-3 scenario by hand. Take screenshots in EN and FR at 1280 and
  390 px (town, merchant, blacksmith, temple).
- [x] T071 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build` and the Storybook build.
- [x] T072 Mark T054–T071 done here and open the pull request.

## Dependencies (stage 3)

- T054 and T055 come first. T056 runs alongside them.
- T057 (content) needs T054. T058 needs T057.
- T059 → T060 → T061 go in this order, because they touch the same engine file.
- The story tasks (T062–T068) need T061:
  - T062, T063, T065, T066 and T067 can run side by side;
  - T064 comes before T068, because the page test uses the panel.

## Parallel examples (stage 3)

- At the start: T055 and T056.
- After T061: T062, T063, T065, T066 and T067.

## Implementation strategy (stage 3)

- One pull request once T054–T072 are done.
- Set prices with the simulations before the UI work. Gold at arrival should afford a cure or an item, but not
  everything; balance changes stay in `campaign.json`.

### Stage-3 implementation notes

- The inn also applies the `rest` effect (fatigue cleared), on top of a fed day that uses no supplies.
- Building enter texts have no narrator voices: they are scene texts, told once per visit (the page does not type them
  again after each purchase, nor the town's description after "Back to the town").
- Ailments now expire on `state.clock` (decisions outside towns), so shopping does not cure or prolong them.
- The random-play simulation spends gold in about a third of the visits; the target was lowered to 25%.

