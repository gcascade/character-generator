# Contract: Quest View

`questOf(campaign, state, locale): QuestView` in `src/content/campaignQuest.ts`. The trail, the quest journal, the
shared arc view and the chronicle read only this. It returns **words only**: no field holds a number except
`notebook[].day`, and the strings never contain a digit (tested for every act, clue state, voice and locale).

```ts
type QuestView = {
  act?: Act; // undefined for arcs with rules 0: the trail shows the goal only
  actName?: string; // "The hunt"
  title: string; // the goal's title
  sentence: string; // "The company follows the bell-ringer's trail to Mother Sorrowmere's lair"
  adversary: { name: string; epithet: string; scheme?: string; fate?: string };
  lair?: string; // the confrontation's place, in words, once known
  progress: number; // 0..1, for the banner's CSS position only; never rendered as text
  clues: { kind: ClueKind; found: boolean; text: string }[]; // found: a fact of the story, never tied to an option
  knowledge: string[]; // other things learned: rumours, advice, omens, the watch's findings (FR-039) // unknown ones: "Their weakness remains in shadow"
  people: { name: string; role: string; fate: string }[]; // lieutenants (stage 4) and cast met
  lastMove?: string; // stage 4
  sideQuests: {
    kind: 'debt' | 'favour' | 'rival' | 'omen' | 'standing';
    text: string;
  }[]; // stage 5
  done: { title: string; ending: string }[]; // earlier arcs: "Bitter victory"
  notebook: { day: number; text: string }[]; // dated notes (the only numbers)
};
```

- `progress` grows with the act and the clues found (lead 0–0.33, hunt 0.33–0.8, confrontation 0.9) and is only used
  as a CSS custom property; it is not in the accessible text.
- Shared arcs and the chronicle call it on the state at the end of the shared or told arc.
- Stage 1 fills `act`, `actName`, `title`, `sentence`, `adversary`, `done`, `notebook`; later stages fill the rest.
