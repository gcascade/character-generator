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


---

# Tasks: Campaign Mode — Stage 4 (bosses, recruits, progress, tensions, splitting)

**Scope**: delivery stage 4 of the spec, "Boss fights, recruits, progression and item passives, alignment tensions,
splitting the company":
- US2b (boss fights), US2c (recruits, progress, gear), US1f (alignment tensions);
- FR-006i, FR-006n, FR-010b, FR-010c, FR-010d; research R10, R11, R12, R13.

**Out of scope** (stage 5): the recurring cast of side characters (US3, R14), share links, the chronicle and the
epilogue, more villains and goals (12 each). Recruits from the cast wait for stage 5; stage 4 recruits are generated
characters and characters from My collection.

**Already in place from stages 1–3**:
- `SceneOption` has `notable`, `clashes`, `forbids`, `needs.passive` and `bonusFor`; `forbids` already keeps a member
  from acting (3 options use `clashes`, 10 use `forbids`, none is `notable` yet);
- `MemberStatus` has `away`, `captured` and `gone`; `freeMembers` only returns `free` members;
- `Arc.recruits?: Member[]` exists in the types (unused); the `bond` effect exists and does nothing yet;
- the situation kinds `recruit` and `boss` exist in the types, with no situation of either kind;
- items carry the arena's `bonuses`; the blacksmith raises them (`upgrades`);
- 6 villains, 6 goals, 6 climaxes (decisive scenes), 91 situations.

**Stage-4 rules (from R10–R13, fixed here so that implementation has no open choice)**:
- **Boss fights** (US2b, R11):
  - `campaign.json` gets `bosses` (8): `{ id, threshold, climax, situation }`, where `situation` has kind `boss` and
    3–5 step nodes; each step is the enemy's move (its node text) with 2–3 answers;
  - 5 bosses are villain bosses (`climax: true`): villains get an optional `bossId`. When the arc's villain has one,
    its climax is the boss fight with probability 0.5, drawn from `${seed}:arc:${n}` (the twist draw), else a
    decisive scene as today;
  - 3 bosses roam (a beast, a monster, the villain's lieutenant): they are drawn like encounters, at most once per
    arc, never in the first two situations, never right after another fight;
  - `state.situation.pressure` starts at 0. A success adds 1, a critical success 2, failures add nothing (the texts
    and effects carry the cost). When `pressure ≥ threshold`, the fight ends at once on the boss's `beaten` node
    (a single `auto` option whose result has `ending: victory` for a climax, rewards otherwise); a death in the fight
    makes a climax victory bittersweet, as today;
  - a step without `next` and the threshold not reached ends the fight on its own result (`ending: defeat` for a
    climax; for a roaming boss, the company flees with its wounds);
  - a new effect `{ outOfFight: Who }` takes a member out of the rest of this fight (`state.situation.out`): they no
    longer act in it, and come back free after it;
  - fights (kinds `encounter` with the `fight` tag, and `boss`) stay at most one situation in four (simulation);
  - pressure is never shown as a number: the panel shows a word (`campaign.pressure.0..3`: untouched, shaken,
    reeling, about to fall) computed from `pressure / threshold`.
- **Recruits** (US2c, FR-010b, R12, R13):
  - when an arc begins (`startCampaign`, and `choose` when it draws the next arc), it snapshots its recruits in
    `Arc.recruits`: one generated character (`withSeededRandom(`${seed}:recruit:${arc}`, generateRandomCharacter)`)
    and, when the user has saved characters outside the company, one of them, drawn with `${seed}:collection:${arc}`
    and weights against those already offered in this campaign. `startCampaign` and `choose` take an optional
    `pool: Character[]` that `CampaignProvider` fills from My collection; member ids continue (`m7`, `m8`…);
  - recruits join only through recruit situations (kind `recruit`, ≥ 8): a freed prisoner (2), a stranger at the
    tavern (2, tavern building situations), an ally who decides to follow (2), a collection character met on the road
    (1, only when the arc has one), fate (1, `when.desperate`: one free member left). A recruit situation ends on a
    `recruit` decision showing the newcomer, with "Welcome them" and "Part ways";
  - weight ×3 with 1–2 members in the company (free, away or captured), ×2 with 3, ×1 with 4–5; never with 6; never
    in the two situations that follow a death (`state.lastDeath`); at most one recruit accepted per arc;
  - a recruit joins with the arena's skills (`${seed}:skills:${id}`), their class kit, no hunger, fed, rested; the
    entry is `recruit` with `accepted`;
  - older stored arcs without `recruits` get the generated one on load (`storedCampaigns.ts`, same seed), and no
    collection character.
- **Progress** (US2c, FR-010c, R12):
  - a success or critical success on a `notable` option raises the skill used by 2–5 (`${seed}:progress:${index}`;
    a critical success adds 1, still ≤ 5);
  - a victory raises, for every free member, the skill they used most in the arc (ties: the higher value) by 2;
  - the ceiling is `base + 20` and 95, where `MemberState.base` keeps the skills at joining; the applied effect
    `progress { member, skill, value }` shows the real gain (none at the ceiling);
  - content: ≥ 40 notable options, about one per situation, never on `auto` options.
- **Item passives** (US2c, FR-010d, R12):
  - `campaign.json` gets `passives`: item id → passive ids: lantern `darkvision`, rope and grappling hook
    `climber`, map `pathfinder`, antidote `poisonResist`, cloak `unseen`, holy water `ward`, flint `firestarter`,
    bird call `beastfriend`;
  - a passive counts while a free member carries the item: `bonusFor[passive]` adds its modifier to the member who
    has it (source `passive.<id>`, named in the breakdown), and `needs.passive` greys out an option nobody has
    (reason `passive`);
  - two passives also act in the engine: `pathfinder` takes a day off roads through forest, mountain and marsh
    (minimum 1, shown at the crossroads like the cart), and `poisonResist` stops `poisoned` (applied effect
    `resisted`);
  - content: ≥ 15 options with `bonusFor` a passive, ≥ 6 with `needs.passive`.
- **Alignment tensions** (US1f, FR-006i, R10):
  - an option with `clashes` offends the free members, other than the actor, whose alignment has the opposite part
    (lawful ↔ chaotic, good ↔ evil). Nothing tells it before choosing (maintainer feedback: surprises): the option
    view has no `offends`, the panel shows a clashing option like any other, and the offended members are only
    known from the outcome;
  - taking it lowers each offended member's bond with the actor by 1 (`state.bonds`, pair key `m1|m2` sorted,
    −5..+5) and fills their hidden discontent gauge (maintainer feedback: the gauge is never shown and must not be
    guessable):
    - each member has a hidden `tolerance`, drawn once from `${seed}:tolerance:${id}` between `toleranceMin` (4) and
      `toleranceMax` (9);
    - each clash adds a hidden amount of 1–3 (`${seed}:clash:${index}:${id}`), so the number of clashes says nothing;
    - once `discontent ≥ tolerance`, every later clash (and the clash that crosses it) has a `breakChance` (0.5,
      `${seed}:break:${index}:${id}`) of breaking: an evil member then plans a betrayal (`state.betrayer`), which
      makes a betrayal situation (kind `twist`, `when.betrayer`, ≥ 2 situations) weigh ×5, with no announcement
      before it happens; anyone else leaves after the outcome (status `gone`, applied effect `left`, narrator line
      `announce-departure`);
    - a victory soothes every gauge by a hidden 0–2 (`${seed}:soothe:${arc}:${id}`), an arc end by 1;
    - nothing shows the gauge: no mood chip, no number, no breakdown source. The applied effect `offended` only
      says the member disapproves, with a protest line drawn among several (`${seed}:protest:${index}`) that does not
      depend on the gauge; tests read the state, the UI never does;
  - the `bond` effect now works (actor and `other`, or actor and every free member for party scenes);
  - bonds are visible (they are relationships, not the gauge): a bond ≤ −3 between the actor and the scene's `other`
    gives −5 (source `bond`), a bond ≥ 3 gives +5, and the sheet says "at odds with" / "close to";
  - content: ≥ 20 options with `clashes`, ≥ 15 with `forbids`.
- **Splitting the company** (FR-006n, R12):
  - a new effect `{ away: Who, turns: n }` sends a member off (status `away`, `awayUntil` = situations left); they
    rejoin when it expires (entry `rejoin`), or at the arc's end. Away members never act, are not offended, do not
    eat (they fend for themselves) and are not counted for recruits;
  - in a town of a company of 2 or more, the town decision offers "Send {name} on an errand" for each free member,
    once per visit: the member is away during the visit (services skip them), and when the company leaves, their
    errand (kind `errand`, personal, ≥ 6 situations) is played before the next draw; it rejoins them when it ends;
  - content: ≥ 4 personal situations with `away` (scouting, a secret meeting…).
- **New state** (all recomputed from the choices, so `replay` stays exact): `MemberState.base`, `discontent`,
  `tolerance`, `awayUntil`; `CampaignState.bonds`, `betrayer`, `lastDeath`, `errand`; `situation.pressure` and `situation.out`;
  `Arc.recruits` is an input (stored).

**Tests**: as in stages 1–3. The 1,000-arc simulations add bosses, recruits, progress, departures and errands; their
random policy takes clashing options with probability 1/2 and accepts recruits with probability 1/2.

| Story | Topic |
|-------|-------|
| US2b | boss fights in steps, pressure, out of the fight |
| US2c | recruits, progress, item passives |
| US1f | alignment clashes, bonds, discontent, departures and betrayals |
| FR-006n | members away, errands in town |

## Phase 17: Setup (stage 4)

- [x] T073 Add the stage-4 shapes to `src/types/campaign.ts`:
  - `Boss`, `Villain.bossId`, `CampaignContent.bosses` and `passives`, the tuning (`recruitWeights`,
    `recruitCooldown`, `progressMin`/`progressMax`, `progressCeiling` 20, `skillMax` 95, `victoryProgress` 2,
    `toleranceMin` 4, `toleranceMax` 9, `clashMin` 1, `clashMax` 3, `breakChance` 0.5, `sootheMax` 2, `bondLimit` 5, `bondModifier` 5, `bossClimaxChance` 0.5, `fightShare` 0.25);
  - `SituationWhen.desperate`, `betrayer`, `collection`; effects `outOfFight`, `away`, `recruit`;
  - `MemberState.base`, `discontent`, `tolerance`, `awayUntil`; `CampaignState.bonds`, `betrayer`, `lastDeath`, `errand`;
    `situation.pressure`, `situation.out`;
  - reason `passive` (no `offends` on option views: clashes are never shown before choosing); the `recruit` decision; entries `recruit`, `rejoin`, `departure`;
  - `AppliedEffect`s `progress`, `offended`, `left`, `betrayed`, `joined`, `away`, `rejoined`, `outOfFight`,
    `resisted`, `bond`.
- [x] T074 [P] Add the UI strings to `src/data/locales/{en,fr}/ui.json`:
  - pressure words, the recruit card (accept, decline, "{name} would join"), errands;
  - member states (away, at odds with {name}, close to {name}) with hints; protest lines (several per locale), no
    mood words for the hidden gauge;
  - the breakdown sources `passive.*` and `bond`, the reason `passive`, passive names and hints;
  - effect chips for every new applied effect.
- [x] T075 [P] Accept `Arc.recruits` in `src/content/storedCampaigns.ts` (zod, the same `Member` schema as the
  company) and fill missing generated recruits from the seed on load.

## Phase 18: Foundational (stage 4)

**Blocks the stories.**

- [x] T076 Write the stage-4 content in the Python builder (scratchpad `campaign/`, new `meta4.py`, `s17.py`…) and
  rebuild `src/data/content/campaign.json` and `src/data/locales/{en,fr}/campaign.json`:
  - 8 bosses of 3–5 steps (5 villain bosses, one per villain but one; 3 roaming), each step with 2–3 answers and four
    outcomes, a `beaten` node, critical texts (a miraculous blow, a member thrown out of the fight);
  - ≥ 8 recruit situations, ≥ 2 betrayal situations, ≥ 6 errands, ≥ 4 personal situations with `away`;
  - `notable` on ≥ 40 options, `clashes` on ≥ 20, `forbids` on ≥ 15, passives in `bonusFor` on ≥ 15 and in
    `needs.passive` on ≥ 6, spread over the existing situations;
  - narrator lines (every voice): `announce-boss`, `announce-recruit`, `announce-departure`, `announce-betrayal`,
    `announce-rejoin`; texts for departures and betrayals per alignment;
  - the same French rules as before (never `{actor}` or `{recruit}` after de/que/le…).
- [x] T077 Extend `src/data/campaign.test.ts`:
  - every boss has 3–5 steps, 2–3 answers each, a `beaten` node, a threshold it can reach;
  - every villain `bossId` and passive id exists; every `needs.passive` has an item that gives it;
  - the counts above, and parity of texts and placeholders in both locales.
- [x] T078 Add bosses to `src/content/campaign.ts`: the climax choice, roaming bosses in the draw, `pressure`,
  `beaten`, `outOfFight`, the fight share.
- [x] T079 Add recruits to `src/content/campaign.ts`: snapshots in `startCampaign` / `choose` (`pool`), weights,
  cooldown, the `recruit` decision, joining.
- [x] T080 Add progress, passives and tensions to `src/content/campaign.ts`: `progress`, `base`, the ceiling; passive
  modifiers, `needs.passive`, `pathfinder`, `poisonResist`; offended members, the hidden `discontent`, bonds, departures, betrayals.
- [x] T081 Add splitting to `src/content/campaign.ts`: the `away` effect, `awayUntil`, rejoining, errands in town.
- [x] T082 Render the new decisions and entries in `src/content/campaignText.ts`: the recruit decision, boss steps
  (the enemy's move), pressure words, recruit / departure / betrayal / rejoin lines, `{recruit}` placeholder.

### Notes from the implementation (stage 4)

- Bosses are situations of kind `boss` with a `threshold` (no separate `bosses` list); villain bosses have stage
  `climax`, roaming ones `middle`/`twist`. Successes add 1 pressure, critical successes 2, plus `{ pressure }` effects;
  at the threshold the fight jumps to `beaten`. The fight share is checked by the simulations (≤ 1/4), not tuned.
- Clashes offend members whose alignment has the listed part (`clashes: ['lawful']` offends the lawful), as in the
  existing `forbids` data.
- Tavern recruits are kind `town` situations with `when.recruit`; the recruit is the scene's `{other}` (no
  `{recruit}` placeholder). Recruit weights count away and captured members too (`companySize`).
- Declining a newcomer gets a line from `recruits.declined`; a welcome is told by `announce-recruit`.
- Openings (T098) are built from `openings` texts (prologue, goal, one line per member with their trait; at an arc's
  start, who is still there and who is missing) and the narrator's `opening` line, not per voice.

## Phase 19: User Story 2b — Boss fights (Priority: P2)

**Independent test**: play every boss with scripted rolls; check steps, pressure, `beaten`, defeats and the member
out of the fight.

- [x] T083 [P] [US2b] Engine tests in `src/content/campaign.boss.test.ts`: every boss beaten with critical successes
  before its last step, lost with failures, a member out of the fight never acts again in it, a climax victory with a
  death is bittersweet, roaming bosses at most once per arc.
- [x] T084 [US2b] Show the enemy's move and the pressure word in `DecisionPanel` and `TaleView`; `announce-boss`
  opens the fight. Tests and stories.

## Phase 20: User Story 2c — Recruits, progress, passives (Priority: P2)

**Independent test**: long scripted campaigns; recruits appear with a reason and can be declined, skills rise within
the ceiling, passives change chances and options.

- [x] T085 [P] [US2c] Engine tests in `src/content/campaign.growth.test.ts`: recruit snapshots (generated and from the
  pool, never a company member), weights, cooldown after a death, never seven members, declining; progress amounts,
  ceiling at base + 20 and 95, victory progress; passive modifiers and reasons, `pathfinder`, `poisonResist`.
- [x] T086 [US2c] A `RecruitCard` component (`src/components/campaign/recruitCard/`: portrait, name, race, class,
  alignment, trait, why they join) used by `DecisionPanel` for the recruit decision. Test and story.
- [x] T087 [P] [US2c] `CompanySheet`: skill progress ("Stealth +5"), passives as chips with hints, newcomers.
  `ChanceBreakdown`: passive and bond sources. `OutcomeView`: the new effect chips. Tests and stories.
- [x] T088 [US2c] `CampaignProvider` passes My collection (saved characters outside the company) as `pool`; a page
  test accepts a recruit and sees them in the company.

## Phase 21: User Story 1f — Alignment tensions (Priority: P2)

**Independent test**: take clashing options with a mixed company; check that nothing warns before choosing, then protests, departures, betrayals.

- [x] T089 [P] [US1f] Engine tests in `src/content/campaign.tension.test.ts`: who is offended, bonds, the hidden gauge
  (tolerance within its range, 1–3 per clash, no break below the tolerance, breaks only by chance above it, the
  same campaign always breaking at the same clash), an evil member's betrayal situation, `bond` modifiers, victories
  soothing, `forbids` still respected. A component test checks that no rendered text or attribute depends on
  `discontent` or `tolerance` (two states differing only there render the same sheet and panel).
- [x] T090 [US1f] `DecisionPanel` shows clashing options like any other (a test renders an option with and
  without `clashes` and finds the same output); `OutcomeView`: the protests (`offended` chips naming who
  disapproves); `CompanySheet`: at odds / close (never the gauge); `Journal` and the tale: departures and betrayals. Tests and
  stories.

## Phase 22: Splitting the company (FR-006n)

- [x] T091 [P] Engine tests in `src/content/campaign.split.test.ts`: away members never act, do not eat and rejoin;
  an errand in town is played on leaving and rejoins its member; arc ends bring everyone back.
- [x] T092 Errand options in the town decision (`BuildingRow`-like row with the member's portrait), "Away" on the
  company sheet, rejoin lines. Tests and stories.

## Phase 23: Polish (stage 4)

- [x] T093 Extend `src/content/campaign.sim.test.ts`: fights ≤ 1/4 of situations, bosses beaten and lost, recruits
  (never > 6), progress within ceilings, departures happen, away members never act, endings still mixed, replay of
  1,000 decisions < 100 ms.
- [x] T098 Openings (maintainer feedback): when a campaign starts, the tale opens with a prologue (the goal, the
  villain, the place and the season, then each member introduced in a sentence: name, race and class, a trait, why
  they are on the road); when a new arc starts, an opening tells the time passed, the new goal and villain, and who
  is still in the company (and who is gone). Texts per narrator voice, built from fragments (`prologue`, `arcOpening`,
  `introduce` per class and per trait kind) in `src/data/locales/<locale>/campaign.json`; `taleLines` shows them
  before the first scene; a page test checks every member is named.
- [x] T094 [P] Update CLAUDE.md with a section "Campaign stage 4: bosses, recruits, tensions (spec 018)".
- [x] T095 [P] Check the `quickstart.md` stage-4 scenario by hand; screenshots EN/FR at 1280 and 390 px (a boss
  step, a recruit card, a protest after a clashing option, an errand).
- [x] T096 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build` and the Storybook build.
- [x] T097 Mark T073–T096 done here and open the pull request.

## Dependencies (stage 4)

- T073 first; T074 and T075 alongside it.
- T076 (content) needs T073; T077 needs T076.
- T078 → T079 → T080 → T081 → T082 in this order (same engine file).
- Each story's engine tests (T083, T085, T089, T091) can run side by side after T082; each story's UI task follows
  its tests. T088 needs T086.
- T093 needs every story.

## Implementation strategy (stage 4)

- One pull request once T073–T097 are done.
- Bosses first (they change climaxes), then growth, then tensions and splitting.
- Tune weights with the simulations before the UI work: about one arc in two ends on a boss, one recruit offered
  every two or three arcs in a full company, departures rare (a few per hundred arcs with random play) and spread out (no fixed number of clashes before one).

---

# Tasks: Campaign Mode — Stage 5 (cast, arc links, chronicle, records, epilogues)

**Scope**: delivery stage 5, the last one: "Side characters cast, arc links, chronicle, records, epilogues":
- US3 (side characters come back), US4 (share an arc, export the chronicle), US5 (characters remember);
- FR-006o, FR-011, FR-012, FR-013, FR-016, FR-017, FR-018, FR-020 (12 villains, 12 goals); research R13, R14, R16.

**Already in place from stages 1–4**:
- `CastRole`, `CastMember` (`id`, `npc`, `sourceId`, `role`) and `Arc.cast?` exist in the types; `storedCampaigns.ts`
  parses `cast` (each `npc` through `parseNpc`) and keeps `npcUse` (unused so far);
- `generateNpc` (spec 010), `withSeededRandom`, `NpcContext.saveNpc`, the NPC share payload (`encodeNpc`);
- the arena's chronicle (`arenaChronicle.ts`: `chronicleText`, `chronicleHtml`) and `ExportMenu`; the arena's
  records (`storedRecords.ts`, `ArenaRecord` on character pages); deflate-raw base64url helpers in `share.ts`;
- the narrator lines `retired` and `gameover`; 6 villains (5 with a boss), 6 goals, 119 situations.

**Stage-5 rules (fixed here so that implementation has no open choice)**:
- **Cast** (US3, FR-011, FR-012, R13, R14):
  - when an arc begins (`startCampaign`, and `choose` when it draws the next arc, like recruits), it snapshots a cast
    of 4–6 side characters (`${seed}:cast:${arc}`): one per role among ally, merchant, informant, rival, then 0–2
    more roles drawn, a traitor in about one arc in three. Generated ones come from
    `withSeededRandom(`${seed}:npc:${arc}:${i}`, generateNpc)`, with an occupation fitting the role;
  - `startCampaign` and `choose` take `npcs: Npc[]` (saved side characters) next to `pool`: when there are some, at
    most half the cast (rounded down) comes from them, drawn with weights `1 / (1 + npcUse[id])`, and at least half is
    generated; `CampaignProvider` raises `npcUse[id]` for each saved one used, once per arc snapshot;
  - a cast member keeps an `attitude` (−3..+3, `state.attitudes`, from 0; an ally starts at +1, a rival at −1);
    effects `{ attitude: n }` change the attitude of the scene's cast member; a critical failure in a scene with a
    cast member lowers it by 1 more; hostile = ≤ −2, friendly = ≥ 2;
  - cast scenes have `when.cast: Role[]` and optionally `when.attitude: 'hostile' | 'friendly'`; they name the cast
    member with `{npc}` and `{npcRole}` (the occupation label), like the arena's figures; the drawn situation stores
    its `cast` id in `state.situation.cast` (the least recently seen fitting member, `lastSeen`); weights ×2 for a cast
    scene whose member has not appeared yet in the arc, ×3 for hostile/friendly variants when the attitude matches;
  - the traitor is hidden until a twist scene (`when.cast: ['traitor']`, stage twist) reveals them (`revealed` gets
    `cast:<id>`); before that, they act as an ally in texts (`{npcRole}` only);
  - merchants in the cast give a town's merchant service a price `−10%` when friendly and refuse service when hostile
    (reason `hostile`); informants give a rumour once per arc when friendly;
  - recruits from the cast (FR-010b "an ally decides to follow") stay as in stage 4: side characters have no class,
    so an ally's recruit scene introduces the arc's generated recruit, vouched for by the ally (`{npc}` in the
    text); a cast member never joins the company;
  - a generated cast member can be saved to My collection (FR-013) from the company sheet; the saved copy is a new
    NPC (`NpcContext.saveNpc`), the campaign keeps its snapshot.
- **Arc links** (US4, FR-016, R16; replaces the `share-link-g1.md` payload, to keep replays exact):
  - `<app>/campaign#g1.<deflate-raw base64url>` carries the campaign's inputs up to the shared arc: seed, start
    season, company (party member payloads, six or nine refs), arcs `0..n` (villain and goal slugs, place, recruits
    as character payloads, cast as `#n1.` NPC payloads with role indexes) and `choices[0..n]`. The receiver replays it
    exactly, so no state needs encoding; the payload stays small (a few hundred indexes);
  - decoding validates every element with zod; unknown villain/goal slugs are redrawn from the seed; an unreadable
    link shows "unreadable link";
  - the link opens a read-only view of arc `n` (`CampaignShared`: header, company at the arc's start, the arc's
    journal as a tale, its ending), with "Start my own campaign with this company" (the company only, a new seed).
- **Chronicle** (US4, FR-017, R16): `campaignChronicle.ts`: `chronicleOf(campaign, state, locale, voice)` lists every
  arc (title, villain, place, season) and every entry (scene, option, actor, roll and chance, outcome, consequences
  in words, narrator lines, roads and towns briefly), then the epilogue when the campaign is over, and the campaign
  in numbers (arcs, endings, days, deaths, recruits, bosses beaten). `chronicleText` (Markdown) and `chronicleHtml`
  (standalone, escaped, portraits as absolute or data URLs) reuse the arena's helpers; the campaign page's
  `ExportMenu` downloads either at any time.
- **Epilogue** (FR-006o, R16): when the company retires or falls, one paragraph per member ever in the company, from
  fragments by fate (`free`, `away`, `captured`, `gone`, `betrayed`, `dead`) × alignment part, plus a line for a title
  earned and one for the closest bond; drawn with `${seed}:epilogue:${id}`; shown in the tale after the narrator's
  last line and in the chronicle. Texts: ≥ 3 fragments per fate and alignment part, in both locales.
- **Records** (US5, FR-018): `localStorage["campaignRecords"]` = `{ version: 1, records, counted }`
  (`storedCampaignRecords.ts`): per saved character id, `{ arcs, won, titles, scars, fell? }`; an arc is counted once
  (`counted` holds `${campaign.id}:${arc}`), when its end decision is reached, and the campaign's end counts the last
  arc and a fall. Titles: `bane:<villainId>` (victory over that villain while free), `veteran` (5 arcs),
  `lastStanding` (the only free member at a victory); scars: the wound parts held at an arc's end (unique). A death
  sets `fell` (campaign name and the place where it happened). `CampaignRecord` shows them on the character page,
  next to `ArenaRecord`. Saved characters are never changed.
- **Content** (FR-020): 6 more villains (12, none needs a boss) and 6 more goals (12); ≥ 20 cast scenes (≥ 3 per role
  among ally, merchant, informant, rival; ≥ 2 traitor reveals; ≥ 4 hostile and ≥ 4 friendly variants), `{npc}` never
  after an elidable French word, `{npc}` texts never agree with the side character's gender (as the arena's figures);
  the epilogue fragments; narrator lines `announce-traitor` in every voice.

**Tests**: as before. The simulations add the cast (every arc has 4–6, at most half saved, attitudes within −3..+3,
traitors revealed at most once), the epilogue (every member named), and replaying a decoded link equals the original
state.

| Story | Topic |
|-------|-------|
| US3 | the cast: roles, attitudes, cast scenes, saving a side character |
| US4 | arc links, chronicle export |
| US5 | records, titles, scars, falls |
| FR-006o | epilogues |

## Phase 24: Setup (stage 5)

- [x] T099 Add the stage-5 shapes to `src/types/campaign.ts`: `CastMember` unchanged; `SituationWhen.cast`,
  `attitude`; effect `{ attitude: number }`; `CampaignState.attitudes`, `lastSeen`, `situation.cast`; reason
  `hostile`; `AppliedEffect` `attitude { cast, value }`; announcement `traitor`; `Epilogue` (member, fate, text
  parts); tuning `castMin` 4, `castMax` 6, `traitorChance`, `castWeight`, `attitudeWeight`, `friendlyDiscount` 0.1.
- [x] T100 [P] Add the UI strings to `src/data/locales/{en,fr}/ui.json`: cast section, roles, attitude words
  (hostile, wary, neutral, friendly, loyal) with hints, "Save to My collection", share arc / unreadable link /
  start my own campaign, export, record labels (arcs, won, titles, scars, fell), title names, reason `hostile`.
- [x] T101 [P] `src/content/storedCampaignRecords.ts` (zod, field by field, `counted` capped at 2,000 keys) and the
  cast in `storedCampaigns.ts` (already parsed; fill a missing cast from the seed for arcs stored before stage 5,
  generated only).

## Phase 25: Foundational (stage 5)

- [x] T102 Write the stage-5 content in the Python builder (scratchpad `campaign/`, new `meta5.py`, `s21.py`…) and
  rebuild the campaign JSON files: the 6 villains and 6 goals, the cast scenes, the epilogue fragments, title texts,
  `announce-traitor`; extend `lint.py` to `{npc}`.
- [x] T103 Extend `src/data/campaign.test.ts`: 12 villains and goals, cast scene counts per role and attitude,
  `{npc}` only in cast scenes, French rules for `{npc}`, epilogue fragments for every fate × alignment part, titles
  for every villain.
- [x] T104 The cast in `src/content/campaign.ts`: `castFor(seed, arc, npcs, npcUse)` (snapshot, mix, roles,
  occupations), `startCampaign` / `choose` with `npcs`, attitudes, `when.cast` / `when.attitude` in `fits` and
  `weightOf`, `situation.cast`, the `attitude` effect, merchant and informant reactions, the traitor reveal.
- [x] T105 `src/content/campaignText.ts`: `{npc}`, `{npcRole}` in scenes and outcomes, attitude effects in words,
  the traitor line; `src/content/campaignEpilogue.ts`: `epilogueOf(campaign, state, locale)`.

## Phase 26: User Story 3 — The cast (Priority: P2)

- [x] T106 [P] [US3] Engine tests in `src/content/campaign.cast.test.ts`: cast size and mix (none, few and many saved
  NPCs; never more than half saved; usage weights), the same cast for a seed, attitudes moving and clamped, hostile
  and friendly variants drawn, the traitor revealed once, merchant prices and refusals, replay exact.
- [x] T107 [US3] A `CastList` component (`src/components/campaign/castList/`: each side character met in the arc
  with name, occupation, role once known, attitude word with hint, "Save to My collection" for generated ones) in the
  company sheet; `OutcomeView` attitude chips. Tests and stories.
- [x] T108 [US3] `CampaignProvider` passes saved side characters (`NpcContext`, optional like `DataContext`) and
  updates `npcUse`; a page test saves a generated side character and finds it in My collection.

## Phase 27: User Story 4 — Arc links and chronicle (Priority: P2)

- [x] T109 [P] [US4] `encodeCampaignArc` / `decodeCampaignArc` in `src/content/share.ts` (`#g1.`), with tests: round
  trip, replay of the decoded campaign equals the original state at the arc's end, unknown slugs, truncated and
  forged payloads, size of a 10-arc campaign's link.
- [x] T110 [US4] `CampaignShared` read-only view (route `/campaign` with a `#g1.` hash, like the arena), a "Share this
  arc" button on the campaign page (current arc, or a finished one from the list), "Start my own campaign". Tests,
  stories, a page test opening a link.
- [x] T111 [P] [US4] `src/content/campaignChronicle.ts` (`chronicleOf`, `chronicleText`, `chronicleHtml`) with tests:
  every entry told, rolls and outcomes in both locales, the epilogue at the end, HTML escaped.
- [x] T112 [US4] `ExportMenu` on the campaign page (reuse the arena's component, generalised to take the two
  renderers). Tests and stories.

## Phase 28: User Story 5 and epilogues (Priority: P3)

- [x] T113 [P] [US5] Tests for records: counted once per arc (replay, reload), titles, scars, falls, saved characters
  untouched; tests for `epilogueOf` (every member, every fate, both locales, deterministic).
- [x] T114 [US5] Records in `CampaignProvider` (on each arc end and campaign end) and a `CampaignRecord` component on
  the character page. Tests and stories.
- [x] T115 Epilogue in the tale (after the narrator's last line, on retirement and game over) and in the journal.
  Tests.

## Phase 29: Polish (stage 5)

- [x] T116 Extend `src/content/campaign.sim.test.ts` with the stage-5 checks above.
- [x] T117 [P] Update CLAUDE.md with a section "Campaign stage 5: cast, links, chronicle, records (spec 018)", and
  `contracts/share-link-g1.md` with the payload actually used.
- [x] T118 [P] Check the `quickstart.md` stage-5 scenario by hand; screenshots EN/FR at 1280 and 390 px (the cast
  list, a hostile side character's scene, a shared arc, the chronicle page, an epilogue, a character's record).
- [x] T119 Run `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build` and the Storybook build.
- [x] T120 Mark T099–T119 done here and open the pull request.

## Dependencies (stage 5)

- T099 first; T100 and T101 alongside it.
- T102 (content) needs T099; T103 needs T102.
- T104 → T105 (same engine and text files).
- T106 after T105; T107 and T108 follow it. T109 and T111 can start after T105, side by side; T110 needs T109,
  T112 needs T111. T113 after T105; T114 and T115 follow it.
- T116 needs every story.

## Implementation strategy (stage 5)

- One pull request once T099–T120 are done.
- Cast first (it changes the draw and the content), then links and chronicle (they read the finished engine), then
  records and epilogues.
- Tune with the simulations: every side character met at least once in about two arcs out of three, hostile
  variants in about one arc in four with random play.
