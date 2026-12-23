# Data model: spec 028, stage 1

Conditions are strings: `a & !b | c` (`|` last), read by `holds(state, condition, before?)`.

```ts
// Situation
story?: {
  id: string;             // the story
  on?: 'opening' | 'road' | 'hunt' | 'eve' | 'after'; // without it, a road leads there
  at?: string;            // a world place, or `town:<index>`
  building?: BuildingKind;
  when?: string;
  with?: string;          // the person met
  people?: string[];      // the others it needs, alive
  lieutenant?: string;
};
// SceneOption
if?: string;              // not offered unless it holds
// Effect
{ story: string | string[] }

type WorldPerson = { id; role: CastRole; npc: Npc };            // side character `w-<id>`
type WorldPlace = { id; kind: PlaceKind; danger?: Danger };     // append only
type Story = { id; villain; goal; people; lair; town; draws?; rumours?; stepIns? };
```

A place's `name` from `STORY_PLACE` (1000) up is the index of a world place.

`CampaignState` (replayed, never stored): `world: Record<flag, step>` for the campaign, `story` for the arc.
`Entry.lead` / `OptionView.lead`: the scene a road led to, or `supplies`, `rest`, `town`.

| Flag                                                  | Set by                                  |
| ----------------------------------------------------- | --------------------------------------- |
| any other word                                        | `{ story }` effects, `draws`, `rumours` |
| `told:<scene>`, `clue:<kind>`, `act:hunt`             | the engine, as it happens               |
| `<lieutenant>:<fate>`                                 | a lieutenant's fate                     |
| `dead:<person>`, `gone:<person>` (`lost:` reads both) | effects, a step-in that costs a life    |
| `over:`, `won:`, `end:`, `fate:<story>[:<value>]`     | the end of the arc                      |

Texts: `[[condition? yes:: no]]`, resolved by `sift` from the innermost out.
