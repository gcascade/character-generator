# Data Model: Living towns and lasting scars

Nothing here is stored. Every value is replayed from `Campaign` (seed, arcs with `rules`, choices) like the rest of the
campaign state. Types go in `src/types/campaign.ts`; tuning in `src/data/content/campaign.json` `tuning`.

## Stored (unchanged)

| Field       | Change                                                           |
| ----------- | ---------------------------------------------------------------- |
| `Arc.rules` | clamp bound rises with `PLOT_RULES` (6…10); absent = 0 as before |

## Pace (rules ≥ 6)

```ts
type Pace = {
  scheme: 0 | 1 | 2 | 3; // adversary's scheme stage; 3 forces the confrontation
  clock: number; // days since arc start + schemeFailure × failures + schemeMove × moves
  knowledge: number; // weighted clues (weakness, wayIn ×2; studied +1) + friendly advice
  run: number; // consecutive failures (reset on any success)
  stale: number; // scenes since last progress (clue, notable success, lieutenant met)
  scenes: number; // scenes played in this arc (ceiling check only)
};
```

- `CampaignState.pace: Pace` (absent below rules 6).
- `ArcEnding` gains `cold` (trail gone cold, fate `escaped`).
- Tuning `pace`: `schemeAt: [n, n, n]`, `schemeFailure`, `schemeMove`, `strikeKnowledge`, `strikeEvery`, `coldAfter`,
  `coldChance`, `leadMin`, `leadEndChance`, `paceCeiling`, `runDanger`.
- Transitions: `lead → hunt` (first clue, or `leadMin` and draw `${seed}:lead:${arc}:${turn}`); `hunt → confrontation`
  (strike at `noReturn`, scheme = 3, or `scenes = paceCeiling`); `lead|hunt → end(cold)` (`stale ≥ coldAfter` and draw
  `${seed}:cold:${arc}:${turn}`).

## Duel (rules ≥ 7)

```ts
type DuelAction =
  | 'press'
  | 'reinforce'
  | 'flee'
  | 'bargain'
  | 'surrender'
  | 'sacrifice'
  | 'turn';

type Duel = {
  foe: number; // adversary's resolve, never shown
  company: number; // company's resolve, never shown
  exchanges: number;
  actions: DuelAction[];
  reinforced: number; // extra wear on the next failure
  fleeing: boolean; // the next exchange is a chase
  pending?: 'bargain' | 'surrender';
};

type DuelFate =
  | 'taken'
  | 'slain'
  | 'banished'
  | 'broken'
  | 'surrendered'
  | 'bargained'
  | 'escaped'
  | 'holds';
```

- `CampaignState.duel?: Duel` while the confrontation lasts.
- `Decision` kinds: `duel` (options: the climax node's options by approach + found clue options), `bargain`
  (`accept` / `refuse`), `surrender` (`spare` / `strike`).
- `Entry.duel?: { action?: DuelAction; state: FightWord }` where
  `FightWord = { foe: 'falters' | 'wavers' | 'holds' | 'presses'; company: 'holds' | 'strained' | 'breaking' }`.
- Villain data gains `fates: DuelFate[]` (allowed victory fates) and `bargain: { mark: 'debt' | 'vow' | 'curse' }`.
- Tuning `duel`: `foe`, `company`, `bossResolve`, `lieutenantResolve`, `wear` (by outcome), `weaknessWear`,
  `reinforceWear`, `actionWeights` (by losing / even / winning), `duelCeiling`.

## Costs (rules ≥ 8)

```ts
type CostKind =
  'theft' | 'fall' | 'flight' | 'seizure' | 'ally' | 'debt' | 'name';

type Loss = {
  item: string; // arena item id
  member: string;
  how: 'stolen' | 'broken' | 'left' | 'seized';
  by?: string; // `cast:<id>`, a town key or the villain
  arc: number;
  recovered?: boolean;
};
```

- `CampaignState.lost: Loss[]`, `Entry.cost?: { kind: CostKind; heavy: boolean; item?: string }`.
- Situations and options may carry `costs: CostKind[]`; defaults by situation kind in tuning `costs.byKind`.
- Tuning `costs`: `failureChance` (failure without lasting effect → cost), `costRun` (2), `byKind`.
- Recovery scenes: `when.lost: true`, effect `{ recover: true }`.

## Afflictions (rules ≥ 9)

```ts
type Tag =
  | 'fire'
  | 'water'
  | 'undead'
  | 'heights'
  | 'crowds'
  | 'closed'
  | 'speak'
  | 'twoHands'
  | 'sight'
  | 'lie'
  | 'kill'
  | 'gold';

type AfflictionKind = {
  id: string; // e.g. 'phobia-fire', 'handicap-hand', 'vow-truth', 'curse-blood', 'nightmares'
  family: 'phobia' | 'handicap' | 'vow' | 'curse' | 'nightmares';
  blocks: Tag[]; // cannot lead options with these tags
  burdens: Tag[]; // leads them keeping the worse of two rolls
  breaks?: Tag[]; // vows: leading breaks the vow
  overcome: boolean; // can be overcome through scenes
};

type Affliction = {
  kind: string;
  since: number /* entry index */;
  overcome?: number;
};
```

- `CAMPAIGN.afflictions: AfflictionKind[]` (append-only ids); locale `afflictions.<id>`: `label`, `hint`, `blocked`
  (`{actor}` line for cards), `burden`, `gained`, `overcome`, `epilogue`.
- `state.marks.afflictions: Record<memberId, Affliction[]>` (no limit per member, a kind at most once, `deep` when gained again);
  spec 020 `injuries` read as handicaps (`handicap-limp`, …) for rules ≥ 9.
- Options carry `tags: Tag[]`; effects `{ affliction: id | family }`, `{ overcome: true }`; conditions
  `when.affliction: id | family`.
- `Entry.afflicted?: { member: string; kind: string; how: 'burden' | 'broke' }`; `Option` view gains
  `blocked?: { member: string; kind: string }` (rendered in words on the card).

## Living towns (rules ≥ 10)

```ts
type Temper = 'welcoming' | 'wary' | 'hostile';
type Rule = 'loved' | 'feared' | 'persecuting';
type FactionKind = 'guild' | 'temple' | 'watch' | 'ring' | 'house';

type TownProfile = {
  // added to each CAMPAIGN.towns entry
  people: Race | 'mixed';
  distrusts?: Race[];
  districts: { id: DistrictId; buildings: Building[] }[]; // every building in one district
  factions: string[]; // CAMPAIGN.factions ids
  rulers?: Partial<Record<RulerKind, number>>; // overrides tuning.towns.rulers[size]
};

type RulerKind =
  | 'none'
  | 'elder'
  | 'headman'
  | 'mayor'
  | 'reeve'
  | 'council'
  | 'lord'
  | 'prince'
  | 'merchants';

type Ruler = {
  // drawn per campaign: `${seed}:ruler:${town}` (then `:${n}` after a fall)
  kind: Exclude<RulerKind, 'none'>;
  name?: string; // people only (councils have none)
  gender?: Gender; // people only; French titles agree through {{ruler:m|f|n}}
  people: Race;
  temper: Temper;
  rule: Rule;
};

type Faction = { id: string; kind: FactionKind };
type DistrictId =
  'market' | 'harbour' | 'temple' | 'noble' | 'slums' | 'guild' | 'gate';

type Standing = -2 | -1 | 0 | 1 | 2; // hated, shunned, neutral, liked, honoured
```

- Locale: `rulers.<kind>` (title with gender selections), ruler names per race (from the existing name lists), `districts.<id>`, `factions.<id>`
  (`{ name, short }`), `tempers.<t>`, `rules.<r>`, `moods.<temper>.<rule>`.
- `state.marks.peoples: Record<Race, Standing>`, `factions: Record<string, Standing>`,
  `rulers: Record<townKey, { ruler?: Ruler; standing: Standing; falls: number; tie?: 'ally' | 'puppet' | 'victim' }>`
  (`ruler` undefined = no one in charge).
- Effects `{ standing: { people?: Race | 'town'; faction?: string; ruler?: true; by: number } }`, `{ ruler: 'fall' }`;
  conditions `when.people`, `when.faction`, `when.ruler: Temper | RulerKind | 'none'`, `when.rule: Rule`, `when.member: { race }`.
- Refusal reasons added: `shunned`, `faction`, `ruler`.
- Tuning `towns`: `rulers` (kind weights per size, `none` included), `tempers`, `rules` (weights, shifted by kind),
  `peopleFactor`, `toll`, `ruleWeight`, `memberWelcome`, `tieChance`.

## Hubs (rules ≥ 11)

- Size union gains `hamlet` and `capital`. Places in `places.<kind>` may carry `since: 11`.
- `TownProfile.districts` as above; hamlets have one implicit district.
- `CampaignState.district?: DistrictId` during a visit; `Decision` kind `district`.
- `CAMPAIGN.incidents`: situations of kind `incident` (`since: 11`, `when.size`, `when.rule`, `when.arc`).
- Villain data `lair?: 'town'`; `state.lairTown?: number` (a town index) for such arcs.
- Tuning `hubs`: `districtHours`, `incidentChance` (by size).

## Side quests (rules ≥ 12)

```ts
type SideGoal =
  'find' | 'deliver' | 'escort' | 'hunt' | 'clear' | 'investigate' | 'protect';

type SideQuest = {
  id: string; // s1, s2… in order of taking
  giver: string; // `cast:<id>`, `faction:<id>`, `ruler:<town>`, `guild:<town>`, `townsfolk:<town>`
  goal: SideGoal;
  target: { kind: PlaceKind; name: number } | { town: number };
  arc: number; // arc it was taken in
  bound: boolean; // fails at that arc's end
  due?: number; // day by which the goal must be met; told in words, never as a number
  status: 'open' | 'done' | 'failed' | 'abandoned';
  known: string[]; // lines learned, for the journal
};
```

- `state.side: SideQuest[]`; effects `{ offer: SideGoal }`, `{ side: 'done' | 'failed' | 'step' }`; conditions
  `when.side: SideGoal`.
- Buildings gain `adventurersGuild`; services gain `board`, `abandon`.
- Tuning `side`: `deadlineChance` (by goal), `sideWeight`, `boardOffers`, rewards by goal.

## Quest kinds (rules ≥ 13)

```ts
type QuestKind = 'scheme' | 'town' | 'personal';
type PersonalKind =
  | 'boundToEnemy'
  | 'cursed'
  | 'lostHeir'
  | 'reincarnation'
  | 'vanishedKin'
  | 'brokenOath';
type Quest =
  | { kind: 'scheme' }
  | { kind: 'town'; town: number; goal: 'topple' | 'free' | 'defend' }
  | {
      kind: 'personal';
      member: string;
      personal: PersonalKind;
      revealed: boolean;
    };
```

- `state.quest: Quest`, replayed at the arc's start from `${seed}:quest:${arc}` (never stored).
- `goals` gain `kind`; data `secretFits: Record<PersonalKind, string[]>` (spec 017 secret ids);
  `personalMarks: Record<PersonalKind, { title; affliction?; gift? }>`.
- Conditions `when.quest: QuestKind`, `when.personal: PersonalKind`, `when.reveal: true`.
- Tuning `quests`: `questWeights`, `townQuestNeeds`, `personalAfter`.

## Validation rules

- No state above is rendered as a number; `campaignView.ts` gives words for `FightWord`, `Standing`, `Temper`, `Rule`,
  mood.
- Every decision keeps ≥ 1 available option (afflictions burden rather than close when no one else can lead).
- Every arc ends: `paceCeiling` and the scheme clock; every duel ends: `duelCeiling`.
- Content: every new id exists in both locales with the same placeholders; French rules as in spec 020.
