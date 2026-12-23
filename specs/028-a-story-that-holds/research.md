# Research: spec 028, stage 1

## R1. What runs an arc

**Decision**: leads. A scene of a story may have a place; it is open when its conditions hold (what was learned, who was
met, who is alive). After a scene the roads show the open ones, each with the reason to go there; the scene found on
arrival is the one the reason spoke of. Some scenes have no place: they happen on the way, open the hunt, or come on the eve
of the confrontation.
**Rationale**: a reason for each departure and a scene that follows from it (FR-007) come from the mechanism itself, and the
player chooses their way through the story. The pace (spec 021) is untouched: acts, offer to strike, scheme, cold trail.
**Alternatives**: a fixed graph (few plays, dead ends to write out by hand); today's draw with better filters (no reason to
go anywhere).

## R2. Conditions

**Decision**: flags set by outcomes and kept for the whole campaign, plus facts read from the state (`clue:<kind>`,
`told:<scene>`, `lt:<n>:<fate>`, `dead:<person>`). A scene, an option and a sentence can ask for them. In texts:
`[[flag?…]]` and `[[!flag?…]]`. What held when an entry was told is read back from the history before it, so nothing is
stored.

## R3. The shared world

**Decision**: people (`w-<id>`) and places are data of their own, not the arc's. A side character of the world is found by
`castMember` like the others, so attitudes, epilogues, introductions and the confrontation's helpers work as they are. Who
is dead or gone is a flag of the campaign. A scene names whom it needs (`with`, `people`) and is closed once one of them is
dead or gone. Every clue has at least three scenes with different people, checked by a test that kills each person in turn.
**Aftermath**: scenes told in later arcs, when the company comes back to a place of a story that is over; the roads offer
the place, as for the towns that remember an earlier company.

## R4. Quest and adversary

**Decision**: the story's quest is a goal of its own (`Goal.story`), never drawn for anyone else, so titles, records and
epilogues work. New arcs are given to a written story with `tuning.stories.share`, on a stream of its own, unless it was
told in this campaign; an adversary who comes back gets today's arc.

## R5. What a story's scenes leave out

Settings, reactions, stakes, exits, farewells, loose costs, traces of the hidden hand, clue sentences: a story's scene is one
text. Losses are written in its outcomes. Adversary moves, thieves in the night, street scenes, incidents and tavern
rumours give way to the story's own.
Personal quests, relics, traces and fireside talks remain, rarer (`tuning.stories.interlude`), never before a scene the
company is on its way to. Remedies and rescues too: they are matters of life and death.

## R6. Clues

A story's arc holds all five kinds. A story's outcome gives exactly the clue it tells, or nothing if it is known; scenes
whose point is a clue close once it is known. The journal says who or what it came from (`sources`, by scene).
