# Research: Campaign endings and legacy

## R1. How a campaign opens its last act

**Decision**: at an arc's end, "retire" (and "end" after the arc against the mastermind) opens the last act instead of
ending the campaign. In the middle of an arc, ending records a reserved choice value, `CLOSE_CHOICE = 99`
(`MAX_OPTIONS`), at the point where the player stopped; `advance` reads it before anything else and opens the last act.
Both only when the arc's rules are ≥ 34 and someone is free; older arcs retire as today.
`campaign.retired` is set once the last act is over.
**Rationale**: `retired` alone cannot say where the last act began once choices follow it. A choice value needs no new
field in storage or in links; both already accept up to 99, and no list of options comes near it.
**Alternatives**: a `closing: { from }` field (one more thing to store, share and keep consistent); playing the last act
outside the replay (its choices would be lost on reload).

## R2. The steps

**Decision**: `state.closing = { from, step, … }`, replayed. Steps, each skipped when it has no sense:
`evening` (announcement, no choice) → `farewell` (one or two choices) → `holdings` → `future` → end. At most four
choices, never a roll. `holdings` offers two to four of: share equally, give to those the company met (a cast member or
a town it knows), a grave or a family (someone died), keep it for the road. `future` offers: settle where they are, each
their own road, pass the name on, and, with a debt, a captive or an open quest, one last thing to put right.
**Rationale**: matches FR-001 and FR-002; options come from the campaign, so two endings do not show the same cards.
**Alternatives**: a full extra arc (too long: the spec asks under five minutes).

## R3. The farewell

**Decision**: a conversation (`talk: true`, `camp: 'farewell'`, own locale texts) starting directly on its exchange:
`open` with three replies, then for some a second exchange `tells` with two or three. No reply rolls. The pair comes from
`campPair` over the whole history rather than since the last camp, and the scene is drawn with the existing `pair`
conditions (close, strained, rescue, grief, quarrel…). The bond moves at the end like in a camp talk; the epilogue tells
the last bond and the reply's tone. Alone: a short moment with a befriended side character, else nothing.
**Rationale**: reuses `DialogueView`, reply bubbles, journal and chronicle; the tone follows what was lived.
**Alternatives**: plain narration (no choice, FR-003 fails).

## R4. A lost company

**Decision** (changed while implementing): the aftermath is rendering only. `aftermathOf` (`campaignEpilogue.ts`) says
how the company was lost (on the road, at the lair, in chains) and opens the epilogue as its `fall` chapter; no entry is
added and no draw is made.
**Rationale**: companies lost before this feature get it too, and older arcs keep replaying exactly with no gate.

## R5. Facts, then words

**Decision**: `factsOf(campaign, state): Fact[]` in `campaignFacts.ts` reads the state and returns typed facts with a
chapter, a subject and a weight; it knows no language. `epilogueChapters(campaign, state, locale)` keeps, per chapter,
the heaviest facts within a budget (never dropping a member), and words each with a variant drawn on
`${seed}:epilogue:fact:<kind>:<subject>`. Rendering only: campaigns finished earlier gain what their facts allow.
**Rationale**: one place decides what is true, one says it; both languages tell the same facts (FR-011); truthfulness is
tested on facts, not on prose.
**Alternatives**: scenes that push epilogue lines while playing (would change older replays and the state's size).

## R6. What may be said about secrets

**Decision**: a fact about a side character uses `roleOf` / `isRevealed`, like the introduction cards. A traitor never
unmasked is told as the ally they passed for, with one of a few lines that leave a doubt. A mastermind never named keeps
the existing `unknown` line. Discontent, grievances and hidden rivals never make a fact.

## R7. Weights and length

**Decision**: weights in `tuning.closing.facts` per kind (death and betrayal high, a town seen once low), more for what
lasted several arcs. Budgets: up to three adversaries, four people, three places, three promises (debts, favours, rival
companies), every member. Members' paragraphs keep today's parts and may name a fact already told ("near the inn that
Marta opened") only in later work.
**Rationale**: about twenty sentences plus members: under five minutes of reading (SC-002).

## R8. What a finished campaign leaves

**Decision**: `tracesOf(campaign, state)` gives `Trace[]`: `tale` (how the last great arc ended), `veteran` (a member
free or gone at the end), `grave` (a member who died, where), `town` (a town with a marked standing), `foe` (an ordinary
adversary escaped or holding). The mastermind is never a trace: another campaign has its own, and it would spoil it.
A trace holds what its texts need (names, place, villain, ending, character), the finished campaign's id and its
company's name; nothing else is read later (FR-015).
**Rationale**: a snapshot in the new campaign's inputs is what `cast` and `recruits` already do.

## R9. Which traces an arc gets, and when they are met

**Decision**: at `startCampaign` and `choose`, `tracesFor(seed, n, finished, company, earlier)` draws zero to two traces
on `${seed}:legacy:${n}`, preferring campaigns and kinds not yet used by this campaign, and never a veteran or a dead
member who is in the new company (same saved id, else same first name, race and class). During the arc a trace waits like
a personal quest: `drawTrace` gives it the evening with `happens(${seed}:trace:${arc}:${situations}, …)`, growing with
time and never certain. Trace scenes are asides (no turn, no pace, never colder). `town` traces speak when the company
enters that town; `foe` traces are used when the arc's villain is drawn.
**Rationale**: graded draws leave no rhythm to feel (FR-013), and a campaign without legacy never enters this code.
**Alternatives**: traces in the ordinary pools (would dilute the hunt's scenes and slow every draw).

## R10. An adversary from an earlier campaign

**Decision**: with a `foe` trace, `drawArc` gives that villain a higher weight (as `returnWeight` does); if drawn, the arc
opens on `announce-legacy-foe` after its opening. The new company does not know them; the player does.
The villain id is stored on the arc as today, so nothing changes for replays.

**Measured** (stage 2, 90 campaigns of three arcs after one to three finished ones): 84% meet at least one trace, 3.3% of
scenes are one, about one campaign in five opens an arc on an adversary the player knows.

## R11. The closed book

**Decision**: `ClosedBook` replaces the play layout when an ended campaign is opened (from the list or a link to it). When
a campaign ends while it is played, the page tells the epilogue first, then offers "Close the book", which shows the same
view. Tabs reuse `EpilogueView`, `Journal`, `CampaignMap`, `CastList` and `CompanySheet`. The list has two headed groups;
the ending in words comes from `endingWords(campaign, state)` (retired after a victory, a defeat, unfinished; lost;
mastermind overthrown, escaped, triumphant).
**Rationale**: only composition of existing views; no state is needed.
