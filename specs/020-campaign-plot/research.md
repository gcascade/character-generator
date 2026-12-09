# Research: Campaign Plot

Decisions taken while planning spec 020. Each builds on the campaign engine of spec 018 (pure, seeded, replayed from
choices) and the map of spec 019.

## R1. Keeping older arcs as they were told

**Decision**: every arc stores `rules` (an integer, absent = 0). `PLOT_RULES` is 1 after stage 1 and rises by one
with each engine stage (2: clues, 3: sky, 4: adversary, 5: marks). New arcs (`startCampaign`, `choose` at an arc end)
are stamped with the current `PLOT_RULES`; the engine reads `rulesOf(campaign, arc)` and enables each behaviour only
from its stage. New situations carry `since: n` and are never drawn in arcs with `rules < n`. Edits to existing
situations are limited to (a) text, and (b) effects that do nothing under older rules (a `clue` effect in an arc with
no clues). Fixtures recorded before stage 1 (inputs + a digest of every arc's journal) are replayed by a test after
every stage.

**Rationale**: FR-030 and SC-007 require arcs begun before the feature to replay as told; the staged delivery means the
same holds for arcs begun between two stages. A number per arc is the smallest stored addition; behaviour stays in
code, where it is tested.

**Alternatives considered**: a storage migration (cannot turn old choices into a three-act story: the choice indexes
would point at different options); changing every arc at once, as spec 018's stages did (breaks FR-030); a copy of the
content per stage (thousands of duplicated lines).

## R2. Acts over the existing arc plan

**Decision**: `arcPlan` keeps its length (6–12) and twist draw for every arc. For rules ≥ 1, `actPlan(seed, arc)`
(seed `${seed}:acts:${arc}`, its own stream so `arcPlan` is unchanged) splits the situations before the climax into the
lead (from 2 to ⌊(length − 1) / 2⌋ situations) and the hunt (the rest, at least 2); the confrontation is the climax.
The twist is moved into the hunt (`twistAt` clamped to the hunt). `stageAt` maps acts onto the existing stages: the
lead's first situation is `opening`, the rest `middle`; the hunt is `middle` with its `twist`; the confrontation is
`climax`. Situations may narrow this with `acts` (e.g. clue scenes of kind "true plan" only in the hunt). Roaming
bosses are drawn only in the hunt; the villain's boss fight (when drawn) is the confrontation.

**Rationale**: the length, villain clock, bosses, recruits and towns keep working; the acts are a reading of the same
turn counter, which needs no storage and never shows a number.

**Alternatives considered**: separate lengths per act (changes arc lengths, FR-002 says they stay); acts triggered by
clue counts only (an arc without clues would never reach its end).

## R3. Decisions that are not situations: vigils and the point of no return

**Decision**: the vigil and the point of no return are decisions that do not advance `turn` (like town visits), so the
arc's six to twelve situations are unchanged (FR-002 counts situations). A vigil is three decisions in a row: the talk
is told without a choice (an `announcement`-like entry with two members), then `watch` (one option per free member),
then `camp` (tend, mend; study from stage 2). Order at the end of the lead: vigil → (stage 4: the adversary's move) →
act announcement `act-hunt` → the hunt's first situation. At the end of the hunt: point of no return (stage 2;
stage 1 goes straight on) → vigil → move → `act-confrontation` → the confrontation. Seeds: talk
`${seed}:vigil:${arc}:${act}`, watch roll through `campaignDice.stream` like any roll. A company of one gets a solitary
night (no talk, watch is automatic: the single member).

**Rationale**: decisions keep the "inputs are choices" model; not counting them keeps the arc lengths and the villain
clock rules readable. A watch is a roll (perception of the chosen member): critical success spots and avoids a danger
(+ a clue from stage 2), success quiet, failure a minor loss (supplies), critical failure a surprise (a wound).

**Alternatives considered**: a single vigil decision with combined options (too many options); vigils as situations in
the content (would consume the arc's length).

## R4. Clues

**Decision**: each arc has 3–4 clues drawn from `${seed}:clues:${arc}` among the adversary's clue list (kinds
`weakness`, `wayIn`, `insideAlly`, `truePlan`, `lieutenant`; at most one per kind, `weakness` always). They are not
stored: `cluesFor(campaign, arc)` recomputes them. `state.clues` holds the ids found in the current arc (and
`state.cluesFound[arc]` for the journal of earlier arcs). Outcomes may carry `{ clue: kind | 'any' }`: on success or
better it reveals the first unknown clue of that kind (or the oldest unknown), else nothing; a failure leaves it
unknown, its exit line (stage 3) says what was missed. Clue scenes weigh `clueWeight` (×3) in the lead and the hunt
while a matching clue is unknown. In the confrontation, each confrontation option may list `clues` (kinds): a found
clue adds `clueBonus` (source `clue:<kind>`) and `needs.clue` opens options otherwise unavailable; each unknown
`weakness` or `wayIn` clue adds `missingClue` (negative, source `clues`). Endings: all clues found and a success or
better → `victory` even if it was `bittersweet` by the outcome alone; no clue found → a `victory` becomes
`bittersweet`.

Nothing on the cards betrays a clue (maintainer, 2026-12-09: "I don't want to know, as a player, whether I pick the
best of the three choices"). `OptionView` gets no clue field; option order stays the content's order; an option opened
by a clue (`needs.clue`) has a `replaces` partner that is shown when the clue is unknown, so the count of options never
changes. Clue texts are written as facts the player can reason with (`clues.<id>.found`: "Mother Sorrowmere cannot
cross running water"), and the confrontation's options are written so that a reader of the journal can match them
("Lure her across the mill-race"), without a shared keyword that would make it mechanical. The dice result after the
roll lists the clue among its sources (numbers are allowed after a choice).

Knowledge (FR-039): the journal's "What is known" lists, in story words, the clues found, what the vigil's study
added, rumours still open (`state.rumours`, existing), advice from friendly cast members (`advice.<role>` lines drawn
when an informant or ally turns friendly), omens told (stage 5) and what a successful watch saw. All come from the
replayed state; none is stored.

**Rationale**: a fixed set per arc gives the trail something to fill and the journal its "remains in shadow" list, with
no counts shown. Writing clues as facts keeps the reward (better odds, better endings) while leaving the inference to
the player.

**Alternatives considered**: open-ended clue counts (no "remains unknown" list); a seal or the modifier on the cards
(tells the player which choice is best, rejected by the maintainer); adding opened options as extra cards (a fourth
card would stand out).

## R5. The point of no return

**Decision**: when the hunt's last situation ends (rules ≥ 2), a `noReturn` decision offers `strike` and `prepare`.
`prepare` costs `prepareDays` days (passDays: rations, hunger, the clock), gives the villain `prepareVillain` days on
its clock, triggers an adversary move (stage 4) and adds one more hunt situation (`state.prepared` + 1; the climax test
becomes `turn >= length - 1 + prepared`). After two, only `strike` remains (`available: false`, reason `noReturn`).
Each option says its cost in words (`campaign.noReturn.prepare.hint`: time passes, the adversary moves); a starving or
hunted company sees the risk in words.

**Rationale**: a decision, not a situation, so arc lengths stay readable; the cost is time and the adversary's clock,
already in the engine.

## R6. Exit lines, leaving lines and richer narration

**Decision**: text only, rendered for every arc (they change no decision, so older arcs gain them without changing
their journal). Locale content per situation: `exits.<outcome>` (one line per outcome) and optional
`exits.<optionId>.<outcome>` when an option changes the meaning; `leave` (a line naming the place or person left);
fallbacks `leavings.<kind>` per situation kind with `{place}` (named places carry their article, never after à/de/le).
A `setting` line per scene comes from the sky (R7) and the place. The tale renders, per scene: setting, node text,
outcome, exit, and — when the next thing is a crossroads, a town, an act change or another scene — the leaving line
before it. A content test checks every situation has an exit for each outcome reachable from its nodes and a leave or
a fallback, in both languages, with the same placeholders. Vague outcome lines are rewritten in the builder from a
review list (the miller's `failure` as the reference); `src/data/campaign.test.ts` keeps a small list of banned vague
endings.

**Rationale**: per-outcome exits are 139 × 4 lines per language: large but builder-made; per-option exits only where
needed. Rendering-only keeps older arcs intact.

**Alternatives considered**: exit lines derived from effects (cannot name what was lost: "the miller's directions");
per-option exits everywhere (~1,700 lines per language for little gain).

## R7. Weather and time of day

**Decision**: `skyOf(campaign, state)` draws a time of day (dawn, day, dusk, night) and a weather (clear, rain, fog,
storm, snow) per situation from `${seed}:sky:${arc}:${turn}` with weights per season in tuning (snow only in winter,
never in summer). Rules ≥ 3 add sky modifiers from tuning (fog: perception; storm: athletics; night: everything but
stealth; snow: survival) to options in that scene, source `sky`. The scene's setting line names the sky; the page header
shows its pictogram and words. Town buildings have no sky modifier.

**Rationale**: drawn, not stored; a separate stream leaves the other draws unchanged.

## R8. The adversary: schemes, lieutenants, moves, returns

**Decision**: villains in `campaign.json` gain `scheme` (three stage texts in the locale), `lieutenants` (1–2 ids;
names, genders and epithets in the locale), `places` (favourite place kinds: weights ×1.5 for their scenes), `clues`
(R4) and `moves` (allowed move ids). The scheme's stage is the act (lead 1, hunt 2, confrontation 3), told at each act
change. Moves (`MOVES`: `lieutenant`, `closeTown`, `hostage`, `bounty`, `ward`, `ally`) are drawn per change from
`${seed}:move:${arc}:${n}`; each changes the next act (a lieutenant scene weighs ×4, a town of the arc refuses the
company, an ally from the cast is held, `hunted` for the act, the confrontation's `ward` −10 unless the weakness is
known, a new rival in the cast). Lieutenants have fates in `state.lieutenants` (`met`, `beaten`, `spared`, `escaped`):
beaten ones are filtered from later scenes and from the confrontation's guard; spared or escaped ones may return.
Returning adversaries: an arc whose confrontation ended in `defeat` or `bittersweet` marks its villain `escaped` in
`state.foes`; when drawing the next arc (`choose`, rules ≥ 4), an escaped villain weighs ×3 and the arc's opening
recalls the earlier meeting (`openings.returning`). Dialogues: cast scenes may mark a node `dialogue`; its locale text
is a list of `[speaker, line]` (`npc`, `actor`, `other`), rendered as bubbles; the plain text stays as a fallback for
the chronicle.

**Rationale**: everything is content plus small, seeded draws; fates live in the replayed state.

## R9. Lasting consequences ("marks")

**Decision**: a `marks` record in the state (replayed): `injuries` (member → lasting injury ids with the arc and the
scene: `limp` adds a day to wild roads, `scar` is told in the epilogue, `blindEye` −5 perception), `debts`
(creditor: a cast id or a content creditor, size in words: small/heavy; collected in towns by `debt` scenes),
`favours` (owed to the company or by it, by whom; the company may call one in as an extra option in a hard scene:
`favour` option, used up), `standing` (town place key → −2..+2: welcome/cold/barred; separate from reputation; barred
towns refuse entry, welcome ones lower prices), `rivals` (a content rival company met, with their fortunes: they race
the company to a clue or the confrontation), `omens` (an omen id told and the scene id it foretells; when that scene is
drawn its opening recalls the omen and the omen is fulfilled). Effects add them (`{ injury }`, `{ debt }`,
`{ favour }`, `{ standing }`, `{ rival }`, `{ omen }`); conditions `when.debt`, `when.favour`, `when.standing`,
`when.rival`, `when.omen` draw the scenes that bring them back (×3 weight). Shown in words on the sheet (injuries) and
in the journal (debts, favours, standing, rivals, omens). The epilogue mentions injuries, unpaid debts, rivals and the
adversary's fate.

**Rationale**: one module, one state record; each mark has a way in (effect), a way back (condition) and a place on
screen.

## R10. Words-only views

**Decision**: `questOf(campaign, state, locale)` returns only strings and flags (act, title, sentence, clues found
with text, unknown clue kinds as "what remains in shadow" phrases, the adversary, scheme stage line, people with fates
in words, the latest move, notebook entries with their day). The trail, the journal, the shared arc and the chronicle
read it. A test renders it for every act, clue state and locale and asserts no digit outside the notebook's day field.
The trail's banner position is a CSS fraction computed from act and clues, never displayed.

## R11. The play page (stage 6)

**Decision**: assemble the frozen layout from new components; reuse `TaleView`, `DiceRoll`, `OutcomeView`,
`SkillGrid`, `CastList`, `CampaignMap` (`mapOf` + a viewBox centred on the current place for the minimap), `ExportMenu`.
Desktop: two columns (scene 1fr, right rail 300 px with party frames and minimap) under the game bar and the trail.
Phone (< 600 px): compact bar, trail with the map medallion, scene and cards, `BottomNavigation` (Tale, Journal,
Company, Map) with a "new" dot; panels open as full-height drawers and never cover the cards while open-less. Keys:
`useCampaignKeys` listens on `window` (ignored in inputs, textareas, contenteditable, while the tale types or the dice
roll, or with a modal open except Escape); cards show their key discreetly and carry `aria-keyshortcuts`. Animations:
CSS keyframes in the components' `.css`, disabled under `prefers-reduced-motion: reduce`; the "seal flies to the trail"
uses a FLIP translate from the outcome seal to the trail slot.

**Rationale**: MUI and CSS cover it; no animation or hotkey library (principle VI).

## R12. Content production

**Decision**: the Python builder outside the repo writes `campaign.json` and both locale files, then
`npx prettier --write`. Each stage adds its content with `since` (new scenes) and keeps existing ids. The content test
grows per stage (exits, leavings, dialogues, clue kinds per villain, move texts per voice, French rules, no `{actor}`,
`{npc}`, `{lieutenant}`, `{villain}`, `{place}` after an elidable word).

## R13. Narrator voices

**Decision**: new announcements (`act-hunt`, `act-confrontation`, `noReturn`, `move-<id>`, `clue`, `omen`, `vigil`)
get lines in every voice (`texts.narrator[voice]`), checked by the content test; the random voice keeps its per-match
draw.
