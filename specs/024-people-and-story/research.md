# Research: People and story

## Stage 1: rivals that grow out of the story (rules 27)

### R1. What happens to the "rival" cast slot

- **Decision**: `castFor(seed, arc, npcs, npcUse, rules)` keeps drawing the same slots and occupations (same stream),
  then, for rules ≥ 27, turns each `rival` slot into a hidden rival with chance `tuning.rivals.hidden` (drawn on
  `${seed}:cast:${arc}:hidden:${i}`), else into the new role `stranger` (appended to `CAST_ROLES`). A hidden rival is
  stored as `rival` (the truth, like `traitor`) and shown as `stranger` until revealed (`cast:<id>` in `revealed`).
- **Rationale**: the stored cast stays the source of truth, links carry it as before (one more role index), older arcs
  keep their stored roles and replay exactly.
- **Alternatives**: hide the label only (still steers scenes: rival scenes would name them at once); drop the slot
  (fewer people met, fewer future rivals).

### R2. Effective role

- **Decision**: `roleOf(state, campaign, cast)` = `rival` when a rivalry is active or a hidden rival is revealed;
  `stranger` for an unrevealed hidden rival; else the stored role (traitors unchanged). Cast scenes (`castFit`),
  `CastList`, attitudes at arc start (`startAttitude`: hidden rivals start neutral) and texts use it. Older arcs
  (rules < 27) keep the stored role.
- **Rationale**: one function, used everywhere a role is read; nothing on screen tells a hidden rival apart.

### R3. Grievances and becoming a rival

- **Decision**: `state.rivals.grievances[cast]` (hidden number, replayed). It grows from: an attitude drop caused by
  the company (`+1` per step), a debt to that person broken, an outcome effect `{ grievance: n, why }` tagged in
  content (`affront`, `race`, `promise`). After each finished scene (not errands, duels or camp talks) every cast
  member met in the arc with a grievance draws `happens(${seed}:rivalry:${index}:${cast}, grievance,
tuning.rivals.become)` (`rising`, hidden ceiling < 1); allies weigh a little less, traitors never. On a hit:
  `state.rivals.rivalries[cast] = { why, since }` (why = the largest source), `announce-rivalry` names them once.
  A friendly attitude change on a rival draws `tuning.rivals.ease`: on a hit the rivalry ends (`announce-rival-won`).
- **Rationale**: graded rule (no count felt), the reason comes from what the player did.
- **Alternatives**: becoming a rival at hostile attitude (a threshold the player can feel).

### R4. Hidden rivals revealed

- **Decision**: reveal scenes (`when.cast: ['rival']`, `when.hidden: true`, `since: 27`, three variants: overheard
  selling the road, caught at the company's camp, a rival band's paymaster names them) are drawn only for unrevealed
  hidden rivals; the scene's end pushes `cast:<id>` to `revealed` and announces `announce-rival-revealed`. Ordinary
  rival scenes (`cast-rival-*`, `talk-rival-*`) need an effective rival.

### R5. The rival company's entrance

- **Decision**: `RivalFortune` gains `glimpsed`. Under rules ≥ 27, scenes that bring a new rival company (`rv-meet`)
  need one glimpsed (`when.rival: 'glimpsed'`); entrance scenes `rv-glimpse-*` (`since: 27`, no roll or a perception
  roll, three variants: dust ahead on the road, a camp's warm ashes, their name at an inn) set `{ rival: 'glimpsed' }`.
  `activeRival` ignores glimpsed companies for competing scenes. Older arcs keep `rv-meet` as their first meeting.

### R6. Standing that moves

- **Decision**: while a rival company is met, after a rolled scene of kind journey, discovery or investigation, a
  success may put it behind and a failure ahead (`happens(${seed}:rival:race:${index}, 1, tuning.rivals.race)`, a
  critical counts double); told by `announce-rival-ahead` / `-behind` (words only). Scene effects keep working.

### Measures

Measured in `campaign.rivals.test.ts` (30 random four-arc campaigns, three members): rivals grown 24, in 18 of 30
campaigns; hidden rivals unmasked 15; rival company met 12 times, always after a glimpse (13 under rules 26, so the
entrance does not make it rarer). Nobody shown as a rival at first meeting by construction; a side character never
wronged cannot turn (grievance 0).

Clues (`campaign.clues.sim.test.ts`, about 975 arcs): strangers and glimpses first cost the trail its share (arcs with
some clue 80.8% → 77.9%, through more arcs going cold: 135 → 177). Two fixes: stranger and glimpse options that go
well may find a clue, as the older rival scenes did; and these scenes are asides for the pace (`Situation.aside`: they
count as scenes but never make the trail colder). Measured after: 80.1% of arcs with some clue, 11.8% with all, 126
arcs gone cold.

## Stages 2 and 3 (outline, planned later)

### R7. Introductions

First meetings can be read from the replayed state (`lastSeen`, lieutenants met, hand named, villain at the first
scene naming it); if one is missing, rules 28 adds `state.met`. Cards assembled from locale fragments by race, role
and occupation (`${seed}:intro:<person>`); saved side characters use their own look.

### R8. Narration

Beats (`setting`, `reaction` by trait/weakness/class family, `stake`) drawn on `${seed}:beat:<entry index>` at render
time; `renderDecision` and `renderEntryScene` join them into paragraphs. No engine change.

## Stage 1b: endings of rivals (rules 28, maintainer feedback)

### R9. The rival company at the confrontation

- **Decision**: when the company reaches the confrontation while a rival company is ahead (never in the hand's final
  arc), a draw on `${seed}:rival:lair:${arc}` (weights by how far ahead it is, the villain's clock and the villain's
  resolve; never certain) picks one of:
  1. **Beaten by the villain** (most likely): their remains are found; the company may be wiped out (it dies), some
     may be held (rescue → grateful, allies in a later arc), a clue may be found on them (often the weakness), the
     villain starts the duel a little worn.
  2. **Standoff**: the villain is weakened, the rivals fall back, still in the race, diminished.
  3. **They beat the villain** (rare): the last fight is against the rival company, who holds the prize (relic,
     captive, throne). Winning is a bittersweet victory (the villain did not fall by the company's hand); losing ends
     the arc `forestalled`. Variant: the villain flees wounded (fate `escaped`, may return).
  4. **Too late** (rare, more likely when the company dawdled: several "prepare", a late villain clock): the rivals
     have already won and left. No confrontation: ending `late`, reputation down, the rival company's fame grows
     (it comes back ahead), and towns and the narrator sing its praises (town lines, `announce-rival-hailed`).
- Told on entering the lair (narrator), never hinted before; the only visible sign is the rival company's standing in
  words.

### R10. Rival and traitor deaths

- **Decision**: a showdown scene with a rival or an unmasked traitor ends on a choice (strike, spare, let go): struck
  → dead (reputation, good members offended, town regard if local); spared or fled → may come back in a later arc
  (like escaped lieutenants); an unmasked traitor may be turned (double agent) on a draw. A beaten rival company may
  be slain, spared or scattered by the same choice.

### Measures (rules 28)

- 120 campaigns of three random characters, four arcs, choices at random (555 arcs): the rival company was ahead at
  the confrontation in 70 arcs (13%): broken by the adversary 30, standoff 19, too late 15, rivals' victory 6 (one
  with the adversary fled). The prize fight is two rolls at about 45–65% each (a critical success on the first ends
  it); the deterministic tests reach both ends. Famous rivals were hailed 5 times.
- Showdowns are asides (weight 0.4, like the rivals' other scenes they never let the trail go cold), and a broken or
  bloodied rival company may give a clue: arcs with a clue stay at 80.2% in `campaign.clues.sim.test.ts` (80.1% on
  rules 27); replaying is as fast per decision as on rules 27.
- Not done from R9–R10 (done in R11, rules 30): a beaten rival company leaves no captives to rescue and does not return
  ahead after "too late" (its fame grows and towns hail it); side characters belong to one arc, so a spared rival comes
  back only within that arc.

## R11. Rival follow-ups (rules 30, maintainer feedback)

- **Captives**: a rival company broken at the lair is sometimes held alive (`held`, about three times in five). A
  victory or a bitter victory frees them; they owe the company their lives and pay it back in a later arc (a warning
  and a clue, their stores, riders against an ambush), the company choosing how. Any other ending leaves them in chains.
- **Fame**: fame weighs on the race (pulling ahead), on the lair ("won" and "too late") and, at an arc's start, lets a
  famous company that is not in front take the lead again (graded on fame, never certain).
- **Spared rivals**: a rival spared in a showdown may join a later arc's cast with the same id (grudge, attitude and
  fate kept), less often each time; told when the arc opens.
- **Measures**: 200 campaigns of three random characters, four arcs, random choices (768 arcs): the rivals broke at
  the lair 43 times and were held 28 times; 16 were freed, 12 left in chains; 9 grateful scenes were played; a famous
  company took the lead again twice. Random play almost never spares a rival (showdowns end in "let go"), so returns
  are reached by deterministic tests.
