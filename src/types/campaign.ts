import type { AilmentId, Skill, Skills, Wound } from './arena';
import type { Character, CharacterClass } from './character';
import type { Npc } from './npc';

// --- Stored inputs (spec 018 data-model) --------------------------------------

/** One member of the company: a snapshot of the character, with a short id that seeds their skills. */
export type Member = {
  id: string;
  character: Character;
  /** 0 for the starting company. */
  joinedArc: number;
};

export type CastRole = 'ally' | 'merchant' | 'informant' | 'rival' | 'traitor';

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
};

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

export type AlignmentPart = 'lawful' | 'chaotic' | 'good' | 'evil';

export type Approach =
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

export type Who = 'actor' | 'other' | 'all' | 'weakest';

export type ArcEnding = 'victory' | 'bittersweet' | 'defeat';

export type Effect =
  | { gold: number }
  | { supplies: number }
  | { days: number }
  | { reputation: number }
  | { item: string }
  | { loseItem: string }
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
  | { villain: number };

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
};

export type Needs = {
  gold?: number;
  reputation?: number;
  item?: string;
  passive?: string;
  season?: string;
};

export type SceneOption = {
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
  outcomes: Partial<Record<Outcome, Result>>;
};

export type SceneNode = { options: SceneOption[] };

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
};

export type Situation = {
  id: string;
  kind: SituationKind;
  scope: 'party' | 'personal';
  stages: Stage[];
  /** Escalation (research R5): a critical failure here while a state of this family holds. */
  family?: DireFamily;
  places?: PlaceKind[];
  seasons?: string[];
  when?: SituationWhen;
  weight?: number;
  start: string;
  nodes: Record<string, SceneNode>;
};

export type Villain = { id: string; gender: 'm' | 'f' | 'n' };
export type Goal = { id: string };

export type Tuning = {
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
};

export type CampaignContent = {
  tuning: Tuning;
  situations: Situation[];
  villains: Villain[];
  goals: Goal[];
  /** Starting items per class (research R3). */
  kits: Record<CharacterClass, string[]>;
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
  items: string[];
  /** Turn they last acted or were named. */
  lastFeatured: number;
};

export type Modifier = { source: string; value: number };

export type OptionView = {
  index: number;
  id: string;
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
  available: boolean;
  reason?: string;
};

export type Decision =
  | {
      kind: 'situation';
      situationId: string;
      node: string;
      actor?: string;
      options: OptionView[];
    }
  | { kind: 'arcEnd'; ending: ArcEnding; options: OptionView[] };

export type Entry = {
  kind: 'situation' | 'arcEnd';
  situationId?: string;
  node?: string;
  option?: string;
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
};

/** What an effect did, for chips and the journal. */
export type AppliedEffect =
  | { kind: 'gold' | 'reputation' | 'supplies'; value: number }
  | { kind: 'item' | 'loseItem'; item: string; member?: string }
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
  | { kind: 'saved'; member: string; item: string }
  | { kind: 'reveal'; member: string };

export type CampaignState = {
  arc: number;
  /** Situations begun in this arc. */
  turn: number;
  /** Situations in this arc, the climax included (never shown). */
  length: number;
  /** Decisions taken in the whole campaign. */
  index: number;
  day: number;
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
  situation?: { id: string; node: string; actor?: string; other?: string };
  /** Arc endings so far, by arc. */
  endings: ArcEnding[];
  pending?: Decision;
  /** This arc's journal. */
  log: Entry[];
  /** The whole campaign's journal. */
  history: Entry[];
  ending?: 'gameover' | 'retired';
};
