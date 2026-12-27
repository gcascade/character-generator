import type { AilmentId, Skill, Skills, Wound } from './arena';
import type {
  Character,
  CharacterClass,
  CharacterRace,
  Gender,
} from './character';
import type { Npc } from './npc';

// --- Stored inputs (spec 018 data-model) --------------------------------------

/** One member of the company: a snapshot of the character, with a short id that seeds their skills. */
export type Member = {
  id: string;
  character: Character;
  /** 0 for the starting company. */
  joinedArc: number;
  /** Stage 4: a recruit from My collection (else generated, or the starting company). */
  origin?: 'collection' | 'generated';
};

/** `stranger` (rules ≥ 27): someone met who is nothing to the company yet (a rival slot shown as such). */
export type CastRole =
  'ally' | 'merchant' | 'informant' | 'rival' | 'traitor' | 'stranger';

/** Roles in link order (stage 5 arc links store their index): append only. */
export const CAST_ROLES: readonly CastRole[] = [
  'ally',
  'merchant',
  'informant',
  'rival',
  'traitor',
  'stranger',
];

/** How a side character feels about the company, from its attitude (−3..+3). */
export type AttitudeWord =
  'hostile' | 'wary' | 'neutral' | 'friendly' | 'loyal';

/** A side character of an arc (stage 5). */
export type CastMember = {
  id: string;
  npc: Npc;
  sourceId?: string;
  role: CastRole;
};

/** An arc begun: its villain and goal, and (later stages) its cast and recruits. */
export type Arc = {
  villainId: string;
  goalId: string;
  placeId?: string;
  cast?: CastMember[];
  recruits?: Member[];
  /** Spec 020: plot rules the arc began with. Absent = 0 (before spec 020). */
  rules?: number;
  /** Spec 026 stage 2 (rules ≥ 35): traces of the player's finished campaigns this arc may meet. */
  legacy?: Trace[];
};

/** Spec 026 stage 2: what a finished campaign leaves (append only: links share the index). */
export const TRACE_KINDS = [
  'tale',
  'veteran',
  'grave',
  'town',
  'foe',
  'relic',
] as const;
export type TraceKind = (typeof TRACE_KINDS)[number];

/** Traces an arc keeps at most. */
export const MAX_TRACES = 2;

/**
 * A trace: a snapshot of a finished campaign, everything its scenes need. `tone`: a tale of victory or of defeat, a
 * member who retired or who walked out, a town that sings or that shuts its doors.
 */
export type Trace = {
  id: string;
  kind: TraceKind;
  tone: 'bright' | 'dark';
  /** The finished campaign's id (never in a link). */
  campaign?: string;
  /** The company's own name, else the index of the drawn one. */
  company: { name?: string; index: number };
  villainId: string;
  goalId: string;
  place: Place;
  /** `veteran` and `grave`: who. */
  member?: Character;
  /** `relic` (spec 027 stage 3): the storied relic entrusted there. */
  relic?: string;
};

/** Spec 027 stage 3: an item with a past, someone who wants it, and adversaries it matters to. */
export type RelicData = {
  id: string;
  /** The arena item it looks like (picture, tags). */
  base: string;
  skill: Skill;
  bonus: number;
  /** Adversaries who fear it, and who want it. */
  fears: string[];
  wants: string[];
};

/** What a scene does to its relic. */
export type RelicDeed =
  | 'found'
  | 'kept'
  | 'returned'
  | 'destroyed'
  | 'passed'
  | 'back'
  | 'letgo'
  | 'inherit';
/** What happened to a relic, for chips and the journal: a deed, a piece told, a new carrier. */
export type RelicChange = RelicDeed | 'told' | 'heir';

/** Spec 027 stage 3: a relic in this campaign (replayed, never stored). */
export type RelicState = {
  /** With the company, in other hands, gone for good, or where the choice left it. */
  state:
    'carried' | 'lost' | 'gone' | 'letgo' | 'returned' | 'destroyed' | 'passed';
  /** Pieces of its story told (0–3). */
  told: number;
  /** `situations` when it was found, chosen for or lost last. */
  at: number;
  arc: number;
  /** The company chose to keep it; or it came from an earlier company, its story already told. */
  kept?: true;
  inherited?: true;
  /** What came of the choice was told. */
  after?: true;
  /** Times it was seen in other hands. */
  seen?: number;
  /** Where it was entrusted. */
  place?: Place;
};

/** Where a relic stands, for words: never what the company does not know. */
export type RelicStatus =
  | 'carried'
  | 'captive'
  | 'kept'
  | 'inherited'
  | Exclude<RelicState['state'], 'carried'>;

/** A campaign is only its inputs: the engine replays its choices (research R1). */
export type Campaign = {
  id: string;
  name: string;
  seed: string;
  /** ISO date. */
  createdAt: string;
  /** ISO date of the last choice. */
  playedAt?: string;
  /** The starting company, 1–6 members. */
  company: Member[];
  partyId?: string;
  arcs: Arc[];
  /** Per arc, the option index chosen at each decision. */
  choices: number[][];
  /** Stage 2: the season the campaign starts in. */
  startSeason?: number;
  retired?: boolean;
};

export const MIN_COMPANY = 1;
export const MAX_COMPANY = 6;

// --- Content ------------------------------------------------------------------

export type DireId =
  'deathsDoor' | 'gravelyIll' | 'cursed' | 'outlawed' | 'hunted' | 'swornEnemy';

export type DireFamily = 'body' | 'standing' | 'magic';

export const DIRE_FAMILY: Record<DireId, DireFamily> = {
  deathsDoor: 'body',
  gravelyIll: 'body',
  cursed: 'magic',
  outlawed: 'standing',
  hunted: 'standing',
  swornEnemy: 'standing',
};

/** Dire states that weigh on the whole company rather than on one member. */
export const COMPANY_DIRE: readonly DireId[] = [
  'outlawed',
  'hunted',
  'swornEnemy',
];

export type DireState = {
  id: DireId;
  family: DireFamily;
  /** Cast or faction id (sworn enemy). */
  target?: string;
  /** The curse has taken hold: every skill suffers until it is lifted. */
  held?: boolean;
};

export type SituationKind =
  | 'journey'
  | 'encounter'
  | 'investigation'
  | 'social'
  | 'discovery'
  | 'rest'
  | 'twist'
  | 'recruit'
  | 'town'
  | 'errand'
  | 'boss'
  | 'climax';

export type Stage = 'opening' | 'middle' | 'twist' | 'climax';

/** Spec 020: the three acts of an arc (rules ≥ 1). */
export type Act = 'lead' | 'hunt' | 'confrontation';
export const ACTS: readonly Act[] = ['lead', 'hunt', 'confrontation'];

/** Spec 020: the vigil's camp actions. */
export type CampAction = 'tend' | 'mend' | 'study';

/** Spec 020 stage 3: the time of day and the weather of a scene (append only). */
export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
export const TIMES_OF_DAY: readonly TimeOfDay[] = [
  'dawn',
  'day',
  'dusk',
  'night',
];
export type Weather = 'clear' | 'rain' | 'fog' | 'storm' | 'snow';
export const WEATHERS: readonly Weather[] = [
  'clear',
  'rain',
  'fog',
  'storm',
  'snow',
];
export type Sky = { time: TimeOfDay; weather: Weather };
export const CAMP_ACTIONS: readonly CampAction[] = ['tend', 'mend', 'study'];

/** Spec 020 stage 2: what a clue tells about the adversary (append only). */
export type ClueKind =
  'weakness' | 'wayIn' | 'insideAlly' | 'truePlan' | 'lieutenant';
export const CLUE_KINDS: readonly ClueKind[] = [
  'weakness',
  'wayIn',
  'insideAlly',
  'truePlan',
  'lieutenant',
];
export type Clue = { id: string; kind: ClueKind };

/** Spec 020 stage 4: what the adversary does between acts (append only). */
export type MoveId =
  'lieutenant' | 'closeTown' | 'hostage' | 'bounty' | 'ward' | 'ally';
export const MOVES: readonly MoveId[] = [
  'lieutenant',
  'closeTown',
  'hostage',
  'bounty',
  'ward',
  'ally',
];
/** What became of a lieutenant. */
export type LieutenantFate = 'unmet' | 'met' | 'beaten' | 'spared' | 'escaped';
/** What became of an adversary at the end of an arc that was not a victory (or a victory: beaten). */
export type VillainFate =
  | 'escaped'
  | 'fallen'
  | 'banished'
  | 'holds'
  /** Spec 021 stage 2: how a duel ends for the adversary (append only). */
  | 'taken'
  | 'slain'
  | 'broken'
  | 'surrendered'
  | 'bargained';

/** Spec 021 stage 2: what the adversary does between two exchanges of the confrontation. */
export type DuelAction =
  | 'press'
  | 'reinforce'
  | 'flee'
  | 'bargain'
  | 'surrender'
  | 'sacrifice'
  | 'turn'
  /** Spec 027: turns its own place against the company (only in its own confrontation). */
  | 'lair';

/** Spec 027: how an adversary fights: what it leans on between two exchanges. */
export const MANNERS = [
  'people',
  'bargain',
  'place',
  'flight',
  'fury',
  'voices',
] as const;
export type Manner = (typeof MANNERS)[number];

/** Spec 021 stage 2: the confrontation as a duel of wills. Replayed, never stored, never shown as numbers. */
export type Duel = {
  /** The adversary's resolve, and where it started. */
  foe: number;
  foeStart: number;
  /** The company's resolve, and where it started. */
  company: number;
  companyStart: number;
  exchanges: number;
  actions: DuelAction[];
  /** Extra wear on the company's next failure (reinforcements). */
  reinforced: number;
  /** The next exchange is a chase. */
  fleeing: boolean;
  /** What the adversary did after the last exchange, if anything. */
  last?: DuelAction;
  /** Spec 027 stage 2: what stepped into this fight, and who had a part in it (each once). */
  prepared?: PreparedId[];
  involved?: string[];
  /** Rules 20: the fight has reached the adversary's feet; exchanges now move between the climax's grounds. */
  ground?: boolean;
};

/** Spec 027 stage 2: what was prepared, or left undone, and is seen at the confrontation. */
export type PreparedId =
  /** A lieutenant: their place empty, back for revenge, on guard, or letting the company through. */
  | 'beaten'
  | 'escaped'
  | 'present'
  | 'spared'
  /** The insider a clue spoke of, a friend, someone who owed a favour, a town that likes the company. */
  | 'inside'
  | 'friend'
  | 'favour'
  | 'townHelp'
  /** A debt never paid, someone wronged, a sworn enemy, a town that does not. */
  | 'debt'
  | 'grudge'
  | 'sworn'
  | 'townHarm'
  /** Spec 028: someone of the arc's story (`Prepared.story`). */
  | 'story'
  /** Spec 027 stage 3: a relic the adversary fears, or wants. */
  | 'relicFears'
  | 'relicWants';
export type Prepared = {
  /** Spec 028: which of the story's (`stepIns`). */
  story?: string;
  id: PreparedId;
  /** What stepping in cost the helper. */
  risk?: 'hurt' | 'dead';
  /** Why someone wronged came. */
  grudge?: Exclude<RivalryWhy, 'hidden'>;
};

/** Spec 021 stage 2: the fight in words. */
export type FightWord = {
  foe: 'falters' | 'wavers' | 'holds' | 'presses';
  company: 'holds' | 'strained' | 'breaking';
};
export type FoeFate = 'escaped' | 'beaten';

/** Spec 021 stage 3: what a failure can cost (research R4). */
export type CostKind =
  'theft' | 'fall' | 'flight' | 'seizure' | 'ally' | 'debt' | 'name';

/** How an item left the bag. */
export type LossHow = 'stolen' | 'broken' | 'left' | 'seized';

/** An item lost to a failure (campaign-wide, replayed, never stored). */
export type Loss = {
  item: string;
  member: string;
  how: LossHow;
  /** `cast:<id>`, `creditor:<id>` or a town key, when someone took it. */
  by?: string;
  arc: number;
  recovered?: boolean;
};

/** A cost that waits for the company's answer (pay to avoid it, or yield). */
export type Toll = {
  kind: CostKind;
  heavy: boolean;
  price: number;
  /** The side character or person concerned, when there is one. */
  cast?: string;
  creditor?: string;
};

/** Spec 021 stage 3: what a night on watch brings (FR-067). */
export type NightKind =
  | 'noise'
  | 'visitor'
  | 'thief'
  | 'beast'
  | 'weather'
  | 'sleepless'
  | 'sign'
  /** Spec 021 stage 4 (rules ≥ 10): the watcher's nightmares. */
  | 'nightmare';

/** Spec 021 stage 4: what an option asks of whoever leads it (afflictions read them). */
export type AfflictionTag =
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
  | 'gold'
  | 'blood';
export const AFFLICTION_TAGS: readonly AfflictionTag[] = [
  'fire',
  'water',
  'undead',
  'heights',
  'crowds',
  'closed',
  'speak',
  'twoHands',
  'sight',
  'lie',
  'kill',
  'gold',
  'blood',
];
export type AfflictionFamily =
  'phobia' | 'handicap' | 'vow' | 'curse' | 'nightmares';
/** Spec 021 stage 4: a lasting affliction (ids append only). */
export type AfflictionKind = {
  id: string;
  family: AfflictionFamily;
  /** The bearer leads options with these tags only when nobody else can, and then burdened. */
  blocks: AfflictionTag[];
  /** The bearer leads them keeping the worse of two rolls. */
  burdens: AfflictionTag[];
  /** Vows: leading an option with these tags breaks the vow. */
  breaks?: AfflictionTag[];
  /** Whether scenes can lift it (handicaps never go). */
  overcome: boolean;
};
/** One affliction carried (`since`: the decision index it came at). */
export type Affliction = {
  kind: string;
  arc: number;
  since: number;
  /** Gained again while carried: a scene eases it before one can lift it. */
  deep?: true;
  /** Graded rules (rules ≥ 13): how many times it deepened (each takes a scene to ease); absent = `deep` once. */
  depth?: number;
  /** The decision index it was overcome or broken at (then it no longer holds). */
  overcome?: number;
  broken?: number;
};
/** What happened to an affliction, told after the roll. */
export type AfflictionHow =
  'burden' | 'broke' | 'gained' | 'deepened' | 'eased' | 'overcome';

/** Spec 020 stage 5: lasting injuries (append only). */
export type InjuryId = 'limp' | 'scar' | 'blindEye' | 'stiffHand';
export const INJURIES: readonly InjuryId[] = [
  'limp',
  'scar',
  'blindEye',
  'stiffHand',
];
export type DebtSize = 'small' | 'heavy';
export type DebtState = 'open' | 'paid' | 'broken';
/** `owed`: someone owes the company a favour; `owing`: the company owes one. */
export type FavourWay = 'owed' | 'owing';
/** `glimpsed` (rules ≥ 27): seen from afar, not met yet. */
/** `fallen` (rules ≥ 28): broken by the adversary at its lair, out of the race. */
export type RivalFortune =
  'met' | 'ahead' | 'behind' | 'beaten' | 'glimpsed' | 'fallen';
/** Spec 024 (rules ≥ 28): what the company finds at the lair when the rival company got there first. */
export type RivalLairOutcome = 'beaten' | 'standoff' | 'won' | 'late';
/** Replayed, never stored: the outcome, the rival company, and the adversary's fate when the rivals won. */
export type RivalLair = {
  outcome: RivalLairOutcome;
  rival: string;
  fate?: 'fallen' | 'escaped';
};
/** Spec 024 (rules ≥ 28): what a showdown left of a side character (replayed, never stored). */
export type CastFate = 'dead' | 'spared' | 'gone' | 'turned';
/** Spec 024: why a side character turned against the company. */
export type RivalryWhy =
  'hostile' | 'debt' | 'affront' | 'race' | 'promise' | 'hidden';
/** Spec 024: a side character turned rival (replayed, never stored). */
export type Rivalry = { why: RivalryWhy; since: number; ended?: number };
/** A town's feeling for the company, in words (−2 barred … ≥ 1 welcome). */
export type StandingWord = 'welcome' | 'neutral' | 'cold' | 'barred';

/**
 * Spec 020 stage 5: what outlives a scene (replayed, never stored). People are `cast:<id>` (a side character of an
 * arc) or `creditor:<id>` (a content person); towns are place keys `town:<name>`.
 */
export type Marks = {
  injuries: Record<
    string,
    { id: InjuryId; arc: number; situationId: string }[]
  >;
  debts: {
    creditor: string;
    size: DebtSize;
    arc: number;
    state: DebtState;
    /** Graded rules (rules ≥ 13): the sum lent and the sum owed, drawn (else the tuning's fixed sums). */
    lent?: number;
    owed?: number;
  }[];
  favours: { who: string; way: FavourWay; arc: number; used?: boolean }[];
  standing: Record<string, number>;
  /** `fame` (rules ≥ 28): how often the rival company beat the company to the prize. */
  rivals: {
    id: string;
    fortune: RivalFortune;
    arc: number;
    fame?: number;
    /** Rules ≥ 30: some of them held at the lair (that arc), freed by a victory (that arc), lost, or the debt repaid. */
    held?: number;
    freed?: number;
    lost?: true;
    repaid?: true;
  }[];
  /** `at`: the decision index it was told at (its scene comes later). */
  omens: {
    id: string;
    situationId: string;
    arc: number;
    at: number;
    fulfilled?: boolean;
  }[];
  /** Spec 021 stage 4: afflictions per member (no limit, never the same kind twice). */
  afflictions: Record<string, Affliction[]>;
  /**
   * Spec 021 stage 5: how peoples, factions and rulers see the company (−2..+2), by `people:<race>`,
   * `faction:<id>` or `ruler:<town key>:<n>`; how many times each town's ruler fell.
   */
  regard: Record<string, number>;
  falls: Record<string, number>;
};

export type AlignmentPart = 'lawful' | 'chaotic' | 'good' | 'evil';

export type Approach =
  /** Approaches named by some scenes (shown like the others). */
  | 'trick'
  | 'charm'
  | 'body'
  | 'force'
  | 'finesse'
  | 'wits'
  | 'words'
  | 'magic'
  | 'care'
  | 'stealth'
  | 'flee'
  | 'wait'
  | 'give';

export type PlaceKind =
  | 'road'
  | 'forest'
  | 'mountain'
  | 'marsh'
  | 'river'
  | 'coast'
  | 'town'
  | 'ruins';

export const PLACE_KINDS: readonly PlaceKind[] = [
  'road',
  'forest',
  'mountain',
  'marsh',
  'river',
  'coast',
  'town',
  'ruins',
];

// --- Towns (stage 3, research R9) --------------------------------------------------

/** Spec 021 stage 6 (rules ≥ 14): hamlets and the capital, only in new places. */
export type TownSize = 'hamlet' | 'village' | 'town' | 'city' | 'capital';

export const CORE_BUILDINGS = [
  'merchant',
  'blacksmith',
  'healer',
  'temple',
  'tavern',
] as const;

export const NOTABLE_BUILDINGS = [
  'library',
  'mageTower',
  'guildHall',
  'stables',
  'arena',
  'shrine',
] as const;

export type BuildingKind =
  (typeof CORE_BUILDINGS)[number] | (typeof NOTABLE_BUILDINGS)[number];

/** Every building, in the order a town lists them. */
export const BUILDINGS: readonly BuildingKind[] = [
  ...CORE_BUILDINGS,
  ...NOTABLE_BUILDINGS,
];

/** A town name's size and buildings (fixed: a town that comes back is the same). */
export type Town = {
  size: TownSize;
  buildings: BuildingKind[];
  /** Spec 021 stage 5 (rules ≥ 11): its people, districts (covering its buildings), factions, peoples it distrusts. */
  people?: TownPeople;
  districts?: { id: DistrictId; buildings: BuildingKind[] }[];
  factions?: string[];
  distrusts?: CharacterRace[];
  /** Ruler kind weights for this town, over the defaults for its size. */
  rulers?: Partial<Record<RulerKind | 'none', number>>;
  /** Spec 021 stage 6: places added later are drawn for new arcs only. */
  since?: number;
};

// --- Living towns (spec 021 stage 5, research R6) ----------------------------------

export type TownPeople = CharacterRace | 'mixed';

export type DistrictId =
  | 'market'
  | 'harbour'
  | 'temples'
  | 'hill'
  | 'slums'
  | 'gate'
  | 'crafts'
  | 'old'
  | 'green';

export type FactionKind = 'guild' | 'temple' | 'watch' | 'ring' | 'house';

export const FACTION_KINDS: readonly FactionKind[] = [
  'guild',
  'temple',
  'watch',
  'ring',
  'house',
];

/** A faction, shared by the towns it holds ground in; a building it holds refuses the company when it hates it. */
export type Faction = {
  id: string;
  kind: FactionKind;
  building?: BuildingKind;
};

export type RulerKind =
  | 'elder'
  | 'headman'
  | 'mayor'
  | 'reeve'
  | 'council'
  | 'lord'
  | 'prince'
  | 'merchants';

export type Temper = 'welcoming' | 'wary' | 'hostile';

export type Rule = 'loved' | 'feared' | 'persecuting';

/** Who rules a town (drawn per campaign, never stored): a person, or a body with a name and no gender. */
export type Ruler = {
  kind: RulerKind;
  temper: Temper;
  rule: Rule;
  /** People: a first name, a gender and a people; bodies: an index into the locale's council names. */
  name?: string;
  gender?: Gender;
  people?: CharacterRace;
  body?: number;
  /** How many rulers fell before this one. */
  falls: number;
};

export type RegardWord = 'hated' | 'shunned' | 'neutral' | 'liked' | 'honoured';

export type TownMood = 'fearful' | 'hushed' | 'hostile' | 'warm' | 'busy';

export type TownsTuning = {
  rulers: Record<TownSize, Partial<Record<RulerKind | 'none', number>>>;
  tempers: Record<Temper, number>;
  rules: Record<Rule, number>;
  /** Multipliers by ruler kind (elders more often loved, princes more often feared). */
  shift: Partial<Record<RulerKind, Partial<Record<Temper | Rule, number>>>>;
  /** Chance a person ruler is of the town's own people. */
  ownPeople: number;
  /** Chance of a street scene on entering a town, and its multiplier where the ruler persecutes. */
  streetChance: number;
  ruleWeight: number;
  /** Price per step of the people's regard, for a member of the town's people, under a hostile ruler. */
  peopleFactor: number;
  kinDiscount: number;
  hostileFactor: number;
  /** Chance each building refuses a company the town's people hate. */
  shunChance: number;
};

export type BuildingData = {
  /** Situations that may start on entering (research R9). */
  situations: string[];
  /** Items for sale besides the merchant's drawn stock. */
  sells?: string[];
  /** How many of `sells` are drawn (all when absent). */
  stock?: number;
};

export type HubsTuning = {
  /** Hours a walk to another district takes; every full day of walking passes a day. */
  districtHours: number;
  /** The chance an incident breaks out on entering a town or a district, by size. */
  incidentChance: Record<TownSize, number>;
  /** How much more the adversary's agents are drawn during the hunt. */
  huntAgents: number;
  /** Standing won or lost in the lair's town by the confrontation's outcome. */
  lairStanding: number;
};

export type ServiceKind =
  | 'buy'
  | 'sell'
  | 'supplies'
  | 'upgrade'
  | 'forge'
  | 'cure'
  | 'inn'
  | 'rumour'
  | 'study'
  | 'cart'
  | 'bless'
  | 'fight'
  /** Stage 4: a member sent on an errand while the others visit. */
  | 'errand'
  /** Rules ≥ 13: slip into a building that turned the company away. */
  | 'sneak'
  /** Spec 021 stage 6 (rules ≥ 14): walk to another district of a large town. */
  | 'district'
  | 'back'
  | 'leave';

/** What a healer or a temple cures on one member. */
export type CureTarget = { wound?: Wound; ailment?: AilmentId; dire?: DireId };

/** Company flags bought in town, each used once. */
export type CompanyFlag = 'cart' | 'studied' | 'blessed';

/** Stage 4: what carried items lend their bearer (research R12). */
export const PASSIVES = [
  'darkvision',
  'climber',
  'pathfinder',
  'poisonResist',
  'unseen',
  'ward',
  'firestarter',
  'beastfriend',
] as const;
export type Passive = (typeof PASSIVES)[number];

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export const SEASONS: readonly Season[] = [
  'spring',
  'summer',
  'autumn',
  'winter',
];

export type Danger = 'low' | 'medium' | 'high';

/** A named place: its name is an index in the locale's names for its kind. */
export type Place = { kind: PlaceKind; name: number };

/** An arrival on the map (spec 019): arc starts and crossroads destinations, in order. */
export type Stop = { place: Place; arc: number };

export type Who = 'actor' | 'other' | 'all' | 'weakest';

/** Spec 021 stage 1: `cold`, the trail went cold and the adversary slipped away. */
export type ArcEnding =
  | 'victory'
  | 'bittersweet'
  | 'defeat'
  | 'cold'
  /** Spec 021 stage 2: the adversary fled the confrontation (never a victory). */
  | 'escape'
  /** Spec 024 (rules ≥ 28): the rival company won the last fight, or had already won and left. */
  | 'forestalled'
  | 'late';

export type Effect =
  /** `until`: only in arcs with older rules (a content fix kept off newer arcs). */
  | { gold: number; until?: number }
  | { supplies: number }
  | { days: number }
  | { reputation: number }
  | { item: string }
  | { loseItem: string }
  /** Spec 027 stage 3: what becomes of the scene's relic. */
  | { relic: RelicDeed }
  | { wound: Wound; who?: Who }
  | { ailment: AilmentId; who?: Who }
  | { fatigue: number; who?: Who }
  | { dire: DireId; who?: Who }
  | { cure: DireId | 'body' | 'wounds' | 'ailments' | 'all'; who?: Who }
  | { rest: true }
  | { bond: number }
  | { rumour: string }
  | { reveal: Who }
  | { death: Who }
  /** Stage 4: boss fights, recruits, departures, members sent away. */
  | { pressure: number }
  | { outOfFight: Who }
  | { recruit: true }
  | { leave: Who; betrayed?: boolean }
  | { away: Who; turns: number }
  | { villain: number }
  /** Stage 3: a company flag (a cart, a study, a blessing). */
  | { flag: CompanyFlag }
  /** Stage 5: the scene's side character warms up or cools down. */
  | { attitude: number }
  /** Spec 020 stage 2: on success or better, the first unknown clue of that kind (or any) is found. */
  | { clue: ClueKind | 'any' }
  /** Spec 020 stage 4: the fate of the scene's lieutenant. */
  | { lieutenant: Exclude<LieutenantFate, 'unmet'> }
  /** Spec 020 stage 4: amends made, the sworn enemy lets go. */
  | { amends: true }
  /** Spec 020 stage 5: marks (lasting injury, debt, favour, town standing, rival company, omen). */
  | { injury: InjuryId; who?: 'actor' | 'other' }
  | { debt: DebtSize | 'paid' | 'broken' }
  | { favour: FavourWay | 'called' | 'repaid' }
  | { standing: number }
  /** `repaid` (rules ≥ 30): the grateful rival company has paid its debt. */
  | { rival: RivalFortune | 'repaid' }
  | { omen: string }
  /** Spec 024: the scene's side character has a grievance against the company (hidden). */
  | { grievance: number; why: 'affront' | 'race' | 'promise' }
  /** Spec 024 (rules ≥ 28): what a showdown leaves of the scene's side character (`turned` is drawn). */
  | { castFate: CastFate }
  /** Spec 021 stage 3: the most recent lost item comes back. */
  | { recover: true }
  /** Spec 022 stage 4: the captive a rescue scene names (`{other}`) is freed. */
  | { rescue: true }
  /** Spec 021 stage 4: an affliction (a kind, or a kind of that family drawn) on the actor or the other; lifted. */
  | { affliction: string; who?: 'actor' | 'other' }
  | { overcome: true }
  /**
   * Spec 021 stage 5: how a people (a race, or `'town'` for the current town's), a faction (an id, or a kind for the
   * current town's) or the current town's ruler sees the company; the current town's ruler falls.
   */
  | {
      regard: {
        people?: CharacterRace | 'town';
        faction?: string;
        ruler?: true;
        by: number;
      };
    }
  | { ruler: 'fall' }
  /**
   * Rules ≥ 13: how an infiltration went (inside, turned back, caught at once), with the suspicion it leaves; how an
   * arrest in town ends (free, in prison, driven out). The company leaves the town after an arrest.
   */
  | { sneak: 'in' | 'out' | 'caught'; heat?: number }
  | { arrest: 'free' | 'prison' | 'driven' }
  /** Spec 022 stage 2: the other person in a conversation warms up or cools down (never shown as such). */
  | { mood: number }
  /** Spec 023 stage 1: the actor's personal quest moves (an advance is worth more on a critical success). */
  | { thread: ThreadChange }
  /** Spec 023 stage 2: hidden discontent eased (negative) or fed (positive); never told. */
  | { discontent: number; who?: Who }
  /** Rules ≥ 24: the other member of a council has an idea: a lead to an unknown clue, or when to strike. */
  | { hint: 'lead' | 'timing' }
  /** Spec 028: what the story remembers (`dead:<person>` and `gone:<person>` take someone out of the world). */
  | { story: string | string[] };

export type EffectKey = Effect extends infer E
  ? E extends Record<infer K, unknown>
    ? K
    : never
  : never;

export type RolledOutcome =
  'critical-success' | 'success' | 'failure' | 'critical-failure';

export type Outcome = RolledOutcome | 'auto';

export const ROLLED_OUTCOMES: readonly RolledOutcome[] = [
  'critical-success',
  'success',
  'failure',
  'critical-failure',
];

export type Result = {
  effects: Effect[];
  /** A follow-up decision: a node of the same situation. */
  next?: string;
  /** Climaxes: how the arc ends when this result closes it. */
  ending?: ArcEnding;
  /** Spec 020 stage 4: what becomes of the adversary when an ending is not a victory. */
  fate?: VillainFate;
  /**
   * Spec 022 stage 2: in a conversation, the next exchange by the other person's mood once the reply is made (falls
   * back to `next`; no target ends the conversation).
   */
  nextBy?: Partial<Record<Mood, string>>;
};

/** Spec 022 stage 2: how the other person feels in a conversation, in words. */
export type Mood = 'hostile' | 'wary' | 'friendly';

export const MOODS: readonly Mood[] = ['hostile', 'wary', 'friendly'];

/** Spec 022 stage 2: what a reply in a conversation does (shown as a word on the card, never the odds). */
export type ReplyKind =
  | 'ask'
  | 'flatter'
  | 'press'
  | 'lie'
  | 'promise'
  | 'threaten'
  | 'offer'
  | 'silent'
  | 'leave';

export const REPLY_KINDS: readonly ReplyKind[] = [
  'ask',
  'flatter',
  'press',
  'lie',
  'promise',
  'threaten',
  'offer',
  'silent',
  'leave',
];

export type Needs = {
  gold?: number;
  reputation?: number;
  item?: string;
  passive?: string;
  season?: Season;
  /** Spec 020 stage 2: an option opened by a found clue (shown instead of its `replaces` partner). */
  clue?: ClueKind;
};

export type SceneOption = {
  /** Spec 028: shown only when this holds (a condition on the story's flags). */
  if?: string;
  id: string;
  approach: Approach;
  skill?: Skill;
  /** −30..+20. */
  difficulty: number;
  notable?: boolean;
  needs?: Needs;
  cost?: { gold?: number; days?: number; supplies?: number };
  /** Trait, weakness, item or passive id → modifier. */
  bonusFor?: Record<string, number>;
  clashes?: AlignmentPart[];
  /** Members with this alignment part never act on it. */
  forbids?: AlignmentPart[];
  /** Spec 020 stage 2: clue kinds that secretly help this option (never shown before the roll). */
  clues?: ClueKind[];
  /**
   * Rules 21: the clue kinds this option really relies on, matching what it does (a climb on the way in, a blow on the
   * weakness); older arcs keep `clues`.
   */
  relies?: ClueKind[];
  /** Spec 020 stage 2: with `needs.clue`, the option shown in this one's place while the clue is unknown. */
  replaces?: string;
  /**
   * Spec 020 stage 5: calls in a favour owed to the company; shown in its `replaces` partner's place only while one
   * is owed, like a clue's option (never marked).
   */
  favour?: true;
  /** Spec 021 stage 3: what a failure of this option can cost (else the situation's, else by kind). */
  costs?: CostKind[];
  /** Spec 021 stage 4: what it asks of its leader (besides the tags its skill and approach imply). */
  tags?: AfflictionTag[];
  /** Spec 022 stage 1 (rules ≥ 15): a success finds gold or an item of this size (richer on a critical success). */
  loot?: LootSize;
  /** Spec 022 content pass: the first rules version whose arcs find this option's loot (default 15). */
  lootSince?: number;
  /** Spec 022 stage 2: a reply in a conversation (its words may come from `talk.replies` when the scene has none). */
  reply?: ReplyKind;
  /** Spec 023 stage 1: the three ways a personal quest's last scene can go (same cards, no mark). */
  thread?: 'resolve' | 'betray' | 'abandon';
  outcomes: Partial<Record<Outcome, Result>>;
};

/** Spec 022 stage 1: how rich a find is. */
export type LootSize = 'small' | 'good' | 'rich';

export const LOOT_SIZES: readonly LootSize[] = ['small', 'good', 'rich'];

/** Spec 023 stage 2: what two members talk about by the fire. */
export type CampKind =
  | 'disagreement'
  | 'confidence'
  | 'reconciliation'
  | 'rivalry'
  /** Rules ≥ 24: two members take stock of the hunt (append only: draws keep the order). */
  | 'council'
  /** Spec 026 (rules ≥ 34): the last evening's farewell, never drawn at a vigil. */
  | 'farewell';
export const CAMP_KINDS: readonly CampKind[] = [
  'disagreement',
  'confidence',
  'reconciliation',
  'rivalry',
  'council',
  'farewell',
];

/** Spec 026 stage 1: what the company does with what it holds, then with its road, on the last evening. */
export type ClosingChoice =
  | 'share'
  | 'give'
  | 'honour'
  | 'keep'
  | 'settle'
  | 'scatter'
  | 'passOn'
  | 'amend';
export type ClosingStep = 'farewell' | 'holdings' | 'future' | 'done';
/** Whom or what a closing choice is about: a side character, a place, a member, a creditor, the adversary at large. */
export type ClosingTo = {
  cast?: string;
  place?: Place;
  member?: string;
  creditor?: string;
  foe?: true;
};
export type ClosingMade = { id: ClosingChoice; to?: ClosingTo };
/** How the arc that ended the campaign went, for the evening's opening. */
export type Evening =
  'won' | 'bitter' | 'lost' | 'unfinished' | 'hand-won' | 'hand-lost';

/** Rules ≥ 24: a member's opinion on when to face the adversary, in words. */
export type CampAdvice = 'strike' | 'hurry' | 'search';

/** Spec 023 stage 1: a member's personal quest comes from their past (secret), weakness or goal. */
export type ThreadKind = 'past' | 'weakness' | 'goal';
export const THREAD_KINDS: readonly ThreadKind[] = ['past', 'weakness', 'goal'];
export type ThreadState =
  'dormant' | 'open' | 'resolved' | 'betrayed' | 'abandoned' | 'unfinished';
/** How a scene moved a personal quest. */
export type ThreadChange =
  | 'met'
  | 'advanced'
  | 'stalled'
  | 'setback'
  | 'resolved'
  | 'betrayed'
  | 'abandoned';
/** Scenes of a personal quest: the first meeting, steps, setbacks, its end. */
export type ThreadFamily = 'meet' | 'step' | 'setback' | 'resolve';
/** The endings a personal quest can have. */
export type ThreadEnd = Extract<
  ThreadState,
  'resolved' | 'betrayed' | 'abandoned' | 'unfinished'
>;

/** Spec 023 stage 1: what a scene of a personal quest names (its member, figure and own aim, past or weakness). */
export type QuestRef = {
  member: string;
  kind: ThreadKind;
  motif: string;
  ref?: string;
  figure: number;
};

/**
 * Spec 023 stage 1: a member's personal quest (replayed, never stored). `progress`, `due` and `last` are hidden: never
 * rendered.
 */
export type Thread = {
  kind: ThreadKind;
  motif: string;
  /** The fragment it comes from (secret, weakness or goal), when the character has one. */
  ref?: string;
  /** Indexes into the locale's figures and titles of the motif. */
  figure: number;
  title: number;
  state: ThreadState;
  progress: number;
  /** Its end may come (a graded draw after each step forward). */
  due?: true;
  /** `state.situations` at its last scene. */
  last?: number;
  /** The arc it began in (the member's first arc under these rules) and the one it ended in. */
  arc: number;
  ended?: number;
  /** Skills used in its scenes (what grows when it is seen through). */
  skills: Partial<Record<Skill, number>>;
  /** The quest's scenes this member already lived (a scene lived weighs less next time). */
  told?: string[];
};

export type SceneNode = {
  options: SceneOption[];
  /** Spec 020 stage 4: told as a dialogue (the locale node has `dialogue` lines). */
  dialogue?: true;
  /** Rules 33: a ground only a duel moves to, once at the adversary's feet (told with `duel.exchange`). */
  ground?: true;
  /** Spec 027 stage 2: the opening of a company that found the hidden way in. */
  way?: true;
  /** Spec 027: the ground of an adversary who runs (its own confrontation only). */
  chase?: true;
};

export type SituationWhen = {
  classes?: CharacterClass[];
  alignments?: AlignmentPart[];
  weakness?: string[];
  trait?: string[];
  secret?: boolean;
  rumour?: string;
  /** Situations that only come while one of these dire states holds (remedies, hunters). */
  dire?: DireId[];
  members?: { min?: number; max?: number };
  minGold?: number;
  /** Only while food runs short (less than two days left); weighs ×3 then. */
  noSupplies?: boolean;
  /** Stage 4: recruit situations offer a generated recruit, or one from My collection. */
  recruit?: 'generated' | 'collection';
  /** Only when a single member is left free (fate sends help). */
  desperate?: boolean;
  /** Only for the member planning a betrayal (personal). */
  betrayer?: boolean;
  /** Stage 5: a scene with one of the arc's side characters in these roles (`{npc}`, `{npcRole}`). */
  cast?: CastRole[];
  /** Only once that side character's attitude has gone this far. */
  attitude?: 'hostile' | 'friendly';
  /** Spec 020 stage 2: only while a clue of that kind (or any) is unknown. */
  clue?: ClueKind | 'any';
  /** Spec 020 stage 4: needs a lieutenant not beaten (`{lieutenant}`). */
  lieutenant?: true;
  /** Only after this move of the adversary in the arc. */
  move?: MoveId;
  /** Only while someone has sworn the company's ruin (`{foe}`). */
  sworn?: true;
  /** Spec 020 stage 5: marks coming back (`{creditor}`, `{rival}`). An open debt; a favour owed or owing. */
  debt?: true;
  favour?: FavourWay;
  /** The current town's standing (town scenes). */
  standing?: 'cold' | 'welcome';
  /**
   * A rival company met and not beaten (`ahead`: only once it got ahead). Rules ≥ 27: `glimpsed` (seen from afar, not
   * met), `none` (no rival company in the race: its entrance).
   */
  /** `grateful` (rules ≥ 30): a rival company the company freed, in a later arc, its debt unpaid. */
  rival?: true | 'ahead' | 'glimpsed' | 'none' | 'grateful';
  /** Spec 024: the scene's side character is a hidden rival not yet revealed (its reveal). */
  hidden?: true;
  /** Spec 024 (rules ≥ 28): the scene's traitor has been unmasked (a showdown). */
  unmasked?: true;
  /** Spec 024 (rules ≥ 28): the last fight against the rival company that beat the adversary (never drawn). */
  lairWon?: true;
  /** The scene an omen foretold (drawn only after it). */
  omen?: true;
  /** A free member with a lasting injury (personal scenes name them). */
  injury?: true;
  /** Spec 021 stage 3: something lost and not recovered yet (`{item}`, `{thief}`). */
  lost?: true;
  /** Spec 022 stage 4: a member taken captive after a defeat (the scene names them as `{other}`). */
  captive?: true;
  /** Spec 021 stage 4: a free member carrying this affliction (a kind id or a family) that scenes can lift. */
  affliction?: string;
  /**
   * Spec 021 stage 5 (street scenes): the current town's ruler (a temper, any, or nobody) and rule; how its people
   * see the company (the bad words at most, the good ones at least); a member of its people, or of a people it
   * distrusts, in the company; a faction of that kind in the town.
   */
  ruler?: Temper | 'any' | 'none';
  rule?: Rule;
  regard?: Exclude<RegardWord, 'neutral'>;
  kin?: true;
  distrusted?: true;
  townFaction?: FactionKind;
  /** Spec 023 stage 1: a scene of the actor's personal quest (of this kind, or this motif), at this point of it. */
  thread?: { family: ThreadFamily; kind?: ThreadKind; motif?: string };
  /** Spec 026 stage 2: tells a trace of a finished campaign (drawn apart, like personal quests). */
  trace?: { kind: TraceKind; tone: Trace['tone'] };
  /**
   * Spec 027 stage 3: a storied relic's scene (drawn apart too): a piece of its own story or its choice, or a shared
   * one: found, seen in other hands, what came of the choice.
   */
  relic?: {
    id?: string;
    step?: 1 | 2 | 3 | 'choice';
    find?: true;
    seen?: true;
    after?: 'kept' | 'returned' | 'destroyed' | 'passed';
  };
};

export type Situation = {
  id: string;
  kind: SituationKind;
  scope: 'party' | 'personal';
  stages: Stage[];
  /** Escalation (research R5): a critical failure here while a state of this family holds. */
  family?: DireFamily;
  places?: PlaceKind[];
  seasons?: Season[];
  when?: SituationWhen;
  weight?: number;
  /** Boss fights (stage 4): the pressure that beats the enemy (node `beaten`). */
  threshold?: number;
  /** Spec 020: drawn only in arcs whose plot rules are at least this. */
  since?: number;
  /** Spec 022 stage 2: no longer drawn in arcs whose plot rules are at least this (a newer version replaces it). */
  until?: number;
  /** Rules ≥ 36: a confrontation far from any town, never drawn against an adversary whose lair is in one. */
  wild?: true;
  /** Spec 022 stage 2: a conversation: its nodes with `dialogue` are exchanges, its replies route by mood. */
  talk?: true;
  /** Spec 023 stage 2: a conversation between two members by the fire (never drawn among ordinary scenes). */
  camp?: CampKind;
  /**
   * Spec 025: what a camp talk asks of its pair (one of them of these classes or alignment parts, a close or strained
   * bond, an event between them since the last camp). Read only by `startCamp`.
   */
  pair?: {
    classes?: CharacterClass[];
    alignments?: AlignmentPart[];
    bond?: 'close' | 'strained';
    event?: 'offence' | 'rescue' | 'grief' | 'quarrel' | 'silence';
  };
  /** Spec 020: the acts it may be drawn in (default: from its stages). */
  acts?: Act[];
  /** Spec 020 stage 4: who swears the company's ruin when this scene gives `swornEnemy` (a `foes` id). */
  swornBy?: string;
  /** Spec 021 stage 3: what a failure here can cost (else by kind). */
  costs?: CostKind[];
  /** Spec 021 stage 6: the districts an incident may break out in (any when absent). */
  districts?: DistrictId[];
  /** Rules 33: the times of day and the weathers the scene's text allows (any when absent). */
  sky?: { times?: TimeOfDay[]; weathers?: Weather[] };
  /** Spec 024: a scene beside the hunt (strangers, glimpses): it counts for the pace but never lets the trail go cold. */
  aside?: true;
  /** Spec 024 (rules 28): the fight against the rival company that beat the adversary: no duel, no adversary's odds. */
  rivalFight?: true;
  /** Spec 027: the confrontation that belongs to this adversary alone; `places` is where its lair stands. */
  villain?: string;
  /** Spec 028: a scene of a written story (never drawn elsewhere). */
  story?: StoryScene;
  start: string;
  nodes: Record<string, SceneNode>;
};

/**
 * Spec 028: where a scene stands in its story. `when` is a condition on the story's flags: `a & !b | c` (see
 * `campaignStory.ts`).
 */
export type StoryScene = {
  id: string;
  /**
   * When it comes by itself: the arc's opening, on the way to somewhere, as the hunt begins, on the eve of the
   * confrontation, or in a later arc, back where the story was. Without it, a road leads there (`at`).
   */
  on?: 'opening' | 'road' | 'hunt' | 'eve' | 'after';
  /** A place of the shared world, or a town (`town:<index>`), and the building it waits in (else the street). */
  at?: string;
  building?: BuildingKind;
  when?: string;
  /** The person met, then the others it needs: it never comes once one of them is dead or gone. */
  with?: string;
  people?: string[];
  lieutenant?: string;
};

/** Spec 028: someone of the shared world, kept from arc to arc (side character id `w-<id>`). */
export type WorldPerson = {
  id: string;
  role: CastRole;
  npc: Npc;
};

/** Spec 028: a place of the shared world (`Place.name` = `STORY_PLACE` + its position; append only). */
export type WorldPlace = { id: string; kind: PlaceKind; danger?: Danger };

/** Spec 028: a story written for one adversary. */
export type Story = {
  id: string;
  villain: string;
  goal: string;
  /** What there is to learn about its adversary: a scene teaches each of them. */
  clues: Clue[];
  /** Its people, as the journal lists them. */
  people: string[];
  /** Where the confrontation is, and the town the company can always go back to. */
  lair: string;
  town: number;
  /** The season it is told in, when it has one of its own. */
  season?: Season;
  /** The weathers its season has (a drought has no rain); every one of them when absent. */
  weathers?: Weather[];
  /** The company's own scenes that would contradict it (rain on the roof, frost on the bags). */
  without?: string[];
  /** Its adversary's bargain asks for an oath, and nothing else. */
  oath?: boolean;
  /** The affliction its adversary's bargain leaves on the leader, and nothing else. */
  burden?: string;
  /** Its adversary's bargain leaves the adversary's own mark, and never a vow or a curse on top of it. */
  debt?: boolean;
  /** Each set gives one flag to a play of the story (what is not the same from one play to the next). */
  draws?: string[][];
  /** What is said in town: each sets its flags. */
  rumours?: { id: string; sets: string[]; when?: string }[];
  /** Who or what may step into the confrontation, for the company or against it; `risk` may die of it. */
  /** Spec 029: a last story, never told as an ordinary arc. */
  finale?: true;
  stepIns?: {
    id: string;
    side: 'company' | 'foe';
    when: string;
    person?: string;
    risk?: true;
    weight?: number;
  }[];
};

export type Villain = {
  id: string;
  gender: 'm' | 'f' | 'n';
  /** Spec 020 stage 2: the clues an arc may draw about this villain (`weakness` always). */
  clues?: Clue[];
  /** Stage 4: the boss fight that may be this villain's climax. */
  bossId?: string;
  /** Spec 020 stage 4: lieutenant ids (1–2), favourite place kinds, the moves it may make. */
  lieutenants?: string[];
  places?: PlaceKind[];
  moves?: MoveId[];
  /** Villains added later are drawn for new arcs only. */
  since?: number;
  /** Spec 021 stage 2: how a beaten duel may end for this villain, and what its bargain leaves. */
  fates?: VillainFate[];
  bargain?: { mark: 'debt' | 'vow' | 'curse' };
  /** Spec 027: how it fights (`tuning.duel.manners`). */
  manner?: Manner;
  /** Spec 021 stage 6 (rules ≥ 14): the lair may be in a town; the confrontation is played in one of its districts. */
  lair?: 'town';
  /** Spec 023 stage 3: a mastermind (the hidden hand), never drawn for an ordinary arc; faced in a last arc. */
  hand?: true;
  /** Spec 029: a mastermind faced only in a written finale. */
  finale?: true;
};
export type Goal = {
  id: string;
  /** Spec 020 stage 4: goals added later are drawn for new arcs only. */
  since?: number;
  /** Spec 023 stage 3: the last arc's goal against this mastermind (never drawn for an ordinary arc). */
  hand?: string;
  /** Spec 028: the quest of a written story (never drawn for an ordinary arc). */
  story?: string;
};

/** Spec 023 stage 3: what a hint of the hidden hand is, where it came from, and what the hand does once named. */
export const HAND_HINTS = [
  'seal',
  'whisper',
  'double',
  'ledger',
  'rumour',
] as const;
export type HandHint = (typeof HAND_HINTS)[number];
export type HandSource = 'villain' | 'lieutenant' | 'clue' | 'talk';
export const HAND_MOVES = ['buyAlly', 'turnTown', 'freeFoe', 'agent'] as const;
export type HandMove = (typeof HAND_MOVES)[number];
/** How the hand's story ends: faced in a last arc, or never faced. */
export type HandFate =
  'overthrown' | 'escaped' | 'triumphant' | 'unknown' | 'atLarge';

export type Tuning = {
  /** Spec 028: written stories (chances, all below one). */
  stories?: {
    /** A story already told in a finished campaign comes back less. */
    toldBefore: number;
    /** On the way: a remedy or a rescue, an interlude (personal quests, relics, traces), a scene of the story. */
    need: number;
    interlude: number;
    road: number;
    /** The town among the roads when nothing calls the company there. */
    town: number;
    /** A road back to where an older story was. */
    after: number;
    /** The same, in the middle of another story. */
    back: number;
    days: [number, number];
    /** Against the pace of other arcs: the scheme's days, the end of the lead, the offer to strike. */
    pace: { scheme: number; lead: number; strike: number };
    /**
     * Spec 029: a letter found at a story's end, one sent on later (over how many are missing), the letters compared
     * and the last road opened (over how many there are), how a finale already told weighs, how many of the campaign's
     * stories come back in one, and its pace.
     */
    finale: {
      found: number;
      brought: Rising;
      understood: Rising;
      road: Rising;
      toldBefore: number;
      trials: number;
      pace: { scheme: number; lead: number; strike: number; ceiling: number };
    };
  };
  startGold: number;
  startSupplies: number;
  criticalSuccess: number;
  criticalFailure: number;
  minShown: number;
  maxShown: number;
  arcMin: number;
  arcMax: number;
  /** Situations an ailment lasts. */
  ailmentTurns: number;
  /** Stage 2 (research R7): days per season. */
  seasonDays: number;
  /** Days between two arcs (the company rests and restocks). */
  arcGapDays: number;
  /** Days of food per free member the company has at least when an arc begins. */
  restockDays: number;
  /** Days a situation takes. */
  situationDays: number;
  /** Days into the arc at which the villain's plan advances. */
  villainDays: number[];
  /** Climax penalty per threshold passed. */
  villainPenalty: number;
  /** Reaching the climax before the first threshold. */
  swiftReward: { gold: number; reputation: number };
  /** Chance of a crossroads between two situations (research R8). */
  crossroadsChance: number;
  /** Hunger level from which skills suffer (−5 per level above 1). */
  hungerFrom: number;
  /** Hunger level from which starving brings ailments, then illness. */
  starveFrom: number;
  /** Maintainer feedback: what the danger of the place where the company is does to every roll there (0 or less). */
  dangerDifficulty: Record<Danger, number>;
  /** Weight of encounters in a place, by its danger. */
  dangerWeight: Record<Danger, number>;
  /** Stage 3 (research R9): rations in one pack at the merchant. */
  supplyPack: number;
  /** Items a member carries at most when buying. */
  maxItems: number;
  /** Skill points per blacksmith level, and the highest level. */
  forgeStep: number;
  forgeMax: number;
  /** Blacksmith: price per level reached, and to forge a rare item. */
  forgePrice: number;
  craftPrice: number;
  /** Price change per point of reputation, and the factor while outlawed or hunted. */
  priceStep: number;
  wantedFactor: number;
  /** Share of an item's price a merchant pays. */
  sellRate: number;
  /** Chance that entering a building starts one of its situations. */
  buildingSituationChance: number;
  /** Chance that guards stop a hunted company at the gate. */
  guardChance: number;
  /** Items in the merchant's stock by town size. */
  stock: Record<TownSize, number>;
  /** Bonus of the study and blessing flags. */
  flagBonus: number;
  /** Shown 1–4 days in the cart: travel days saved. */
  cartDays: number;
  /** Stage 4: chance that a villain with a boss ends the arc with it. */
  bossClimaxChance: number;
  /** Roaming bosses: not before this turn of the arc. */
  bossFromTurn: number;
  /** Recruit weight by company size (index = members alive and in the company). */
  recruitWeights: number[];
  /** Situations after a death without a recruit scene. */
  recruitCooldown: number;
  /** Progress on a notable success, and the ceilings. */
  progressMin: number;
  progressMax: number;
  progressCeiling: number;
  skillMax: number;
  victoryProgress: number;
  /** Hidden discontent (never shown). */
  toleranceMin: number;
  toleranceMax: number;
  clashMin: number;
  clashMax: number;
  breakChance: number;
  sootheMax: number;
  bondLimit: number;
  /** Bond at which a scene for two gets easier or harder, and by how much. */
  bondAt: number;
  bondModifier: number;
  betrayalWeight: number;
  /** Stage 5: side characters per arc, the chance of a traitor among them. */
  castMin: number;
  castMax: number;
  traitorChance: number;
  /** Weight of a cast scene whose side character has not appeared in the arc yet, and of a matching variant. */
  castWeight: number;
  attitudeWeight: number;
  /** A friendly merchant's discount. */
  friendlyDiscount: number;
  /** Spec 020: the fewest situations in the lead and in the hunt. */
  leadMin: number;
  huntMin: number;
  /** Rations lost per member when the watch fails. */
  watchLoss: number;
  /** Spec 020 stage 2: clues per arc, their weights and effects, the point of no return. */
  clueCount: [number, number];
  clueWeight: number;
  clueBonus: number;
  missingClue: number;
  prepareDays: number;
  prepareVillain: number;
  prepareMax: number;
  watchClueChance: number;
  /** Spec 020 stage 4: the adversary. */
  moveWeight: number;
  wardPenalty: number;
  returnWeight: number;
  placeWeight: number;
  lieutenantGuard: number;
  swornWeight: number;
  /** Spec 020 stage 5: marks. */
  markWeight: number;
  standingPrice: number;
  limpDays: number;
  injuryChance: number;
  injuryMalus: Partial<Record<InjuryId, Partial<Record<string, number>>>>;
  debtGold: Record<DebtSize, [number, number]>;
  debtDue: number;
  debtCallChance: number;
  omenAfter: number;
  /** Spec 021 stage 1: the arc's pace (research R2). Never shown. */
  pace: PaceTuning;
  /** Spec 021 stage 2. */
  duel: DuelTuning;
  /** Spec 021 stage 3: costs of failure and watch nights. */
  costs: CostsTuning;
  nights: NightsTuning;
  /** Spec 021 stage 4. */
  afflictions: AfflictionsTuning;
  /** Spec 021 stage 5. */
  towns: TownsTuning;
  /** Graded rules (rules ≥ 12): chances that rise with a value under a hidden ceiling, never certain. */
  grades: GradesTuning;
  /** Spec 021 stage 6: walking between districts, incidents by size, the town that hid a lair. */
  hubs: HubsTuning;
  /** Spec 022 stage 1: gold bands, and the chances of an item and of a rare one, by size. */
  loot: Record<
    LootSize,
    { gold: [number, number]; item: number; rare: number }
  >;
  /** Spec 022 stage 2: how a stranger feels when a conversation opens (weights of −1, 0 and +1). */
  /**
   * Spec 022 stage 2: a stranger's humour (cold, even, warm). Stage 3: in town, each point of regard multiplies the
   * cold or warm weight by `lean`; a talk that ends warmer or colder moves the regard with chance `regardChance`.
   */
  talk: {
    moods: [number, number, number];
    lean?: number;
    regardChance?: number;
  };
  /**
   * Spec 022 stage 4: what a lost confrontation may cost each free member. `death` rises with how hurt they are
   * (`severity`: death's door, gravely ill, each wound, each lasting injury, plus `base`); else `capture`, else an
   * `injury`; the company may also lose an item (`loss`) or an ally (`ally`). Rescue scenes weigh ×`rescueWeight`; a
   * rescued member comes back injured with chance `rescueInjury`. All chances, none certain.
   */
  /**
   * Spec 023 stage 1: personal quests. Kinds' weights; a quest scene's weight rises with the scenes its member has
   * played since the last one (`sleep`); its end may come after each step, more likely the further it went
   * (`resolve`); what an end leaves.
   */
  threads?: {
    kinds: Record<ThreadKind, number>;
    /** Whether a quest takes the next evening, by how long it has slept. */
    chance: Rising;
    /** Rules 31: the chance a quest scene comes right after another one. */
    afterQuest?: number;
    /** Rules 31: `chance`, a little higher since fewer quests follow one another. */
    spacedChance?: Rising;
    /** Rules 39: and higher again, since relics take an evening now and then. */
    relicChance?: Rising;
    resolve: Rising;
    gift: { progress: number; discontent: number };
    mark: { discontent: number; reputation: number; affliction: number };
  };
  /**
   * Spec 025 (rules ≥ 32): quest scenes and camp talks that fit weigh more (`fitWeight`, `pairWeight`), those already
   * lived in the campaign much less (`livedWeight`); the first arc's trail goes cold more gently while the company knows
   * little (`firstArc`); a traitor not yet met makes an ally scene likelier (`traitorMeet`) and the unmasking grows
   * with acquaintance (`unmask`).
   */
  /** Spec 026: the epilogue: how much each kind of fact matters, how many a chapter holds, a doubt on a friend. */
  closing?: {
    weights: Record<string, number>;
    budget: Record<'adversaries' | 'people' | 'promises' | 'places', number>;
    doubt: number;
    /** Third playtest: what the last arc's adversary weighs more. */
    lastFoe: number;
  };
  variety?: {
    /** Rules ≥ 36: an ordinary scene told in this arc's two predecessors, much less likely than before (0.3). */
    recentWeight: number;
    fitWeight: number;
    pairWeight: number;
    livedWeight: number;
    firstArc: { base: number; step: number };
    traitorMeet: number;
    unmask: Rising;
  };
  /**
   * Spec 023 stage 2: camp conversations. Each event between two members weighs (`events`); the talk comes with
   * `chance` on 1 + their weight; kinds by `kinds` weights. Nothing certain, nothing shown.
   */
  camp?: {
    chance: Rising;
    events: Record<
      'offence' | 'rescue' | 'grief' | 'quarrel' | 'silence',
      number
    >;
    kinds: {
      base: number;
      event: number;
      bond: number;
      secret: number;
      opposed: number;
      shared: number;
      sameClass: number;
    };
    /**
     * Rules ≥ 24: a council is wanted as the hunt stalls (`base` + `stale` per scene without progress + `missing` when
     * the weakness or the way in is unknown); that weight is its kind weight and, times `draw`, adds to the talk's
     * chance. A lead weighs its clue scenes ×`leadWeight`.
     */
    council?: {
      base: number;
      stale: number;
      missing: number;
      draw: number;
      leadWeight: number;
    };
  };
  /**
   * Spec 023 stage 3: a hint's chance per source, fading by `fade` per hint already found; naming and the last arc
   * rise with what is known; once named, a move with chance `move` where the adversary moves.
   */
  hand?: {
    sources: Record<HandSource, number>;
    fade: number;
    name: Rising;
    /** Rules ≥ 26: naming, more slowly (maintainer feedback). */
    named?: Rising;
    move: number;
    final: Rising;
  };
  /**
   * Rules ≥ 26: a rumour heard at the tavern speaks of the adversary with chance `adversary` (a lead on a clue still
   * unknown); reaching a rumour's place plays its scene with chance `follow`.
   */
  rumours?: { adversary: number; follow: number };
  /** Spec 024 (rules ≥ 27): rivals that grow out of the story. */
  /** Spec 026 stage 2: traces of finished campaigns. */
  legacy?: {
    /** The chance of an arc's first trace, of its second… */
    perArc: number[];
    kinds: Record<TraceKind, number>;
    /** The chance to look for an earlier adversary, and how much they weigh in the arc's draw. */
    foe: number;
    foeWeight: number;
    meet: Rising;
    livedWeight: number;
    townRoad: number;
    townSpeaks: number;
  };
  /** Spec 027 stage 3: storied relics (chances over scenes since the last one, never shown). */
  relics?: {
    find: Rising;
    loot: Rising;
    /** Each relic met makes the next one rarer. */
    fade: number;
    /** And so does each place searched for one. */
    tried: number;
    /** How much likelier one is that matters to the arc's adversary. */
    tied: number;
    sleep: Rising;
    /** The chance the choice comes before the last piece. */
    early: number;
    seen: Rising;
    after: Rising;
    livedWeight: number;
    /** The chance a bad fall may break one. */
    breaks: number;
    /** What choosing to keep it adds, in blacksmith's levels. */
    keptLevel: number;
    price: number;
  };
  rivals?: {
    hidden: number;
    become: Rising;
    allyFactor: number;
    ease: Rising;
    race: number;
    grievance: Record<'hostile' | 'debt', number>;
    /** Rules ≥ 28: the rival company at the lair (weights never zero), the showdowns. */
    lair?: {
      weights: Record<RivalLairOutcome, number>;
      /** Each "prepare" and each stage of the villain's clock makes "too late" likelier. */
      dawdle: number;
      /** A boss adversary breaks the rivals more often. */
      boss: number;
      /** When the rivals won, the adversary may have fled wounded. */
      fled: number;
      /** A clue on the fallen rivals (half as often after a standoff). */
      clue: number;
      /** Towns hail a famous rival company: each point of fame multiplies the chance of silence by this. */
      hailed: number;
      /** How much the adversary is worn by the rivals' fight. */
      wear: number;
      /** A traitor offered to turn agrees. */
      turn: number;
    };
    /** Rules ≥ 30: what comes after (research R11). */
    sequel?: {
      /** Some of the rivals broken at the lair are held alive. */
      held: number;
      /** Each point of fame makes the rivals likelier to pull ahead on the road, and to win or be gone at the lair. */
      fameRace: number;
      fameLair: number;
      /** At an arc's start, a famous rival company behind may take the lead again (by fame). */
      back: Rising;
      /** A spared rival crosses the company's road in a later arc; fades with each return. */
      returns: number;
      returnFade: number;
    };
  };
  defeat?: {
    severity: {
      base: number;
      deathsDoor: number;
      gravelyIll: number;
      wound: number;
      injury: number;
    };
    death: Rising;
    capture: number;
    injury: number;
    loss: number;
    ally: number;
    rescueWeight: number;
    rescueInjury: number;
  };
  /** Spec 020 stage 3: the sky's weights per season, and what it does to rolls (`'*'` = every other skill). */
  sky: {
    weights: Record<
      Season,
      { time: Record<TimeOfDay, number>; weather: Record<Weather, number> }
    >;
    modifiers: Partial<
      Record<TimeOfDay | Weather, Partial<Record<string, number>>>
    >;
  };
};

export type DuelTuning = {
  /** Starting resolves, and what adds to them. */
  foe: number;
  company: number;
  bossResolve: number;
  lieutenantResolve: number;
  memberResolve: number;
  memberResolveMax: number;
  deathsDoorResolve: number;
  /** Wear by outcome: on the adversary, and on the company. */
  wear: Record<
    'critical-success' | 'success' | 'failure' | 'critical-failure',
    { foe: number; company: number }
  >;
  /** A failure costs the adversary up to this much too (drawn). */
  failureFoeWear: number;
  weaknessWear: number;
  wardWear: number;
  reinforceWear: number;
  /** The chance the adversary acts after an exchange, and how it chooses (by how the fight goes). */
  actionChance: number;
  actionWeights: Record<
    'losing' | 'even' | 'winning',
    Record<DuelAction, number>
  >;
  /** Spec 027: what each manner multiplies those weights by (1 when absent). */
  manners?: Record<Manner, Partial<Record<DuelAction, number>>>;
  /** Spec 027 stage 2: what was prepared, seen on the spot (chances, never shown). */
  prepared?: {
    /** The chance a lieutenant is told before the fight; that something steps in after an exchange, and its fade. */
    opening: number;
    chance: number;
    fade: number;
    help: number;
    harm: number;
    risk: { hurt: number; dead: number };
    weights: Record<PreparedId, number>;
  };
  /** Exchanges after which the adversary gets away. */
  duelCeiling: number;
  /** Fourth playtest: the chance a side brought down holds on a little, fading with each exchange (never shown). */
  lasting?: { start: number; foe: number; company: number; yield: number };
};

export type CostsTuning = {
  /** A failure that left nothing lasting gets a cost this often; a critical failure always unless it did. */
  failureChance: number;
  criticalChance: number;
  /** A critical failure that already left a mark gets a cost this often too. */
  criticalExtra: number;
  /** Failures in a row (this one included) from which a cost is heavy. */
  costRun: number;
  /** Cost kinds by situation kind, when neither the option nor the situation names any. */
  byKind: Partial<Record<SituationKind, CostKind[]>>;
  /** Rules 31: what a failure costs by what the company tried; crossed with `byKind` when they share a kind. */
  byApproach?: Partial<Record<Approach, CostKind[]>>;
  /** Gold that pays a toll instead (light, heavy); the gold an empty bag costs instead of an item. */
  tollPrice: { light: number; heavy: number };
  goldLoss: { light: number; heavy: number };
  /**
   * Rules ≥ 9: no threshold and nothing certain. A cost comes with its chance plus `runStep` per earlier failure in a
   * row; it is heavy with `heavyStep` per earlier failure (plus `heavyCritical` on a critical failure). Every chance
   * stays under the hidden `ceiling`.
   */
  graded: {
    criticalChance: number;
    runStep: number;
    heavyStep: number;
    heavyCritical: number;
    ceiling: number;
  };
};

export type AfflictionsTuning = {
  /** A critical failure on an option that shows a fear gives that fear this often. */
  phobiaChance: number;
  /** A critically failed exchange of the confrontation leaves a handicap this often. */
  handicapChance: number;
  /** An accepted bargain binds its leader with a vow or the blood curse this often. */
  bargainChance: number;
  /** A death or a lost confrontation leaves someone nightmares this often. */
  nightmareChance: number;
  /** Rules ≥ 10: a watch kept by someone with nightmares turns into one this often. */
  nightmareNight: number;
  /** Hidden discontent a broken vow leaves its bearer (never shown). */
  vowDiscontent: number;
};

export type NightsTuning = {
  weights: Record<Exclude<NightKind, 'nightmare'>, number>;
  /** Night kinds that ask the watcher something (two options, no roll). */
  choices: NightKind[];
  /** The chance following a sign finds a clue. */
  signClueChance: number;
};

export type PaceTuning = {
  /** Clock values at which the scheme reaches stages 1, 2 and 3 (3 forces the confrontation). */
  schemeAt: [number, number, number];
  schemeScene: number;
  schemeFailure: number;
  schemeMove: number;
  /** Knowledge at which the company may strike, and scenes between two offers. */
  strikeKnowledge: number;
  strikeEvery: number;
  /** Scenes without progress before the trail may go cold, its chance, and the chance added per scene after. */
  coldAfter: number;
  coldChance: number;
  coldStep: number;
  /** Scenes before the lead may end without a clue, and its chance per scene. */
  leadMin: number;
  leadEndChance: number;
  /** Scenes after which the confrontation comes whatever happens. */
  paceCeiling: number;
  /** Failures in a row from which danger rises a step. */
  runDanger: number;
};

/**
 * Spec 021 stage 1: how close the arc is to its end (rules ≥ 6), replayed, never stored, never shown.
 */
export type Pace = {
  scheme: 0 | 1 | 2 | 3;
  /** Days, scenes, failures and moves since the arc began, weighed by the tuning. */
  clock: number;
  /** Weighted clues found and studied, and friendly advice. */
  knowledge: number;
  /** Failures in a row. */
  run: number;
  /** Scenes since the last progress. */
  stale: number;
  /** Scenes played in the arc. */
  scenes: number;
  /** `scenes` at the last offer to strike (-1: never offered). */
  offered: number;
  /** Graded rules: the scheme's stages for this arc, drawn around `schemeAt`. */
  at?: [number, number, number];
  /** Graded rules: whether the last run of failures raised the danger (drawn after each scene). */
  raised?: boolean;
};

/** A chance that rises with a value: `step × (value − from)^power`, never above `ceiling` (< 1). */
export type Rising = {
  step: number;
  power?: number;
  from?: number;
  ceiling: number;
};

export type GradesTuning = {
  /** A building refuses, per visit, as standing, the people's or the holder's regard sink below zero. */
  door: Rising;
  /** The arc's merchants: a hostile one refuses, a friendly one lowers prices; per visit, by attitude. */
  merchant: Rising;
  /** A friendly informant's free rumour, a friendly ally's advice: by attitude. */
  friendly: Rising;
  /** The hunger penalty per level (a value, not a chance; `ceiling` is the largest penalty). */
  hunger: Rising;
  /** Each hungry day, the chance of an ailment. */
  starve: Rising;
  /** The villain's thresholds and the scheme's stages, scaled per arc between these factors. */
  villainJitter: [number, number];
  schemeJitter: [number, number];
  /** The offer to strike, by knowledge; the share of it regained per scene since the last offer. */
  strike: Rising;
  strikeRecency: number;
  /** The lead gives way to the hunt: chance per scene with or without a clue, reached after `leadScenes`. */
  leadWithClue: number;
  leadWithout: number;
  leadScenes: number;
  /** The trail goes cold, by scenes without progress. */
  cold: Rising;
  /** Danger rises, by failures in a row. */
  run: Rising;
  /** The debt collector waits, by arcs since the debt (plus one). */
  debt: Rising;
  /** An omen's scene may come, by scenes since it was told. */
  omen: Rising;
  /** No recruit while mourning: the chance at the death's turn, lowered by `step` per turn after. */
  mourning: { start: number; step: number };
  /** A bond's modifier per point, and the largest. */
  bondStep: number;
  bondMax: number;
  /** Rules ≥ 13: each injury carried makes another this much less likely (no cap). */
  injuryFade: number;
  /** Rules ≥ 13: each depth makes an affliction this much less likely to deepen again (no "once"). */
  deepFade: number;
  /** Rules ≥ 13: debts: the share added to a loan per arc played, and the interest asked (drawn between). */
  debtGrowth: number;
  debtInterest: [number, number];
  /** Rules ≥ 13: each resolve at a duel's start moves by a drawn amount between these. */
  duelSpread: { foe: [number, number]; company: [number, number] };
  /** Rules ≥ 13: after slipping in, each step in town may get the company spotted, by suspicion. */
  spotted: Rising;
  /** Rules ≥ 13: an arrest's scene: weights of fight-only, talk-only or both, by the town's ruler and regard. */
  arrestWeights: { both: number; fight: number; talk: number };
  arrestHarsh: number;
  arrestMild: number;
  /** Rules ≥ 13: days in prison (drawn between) and the share of gold taken as a fine (drawn between). */
  prisonDays: [number, number];
  prisonFine: [number, number];
};

export type PlaceKindData = {
  /** Travel days, min and max. */
  travel: [number, number];
  danger: Danger;
  /** Names per locale for this kind. */
  names: number;
};

export type CampaignContent = {
  /** Spec 028: the shared world and the stories written for it. */
  world: { people: WorldPerson[]; places: WorldPlace[] };
  stories: Story[];
  tuning: Tuning;
  situations: Situation[];
  villains: Villain[];
  goals: Goal[];
  /** Starting items per class (research R3). */
  kits: Record<CharacterClass, string[]>;
  places: Record<PlaceKind, PlaceKindData>;
  /** Party hook place → the kind of place the first arc starts in. */
  hookPlaces: Record<string, PlaceKind>;
  /** Stage 3: base prices by item id and by service (`service.<id>`). */
  prices: Record<string, number>;
  /** Spec 027 stage 3: storied relics. */
  relics: RelicData[];
  /** Items the blacksmith improves, and the skill each level raises. */
  forge: Record<string, Skill>;
  /** One per town name index. */
  towns: Town[];
  buildings: Record<BuildingKind, BuildingData>;
  /** Rumour ids heard at the tavern or the library. */
  rumours: string[];
  /** The situation guards start at the gate of a hunted company. */
  guards: string;
  /** Stage 4: item id → passives while carried (research R12). */
  passives: Record<string, Passive[]>;
  /** Spec 020 stage 5: people the company may owe or be owed (`{creditor}`), rival companies, omens. */
  creditors: string[];
  rivals: string[];
  /** Omen id → the situation it foretells. */
  omens: Record<string, string>;
  /** Spec 021 stage 4. */
  afflictions: AfflictionKind[];
  /** Spec 021 stage 5: factions (ids append-only) and the scenes drawn on entering a town. */
  factions: Faction[];
  streets: string[];
  /** Spec 021 stage 6: the scenes that may break out in a town or a district. */
  incidents: string[];
  /**
   * Spec 023 stage 1: personal quests. Motifs per kind; every secret, weakness and goal fragment → its motif; how many
   * figures and titles each motif has in the locale texts.
   */
  threads?: {
    motifs: Record<ThreadKind, string[]>;
    byFragment: Record<string, string>;
    figures: Record<string, number>;
    titles: Record<string, number>;
  };
};

// --- Engine state (recomputed, never stored) -----------------------------------

export type MemberStatus = 'free' | 'away' | 'captured' | 'gone' | 'dead';

export type MemberState = {
  status: MemberStatus;
  skills: Skills;
  wounds: Wound[];
  ailments: { id: AilmentId; until: number }[];
  dire: DireState[];
  fatigue: number;
  /** Days without food (stage 2). */
  hunger: number;
  items: string[];
  /** Blacksmith levels by item id (stage 3). */
  upgrades: Record<string, number>;
  /** Turn they last acted or were named. */
  lastFeatured: number;
  /** Stage 4: skills on joining (progress ceiling). */
  base: Record<Skill, number>;
  /** Hidden: discontent, and how much of it they bear (never shown). */
  discontent: number;
  tolerance: number;
  /** Away: back once this many situations have been told in the campaign. */
  awayUntil?: number;
  /** Spec 022 stage 4: the arc a captive was taken in. */
  captiveSince?: number;
};

export type Modifier = { source: string; value: number };

export type OptionView = {
  index: number;
  id: string;
  /** Rules ≥ 26: a crossroads destination a rumour heard leads to. */
  rumour?: string;
  approach?: Approach;
  skill?: Skill;
  actor?: string;
  /** Success or better: max(chance, 10), capped at 90. */
  chance?: number;
  /** The skill value the chance starts from. */
  base?: number;
  modifiers: Modifier[];
  /** Cursed: the worse of two rolls is kept. */
  worseOfTwo?: boolean;
  /**
   * Spec 021 stage 4: the best-suited member could not lead this (an affliction), so someone else does; told in
   * words on the card. Never set when the leader is the best-suited member.
   */
  blocked?: { member: string; kind: string };
  /** The leader carries an affliction this option weighs on (two rolls, the worse kept) or breaks (a vow). */
  burdened?: string;
  breaks?: string;
  /** Spec 028: the scene (or the need: `supplies`, `rest`) a road is taken for. */
  lead?: string;
  /** Crossroads: where the option leads. */
  destination?: { place: Place; known: boolean };
  cost?: { gold?: number; days?: number; supplies?: number };
  danger?: Danger;
  /** Towns (stage 3): the building, the service, and what it is about. */
  building?: BuildingKind;
  /** Spec 021 stage 5: the district the building stands in (rules ≥ 11). */
  district?: DistrictId;
  service?: ServiceKind;
  item?: string;
  /** Forging: the item made. */
  to?: string;
  member?: string;
  /** Upgrades: the level reached. */
  level?: number;
  cure?: CureTarget;
  /** Gold paid (bought) or received (sold). */
  price?: number;
  available: boolean;
  reason?: string;
  /**
   * Spec 020 stage 2: an option not shown (opened by a clue not found, or replaced by one found). `slot` is the
   * place it is shown at (its partner's). Neither is ever rendered.
   */
  hidden?: boolean;
  slot?: number;
  /** Spec 022 stage 2: a reply in a conversation (its kind in words on the card). */
  reply?: ReplyKind;
  /** Spec 026: whom or what a choice of the last act is about. */
  about?: ClosingTo;
};

export type Decision =
  | {
      kind: 'situation';
      situationId: string;
      node: string;
      actor?: string;
      /** Boss fights (stage 4): how shaken the enemy is, 0–3 (told in words). */
      pressure?: number;
      /** Spec 021 stage 2: the confrontation's state in words, the adversary's last action, a chase. */
      duel?: { words: FightWord; action?: DuelAction; chase?: true };
      /** Spec 022 stage 2: an exchange of a conversation. */
      talk?: true;
      options: OptionView[];
    }
  | { kind: 'crossroads'; options: OptionView[] }
  /** Stage 4: a newcomer the company may welcome (options `accept`, `decline`). */
  | { kind: 'recruit'; recruit: string; options: OptionView[] }
  | { kind: 'town'; place: Place; options: OptionView[] }
  | {
      kind: 'service';
      place: Place;
      building: BuildingKind;
      options: OptionView[];
    }
  | { kind: 'arcEnd'; ending: ArcEnding; options: OptionView[] }
  /** Spec 020: the vigil before an act (who keeps watch, then a camp action). */
  | { kind: 'watch'; act: Act; options: OptionView[] }
  | { kind: 'camp'; act: Act; options: OptionView[] }
  /** Spec 020 stage 2: strike now, or prepare a little more. */
  | { kind: 'noReturn'; options: OptionView[] }
  /** Spec 021 stage 2: the adversary offers a bargain (accept, refuse) or surrenders (spare, strike). */
  | { kind: 'bargain'; options: OptionView[] }
  | { kind: 'surrender'; options: OptionView[] }
  /** Spec 021 stage 3: pay to avoid a cost, or yield (`pay`, `yield`; no roll). */
  | { kind: 'toll'; toll: Toll; options: OptionView[] }
  /** Spec 021 stage 3: a night on watch asks something (two options, no roll). */
  | { kind: 'night'; night: NightKind; act: Act; options: OptionView[] }
  /** Spec 026: a choice of the last act (no roll). */
  | { kind: 'closing'; step: 'holdings' | 'future'; options: OptionView[] };

/** Narrator announcements told by the engine itself (stage 2). */
export type Announcement =
  | 'villain-1'
  | 'villain-2'
  | 'villain-3'
  | 'swift'
  | 'hungry'
  | `season-${Season}`
  /** Stage 4 (the entry names the member). */
  | 'boss'
  | 'departure'
  | 'rejoin'
  | 'recruit'
  | 'betrayal'
  /** Stage 5 (the entry names the side character). */
  | 'traitor'
  /** Spec 020: a new act begins. */
  | 'act-hunt'
  | 'act-confrontation'
  /** Spec 020 stage 2: the point of no return, preparing more, a clue found. */
  | 'noReturn'
  | 'prepare'
  | 'clue'
  /** Spec 020 stage 4: the adversary's move, the scheme's new stage, a returning adversary, a sworn enemy. */
  | `move-${MoveId}`
  /** Spec 023 stage 3: the hidden hand named, its moves, the last arc against it. */
  | 'hand-named'
  | `hand-${HandMove}`
  | 'hand-final'
  /** Spec 029: a letter an older story's people send on (the entry's `story`), the letters laid side by side. */
  | 'letter-brought'
  | 'letters-compared'
  /** Rules ≥ 26: a rumour followed led nowhere. */
  | 'rumour-cold'
  /** Spec 024: a side character turned rival, a hidden rival unmasked, a rival won back, the rival company behind. */
  | 'rivalry'
  | 'rival-revealed'
  | 'rival-won'
  | 'rival-behind'
  /** Spec 024 (rules ≥ 28): the rival company at the lair, too late, praised in town; a showdown's end. */
  | `rival-lair-${RivalLairOutcome}`
  | 'rival-lair-fled'
  | 'rival-hailed'
  /** Rules ≥ 30: rival captives at the lair, freed or lost; a famous rival company back in front; a spared rival back. */
  | 'rival-lair-held'
  | 'rival-freed'
  | 'rival-captives-lost'
  | 'rival-back-ahead'
  | 'rival-returns'
  /** Spec 026 stage 2: the arc's adversary got away from an earlier company. */
  | 'legacy-foe'
  | 'scheme'
  | 'returning'
  | 'sworn'
  | 'amends'
  /** Spec 020 stage 5: an omen told and fulfilled, rivals ahead, a creditor at the gate. */
  | 'omen'
  | 'omen-fulfilled'
  | 'rival-ahead'
  | 'debt-due'
  /** Spec 021 stage 1: the scheme forces the confrontation, the trail goes cold. */
  | 'scheme-complete'
  | 'trail-cold'
  /** Spec 021 stage 5: a member is greeted as kin, or distrusted, on reaching a town. */
  | 'town-kin'
  | 'town-distrust'
  /** Spec 021 stage 6: the adversary's lair is in a town, and how the town takes the outcome. */
  | 'lair-town'
  /** Spec 027: the way to a lair in the wild; an adversary met before is faced again, elsewhere. */
  | 'lair-wild'
  | 'face-again'
  /** Spec 027 stage 2: something prepared, or left undone, is seen at the confrontation (the entry's `prepared`). */
  | 'prepared'
  | 'lair-town-won'
  | 'lair-town-lost'
  /** Spec 021 stage 2: the adversary acts during the confrontation. */
  | `duel-${DuelAction}`
  /** Spec 026: the last evening opens; who is missing from it, or who keeps a lone member company. */
  | `evening-${Evening}`
  | 'evening-absent'
  | 'evening-friend'
  | 'evening-alone'
  /** Spec 027 stage 3: a relic changes hands within the company, leaves with someone, is lost or broken. */
  | 'relic-heir'
  | 'relic-gone-with'
  | 'relic-lost'
  | 'relic-gone';

export type Entry = {
  kind:
    | 'situation'
    | 'arcEnd'
    | 'crossroads'
    | 'announcement'
    | 'town'
    | 'service'
    | 'recruit'
    /** Spec 020: the vigil's talk, watch and camp action. */
    | 'vigil'
    | 'watch'
    | 'camp'
    /** Spec 020 stage 2: the point of no return. */
    | 'noReturn'
    /** Spec 021 stage 2: the answer to a bargain or a surrender. */
    | 'bargain'
    | 'surrender'
    /** Spec 021 stage 3: a toll paid or yielded, a night's choice. */
    | 'toll'
    | 'night'
    /** Spec 026: a choice of the last act. */
    | 'closing';
  closing?: ClosingMade & { step: 'holdings' | 'future' };
  /** Spec 023 stage 2: a vigil whose night opens a talk between two members (told by the talk itself). */
  campTalk?: CampKind;
  /** Spec 021 stage 3: what the failure cost (told after the roll), whether gold paid it instead. */
  cost?: {
    kind: CostKind;
    heavy: boolean;
    item?: string;
    how?: LossHow;
    paid?: true;
    /** The side character or person the cost falls on (ally, debt). */
    cast?: string;
    creditor?: string;
  };
  /** Spec 021 stage 3: the night a watch drew (kind and variant), and what was chosen in it. */
  night?: { kind: NightKind; variant: number; choice?: string };
  /** Spec 021 stage 2: an exchange of the confrontation (the fight in words after it, a chase). */
  duel?: {
    words: FightWord;
    chase?: true;
    /** How the exchange is told: the approach broke through early, or an exchange at the adversary's feet. */
    text?: 'approach' | 'exchange';
  };
  /** Spec 027 stage 2: what an announcement of the confrontation tells. */
  prepared?: Prepared;
  /** Vigil entries (spec 020): the act about to begin. */
  act?: Act;
  /** Recruit entries (stage 4): whether the newcomer was welcomed. */
  accepted?: boolean;
  /** Town and service entries (stage 3). */
  building?: BuildingKind;
  service?: ServiceKind;
  item?: string;
  member?: string;
  price?: number;
  cure?: CureTarget;
  /** Rumours: the one heard. */
  rumour?: string;
  /** Situation entries: told in a town's building, outside the arc's count. */
  inTown?: boolean;
  /** Announcement entries: what the narrator tells. */
  announce?: Announcement;
  /**
   * Spec 020 stage 2: the clues whose knowledge counted in this roll (told after the roll, never before the choice).
   */
  knew?: string[];
  /** Spec 020 stage 3: the sky of the scene this entry belongs to (rules ≥ 3). */
  sky?: Sky;
  /** Spec 020 stage 4: the move an announcement tells, the lieutenant a scene names, who swore. */
  move?: MoveId;
  lieutenant?: string;
  swornBy?: string;
  /** Spec 020 stage 4: the adversary's ward weighed on this roll. */
  warded?: true;
  /** Spec 020 stage 5: the omen an announcement tells, the person (`{creditor}`) and rival company a scene names. */
  omen?: string;
  creditor?: string;
  rival?: string;
  /** Spec 021 stage 5: the faction (`{faction}`) and the ruler (`{ruler}`, a ruler key) a town scene names. */
  faction?: string;
  ruler?: string;
  /** Spec 023 stage 1: the personal quest a scene belonged to. */
  quest?: QuestRef;
  /** Spec 029: the story whose letter an announcement brings. */
  story?: string;
  /** Spec 026 stage 2: the trace a scene or an announcement tells. */
  trace?: string;
  /** Spec 027 stage 3: the storied relic a scene or an announcement is about. */
  relic?: string;
  /** Crossroads entries: where the company went (camping keeps the place). */
  place?: Place;
  /** Spec 021 stage 6: the district the company walked to. */
  district?: DistrictId;
  /** Crossroads entries: the place was known before. */
  known?: boolean;
  /** Spec 028: why this road was taken; the others a story's scene brought together. */
  lead?: string;
  people?: string[];
  situationId?: string;
  node?: string;
  option?: string;
  /** Stage 5: the side character a scene names (or the traitor an announcement unmasks). */
  cast?: string;
  chosen: number;
  actor?: string;
  other?: string;
  roll?: number;
  /** Both dice when the worse of two was kept. */
  rolls?: number[];
  chance?: number;
  outcome: Outcome;
  effects: AppliedEffect[];
  /** Index of the decision in the campaign. */
  index: number;
  /** The day the decision was taken (stage 2). */
  day?: number;
};

/** What an effect did, for chips and the journal. */
export type AppliedEffect =
  /** Rules ≥ 24: a council's idea: a lead to an unknown clue, or an opinion on when to strike (who had it). */
  | { kind: 'hint'; hint: 'lead'; clue: ClueKind; member?: string }
  | { kind: 'hint'; hint: 'timing'; advice: CampAdvice; member?: string }
  /** Spec 023 stage 3: a trace of the hidden hand (told in words by its kind and variant). */
  | { kind: 'hand'; hint: HandHint; variant: number }
  /** Spec 022 stage 1: what a chest, a cache or a search gave (an item kept or sold on the spot, or gold). */
  | {
      kind: 'loot';
      size: LootSize;
      item?: string;
      member?: string;
      sold?: true;
      gold?: number;
    }
  | { kind: 'gold' | 'reputation' | 'supplies' | 'days'; value: number }
  | { kind: 'fatigue'; member: string; value: number }
  /** The company goes hungry: the worst hunger reached. */
  | { kind: 'hunger'; value: number }
  | { kind: 'ate' }
  | { kind: 'item' | 'loseItem'; item: string; member?: string }
  /** Spec 027 stage 3: what happened to a storied relic. */
  | { kind: 'relic'; relic: string; change: RelicChange; member?: string }
  | { kind: 'wound'; wound: Wound; member: string }
  | { kind: 'ailment'; ailment: AilmentId; member: string }
  | { kind: 'dire'; dire: DireId; member?: string; escalated?: boolean }
  | {
      kind: 'cure';
      dire?: DireId;
      wound?: Wound;
      ailment?: AilmentId;
      member?: string;
    }
  | { kind: 'death'; member: string }
  /** Spec 022 stage 4: taken captive after a defeat; freed by a rescue. */
  | { kind: 'captured'; member: string }
  | { kind: 'rescued'; member: string }
  /** Spec 023 stage 1: a personal quest moved. */
  | { kind: 'thread'; member: string; thread: ThreadKind; change: ThreadChange }
  | { kind: 'saved'; member: string; item: string }
  | { kind: 'reveal'; member: string }
  | { kind: 'bought' | 'sold'; item: string; member: string }
  | { kind: 'upgraded'; item: string; member: string; level: number }
  | { kind: 'forged'; item: string; member: string }
  | { kind: 'flag'; flag: CompanyFlag }
  | { kind: 'rumour'; rumour: string }
  /** Stage 4. */
  | { kind: 'progress'; member: string; skill: Skill; value: number }
  | { kind: 'offended' | 'left' | 'betrayed' | 'joined'; member: string }
  | { kind: 'away' | 'rejoined' | 'outOfFight'; member: string }
  | { kind: 'resisted'; member: string; ailment: AilmentId }
  | { kind: 'bond'; member: string; other: string; value: number }
  /** Stage 5: a side character's attitude changed (the new value). */
  | { kind: 'attitude'; cast: string; value: number; by: number }
  /** Spec 020 stage 2: a clue found. */
  | { kind: 'clue'; clue: string; studied?: true }
  /** Spec 020 stage 4. */
  | { kind: 'lieutenant'; lieutenant: string; fate: LieutenantFate }
  | { kind: 'sworn'; by: string }
  | { kind: 'amends'; by: string }
  /** Spec 020 stage 5: marks. */
  | { kind: 'injury'; member: string; injury: InjuryId }
  | { kind: 'debt'; creditor: string; size: DebtSize; state: DebtState }
  | { kind: 'favour'; who: string; way: FavourWay; used?: true }
  | { kind: 'standing'; town: string; value: number; by: number }
  | { kind: 'rival'; rival: string; fortune: RivalFortune }
  /** Spec 024: a side character turned rival, was unmasked as one, or was won back. */
  | { kind: 'rivalry'; cast: string; why: RivalryWhy }
  | { kind: 'rivalWon'; cast: string }
  | { kind: 'castFate'; cast: string; fate: CastFate }
  | { kind: 'omen'; omen: string; fulfilled?: true }
  /** Spec 021 stage 3: an item lost to a failure, or recovered. */
  | { kind: 'lost'; item: string; member: string; how: LossHow }
  | { kind: 'recovered'; item: string; member: string }
  /** Spec 021 stage 4: an affliction weighed, was broken, came, deepened, eased or was lifted. */
  | {
      kind: 'affliction';
      member: string;
      affliction: string;
      how: AfflictionHow;
    }
  /** Spec 021 stage 5: a people, faction or ruler sees the company differently (the new value); a ruler fell. */
  | { kind: 'regard'; key: string; value: number; by: number }
  | { kind: 'rulerFell'; town: string }
  /** Rules ≥ 13: infiltration and arrests in town. */
  | { kind: 'sneaked'; building: BuildingKind }
  | { kind: 'turnedBack' }
  | { kind: 'caught' }
  | { kind: 'slipped' }
  | { kind: 'jailed'; days: number }
  | { kind: 'driven' };

export type CampaignState = {
  /** Spec 028: what the shared world remembers (flag → the step it was set at), for the whole campaign. */
  world?: Record<string, number>;
  /** Spec 028: the written story of this arc, and where the company is heading. */
  story?: {
    id: string;
    heading?: { place: Place; lead?: string };
    /** Leads shown on the last roads. */
    offered?: string[];
  };
  arc: number;
  /** Situations begun in this arc. */
  turn: number;
  /** Situations in this arc, the climax included (never shown). */
  length: number;
  /** Decisions taken in the whole campaign. */
  index: number;
  day: number;
  /** Day the arc began (the villain's clock counts from it). */
  arcDay: number;
  /** Where the company stands, and the places met so far. */
  place: Place;
  places: Place[];
  /** Every arrival in order (spec 019): replayed, never stored. */
  trail: Stop[];
  /** Days the villain has gained in this arc (`villain` effects). */
  villainBonus: number;
  /** Villain thresholds passed in this arc. */
  villainStage: number;
  members: Record<string, MemberState>;
  /** Member ids in company order. */
  order: string[];
  gold: number;
  supplies: number;
  /** −5..+5. */
  reputation: number;
  companyStates: DireState[];
  revealed: string[];
  rumours: string[];
  /** Situation id → last arc it was told in. */
  told: Record<string, number>;
  situation?: {
    id: string;
    node: string;
    actor?: string;
    other?: string;
    /** Started in a town's building: the company comes back to the town after it. */
    inTown?: boolean;
    /** Spec 027 stage 2: the company came to the confrontation by the hidden way in. */
    arrived?: boolean;
    /** Boss fights (stage 4): pressure gained, members out of the fight. */
    pressure?: number;
    out?: string[];
    /** Stage 5: the side character the scene names. */
    cast?: string;
    /** Spec 020 stage 3: the scene's sky (rules ≥ 3), drawn when it begins. */
    sky?: Sky;
    /** Spec 020 stage 4: the lieutenant the scene names. */
    lieutenant?: string;
    /** Spec 020 stage 5: the person (`{creditor}`) and the rival company the scene names, the omen it fulfils. */
    creditor?: string;
    rival?: string;
    omen?: string;
    /** Spec 021 stage 5: the faction (`{faction}`) and the ruler (`{ruler}`, a ruler key) a town scene names. */
    faction?: string;
    ruler?: string;
    /** Spec 022 stage 2: the other person's mood in a conversation (−2..+2), and where it started. */
    mood?: number;
    moodFrom?: number;
    /** Spec 023 stage 1: the personal quest the scene belongs to. */
    quest?: QuestRef;
    /** Spec 026 stage 2: the trace the scene tells. */
    trace?: string;
    /** Spec 027 stage 3: the storied relic the scene is about. */
    relic?: string;
    /** Spec 023 stage 2: a camp conversation, and where the night goes after it (the watch of an act, or the arc). */
    /** Spec 026: or the last evening, after its farewell. */
    camp?: { act?: Act; closing?: true };
  };
  /** Spec 027 stage 3: the storied relics met, and `situations` at the last scene about one (replayed). */
  relics?: Record<string, RelicState>;
  relicAt?: number;
  /** Spec 026 stage 2: the traces met, and when (replayed, never stored). */
  traces?: Record<string, number>;
  /** Spec 023 stage 2: the history index of the last camp (events between members are counted from it). */
  campAt?: number;
  /** Rules ≥ 24: clue kinds a council pointed at (their scenes weigh more); this arc's. */
  leads?: ClueKind[];
  /** Rules ≥ 26: where each rumour heard leads (replayed, never stored). */
  rumourPlaces?: Record<string, Place>;
  /** Spec 024 (rules ≥ 27): hidden grievances and rivalries of side characters (replayed, never stored). */
  rivals?: {
    grievances: Record<string, number>;
    rivalries: Record<string, Rivalry>;
    /** Rules ≥ 28: what showdowns left of side characters. */
    fates?: Record<string, CastFate>;
  };
  /** Spec 024 (rules ≥ 28): this arc's rival company at the lair, drawn when the confrontation begins. */
  rivalLair?: RivalLair;
  /** Spec 023 stage 3: the hidden hand's traces found, when it was named, its moves (campaign-wide, replayed). */
  hand?: {
    hints: { kind: HandHint; arc: number; index: number; variant: number }[];
    named?: { arc: number; index: number };
    moves: number;
    /** Spec 029: the arcs at whose end the letters were compared, and the last road opened. */
    understood?: number;
    road?: number;
  };
  /** Stage 5: side characters' attitudes (−3..+3) and the index they were last seen at. */
  attitudes: Record<string, number>;
  lastSeen: Record<string, number>;
  /** Arcs in which a friendly informant has given a rumour. */
  informed: number[];
  /** Stage 5: each arc's end, who was free or still in the company, and their wounds (records). */
  arcEnds: {
    arc: number;
    ending: ArcEnding;
    /** Spec 020 stage 4: what became of the adversary (rules ≥ 4). */
    fate?: VillainFate | 'beaten';
    /** Spec 024 (rules 28): the last fight was against the rival company, not the adversary. */
    rivals?: true;
    free: string[];
    present: string[];
    wounds: Record<string, Wound[]>;
  }[];
  /** Where each dead member fell. */
  fallen: Record<string, { arc: number; place: Place }>;
  /** Stage 4: bonds between members (pair key `m1|m2`, sorted), −5..+5. */
  bonds: Record<string, number>;
  /** A member planning a betrayal (hidden). */
  betrayer?: string;
  /** Where the last death happened (recruits wait a little). */
  lastDeath?: { arc: number; turn: number };
  /** Recruits already offered (never twice), and the arc of the last one welcomed. */
  offered: string[];
  recruitedArc?: number;
  /** A recruit scene has ended on its newcomer: the recruit decision. */
  offer?: { member: string; situationId: string; inTown?: boolean };
  /** A member on an errand in town, played when the company leaves. */
  errand?: string;
  /** Situations told in the campaign (members away count them). */
  situations: number;
  /** Rules 31: `situations` when the company's last personal quest scene began (replayed, never stored). */
  questAt?: number;
  /** Spec 025: scenes in which the company met each side character (replayed, never stored). */
  acquainted?: Record<string, number>;
  /** Skills used in this arc by member (victory progress). */
  used: Record<string, Partial<Record<Skill, number>>>;
  /** Stage 3: the town the company is visiting, and the building it is in. */
  town?: {
    place: Place;
    building?: BuildingKind;
    entered: BuildingKind[];
    /** Spec 021 stage 5: what the town's people, kin and ruler do to its prices (rules ≥ 11). */
    factor?: number;
    /** Graded rules: the step the company came in on; doors and merchants draw per visit. */
    visit?: number;
    /** Rules ≥ 13: the building the company is slipping into, the suspicion it left, and what comes after a scene. */
    sneaking?: BuildingKind;
    heat?: number;
    after?: 'arrest' | 'leave';
    /** Spec 021 stage 6 (rules ≥ 14): the district the company is in, and the hours spent walking between them. */
    district?: DistrictId;
    hours?: number;
  };
  /** Spec 021 stage 6: this arc's lair, when it is in a town (drawn at the confrontation). */
  lairTown?: { place: Place; district?: DistrictId };
  flags: CompanyFlag[];
  /** Rumours heard in the campaign (the open ones are in `rumours`). */
  heard: string[];
  /** Decisions outside towns: ailments last a number of them. */
  clock: number;
  /** Arc endings so far, by arc. */
  endings: ArcEnding[];
  pending?: Decision;
  /** This arc's journal. */
  log: Entry[];
  /** The whole campaign's journal. */
  history: Entry[];
  ending?: 'gameover' | 'retired';
  /** Spec 026 (rules ≥ 34): the last act, once the player ends the campaign (replayed, never stored). */
  closing?: {
    from: 'arcEnd' | 'road' | 'final';
    step: ClosingStep;
    pair?: [string, string];
    tone?: 'warm' | 'cold' | 'silent';
    holdings?: ClosingMade;
    future?: ClosingMade;
  };
  /** Spec 020: the current act (undefined for arcs begun before the plot), and the index it began at. */
  act?: Act;
  actStart: number;
  /** A vigil in progress: the act it leads to. */
  vigil?: { act: Act };
  /** Spec 020 stage 2: clues found in this arc, and in every arc (journal). */
  clues: string[];
  cluesFound: Record<number, string[]>;
  /** "Prepare more" taken in this arc. */
  prepared: number;
  /** Spec 021 stage 1: the arc's pace (rules ≥ 6), and a twist due once the scheme reaches its second stage. */
  pace?: Pace;
  /** Graded rules (rules ≥ 12, set at each arc's start): no threshold the player can feel. */
  graded?: true;
  /** Spec 023 stage 1: each member's personal quest (rules ≥ 22; replayed, never stored). */
  threads?: Record<string, Thread>;
  /** The arc's plot rules from 13 on (set at each arc's start), for code that has no campaign at hand. */
  rules?: number;
  twistDue?: boolean;
  /** Spec 021 stage 2: the confrontation while it lasts. */
  duel?: Duel;
  /** Clues studied at a vigil, and what the watch saw (knowledge only). */
  studied: string[];
  seen: string[];
  /** Spec 020 stage 4: the adversary's moves in this arc, lieutenants' and adversaries' fates (campaign-wide). */
  moves: MoveId[];
  lieutenants: Record<string, LieutenantFate>;
  foes: Record<string, FoeFate>;
  /** The side character held by the adversary, the town turned against the company (this arc). */
  hostage?: string;
  closedTown?: string;
  /** Who swore the company's ruin (`cast:<id>` or a group id), and since which index. */
  sworn?: { by: string; since: number };
  /** Spec 020 stage 5: what outlives a scene (campaign-wide). */
  marks: Marks;
  /** Spec 021 stage 3: items lost to failures (campaign-wide), and the cost waiting for an answer. */
  lost: Loss[];
  toll?: Toll & { choice: number };
};

/** What became of a member (epilogues, stage 5). */
export type Fate = 'free' | 'away' | 'captured' | 'gone' | 'betrayed' | 'dead';

/** Titles a member may earn (records and epilogues). */
export type CampaignTitle =
  /** A quest seen through, by its goal. */
  | `quest:${string}`
  | `overcame:${string}`
  /** Spec 023 stage 1: a personal quest seen through. */
  | `resolved:${ThreadKind}`
  | 'veteran'
  | 'lastStanding';

export type Epilogue = {
  member: string;
  fate: Fate;
  /** The fate's paragraph, then a title line and a bond line when earned. */
  parts: string[];
};
