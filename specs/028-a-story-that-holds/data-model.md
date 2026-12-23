# Data model: spec 028, stage 1

```ts
type StoryWhen = { all?: string[]; any?: string[]; none?: string[] };

// Situation
story?: {
  id: string;            // the story
  on?: 'opening' | 'road' | 'hunt' | 'eve' | 'after' | 'street';
  at?: string;           // a world place, or `town:<index>`
  building?: BuildingKind;
  when?: StoryWhen;
  with?: string;         // the person met (`{npc}` in shared texts)
  people?: string[];     // others who must be alive and there
  lieutenant?: string;
};
// SceneOption
story?: StoryWhen;       // hidden unless it holds
// Effect
{ story: string | string[] }

type WorldPerson = { id; role; firstName; lastName; race; gender; age; occupation; content };
type WorldPlace = { id; kind: PlaceKind; danger: Danger };
type Story = { id; villain; goal; people: string[]; lair: string; rumours: { id; flag; when? }[] };
```

A place's `name` from `STORY_PLACE` (1000) up is the index of a world place (append only).

`CampaignState` (replayed, never stored): `world: { flags: string[] }` for the campaign, `story: { id, next? }` for the arc.
`Entry.lead`: the scene a road led to.
