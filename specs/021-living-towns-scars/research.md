# Research: Living towns and lasting scars

Decisions taken while planning spec 021. They build on the campaign engine (spec 018, pure, seeded, replayed from
choices) and the plot of spec 020 (acts, clues, adversary, marks, rules gate).

## R1. Rules gate, again

**Decision**: `PLOT_RULES` goes from 5 to 6 at stage 1 and rises with each engine stage, up to 10. Before stage 1, the
rules-5 arcs are recorded into `src/content/__fixtures__/campaigns-020-rules5.json`, using the same recorder as spec
020 (`RECORD_FIXTURES=1`). Each later stage records the level before it. New situations carry `since: n`. Edits to
existing situations are limited to text, `tags` and `costs` (both read only from their rules level).

**Rationale**: this is the mechanism already proven in spec 020, and it meets FR-001/SC-008 without storage changes.

**Alternatives considered**:

- A single level at the end: it either holds back every change or breaks arcs begun between stages.
- A migration: impossible, because choices are indexes into options.

## R2. Pace without a length

**Decision**: under rules ≥ 6, `state.length` stays computed, since older code paths read it, but no new decision
depends on it. `paceOf(campaign, state)` derives the pace from replayed values:

- **scheme**: 0–3, the adversary's scheme stage (spec 020 stage 4). It advances when the clock passes thresholds. The
  clock counts days since the arc began, plus `schemeFailure` per failure, plus `schemeMove` per adversary move. At 3,
  the confrontation is forced (`announce-scheme-complete`).
- **knowledge**: weighted clues found (weakness and way in count double; a studied clue counts more), plus friendly
  advice. At or above `strikeKnowledge`, the `noReturn` decision is offered after the scene, at most once every
  `strikeEvery` scenes. Refusing ("prepare") works as in spec 020.
- **run** and **stale**: consecutive failures, and scenes since the last progress (a clue, a success in a notable
  option, a lieutenant met). When `stale` reaches `coldAfter` and the company is still in the lead or the hunt, a
  seeded draw (`${seed}:cold:${arc}:${turn}`, chance rising with `stale`) ends the arc: fate `escaped`, ending `cold`.
- **acts**: the lead ends on the first clue found, or after `leadMin` scenes and a seeded draw per scene. The hunt ends
  by a strike, by the scheme, or at the ceiling. The twist is drawn when the scheme reaches stage 2.
- **ceiling**: `paceCeiling` scenes (about 20). Once reached, the confrontation begins (`announce-scheme-complete`).

**Rationale**:

- The player cannot count scenes: the length depends on what they found and how they fared.
- Every arc ends, because the scheme clock always advances with days.
- Good play shortens the arc (strike early) and bad play lengthens it (no strike offer) until the scheme forces the
  fight or the trail goes cold. This matches US1.

**Alternatives considered**:

- A random length per arc, just hidden better: still a number, and the maintainer rejected it.
- Pure clue counting: an arc with no clue found would never end.

**Measured (stage 1)**, with `campaign.pace.sim.test.ts` (340 campaigns × 3 arcs, seeded random choices):

- Tuning: `schemeAt` 12 / 22 / 32, `strikeKnowledge` 4, `strikeEvery` 2, `coldAfter` 6 (chance 0.15, +0.1 per stale
  scene), `leadMin` 2, `leadEndChance` 0.35, hidden ceiling 20 scenes, danger rises from a run of 2 failures.
- Scenes before the end: min 4, first quartile 8, median 11, third quartile 12, max 18; no length holds more than a
  fifth of the arcs.
- How arcs end: the company strikes in 35%, the scheme forces the confrontation in 53%, the trail goes cold in 11%.
- Arcs where every clue was found take 9.7 scenes on average, against 11.8 when none was.
- A first tuning (`schemeAt` 6 / 11 / 16) forced 74% of the arcs at a median of 7 scenes; `strikeKnowledge` 3 let too
  few arcs find every clue (older simulations of clues and sworn enemies failed), so 4 was kept.

## R3. The confrontation as a duel of wills

**Decision**:

- **Rules gate**: under rules ≥ 7, reaching the confrontation draws the climax situation as today. Its roll is the
  first exchange, and its node's outcome texts are used for that exchange. Then `state.duel` holds:
  - `foe`: the adversary's resolve;
  - `company`: the company's resolve;
  - `exchanges`;
  - `actions` taken;
  - `reinforced`;
  - `fleeing`.
- **Starting resolve**:
  - `foe` starts at `duel.foe` (about 6), plus 2 for a villain with a boss and 1 per unbeaten lieutenant.
  - `company` starts at `duel.company` (about 5), plus 1 per free member beyond the first (at most 3), and minus 1
    if someone is at death's door.
- **Wear per exchange**: a critical success costs the adversary 3; a success 2; a failure costs the company 2 and the
  adversary 0–1 (seeded); a critical failure costs the company 3. A found weakness adds 1 to every success; a ward
  (spec 020) takes 1 off until the weakness is found.
- **Adversary action**: drawn after every exchange from `${seed}:duel:${arc}:${n}`, with weights read from the
  `foe/company` ratio:
  - **Losing adversary**: weights shift to flee, bargain and surrender.
  - **Winning adversary**: weights shift to press and reinforce.
  - **Sacrifice a lieutenant**: only when one is present.
  - **Turn on its allies**: only with cast enemies or reinforcements, and never against a company of one.
  - **Reinforce**: adds `reinforceWear` to the company's next failure.
  - **Flee**: the next exchange is a chase; failing it ends the arc as `escaped` (spec 020 ending rules for escaped).
  - **Bargain**: a `bargain` decision (accept / refuse). Accepting ends the arc with fate `bargained`, a lasting mark (a
    debt, a vow or a grudge, from the villain's data) and a bittersweet ending.
  - **Surrender**: a `surrender` decision. Taking the surrender gives fate `taken`; striking gives `slain`, which
    clashes with good alignments (spec 018 tensions).
- **End of the fight**: the duel ends when a resolve reaches 0.
  - The adversary breaks: victory. The fate is drawn from the villain's allowed fates (taken, slain, banished,
    broken), shaped by the last option's approach.
  - The company breaks: defeat. The fate is `holds` or `escaped` (spec 020), and members may fall as today.
  - `duelCeiling` exchanges (about 12): the adversary flees. This is always told as an escape, never as a victory.
- **Ending**: spec 020's ending rules by clues still apply on top (no clue found: a victory is bittersweet).

**Rationale**:

- The length follows the rolls (US2), and the adversary acts between turns.
- The existing climax content stays in use, and the decision/roll pipeline is reused, so dice, outcomes, seals and
  keys work unchanged.

**Alternatives considered**:

- A fixed number of steps: rejected by the maintainer.
- Boss pressure (spec 018): it counts up to a threshold, which is again a fixed count in disguise.

**Measured (stage 2)**, `campaign.duel.sim.test.ts`, about 1,100 duels in rules-7 arcs played with random choices
(bargains accepted about half the time):

- Exchanges: min 1 (a bargain accepted after the first exchange), quartiles 3 / 4 / 6, max 9; no count above 35%.
- The adversary acts in 97% of duels. Shares of actions: press 33%, reinforce 19%, bargain 14%, flee 10%, turn 10%,
  sacrifice 9%, surrender 5%.
- Endings: defeat 34%, victory 32%, bittersweet 18% (16% bargained), escape 16%. Victory fates: slain 11%, broken 8%,
  taken 6%, surrendered 5%, banished 3%. Defeats: holds 17%, escaped 18%.
- Tuning after measuring: company resolve 7 (5 lost too often), a failure costs the company 1 and a critical failure 2,
  and a losing adversary flees with weight 2.

**Implementation notes (stage 2)**:

- Exchanges are ordinary `situation` decisions on the climax's own nodes (cards, modifiers, clues, sky and dice are
  reused); the decision carries `duel` (words, last action, chase). Only `bargain` and `surrender` are new decision
  kinds.
- The climax's approach nodes keep their texts. An approach outcome that used to end the arc early (a clue or a
  critical success at the start) is told with `duel.approach` and leads to the adversary's ground (the node whose
  options lead nowhere further; a boss's `beaten` node is skipped). Exchanges there are told with `duel.exchange`, and
  the next exchanges open on `duel.prompt` by the adversary's word, or `duel.chase`.
- `turn` turns a side character met in the arc against the company (hostile) and costs the company 1; it needs one
  and a company of two or more. `reinforce` is never drawn once the way in is known.

## R4. Costs of failure

**Decision**: under rules ≥ 8, after an outcome is applied, `costOf(situation, option, outcome, state)` adds a cost
when the outcome is a failure without a lasting effect, or is a critical failure.

- **Choosing the cost**: the cost kind comes from the option's or the situation's `costs` tags (theft, fall, flight,
  seizure, ally, debt, name). Otherwise it comes from a default table by kind: investigation gives name, social gives
  ally, journey gives fall, encounter gives flight. The draw uses `${seed}:cost:${index}`.
- **Weight of the run**: `run ≥ costRun` (2) upgrades the cost by one step:
  - an item becomes a relic;
  - −1 attitude becomes the ally leaving;
  - a small debt becomes a heavy one;
  - standing −1 becomes −2.
- **Lost items**: they go to `state.lost` (`{ item, how, from, member }`). A recovery scene (`when.lost`, `since: 8`)
  can return them.
- **Relics**: items with `rarity` `rare` or `legendary`. If nothing fits a theft cost (an empty bag), the cost falls
  back to gold, then to standing.

**Rationale**:

- It fixes the maintainer's "nine failures, nothing lost" without rewriting 139 existing scenes' outcomes: costs are
  layered on.
- Tags let the builder make costs plausible (a theft only where a thief could act).

**Alternatives considered**:

- Rewriting every failure outcome: too large, and it would change older arcs unless duplicated.

**As built (stage 3)**: a few choices moved from the plan while building.

- **When**: a failure that left nothing lasting costs something with `failureChance` (0.55). A critical failure that
  left nothing always costs something (`criticalChance` 1); one that did costs more with `criticalExtra` (0.3).
- **Heavy**: from `costRun` (3) failures in a row, a critical failure one sooner. A heavy failure always costs
  something. Heavy costs take a relic when one is carried, are larger debts, cost two standing or reputation steps,
  and three attitude steps for an ally. Light costs never take a relic.
- **Fallbacks**: with no item to take, gold goes instead (`goldLoss` 10/25). With an empty purse, the company's name
  pays.
- **Tolls (FR-066)**: seizure, ally, debt and name costs can be bought off when the purse holds `tollPrice` (15/40).
  The company gets a `toll` decision, pay or yield, with no roll. The price shows on the paying card, never the odds.
- **Recovery**: four scenes (`recover-*`: pawnshop, robbers' camp, river, market) come only while something is lost
  (×`markWeight`). Their success returns the most recent lost item.
- **Watch nights (FR-067)**: each watch draws a night kind: noise, visitor, thief, beast, weather, sleepless or sign.
  Each night has two lines per outcome. A thief takes something on a failed watch. Visitor, sleepless and sign nights
  ask a question with no roll before the camp.

**Measured (stage 3)**, `campaign.costs.sim.test.ts`: the same 300 campaigns × 3 arcs, played once pinned to rules 7
and once on rules 8, with seeded random choices. Confrontation exchanges are left out.

|                                | Rules 7 | Rules 8 |
| ------------------------------ | ------- | ------- |
| Failures                       | 3,645   | 3,586   |
| … that leave something lasting | 42%     | 82%     |
| Critical failures              | 753     | 756     |
| … that leave something lasting | 92%     | 99%     |
| Costs paid by the company      | 0       | 2,166   |
| Tolls offered                  | 0       | 366     |
| Items won back                 | 0       | 205     |
| Game overs                     | 7 / 300 | 7 / 300 |

SC-004 holds: most failures and nearly every critical failure now leave a mark. Game overs did not rise, so no
tuning was needed. Because recovery scenes take a few turns that clue scenes used to get, arcs where every clue is
found fell from about 15% to just under it. The clue simulation now checks 13%.

**Revised (maintainer feedback, rules 9)**: rules 8 made a cost heavy from the third failure in a row (the second
for a critical failure), always charged a heavy cost and always charged a critical failure that left nothing. Those
are fixed counts the player can feel, and certainties, which the spec rules out. Rules 9 (`gradedCostWanted`) keeps
the same kinds and tolls but only raises chances:

- a cost comes with `failureChance` (0.55), or `criticalChance` (0.85) on a critical failure, plus `runStep` (0.1)
  per earlier failure in a row;
- it is heavy with `heavyStep` (0.22) per earlier failure, plus `heavyCritical` (0.2) on a critical failure;
- every chance stays under a hidden `ceiling` (0.95), so nothing is ever certain.

Rules-8 arcs replay as they were (`campaigns-021-rules8.json`). Measured the same way as above (300 campaigns × 3
arcs, against rules 7): 80% of failures and 98% of critical failures leave something lasting, 411 tolls offered,
191 items won back, and 7 game overs out of 300, as before.

## R5. Afflictions

**Decision**: afflictions extend spec 020's marks (`state.marks.afflictions`). Kinds live in
`CAMPAIGN.afflictions`: `{ id, family, blocks: Tag[], burdens: Tag[], scenes, overcome: boolean }`.

- **Order of leaders**: today the leader of an option is the best-suited free member. Under rules ≥ 9 the order is:
  1. members not blocked;
  2. if all are blocked, the best member burdened (keeps the worse of two rolls, like a curse).
- **Burdens and vows**: a burden is told after the roll (`Entry.afflicted`). A vow's tag (lie, kill, gold) is
  `breaks`: leading breaks the vow, gives `vowBroken` and a consequence (standing with the member's people, or
  discontent), and the vow ends.
- **On the card**: a blocked member's name appears in words ("Ilse cannot face deep water"). It shows only when the
  best-suited member is blocked, so the card's shape is unchanged and no odds are shown.
- **Sources**:
  - a critical failure in a scene with the matching tag (a fire scene gives a fear of fire);
  - a lost duel exchange: a handicap, at `afflictionChance`;
  - an accepted bargain: a vow or a blood curse;
  - nightmares: a defeat or a member's death.
- **Overcoming**:
  - Scenes `when.affliction` weigh ×`markWeight` and name the member as `{actor}`.
  - A success with `{ overcome: true }` ends the affliction, and `state.marks.overcome` keeps it for the title and the
    epilogue.
  - Handicaps never go away.
- **No limit**: a member may carry any number of afflictions; gaining one they already have deepens it instead
  (harder to overcome, told in the tale). Playability comes from the leader rule above: options never close for the
  whole company.

**Rationale**:

- These are lasting non-stat effects (US4) built on the leader-choosing code and the marks module.
- The card rule keeps FR-062 (no hint of which option is best) while telling the player why someone else leads.

**Alternatives considered**:

- Skill maluses: rejected by the maintainer.
- Hiding blocked options: it would change the count of cards and tell the player something.

**As built (stage 4)**: afflictions take rules **10** (rules 9 went to graded costs); rules-9 arcs replay through
`campaigns-021-rules9.json`. Spec 020's injuries stay separate (a skill malus kept for older content). Leaders go in
tiers: members the option does not weigh on (or only burdens), then blocked members, vow-breakers last. A broken vow
ends, adds hidden discontent and costs a point of the company's name. A deep affliction is eased by a first won
scene, lifted by a second; a kind lifted or broken never returns. Every source is a draw (`tuning.afflictions`):
phobia on a critical failure facing the fear (0.45), handicap on a critically lost duel exchange (0.12), vow or blood
curse on an accepted bargain (0.6), nightmares after a death or a defeat (0.35); a watcher with nightmares may get a
nightmare night (0.5).

**Measured (stage 4)**, `campaign.afflictions.sim.test.ts`, 300 campaigns × 3 arcs with random choices, rules 9 vs
rules 10: 56% of campaigns see someone afflicted (0% before); gains: nightmares 100, vows 48, handicaps 34, phobias 32,
blood curses 25; 8 deepened, 24 overcome, 9 vows broken, 19 burdens told. Game overs: 3% before, 3% after. A first
run with the handicap chance at 0.3 gave 95 handicaps, too many for a wound that never heals: lowered to 0.12.

## R6. Living towns and rulers

**Decision**: each entry of `CAMPAIGN.towns` (index = town id, names in the locale) gains:

- `people`: a race or `mixed`;
- `districts`: `{ id, buildings }[]`. Each building of the town sits in one district, so buildings stay as in spec 018
  for older arcs;
- `factions`: ids from `CAMPAIGN.factions`, each with a kind (guild, temple, watch, ring, house) and a district;
- `rulers`: weights of ruler kinds for this town, overriding the defaults for its size (optional).

**Rulers are drawn, not set.** `rulerOf(campaign, state, place)` draws once per campaign and town from
`${seed}:ruler:${town}`:

- **Kind**: from `tuning.towns.rulers[size]`, with `none` among them. Defaults: a village gets elder, headman, mayor or
  none; a town gets reeve, mayor, council or none; a city gets lord, prince, merchant council or (rarely) none.
- **Person or body**: elders, headmen, mayors, reeves, lords and princes are people with a name, a gender and a people.
  Councils are bodies with a name but no gender.
- **People**: the town's people most of the time, otherwise any race.
- **Temper and rule**: drawn from weights (`tempers`, `rules`), shifted a little by kind. Elders are more often loved,
  princes more often feared. Nothing guarantees any combination: one campaign may have only kind rulers, another two
  tyrants.

Titles agree with the ruler's gender in French (« l’ancienne », « la maire », « le doyen »): locale titles use
`{{ruler:m|f|n}}` selections, and texts never make other words agree with `{ruler}`, as for `{actor}`.

**Standing**:

- **Peoples**: from `{ standing: { people: race | 'town' } }`, where `'town'` means the town's own people.
- **Factions**: from `{ standing: { faction } }`.
- **Rulers**: from `{ standing: { ruler: true } }`, meaning the current town's ruler. It is a no-op where there is
  none.
- **Range**: each standing goes from −2 to +2, with the words hated, shunned, neutral, liked, honoured.
- **Spec 020's per-town standing**: kept, and combined.

**Effects in a town (rules ≥ 10)**:

- **Prices**: each step of people standing in the town moves prices by `peopleFactor`.
- **Refusals**:
  - a building refuses with reason `shunned` when the company is hated by the town's people;
  - a faction's building refuses (reason `faction`) when that faction hates the company;
  - a hostile ruler's town charges a toll on entry and sets a watcher (scenes `when.ruler: 'hostile'`).
- **Persecuting rulers**: their towns draw `when.rule: 'persecuting'` scenes on most visits (`ruleWeight`): help the
  townsfolk or serve the ruler, with opposite standing effects.
- **Fallen rulers**: a ruler falls through an effect `{ ruler: 'fall' }`, and `state.rulers[town]` counts the falls.
  The next ruler is drawn from `${seed}:ruler:${town}:${n}`, and the town may be left with no one in charge.
- **Rulers tied to the adversary**: a villain's data may name a tie (`ally`, `puppet`, `victim`). It applies at
  `tieChance` to a town of the arc that has a ruler (seeded `${seed}:tie:${arc}`), never forced.
- **Towns with no ruler**: no toll, no ruler scenes, no ruler line in the header. The mood comes from the people and
  the factions.
- **Members' race**: entering a town whose people is a member's own race gives a welcome line and a better price, unless
  that member is personally shunned (`standing.people` hated through their own deeds). A member of a people the town
  distrusts (data `distrusts`) is watched.

**Hubs, side quests and quest kinds**: see R9 to R12.

**Town scenes in the arc**: a building's situation drawn under rules ≥ 10 counts as an arc scene for the pace (it may
end the lead, find clues, raise the scheme). Days spent in town (inn, errands) already advance the scheme clock
through `passDays`.

**Rationale**:

- It reuses the town visit loop, the building rows and the refusal reasons already in place.
- Districts group buildings, so the UI change is a heading per district.

**Alternatives considered**:

- Generated towns: unwanted, since the map and the 12 towns are fixed (spec 019).
- Factions as cast members: they need standing across arcs, while the cast is per arc.

**As built (stage 5, rules 11)**:

- Living towns came in at rules 11 (afflictions took 10); `hasLivingTowns` gates everything, and rules-10 arcs replay
  through `campaigns-021-rules10.json`.
- Standing effects are `{ regard: { people | faction | ruler, by } }` (spec 020's `{ standing }` keeps its meaning; in a
  town of one people it also moves that people's regard). Regards live in `state.marks.regard` (`people:<race>`,
  `faction:<id>`, `ruler:town:<name>:<falls>`), falls in `state.marks.falls`; both replayed, never stored.
- Rulers: `rulerOf(campaign, place, falls)`; a ruler who follows a fall never persecutes. Person rulers' titles come
  after their name ("Maera, elder of the village"); councils carry their article. French texts never put `{ruler}`
  after de/à/le…; faction names all start with « la », so `{faction}` may follow « de ».
- Street scenes (17, `CAMPAIGN.streets`): drawn on entering after the guards and the debt collector
  (`${seed}:streets:${index}`, `streetChance`, ×`ruleWeight` where the ruler persecutes; conditional scenes weigh
  ×`markWeight`); begun "in town", they return to it and count for the pace, like building scenes.
- Kin and distrust: `announce-town-kin` / `-town-distrust` on the first stop in a town in an arc (one member each).
- Prices: `state.town.factor` (people regard, kin, a distrusted member, a hostile ruler), refreshed when a building's
  services are listed.
- Not built here: rulers tied to the adversary (deferred to stage 8), per-member shunning.

**Measured (stage 5)**: 200 campaigns × 3 arcs, random choices (`campaign.towns.sim.test.ts`):

|                                        | rules 10 | rules 11            |
| -------------------------------------- | -------- | ------------------- |
| Game overs                             | 4%       | 4%                  |
| Town visits                            | —        | 309                 |
| Street scenes                          | 0        | 114 (37% of visits) |
| Kin / distrust lines                   | 0        | 168                 |
| Regard changes                         | 0        | 110                 |
| Rulers fallen                          | 0        | 1                   |
| Shut buildings seen (shunned, faction) | 0        | 0                   |

Random play rarely makes a people or a faction hate the company (it takes two bad turns with the same people), so
refusals are covered by tests rather than by the simulation.

## R9. New places without changing older arcs

**Decision**: new places (hamlets, villages, a capital) are appended to `places.<kind>` with `since: 11`. Every draw of
a place index (crossroads, arc places, hook places) filters the list by the arc's rules before drawing, so an older arc
draws from the same list as before. `CAMPAIGN.towns` gains entries for the new places; sizes `hamlet` and `capital` are
new values of the size union. The map places them like any place (spec 019) and uses the village and city icons until
hamlet and capital icons are painted.

**Rationale**: appending to a list changes `random.int(list.length)` for older arcs; filtering by `since` keeps them.

**Alternatives considered**: a separate list for new places (two code paths everywhere places are read).

## R10. Districts and incidents

**Decision**: a town's visit gains a `district` step when the town has more than one district. Moving costs
`districtHours` (half a day for two moves), which `passDays` counts. Incidents are drawn on entering a town and on
entering a district (`${seed}:incident:${index}`) with chance `incidentChance` by size, weighted by the ruler's rule
(riots and executions under persecuting rulers), the people, the season and the pace (the adversary's agents more often
in the hunt). An incident is a situation of kind `incident` with `since: 11`; options act, help, profit, stay out
(staying out is always there). `when.arc` hooks give clues or meet lieutenants. A villain may have `lair: 'town'`:
the confrontation then moves to `lairTown` (drawn among visited towns of its people, or any town) and plays in its
district.

**Rationale**: incidents make towns places where the story happens (FR-072) using the scene pipeline.

## R11. Side quests

**Decision**: a side quest is replayed state: `{ id, giver, goal, target, arc, status, known }`, id `s<n>` in order of
taking. Offers come from:

- the notice board (`board` service of taverns, guild halls and the adventurers' guild): 1–3 offers drawn from
  `${seed}:board:${index}`;
- townsfolk and faction scenes with a `{ offer: goal }` effect;
- the adventurers' guild: contracts (hunt, clear, escort) with better rewards and a guild name in words.

Accepting adds it; there is no cap on open quests. An offer may carry a deadline `due` (a day, drawn with the offer
from `${seed}:board:${index}` at `deadlineChance` by goal: escorts and protections almost always, finds rarely),
rendered as words from the calendar (`dueWords`: the season's end, the next new moon, the week's end, the first
snow…); `passDays` fails a quest whose `due` has passed (`announce-side-missed`, a line telling what happened without
the company). Taking many quests is its own risk: deadlines are missed and the scheme advances. Its scenes (`when.side: goal`, `since: 12`) are drawn among ordinary scenes
with weight `sideWeight` while it is open and the company is at or near its target. It ends on its scene's success
(`{ side: 'done' }`) or failure (`{ side: 'failed' }`), or when abandoned at a town (`abandon` service). Bound side
quests (`bound: true`) fail at the arc's end; others carry on. Rewards go to the giver's standing and the bag.

**Rationale**: side quests are scenes with a goal, like arcs on a small scale, and reuse draws, outcomes and the
journal. No count of scenes: the quest ends on its scene's outcome.

## R12. Main quest kinds

**Decision**: under rules ≥ 13, `questKindOf(seed, arc, state)` draws the arc's kind from `${seed}:quest:${arc}`:

- `scheme`: today's arcs (villain and goal);
- `town`: a town's trouble. Goals: bring down a ruler (needs a persecuting or feared ruler met), free a town from a
  faction, defend a town; the adversary is the ruler, the faction's head or a villain;
- `personal`: a member's quest. Kinds: bound to an enemy, cursed, lost heir, reincarnation of a god, vanished kin,
  broken oath. The member is drawn among free members; a member whose spec 017 secret fits the kind weighs more
  (`secretFits` in data). The adversary is a villain tied to the member, or a figure with its own resolve.

Weights (`questWeights`) favour `scheme`, rise for `town` when a persecuting or feared ruler was met, and for `personal`
with members who have fitting secrets and after the first arc. Nothing is guaranteed. The kind is not stored: it is
replayed from the seed and the state at the arc's start, like the villain. Revelation scenes (`when.reveal`) open
personal arcs; the end leaves a mark (`personalMark`: title, affliction or gift).

**Rationale**: it ties arcs to towns and to the company (US10) while keeping the arc engine: an arc still has an
adversary, clues, a pace and a confrontation.

**Alternatives considered**: personal quests as side quests (they would not shape the arc, and the maintainer asked
for main quests).

## R7. Words, never numbers

**Decision**: every new value has a word scale in `campaignView.ts`:

- the fight's state (adversary: falters / wavers / holds / presses; company: holds / strained / breaking);
- standing (hated…honoured);
- ruler kind, temper and rule (or no one in charge);
- the town's mood.

The failure run, resolves, the scheme clock, knowledge and `stale` are never rendered; a test compares renders with
different hidden values.

**Rationale**: FR-013, FR-023, FR-064.

## R8. Baseline for SC-004

**Decision**: before stage 3, a simulation over 1,000 rules-5 arcs measures the share of failures and critical
failures that leave a lasting consequence. The result is written in this file. Stage 3's simulation then checks
SC-004 against it.

**Result**: measured on rules 7 (the last rules before stage 3) over 300 campaigns × 3 arcs, not rules 5. Rules 6
and 7 left failures as they were, and rules 7 is what stage 3 is compared with. Outside confrontations, 1,543 of
3,645 failures (42%) and 695 of 753 critical failures (92%) left something lasting: a wound, an ailment, a dire
state, a lost item, a debt, an injury, a death, a departure, lost goodwill or standing, or lost gold, food or
reputation. Stage 3's figures are under R4.
