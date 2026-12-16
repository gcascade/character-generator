# Tasks: Conversations and consequences (spec 022)

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md)

Stages are delivered one pull request each. Stage 1 below; stages 2–4 are appended when they start.

## Stage 1: fixes, real loot, clues told in full (rules 15)

### Foundations

- [x] T001 Record rules-14 arcs in `src/content/__fixtures__/campaigns-022-rules14.json` (`RECORD_FIXTURES`), replay
      them in `src/content/campaign.compat.test.ts`; `PLOT_RULES = 15` and `hasLoot` (rules ≥ 15) in
      `src/content/campaignPlot.ts`.
- [x] T002 Types in `src/types/campaign.ts`: `LootSize = 'small' | 'good' | 'rich'`, `SceneOption.loot?: LootSize`,
      `Tuning.loot` (gold bands, item chance and rare chance per size), `AppliedEffect` `{ kind: 'loot', item?, gold?,
member?, sold? }`.

### US5 — text fixes (P3, all rules: rendering and texts only)

- [x] T003 [US5] French line `errand-temple-vigil` success: no agreement with `{actor}` (builder
      `scratchpad/loot_content.py`), and every other line the stricter test finds.
- [x] T004 [US5] Stricter test in `src/data/campaign.test.ts`: `{placeholder}` + verb of state (revient, repart,
      rentre, reste, semble, paraît, sort, arrive, est, demeure) + a masculine adjective or participle, unless a gender
      selection follows.
- [x] T005 [US5] No doubled period: effect labels lose their final period before being joined
      (`src/content/campaignChronicle.ts`, anywhere labels are joined into a sentence); test.

### US3 — loot and clues told (P2)

- [x] T006 [US3] `src/content/campaignLoot.ts`: `lootOf(seed, index, size, critical)` → gold within the size's band
      or an item (`STARTING_ITEMS`, rare arena items with the size's rare chance), drawn on `${seed}:loot:${index}`; a
      critical success draws one size richer.
- [x] T007 [US3] Engine (`src/content/campaign.ts`): on success or better of an option with `loot` (rules ≥ 15), give
      the item to the actor, else the free member with room, else sell it for half its price (told); gold as gold.
- [x] T008 [US3] Rendering: `lootLine` (locale `loot.item`, `loot.sold`, `loot.gold.<size>`, gold in words, no digits)
      appended to the outcome in `renderEntry`; `effectText` label for `loot`; the clue's `found` sentence appended to the
      outcome whenever an entry found a clue (`clueLine`, every rules version).
- [x] T009 [US3] Content (builder): `loot` on chest, cache and search options (strongbox, house, cave, graves, hut,
      bones, mill wheel, spoiled camp, the dinner's house).
- [x] T010 [US3] Tests: `src/content/campaign.loot.test.ts` (draw bands, critical richer, full bags sell, older rules
      give nothing extra, 100% of looted successes give gold or an item over many seeds); `OutcomeView` / tale test that
      a found clue's sentence is told.

### Polish

- [x] T011 Update `CLAUDE.md` ("Campaign spec 022, stage 1"); run `npm run test:run` (alone), typecheck, lint, build,
      build-storybook; PR.

## Stage 2: conversations on the road (rules 16)

### Foundations

- [x] T012 Record rules-15 arcs in `src/content/__fixtures__/campaigns-022-rules15.json` and replay them in
      `src/content/campaign.compat.test.ts`; `PLOT_RULES = 16`, `hasTalk` (`src/content/campaignPlot.ts`).
- [x] T013 Types (`src/types/campaign.ts`): `Situation.talk`, `Situation.until`, `SceneOption.reply` (`REPLY_KINDS`),
      `Result.nextBy` (by `Mood`: hostile, wary, friendly), effect `{ mood }`, `state.situation.mood` / `moodFrom`,
      `tuning.talk.moods`; `OptionView.reply`, decision `talk`.

### US1 — conversations (P1)

- [x] T014 [US1] `src/content/campaignTalk.ts`: `moodWord`, `clampMood`, `openingMood` (a side character's attitude,
      else a stranger's humour drawn on `${seed}:mood:${index}`), `nextOf` (by mood, else `next`), `isTalk`.
- [x] T015 [US1] Engine (`src/content/campaign.ts`): situations kept by `since` and `until` (`inRules`); the mood set when
      a conversation starts; `{ mood }` effects; replies route by `nextOf`; a side character's attitude moves by the
      mood the talk ended on (unless the reply moved it); replies never carry a failure cost.
- [x] T016 [US1] Content (builder `scratchpad/talk_content.py`): six conversations (hermit, deserter, smugglers,
      shepherd; the informant and the cold ally) retelling one-roll scenes (`until: 16`), with exchanges `open`,
      `guarded`, `tells`, a way out at each, rolls only for threats, lies, insistence and a deeper question; generic
      `talk` texts (labels and replies per kind, `said`).
- [x] T017 [US1] Rendering (`src/content/campaignText.ts`): `{person}` (the side character, or the scene's `person`),
      speaker `person`, reply labels (scene's own, else `talk.labels`), `talkReply` and the journal's "Name: “…”".
- [x] T018 [US1] UI: reply kind and skill on `ChoiceCards`; `OutcomeView` shows the reply said as the company's bubble
      (no seal when no roll) — no separate view: exchanges reuse `DialogueView` and the cards.
- [x] T019 [US1] Tests: `src/content/campaign.talk.test.ts`, data tests (four replies per exchange, `nextBy`
      reachability and exits, clue `since`, `{person}` French rule), `ChoiceCards` / `OutcomeView` tests and stories,
      `src/pages/campaign/Campaign.talk.test.tsx` (stubs `talkCampaign`, `talkPlayed`); simulations: building coverage
      plays on until every kind was entered, replies are not counted as scene failures.

### Polish

- [x] T020 Update `CLAUDE.md` ("Campaign spec 022, stage 2"); run `npm run test:run` (alone), typecheck, lint, build,
      build-storybook; PR.

## Stage 3: conversations in town (rules 17)

### Foundations

- [x] T021 Record rules-16 arcs in `src/content/__fixtures__/campaigns-022-rules16.json` and replay them in
      `src/content/campaign.compat.test.ts`; `PLOT_RULES = 17`, `hasTownTalk` (`src/content/campaignPlot.ts`).
- [x] T022 Tuning (`src/types/campaign.ts`): `talk.lean` (how much the town's regard tilts a stranger's humour) and
      `talk.regardChance` (the chance a town talk moves regard by how it went).

### US2 — conversations in town (P2)

- [x] T023 [US2] `src/content/campaignTalk.ts`: `openingMood(..., regard)` weighs cold and warm humours by
      `lean ** |regard|` (never certain), `isTownTalk`, `townTalkRegard` (the scene's faction, else the ruler, else the
      townsfolk).
- [x] T024 [US2] Engine (`src/content/campaign.ts`): `townTalkLean` reads the regard that counts when a town talk
      starts; at its end, without a side character, a mood that moved may move that regard the same way
      (`${seed}:talk:regard:${index}`, `regardChance`).
- [x] T025 [US2] Content (builder `scratchpad/town_talk_content.py`): five conversations — the guild's steward, the old
      priest, the lady of the house, the chamberlain, the spice seller — retelling one-roll town scenes (`until: 17`)
      in the same buildings and street lists; outcomes move faction, ruler or town regard, standing, gold, supplies
      and clues.
- [x] T026 [US2] Tests: `src/content/campaign.talk.test.ts` (town talks where their scenes were, mood leaning on
      regard, regard moved only on rules 17); the clue simulation's measured "every clue" share documented.

### Polish

- [x] T027 Update `CLAUDE.md` ("Campaign spec 022, stage 3"); run `npm run test:run` (alone), typecheck, lint, build,
      build-storybook; PR.

## Stage 4: harsh defeats and captives (rules 18)

### Foundations

- [x] T028 Record rules-17 arcs in `src/content/__fixtures__/campaigns-022-rules17.json` and replay them in
      `src/content/campaign.compat.test.ts`; `PLOT_RULES = 18`, `hasHarshDefeats` (`src/content/campaignPlot.ts`).
- [x] T029 Types (`src/types/campaign.ts`): `tuning.defeat` (severity, death curve, capture, injury, loss, ally,
      rescue weight and injury), `MemberState.captiveSince`, `SituationWhen.captive`, effect `{ rescue: true }`,
      applied effects `captured` / `rescued`.

### US4 — defeats that hurt (P2)

- [x] T030 [US4] `src/content/campaignDefeat.ts`: `severityOf`, `deathChance` (`rising`, hidden ceiling), `defeatPlan`
      (per member `${seed}:defeat:<arc>:<id>`: death, else capture — never the last one free —, else an injury; the
      company loses an item or an ally), `captivesOf`.
- [x] T031 [US4] Engine (`src/content/campaign.ts`): `closeArc` applies the plan on a lost confrontation (rules ≥ 18:
      `kill` with the healing draught, captives, `injure`, a seizure and an ally cost); a defeat that leaves nobody
      free ends the campaign; rescue scenes (`when.captive`, weight `rescueWeight`) name the captive as `{other}`;
      `{ rescue }` frees them, maybe injured (`${seed}:rescue:<index>`).
- [x] T032 [US4] Content (builder `scratchpad/defeat_content.py`): tuning and three personal rescue scenes (stockade,
      ransom, convoy), English and French.
- [x] T033 [US4] Rendering: effect lines `effect.captured` / `effect.rescued`, the lead `quest.side.rescue` (Journal,
      chronicles), the sheet's "Captured" status and the epilogue's `captured` fates (already there).
- [x] T034 [US4] Tests: `src/content/campaign.defeat.test.ts` (death likelier when hurt, never certain, no captive
      left alone, rescue lead and scene), `src/content/campaign.defeat.sim.test.ts` (SC-005 on played defeats); the
      older game-over guards measure their own stage on rules 17.

### Polish

- [x] T035 Update `CLAUDE.md` ("Campaign spec 022, stage 4") and research R5 with the measures; run
      `npm run test:run` (alone), typecheck, lint, build, build-storybook; PR.

## Content pass: more conversations and finds (rules 19)

The plan aimed at about thirty conversations and forty options that find something; stages 2 to 4 shipped eleven and
eleven. This pass brings the content up to that, without new mechanics.

- [x] T036 Record `campaigns-022-rules18.json` (`RECORD_FIXTURES=rules18`) and set `PLOT_RULES = 19`
      (`src/content/campaignPlot.ts`, `src/content/campaign.compat.test.ts`).
- [x] T037 Add `SceneOption.lootSince` (`src/types/campaign.ts`): an option's loot is only found in arcs on that rules
      version or later (`src/content/campaign.ts`), so finds added to older options never change older arcs.
- [x] T038 Content (Python builder outside the repo): nineteen conversations (`since: 19`, their scenes `until: 19`):
      twelve on the road (ferryman, lord's hunt, hedge witch, tavern boast, fishing village, true culprit, informant's
      secret, rival's truce, bog witch, wood hermit, market recovery, wanted poster) and seven in town (librarian,
      pilgrim, watch, ring, cold inn, moot, informer), held in the same buildings and streets; loot on 27 more
      options (`lootSince: 19`).
- [x] T039 Tests: loot gating and count (`campaign.loot.test.ts`), conversations' `since` (`campaign.talk.test.ts`,
      `src/data/campaign.test.ts` clue and recovery scenes); the marks simulation checks the injury cap only before
      rules 13, as the engine does.
- [x] T040 Update `CLAUDE.md`; run `npm run test:run` (alone), typecheck, lint, build, build-storybook; PR.
