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

## R7. Measures

150 first arcs of the pilot story against 100 ordinary arcs, same random player:

|                               | Pilot story    | Ordinary arcs    |
| ----------------------------- | -------------- | ---------------- |
| Won (victory, bitter)         | 51%            | 54%              |
| Lost in the last fight        | 34%            | 34%              |
| Scenes                        | 13.8           | 15.8             |
| Decisions                     | 38.9           | 37.1             |
| Clues found, of those to find | 3.1 of 5 (62%) | 2.4 of 3–4 (67%) |

- Of the scenes told, 86% belong to the story; the others are the company's own (camp talks, personal quests, relics,
  errands). No generic encounter, clue or conversation is left.
- Two plays with different choices share under two scenes in three (test); all 38 scenes of the arc come up in
  150 plays, the rarest in 3%.
- The story's pace needed its own tuning (`tuning.stories.pace`): its scenes teach more than ordinary ones, so that the
  first version was over in ten scenes and lost half the time.

## R8. A second story (stage 2)

**Decision**: what a story learns stays its own. Flags of clues and acts carry the story's id (`clue:<story>:<kind>`,
`act:<story>:hunt`), written by the builder in every condition; a flag belongs to one story (test). `Story.clues` lists what
there is to learn, so that an adversary may get a fifth clue without changing the draws of their older arcs.
`Story.season` holds the season still. A road back to an older story may open in the middle of another
(`tuning.stories.back`), since ordinary arcs, where such roads used to be, are put away.

150 first arcs of each story, same random player:

|                               | Sorrowmere | Winter Clerk |
| ----------------------------- | ---------- | ------------ |
| Won (victory, bitter)         | 50%        | 56%          |
| Lost in the last fight        | 37%        | 33%          |
| Trail gone cold, or escaped   | 13%        | 11%          |
| The story's own scenes        | 11.7       | 12.0         |
| Clues found, of five          | 2.5        | 2.1          |
| Scenes never met in 150 plays | none       | none         |

Over 102 campaigns of two stories in a row, about forty detours led back to the first one's places.

## R9. A third story (stage 3)

**Decision**: content only, no engine change: a new story reaches new arcs by its goal, its people and places are
appended to the shared world. Measured over 150 first arcs, same random player as R8:

|                               | Third story |
| ----------------------------- | ----------- |
| Won (victory, bitter)         | 51%         |
| Lost in the last fight        | 23%         |
| Trail gone cold, or escaped   | 26%         |
| The story's own scenes        | 11.7        |
| Clues found, of five          | 1.8         |
| Scenes never met in 150 plays | none        |

Its adversary runs more often than the others and is caught less: that is who they are. Reading whole plays found what
the tests could not: clues that told more than their scene had shown, people named before anybody had met them, an
epilogue that forgot the bargain just made.

## R10. A fourth story (stage 4)

**Decision**: a story may say which weathers its season has (`Story.weathers`), word them itself (`settings` in its
texts), and name the company's own scenes that would contradict it (`Story.without`: rain on a roof, a ferry on a river).
Read by its own arcs only, so no new rules version. Measured over 150 first arcs, same random player as R8 and R9:

|                               | Fourth story |
| ----------------------------- | ------------ |
| Won (victory, bitter)         | 52%          |
| Lost in the last fight        | 38%          |
| Trail gone cold, or escaped   | 10%          |
| The story's own scenes        | 12.0         |
| Clues found, of five          | 1.8          |
| Scenes never met in 150 plays | none         |

Reading whole plays found what the tests could not: a storm in a drought, a company telling of a glade it had never been
to, a name on an option before anybody had heard it. The second story got skies worded for its own winter too
(rendering only): swallows and puddles had no business there.

## R11. A fifth story (stage 5)

**Decision**: a story may say that its adversary's bargain asks for an oath (`Story.oath`): the leader is bound by a vow,
with no favour owed and no curse, so that what follows is what was asked. Read by its own arcs only. Its last scenes ask
for having been there (`when`), so that nobody greets a company they never met. Measured over 150 first arcs, same random
player as before:

|                               | Fifth story |
| ----------------------------- | ----------- |
| Won (victory, bitter)         | 55%         |
| Lost in the last fight        | 32%         |
| Trail gone cold, or escaped   | 13%         |
| The story's own scenes        | 12.1        |
| Clues found, of five          | 1.8         |
| Scenes never met in 150 plays | none        |

Reading whole plays also found an older fault: on a very bad night, the companion who could not sleep was drawn again and
could be the one who watched, who then talked with themselves until dawn. Rules 42 keep the first one; older arcs are
told as they were.

## R12. A sixth story (stage 6)

**Decision**: no engine change: the sixth story is content only, with an oath for its bargain (R11) and two of the company's own scenes
left out (`without`: they are told in warm weather). A scene of the hunt that
may come before its people were met introduces them (a conditional text), and a clue's text keeps to what every scene
that gives it has shown. Measured over 150 first arcs, same random player as before:

|                               | Sixth story |
| ----------------------------- | ----------- |
| Won (victory, bitter)         | 49%         |
| Lost in the last fight        | 22%         |
| Trail gone cold, or escaped   | 29%         |
| The story's own scenes        | 11.7        |
| Clues found, of five          | 1.6         |
| Scenes never met in 150 plays | none        |

Its adversary gets away more often than the fifth story's, and wins the last fight less often.

## R13. A seventh story (stage 7)

**Decision**: content, and two small additions to the engine that no other story uses. A story may name the affliction
its bargain leaves on the leader (`burden`), told instead of the usual mark and of a vow drawn at random, which had
nothing to do with what was accepted. The lines of the people who step into the fight may hold conditions, like every
other text. Hunt scenes that waited in one building of a town were hardly ever met (that building's other scene, or no
visit at all, came first): they are told in the street. Measured over 150 first arcs, same random player as before:

|                               | Seventh story |
| ----------------------------- | ------------- |
| Won (victory, bitter)         | 56%           |
| Lost in the last fight        | 19%           |
| Trail gone cold, or escaped   | 25%           |
| The story's own scenes        | 11.7          |
| Clues found, of five          | 1.5           |
| Scenes never met in 150 plays | none          |

## R14. An eighth story (stage 8)

**Decision**: content, and one small addition to the engine that no other story uses. A story may say that the debt its
bargain leaves is all there is (`debt`): the vow or the curse drawn at random on top of it had nothing to do with what was
accepted. Measured over 150 first arcs, same random player as before:

|                               | Eighth story |
| ----------------------------- | ------------ |
| Won (victory, bitter)         | 61%          |
| Lost in the last fight        | 30%          |
| Trail gone cold, or escaped   | 9%           |
| The story's own scenes        | 11.7         |
| Clues found, of five          | 2.0          |
| Scenes never met in 150 plays | none         |

More clues are found than in the earlier stories, so its arcs seldom go cold and more of them are played to the last fight.
The scenes inside a town's buildings stay rare for this player, who seldom pushes a door.

## R15. A ninth story (stage 9)

**Decision**: content only. Reading its endings showed a fault older than this story: what became of an adversary (`fates`)
was told without reading its conditions, so that one ending, here and in the second story, showed its `[[…]]` marks. It is
now read like every other text, as the world stood when the arc was over, and a test reads every ending of every story.
Measured over 150 first arcs, same random player as before:

|                               | Ninth story |
| ----------------------------- | ----------- |
| Won (victory, bitter)         | 59%         |
| Lost in the last fight        | 30%         |
| Trail gone cold, or escaped   | 11%         |
| The story's own scenes        | 12.0        |
| Clues found, of five          | 1.7         |
| Scenes never met in 150 plays | none        |

## R16. A tenth story (stage 10)

**Decision**: content only. A town of the shared world keeps the name it has on the map in both languages: the first draft
had one of its own. Measured over 150 first arcs, same random player as before:

|                               | Tenth story |
| ----------------------------- | ----------- |
| Won (victory, bitter)         | 51%         |
| Lost in the last fight        | 38%         |
| Trail gone cold, or escaped   | 11%         |
| The story's own scenes        | 12.7        |
| Clues found, of five          | 1.6         |
| Scenes never met in 150 plays | none        |

## R17. An eleventh story (stage 11)

**Decision**: content only. The first draft lost too often in the last fight (51%): its failures left more members ill than
the other stories', and few of the people met came to help. Most of the exhaustion became fatigue, what brings help is now
learned earlier, and the grounds of the fight are a little easier. Measured over 150 first arcs, same random player as before:

|                               | Eleventh story |
| ----------------------------- | -------------- |
| Won (victory, bitter)         | 49%            |
| Lost in the last fight        | 43%            |
| Trail gone cold, or escaped   | 9%             |
| The story's own scenes        | 12.7           |
| Clues found, of five          | 1.6            |
| Scenes never met in 150 plays | none           |

## R18. A twelfth story (stage 12)

**Decision**: content only. The people met come to help in the last fight through scenes of their own, and none of them is
needed. Measured over 150 first arcs, same random player as before:

|                                         | Twelfth story |
| --------------------------------------- | ------------- |
| Won (victory, bitter)                   | 51%           |
| Lost in the last fight (defeat, flight) | 36%           |
| Trail gone cold                         | 13%           |
| The story's own scenes                  | 13.6          |
| Clues found, of five                    | 1.3           |
| Scenes never met in 150 plays           | none          |

## R19. A thirteenth story (stage 13)

**Decision**: content only. The first draft was won too often in the last fight (65%): its failures cost little but
reputation, and most of what the fight asks for is talk. Failures now tire as well, and the grounds of the fight are harder.
Measured over 150 first arcs, same random player as before:

|                                         | Thirteenth story |
| --------------------------------------- | ---------------- |
| Won (victory, bitter)                   | 55%              |
| Lost in the last fight (defeat, flight) | 31%              |
| Trail gone cold                         | 14%              |
| The story's own scenes                  | 12.6             |
| Clues found, of five                    | 1.8              |
| Scenes never met in 150 plays           | none             |

## R20. A fourteenth story (stage 14)

**Decision**: content only. The first draft was lost too often in the last fight (45%) and taught too little: the scenes
that give a clue are easier now, and so are the grounds of the fight. Measured over 150 first arcs, same random player as
before:

|                                         | Fourteenth story |
| --------------------------------------- | ---------------- |
| Won (victory, bitter)                   | 53%              |
| Lost in the last fight (defeat, flight) | 31%              |
| Trail gone cold                         | 15%              |
| The story's own scenes                  | 12.3             |
| Clues found, of five                    | 1.6              |
| Scenes never met in 150 plays           | none             |

## R21. A fifteenth story (stage 15)

**Decision**: content only. The first draft was won too often (63%): the odds of its fight are lower now, and people met
in the valley step into it more often than strangers do. The fifth clue came from one scene hardly anyone reached; three
different finds lead to it now. Measured over 400 first arcs, same random player as before:

|                                         | Fifteenth story |
| --------------------------------------- | --------------- |
| Won (victory, bitter)                   | 58%             |
| Lost in the last fight (defeat, flight) | 31%             |
| Trail gone cold                         | 11%             |
| The story's own scenes                  | 13.5            |
| Clues found, of five                    | 1.9             |
| Scenes never met in 400 plays           | none            |

## R22. A sixteenth story (stage 16)

**Decision**: content only. The first draft was won far too seldom (43%) and its trail went cold too often: it takes place
in one big city, where the days went by faster than the finds. Four more scenes of the hunt set the adversary back, two
tavern scenes no longer cost the visit of a whole town, and the odds of the last fight are kinder. The guards of the
night have lines of their own there: no wild beast comes to a market hall. Measured over 400 first arcs, same random
player as before:

|                                         | Sixteenth story |
| --------------------------------------- | --------------- |
| Won (victory, bitter)                   | 60%             |
| Lost in the last fight (defeat, flight) | 28%             |
| Trail gone cold                         | 12%             |
| The story's own scenes                  | 12.7            |
| Clues found, of five                    | 1.8             |
| Scenes never met in 400 plays           | none            |

## R23. A seventeenth story (stage 17)

**Decision**: content only. One city that sleeps by day and the moor around it, so the roads stay short. The balance was
right from the first draft: the lessons of the sixteenth story were applied while writing (scenes of the hunt that set the
adversary back, places of their own rather than a town's buildings, kind odds in the last fight). A line that a story's
own knowledge puts on a card in the last fight is offered once: a flag set by its success gives the ordinary line back.
Measured over 400 first arcs, same random player as before:

|                                         | Seventeenth story |
| --------------------------------------- | ----------------- |
| Won (victory, bitter)                   | 61%               |
| Lost in the last fight (defeat, flight) | 27%               |
| Trail gone cold                         | 12%               |
| The story's own scenes                  | 13.1              |
| Clues found, of five                    | 1.8               |
| Scenes never met in 400 plays           | none              |

## R24. An eighteenth story (stage 18)

**Decision**: content only, and the last ordinary adversary without a written story. The balance was right from the first
draft. The people of a story get names nobody else in the world has: four of the first draft had to be renamed. What is
learned about a clue at the camp is read alone, so it names the person it is about. Measured over 400 first arcs, same
random player as before:

|                                         | Eighteenth story |
| --------------------------------------- | ---------------- |
| Won (victory, bitter)                   | 63%              |
| Lost in the last fight (defeat, flight) | 25%              |
| Trail gone cold                         | 13%              |
| The story's own scenes                  | 13.4             |
| Clues found, of five                    | 1.8              |
| Scenes never met in 400 plays           | none             |
