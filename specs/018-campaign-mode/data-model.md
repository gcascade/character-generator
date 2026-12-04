# Data Model: Campaign Mode

## Stored inputs (`localStorage["campaigns"]`)

```ts
type StoredCampaigns = { version: 1; campaigns: Campaign[]; npcUse: Record<string, number> };

type Campaign = {
  id: string;                 // crypto.randomUUID()
  name: string;               // title of the first arc, editable later
  seed: string;
  createdAt: string;          // ISO date
  company: Member[];          // starting company, 1–6
  partyId?: string;           // saved party it came from, if any
  arcs: Arc[];                // one per arc begun
  choices: number[][];        // per arc, the option index chosen at each decision (situation node, crossroads,
                              // town, service, recruit, arc end)
  startSeason: number;        // seeded
  retired?: boolean;
};

type Member = {
  id: string;                 // short id, seeds skills (`${seed}:skills:${id}`)
  character: Character;       // snapshot (saved characters keep `id` for records)
  joinedArc: number;          // 0 for the starting company
};

type Arc = {
  villainId: string;
  goalId: string;
  placeId?: string;           // from the party hook for arc 0
  cast: CastMember[];
  recruits: Member[];         // newcomers offered in this arc, snapshotted when the arc begins
};

type CastMember = {
  id: string;
  npc: Npc;                   // snapshot
  sourceId?: string;          // saved side character id, if it came from My collection
  role: 'ally' | 'merchant' | 'informant' | 'rival' | 'traitor';
};
```

Validation: zod, field by field; an invalid campaign is dropped with a warning, an unknown villain, goal or scene id
is replaced by one of the same kind (seeded), as for fragment slugs. At most 20 campaigns.

## Engine state (recomputed, never stored)

```ts
type CampaignState = {
  arc: number;
  day: number;                       // season derived from day and the campaign's starting season
  place: { id: string; kind: PlaceKind; name: string };
  places: Place[];                   // named places met in the arc
  members: Record<string, MemberState>;
  gold: number;
  supplies: number;                  // person-days of food
  reputation: number;                // −5..+5
  companyStates: DireState[];        // outlawed, hunted, sworn enemy (with a cast or faction id)
  attitudes: Record<string, number>; // cast id → −3..+3
  bonds: Record<string, number>;     // pair key → −5..+5
  rumours: string[];                 // flags unlocking situations
  revealed: string[];                // member ids whose secret is out
  told: Record<string, number>;      // situation id → last arc told
  villainClock: number;              // advances with days
  situation?: { id: string; node: string; actor?: string };   // a situation in progress (follow-up decisions)
  pending: Decision;
  log: Entry[];                      // the arc's journal
  ending?: 'victory' | 'defeat' | 'bittersweet' | 'gameover' | 'retired';
};

type MemberState = {
  status: 'free' | 'away' | 'captured' | 'gone' | 'dead';
  skills: Skills;
  wounds: WoundPart[];
  ailments: { id: AilmentId; until: number }[];
  dire: DireState[];                 // deathsDoor, gravelyIll, cursed
  fatigue: number;                   // 0–5
  hunger: number;
  discontent: number;
  items: { id: string; level: number }[];   // level raised by the blacksmith
  lastFeatured: number;
};

type Decision =
  | { kind: 'situation'; situationId: string; node: string; actor?: string; options: OptionView[] }
  | { kind: 'crossroads'; options: OptionView[] }        // destinations
  | { kind: 'town'; town: string; options: OptionView[] } // buildings, errands, leave
  | { kind: 'service'; building: string; options: OptionView[] }
  | { kind: 'recruit'; recruit: string; options: OptionView[] }
  | { kind: 'arcEnd'; options: OptionView[] };            // next arc or retire

type OptionView = {
  index: number; id: string; approach?: string; skill?: Skill; actor?: string;
  chance?: number;                   // success or better: max(chance, 10), capped at 90
  modifiers: { source: string; value: number }[];
  risk?: 'clash';                    // alignment clash
  offends?: string[];                // member ids
  cost?: { gold?: number; days?: number; supplies?: number };
  available: boolean; reason?: string;
};

type Outcome = 'critical-success' | 'success' | 'failure' | 'critical-failure' | 'auto';

type Entry = {
  decision: Decision; chosen: number; actor?: string;
  roll?: number; chance?: number; outcome: Outcome;
  effects: Effect[]; day: number;
};

type DireState = { id: 'deathsDoor' | 'gravelyIll' | 'cursed' | 'outlawed' | 'hunted' | 'swornEnemy';
                   family: 'body' | 'standing' | 'magic'; target?: string };
```

## Content (`src/data/content/campaign.json`)

```ts
type Situation = {
  id: string;
  kind: 'journey' | 'encounter' | 'investigation' | 'social' | 'discovery' | 'rest' | 'twist' | 'recruit'
      | 'town' | 'errand' | 'boss' | 'climax';
  scope: 'party' | 'personal';
  stages: ('opening' | 'middle' | 'twist' | 'climax')[];
  places?: PlaceKind[]; seasons?: Season[];
  when?: { classes?: CharacterClass[]; alignments?: AlignmentPart[]; weakness?: string[]; secret?: boolean;
           cast?: Role[]; rumour?: string; dire?: DireId[]; members?: { min?: number; max?: number };
           minGold?: number; noSupplies?: boolean };
  weight?: number;
  start: string;                     // first node id
  nodes: Record<string, Node>;       // the situation's graph, 1–4 deep
};

type Node = { options: SceneOption[] };   // 2–3

type SceneOption = {
  id: string; approach: Approach; skill?: Skill; difficulty: number;   // −30..+20
  notable?: boolean;
  needs?: { gold?: number; reputation?: number; item?: string; passive?: string; season?: Season };
  cost?: { gold?: number; days?: number; supplies?: number };
  bonusFor?: Record<string, number>;   // passive, trait, weakness or season id → modifier
  clashes?: AlignmentPart[];           // offends members with the opposite part
  forbids?: AlignmentPart[];           // members with this part never act on it
  outcomes: Record<Exclude<Outcome, 'auto'>, Result> | { auto: Result };
};

type Result = { effects: Effect[]; next?: string /* node id */; end?: boolean };

type Effect =
  | { gold: number } | { supplies: number } | { days: number } | { reputation: number }
  | { item: string } | { loseItem: 'random' | string }
  | { wound: WoundPart; who?: Who } | { ailment: AilmentId; who?: Who } | { fatigue: number; who?: Who }
  | { dire: DireId; who?: Who } | { cure: DireId | 'body' | 'all'; who?: Who } | { rest: true }
  | { attitude: { role: Role; by: number } } | { bond: number } | { rumour: string }
  | { capture: Who } | { rescue: true } | { leave: Who } | { away: Who } | { rejoin: true } | { death: Who }
  | { reveal: Who } | { recruit: true } | { pressure: number } | { outOfFight: Who } | { villain: number };

type Who = 'actor' | 'other' | 'all' | 'weakest';

type Boss = { id: string; threshold: number; situation: Situation };   // kind 'boss', 3–5 nodes
type Villain = { id: string; bossId: string };
type Goal = { id: string };
type Building = { id: string; kind: 'merchant' | 'blacksmith' | 'temple' | 'tavern' | 'notable';
                  services: Service[]; situations?: string[] };
type Service = { id: string; price: number; effects: Effect[]; needs?: SceneOption['needs'] };
type PlaceKind = 'road' | 'forest' | 'mountain' | 'marsh' | 'river' | 'coast' | 'town' | 'ruins';
type CampaignItem = { id: string; bonuses?: Partial<Skills>; passives?: string[]; price: number;
                      rarity?: 'rare' | 'legendary' };
type Tuning = { startGold: number; startSupplies: number; seasonDays: number; villainDays: number[];
                fatiguePenalty: number; criticalSuccess: 10; criticalFailure: 91 };
```

Texts (`src/data/locales/<locale>/campaign.json`):

- situations: `situations[id].nodes[node].text`, `.options[optionId]`, `.outcomes[optionId][outcome]`;
- the rest: bosses, villains (name, epithet), goals, places (name parts per kind), buildings, services, items,
  passives, dire states (label, hint), approaches, seasons, endings, epilogue fragments, narrator lines with voices.

Placeholders: `{actor}`, `{other}`, `{npc}`, `{villain}`, `{place}`, `{item}`, `{company}`, `{season}`, and the
arena's per-actor selections `{{actor:m|f|n}}`. Texts are medium length.

## Records (`localStorage["campaignRecords"]`)

```ts
type CampaignRecords = { version: 1; records: Record<string, CampaignRecord>; counted: string[] };   // arcKey list
type CampaignRecord = { arcs: number; won: number; titles: string[]; scars: WoundPart[]; fell?: { campaign: string; arc: number } };
```

`arcKey = ${campaign.id}:${arc}`: an arc is counted once (FR-018).
