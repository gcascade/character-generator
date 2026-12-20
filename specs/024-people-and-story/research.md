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

### Measures (to fill after implementation)

Simulation `campaign.rivals.sim.test.ts` over four-arc campaigns: rivals at first meeting (expected 0), rivals grown
out of the story per campaign, ratio wronged / well-treated, entrance before every first meeting.

## Stages 2 and 3 (outline, planned later)

### R7. Introductions

First meetings can be read from the replayed state (`lastSeen`, lieutenants met, hand named, villain at the first
scene naming it); if one is missing, rules 28 adds `state.met`. Cards assembled from locale fragments by race, role
and occupation (`${seed}:intro:<person>`); saved side characters use their own look.

### R8. Narration

Beats (`setting`, `reaction` by trait/weakness/class family, `stake`) drawn on `${seed}:beat:<entry index>` at render
time; `renderDecision` and `renderEntryScene` join them into paragraphs. No engine change.
