# Implementation Plan: Living towns and lasting scars

**Branch**: `021-living-towns-scars` (work happens on `claude/cool-keller-vpldvo`) | **Date**: 2026-12-10 | **Spec**:
[spec.md](spec.md)

**Input**: Feature specification from `specs/021-living-towns-scars/spec.md`

## Summary

Four changes to the campaign engine, all **derived during replay** from the seed and the choices, as before:

- **Pace without a length.** For new arcs, the arc's drawn length (6–12) no longer decides anything. A hidden pace
  model decides when the acts change and when the confrontation comes:
  - the adversary's scheme advances with days and failures and forces the confrontation when it completes;
  - the company's knowledge (clues, friendly advice) opens the point of no return early;
  - a long run of failures without progress lets the trail go cold.
- **A confrontation of wills.** The climax becomes a series of exchanges between two hidden resolves, with an
  adversary action between exchanges, until one side breaks.
- **Costs and afflictions.** Failures leave more and harder marks: lost items and relics, lost allies, debts, a failure
  run. Members carry lasting afflictions (phobias, handicaps, vows, blood curses, nightmares). These close or change
  options for that member and bring scenes of their own.
- **Living towns.** Towns gain a people, districts and factions; a ruler (elder, mayor, council, lord… or no one) is drawn per campaign. Standing per people, faction and ruler.
  Town scenes count as arc scenes: they move the pace and can give clues.

As in spec 020, an arc's stored `rules` number gates every engine change. `PLOT_RULES` rises with each engine stage
(6 → 10). Arcs begun earlier replay exactly; the rules-5 arcs are recorded as fixtures before stage 1. Nothing new is
stored.

Delivery in nine stages, each its own pull request (merged after green CI):

| Stage | Content                                                                                                                                                              | Rules | Stories  |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------- |
| 1     | Pace: scheme clock, knowledge, failure run, trail gone cold, point of no return on knowledge, ceiling                                                                | 6     | US1      |
| 2     | Confrontation of wills: resolves, exchanges, adversary actions, fates, bargains                                                                                      | 7     | US2      |
| 3     | Harsher failures: costs by failure run, lost items and relics, lost allies, debts, a name that spreads; varied watch nights (FR-067); choices without rolls (FR-066) | 8     | US3      |
| 4     | Afflictions: phobias, handicaps, vows, blood curses, nightmares; option tags; overcoming scenes                                                                      | 9     | US4      |
| 5     | Living towns: people, districts, factions, rulers, standing, town scenes that advance the arc                                                                        | 10    | US5, US6 |
| 6     | Hubs: place sizes (hamlet → capital), districts to move between, incidents, the lair in a town                                                                       | 11    | US8      |
| 7     | Side quests: notice boards, townsfolk, factions, the adventurers' guild; quests across arcs                                                                          | 12    | US9      |
| 8     | Main quest kinds: a town's trouble (bring down a ruler…) and members' personal quests                                                                                | 13    | US10     |
| 9     | Town life tied to the company, journal and sheet polish, chronicle and epilogue, balance pass                                                                        | 13    | US7      |

## Technical Context

**Language/Version**: TypeScript 6 (strict), React 19

**Primary Dependencies**: MUI 9; no new dependency

**Storage**: `localStorage["campaigns"]` unchanged in shape and version. `Arc.rules` is clamped to `0..PLOT_RULES` as
today. Pace, resolves, failure run, losses, afflictions, standing and rulers are replayed, never stored.

**Testing**:

- Vitest + jsdom + Testing Library.
- Compatibility: fixtures `campaigns-020-rules5.json` (recorded before stage 1) and every later rules level, replayed by
  `campaign.compat.test.ts`.
- Simulations over 1,000 arcs per stage, for SC-001 to SC-007.
- Content tests: parity, French rules and gated content.
- Words-only render tests: no hidden value, no digit in story lines.

**Target Platform**: browsers (GitHub Pages), phone (390 px) and desktop (1280 px), light and dark

**Project Type**: single-page web application

**Performance Goals**:

- Replaying 1,000 decisions stays under the CI budget (150 ms).
- A confrontation of up to the ceiling's exchanges adds no measurable cost.

**Constraints**:

- Deterministic: every new draw has its own seed key.
- Nothing about odds before a choice.
- Cards keep the same shape whatever lies behind them, including options closed by afflictions. A closed option shows
  who cannot lead it and why, in words, with the same card shape.
- Hidden values are never rendered.
- French rules apply: U+202F; no placeholder after an elidable word; no agreement with names of unknown gender.
- Theme tokens only; reduced motion respected.

**Scale/Scope**:

- New modules: `campaignPace.ts`, `campaignDuel.ts`, `campaignCosts.ts`, `campaignAfflictions.ts`, `campaignTowns.ts`.
- Hooks in `campaign.ts`.
- Content, written in two languages by the Python builder kept outside the repo:
  - duel lines per villain;
  - adversary actions (every voice);
  - loss and cost lines;
  - 5 affliction families with about 20 kinds, and their scenes;
  - 12 town profiles (people, districts, factions), ruler kinds, titles and names;
  - town scenes.

## Constitution Check

| Principle                    | Status                                                                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Works Without AI          | Pass: everything comes from `src/data/`.                                                                                                                                                              |
| II. Content Is Data          | Pass: tuning (pace, resolve, costs, afflictions, towns) in `campaign.json` `tuning`; profiles, tags and scenes in `campaign.json`; texts in the locale files. Gendered text uses existing selections. |
| III. Everything Tested       | Pass: unit tests per module, simulations per success criterion, compatibility fixtures, a test and a story for every new or changed component.                                                        |
| IV. Validate External Inputs | Pass: nothing new is read from outside; `Arc.rules` keeps its zod clamp in storage and `#g1.` links.                                                                                                  |
| V. Client-Side Only          | Pass.                                                                                                                                                                                                 |
| VI. Keep It Simple           | Pass: the same rules gate as spec 020; the confrontation reuses the decision/option/roll pipeline; afflictions reuse spec 020 marks; towns extend `CAMPAIGN.towns` instead of a new model.            |

Re-check after design: still passing. No storage or link change beyond the clamp bound.

## Project Structure

### Documentation (this feature)

```text
specs/021-living-towns-scars/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── engine.md          pace, duel, costs, afflictions, towns: functions, decisions, seed keys, rules gates
├── checklists/requirements.md
└── tasks.md               (/speckit-tasks)
```

### Source Code (repository root)

```text
src/types/campaign.ts                      Pace, Duel, DuelAction, Loss, Affliction, TownProfile, Ruler, Standing types; state additions
src/content/campaignPlot.ts                PLOT_RULES 6…10; actAt for rules ≥ 6 comes from the pace
src/content/campaignPace.ts (+ test)       schemeClock, knowledgeOf, failureRun, paceOf: act changes, strike offer, forced
                                           confrontation, cold trail, hidden ceiling
src/content/campaignDuel.ts (+ test)       startDuel, exchange wear, adversaryAction (reinforce, flee, bargain, surrender,
                                           sacrifice, turn, press), duelEnd → fate
src/content/campaignCosts.ts (+ test)      costOf(outcome, run): lost item/relic, ally, debt, name; heavier with the run
src/content/campaignAfflictions.ts (+ test) afflictions per member, option tags, blocked leaders, overcoming, spec 020
                                           injuries read as handicaps
src/content/campaignTowns.ts (+ test)      townProfile, rulerOf (drawn per campaign, with falls), standingWith (people, faction, ruler), refusals,
                                           town mood, town scenes in the pace
src/content/campaign.ts                    hooks: stageAt/finishSituation (pace), climax → duel, outcomes → costs,
                                           option leaders → afflictions, enterTown → profiles
src/content/campaignText.ts                duel lines, action lines, loss lines, affliction lines, town mood and refusal lines
src/content/campaignView.ts                words for the fight's state, standing words, affliction words
src/content/campaignQuest.ts               standing with peoples, factions and rulers; afflictions; lost items
src/content/campaignChronicle.ts / campaignEpilogue.ts   duel, losses, afflictions overcome or carried, rulers
src/content/campaign.pace.sim.test.ts      SC-001, SC-005
src/content/campaign.duel.sim.test.ts      SC-002, SC-003
src/content/campaign.costs.sim.test.ts     SC-004 (baseline measured on rules 5 first)
src/content/campaign.afflictions.test.ts   SC-006, SC-007
src/content/campaign.towns.test.ts         SC-005a
src/content/__fixtures__/campaigns-020-rules5.json (and one per later level)
src/data/content/campaign.json             tuning.pace, tuning.duel, tuning.costs, tuning.afflictions, tuning.towns;
                                           option `tags`; situations `since: 6…10`; towns gain people, districts, factions, ruler weights
src/data/locales/{en,fr}/campaign.json     duel, actions, losses, afflictions, towns (ruler titles and names, districts, factions, moods)
src/data/locales/{en,fr}/ui.json           campaign.duel.*, campaign.affliction.*, campaign.town.*, campaign.standing.*
src/components/campaign/duelPanel/         the fight's state in words, the adversary's action, exchange cards (stage 2)
src/components/campaign/choiceCards/       a closed leader shown in words (stage 4)
src/components/campaign/characterSheet/    afflictions (stage 4)
src/components/campaign/townHeader/        people, ruler, district, mood, how the town sees the company (stage 5)
src/components/campaign/questJournal/      standing tab section, lost items, afflictions (stages 3–6)
test/stubs/Campaign.stubs.ts               paceCampaign, duelCampaign(action), lossCampaign, afflictedCampaign(kind),
                                           rulerCampaign(kind, temper, rule)
```

**Structure Decision**: same as spec 020. Pure engine modules in `src/content/`; `campaign.ts` (4,000 lines) only gets
hooks. One component per folder; content in `src/data/`.

## Stage outlines

Each stage ends with:

- tests, typecheck, lint, build and build-storybook green;
- the CLAUDE.md section updated;
- small screenshots for the maintainer;
- PR, CI, squash merge and sync.

1. **Pace** (rules 6).
   - Record the rules-5 fixtures first.
   - `paceOf(state)` reads three things: the scheme clock (days since the arc began plus failures plus adversary
     moves), the company's knowledge (clues found and studied, friendly advice, allies), and the failure run with turns
     since progress.
   - The lead ends on the first clue, or once the lead has gone on long enough (a seeded draw from a minimum).
   - The point of no return is offered once the knowledge is enough. The scheme forces the confrontation at its last
     stage, with `announce-scheme-complete`.
   - Too many turns without progress make the trail go cold: an arc end with fate `escaped`, `announce-trail-cold`.
   - A hidden ceiling forces the confrontation.
   - The twist and roaming bosses happen in the hunt, at a scheme stage instead of a drawn turn.
   - Danger rises with the failure run (source `run`, counted inside `danger`).
   - Nothing on the page changes except the trail's progress, which is drawn from the pace instead of the turn.
2. **Confrontation** (rules 7).
   - The climax situation opens the duel: its first roll is the first exchange.
   - The next exchanges are `duel` decisions. Their options come from the climax node's options and the found clues:
     strike, press, guard, parley, and a clue's option. The cards keep the same shape.
   - Wear by outcome. Each side has a resolve drawn from the villain, the clues and the company's state.
   - Between exchanges, `adversaryAction` is drawn from `${seed}:duel:${arc}:${n}` and weighted by how the fight goes:
     - reinforce: a lieutenant or men join, and the company's wear rises;
     - flee: a chase exchange; losing it ends the arc as an escape;
     - bargain: a `bargain` decision, accept or refuse;
     - surrender: an accept-or-strike decision;
     - sacrifice a lieutenant;
     - turn on allies;
     - press.
   - Each ending names one fate: taken, slain, banished, surrendered, broken, escaped, or the company broken.
   - Existing `end-*` lines are extended per fate.
   - `DuelPanel` shows the fight in words (the adversary falters / holds / presses; the company holds / wavers).
   - The hidden ceiling is about 12 exchanges.
3. **Failures** (rules 8).
   - `costOf(outcome, run)` adds a cost to failures that have no lasting effect, chosen from the scene's `costs` tags
     (theft, fall, flight, seizure, ally, debt, name) or the scene's kind.
   - Critical failures always cost.
   - A run of two or more failures makes the cost heavier: a relic before a plain item, a debt before a fee, standing
     falling twice.
   - Lost items leave the bag (`Entry.lost`). Some can be found again through a recovery scene (`when.lost`).
   - Relics are rare or legendary items; a clue never depends on a relic.
   - The failure-run counter resets on any success. It is never shown.
4. **Afflictions** (rules 9).
   - `state.marks.afflictions[member]`, no limit per member (the same kind never twice):
     - phobia: fire, water, undead, heights, crowds, closed;
     - handicap: hand, eye, mute, plus spec 020's limp, scar, blindEye and stiffHand read as handicaps;
     - vow: truth, mercy, poverty;
     - blood curse;
     - nightmares.
   - Options carry `tags` (fire, water, undead, heights, crowds, closed, speak, twoHands, sight, lie, kill, gold). An
     affliction blocks or burdens tags:
     - blocked: another member leads, and the card names who cannot lead and why;
     - burdened: the member can lead, but rolls twice and keeps the worse, told after the roll;
     - a vow: leading breaks it, which is a lasting consequence.
   - When no member can lead an option, it is led burdened, so every option stays available.
   - Sources: critical failures, lost exchanges in a duel, accepted bargains.
   - Overcoming scenes use `when.affliction` and the effect `{ overcome }`. A title is given and the epilogue line
     remembers it.
   - Nightmares play at vigils.
5. **Living towns** (rules 10).
   - `CAMPAIGN.towns[i]` gains `people` (a race or `mixed`), `districts` (buildings grouped by district), `factions`
     and optional ruler weights. The ruler is drawn per campaign (`${seed}:ruler:${town}`, research R6): an elder,
     headman or mayor in a village; a reeve, mayor or council in a town; a lord or lady, prince or merchant council in a
     city; or no one. Temper and rule are drawn too, with no combination guaranteed.
   - Standing per people, faction and ruler comes from `{ standing: { people | faction | ruler } }` effects. Spec
     020's per-town standing stays.
   - A building refuses with reason `shunned`, `faction` or `ruler`. A hostile ruler adds a toll and a watcher; a
     persecuting ruler's town has its own scenes (help the townsfolk or serve the ruler).
   - Rulers can fall (`state.rulers[town]`), and the next is drawn from `${seed}:ruler:${town}:${n}` (possibly no
     one). A ruler may be tied to the adversary, by chance.
   - Town scenes with `since: 10` count as arc scenes: they advance the pace, can give clues (`clue` effects) and can
     bring the adversary's people.
   - Members' race: a welcome or shunned line on entering, prices, a door opened.
   - `TownHeader` shows the people, ruler (if any), district, mood and how the town sees the company, all in words.
6. **Hubs** (rules 11).
   - New places with `since: 11` (hamlets, more villages, one capital), filtered out of older arcs' draws so their
     crossroads stay the same (research R9). The capital and hamlets use city and village icons until painted.
   - Districts become a step of the town visit: a `district` decision lists the districts (with a word for each mood),
     then that district's buildings; moving costs part of a day (`districtHours`), counted by the scheme clock.
     Hamlets have no districts.
   - Incidents (`CAMPAIGN.incidents`: fire, riot, murder, festival, plague, raid, execution…) drawn on entering a town
     or a district (`${seed}:incident:${index}`, weights by ruler, people, season, pace); each is a scene with options
     (act, help, profit, stay out). Some carry `when.arc` hooks: clues, lieutenants, the adversary's agents.
   - The lair in a town: a villain's data may allow `lair: 'town'`; then, at the confrontation, the company goes to that
     town's district and the duel takes place there; the town's standing and ruler react to the fate.
7. **Side quests** (rules 12).
   - `campaignSideQuests.ts`: offers from the notice board (`board` service of taverns and guild halls), townsfolk
     scenes, factions and the `adventurersGuild` building (capital and some cities).
   - A side quest = giver, goal kind (find, deliver, escort, hunt, clear, investigate, protect), target place, its
     scenes (situations `when.side: <goal>`) drawn among the arc's scenes with a weight, until a success in its final
     scene (`{ side: 'done' }`) or a loss (`{ side: 'failed' }`); open ones carry to the next arc unless bound to it.
   - No cap on open quests. Some quests have a deadline (`due`, a day drawn with the offer, told in words from the
     calendar: before the new moon, by the end of the week, before the first snow); when `passDays` crosses it, the
     quest fails (`announce-side-missed`) and the giver remembers. Rewards and standing on return to the giver;
     abandoning costs standing. Days spent count toward the scheme as any.
   - `QuestJournal` lists them (giver, goal, what is known, state) in words.
8. **Main quest kinds** (rules 13).
   - `Arc.kind` is replayed, not stored: `questKindOf(seed, arc, state)` draws `scheme` (today's arcs), `town`
     (bring down a ruler, free a town from a faction, defend a town) or `personal` (bound to an enemy, cursed, lost heir,
     reincarnation of a god, a vanished kin…) from `${seed}:quest:${arc}`, weighted by places visited, rulers met and
     members' secrets (spec 017 `secretId`); no kind is guaranteed.
   - Town and personal quests reuse the arc machinery: an adversary (a villain, the ruler, or a figure tied to the member),
     clues, pace, duel. Their goals and texts are new data (`goals` with `kind`).
   - Personal quests open with a revelation scene naming the member, and end with a lasting mark (title, affliction or
     gift, an epilogue line). A personal quest whose member leaves or falls carries on in their name or ends.
9. **Town life and polish.**
   - Town events tied to afflictions (crowds at the market), debts, rivals, members' race and class, and curses at the
     temple.
   - The journal lists standing with peoples, factions and rulers, lost items, and afflictions carried and overcome.
   - Chronicle and epilogue lines.
   - A balance pass over 2,000 arcs (failure costs, arc lengths, duel lengths).

## Complexity Tracking

| Addition                  | Why needed                                                                      | Simpler alternative rejected because                                                                       |
| ------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Eight rules levels (6–13) | Each stage changes how new arcs play; arcs begun between two stages must replay | One level at the end would hold every change back until stage 5, or break arcs begun in between            |
| A duel decision kind      | The confrontation needs exchanges and adversary actions between rolls           | Chaining climax situations (spec 020's boss nodes) fixes the length in the content, which the spec rejects |
