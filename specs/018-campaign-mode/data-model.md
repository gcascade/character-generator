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
  choices: number[][];        // per arc, the option index chosen at each decision (chapter, boss step, recruit)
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
  chapter: number;                 // within the arc
  members: Record<string, MemberState>;
  gold: number;
  reputation: number;              // −5..+5
  attitudes: Record<string, number>; // cast id → −3..+3
  bonds: Record<string, number>;     // pair key → −5..+5
  revealed: string[];               // member ids whose secret is out
  told: Record<string, number>;     // scene id → last arc told
  boss?: { id: string; step: number; pressure: number; out: string[] };
  pending: Decision;                // what the user chooses next
  log: ChapterResult[];
  ending?: 'victory' | 'defeat' | 'bittersweet' | 'gameover' | 'retired';
};

type MemberState = {
  status: 'free' | 'captured' | 'gone' | 'dead';
  skills: Skills;                   // rolled, then raised by progress
  wounds: WoundPart[];
  ailments: { id: AilmentId; until: number }[];
  items: string[];
  lastFeatured: number;
};

type Decision =
  | { kind: 'scene'; sceneId: string; actor?: string; options: OptionView[] }
  | { kind: 'boss'; bossId: string; step: number; options: OptionView[] }
  | { kind: 'recruit'; recruit: string; options: OptionView[] };   // accept / decline

type OptionView = {
  index: number; approach: string; skill?: Skill; actor?: string;
  chance?: number; modifiers: { source: string; value: number }[];
  available: boolean; reason?: string;   // needs gold, reputation, item, passive
};

type ChapterResult = {
  decision: Decision; chosen: number; actor?: string;
  roll?: number; chance?: number; band: 'success' | 'partial' | 'failure' | 'auto';
  effects: Effect[];                 // applied, for display and chronicle
  progress?: { member: string; skill: Skill; by: number }[];
};
```

## Content (`src/data/content/campaign.json`)

```ts
type Scene = {
  id: string;
  kind: 'journey' | 'encounter' | 'investigation' | 'social' | 'discovery' | 'rest' | 'twist' | 'recruit' | 'climax';
  scope: 'party' | 'personal';
  stages: ('opening' | 'middle' | 'twist' | 'climax')[];
  when?: { classes?: CharacterClass[]; weakness?: string[]; secret?: boolean; cast?: Role[]; minGold?: number;
           members?: { min?: number; max?: number }; companyHurt?: boolean };
  notable?: boolean;               // success can raise the skill
  options: SceneOption[];          // 2–3
};

type SceneOption = {
  id: string; approach: Approach; skill?: Skill; difficulty: number;   // −30..+20
  needs?: { gold?: number; reputation?: number; item?: string; passive?: string };
  bonusFor?: Record<string, number>;   // passive or trait/weakness id → modifier
  outcomes: { success: Effect[]; partial: Effect[]; failure: Effect[] } | { auto: Effect[] };
};

type Effect =
  | { gold: number } | { reputation: number } | { item: string } | { loseItem: 'random' | string }
  | { wound: WoundPart } | { ailment: AilmentId } | { heal: 'actor' | 'all' }
  | { attitude: { role: Role; by: number } } | { bond: number }        // between actor and another member
  | { capture: 'actor' } | { rescue: true } | { leave: 'actor' } | { death: 'actor' }
  | { reveal: 'actor' } | { recruit: true } | { pressure: number } | { outOfFight: 'actor' };

type Boss = { id: string; threshold: number; fleeAt: number; steps: BossStep[] };   // 3–5 steps
type BossStep = { id: string; options: SceneOption[] };                             // enemy move + answers
type Villain = { id: string; bossId: string };
type Goal = { id: string };
type CampaignItem = { id: string; bonuses?: Partial<Skills>; passives?: string[]; rarity?: 'rare' | 'legendary' };
```

Texts (`src/data/locales/<locale>/campaign.json`): `scenes[id].text`, `scenes[id].options[optionId]`,
`scenes[id].outcomes[optionId][band]`, `bosses[id].intro`, `bosses[id].steps[stepId]`, villains (name, epithet),
goals, items (name, description), passives (label, hint), approaches, endings. Placeholders: `{actor}`, `{other}`,
`{npc}`, `{villain}`, `{place}`, `{item}`, `{company}`, with per-actor selections `{{actor:m|f|n}}` as in the arena.

## Records (`localStorage["campaignRecords"]`)

```ts
type CampaignRecords = { version: 1; records: Record<string, CampaignRecord>; counted: string[] };   // arcKey list
type CampaignRecord = { arcs: number; won: number; titles: string[]; scars: WoundPart[]; fell?: { campaign: string; arc: number } };
```

`arcKey = ${campaign.id}:${arc}`: an arc is counted once (FR-018).
