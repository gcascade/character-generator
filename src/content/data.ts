import arena from '../data/content/arena.json';
import campaign from '../data/content/campaign.json';
import enCampaign from '../data/locales/en/campaign.json';
import frCampaign from '../data/locales/fr/campaign.json';
import enArena from '../data/locales/en/arena.json';
import frArena from '../data/locales/fr/arena.json';
import epithetIds from '../data/content/epithets.json';
import fragments from '../data/content/fragments.json';
import partyFragments from '../data/content/party.json';
import partyDepth from '../data/content/partyDepth.json';
import npcData from '../data/content/npc.json';
import enNpc from '../data/locales/en/npc.json';
import frNpc from '../data/locales/fr/npc.json';
import enHooks from '../data/locales/en/hooks.json';
import enRoles from '../data/locales/en/roles.json';
import enTies from '../data/locales/en/ties.json';
import frHooks from '../data/locales/fr/hooks.json';
import frRoles from '../data/locales/fr/roles.json';
import frTies from '../data/locales/fr/ties.json';
import enParty from '../data/locales/en/party.json';
import frParty from '../data/locales/fr/party.json';
import dwarf from '../data/content/names/dwarf.json';
import elf from '../data/content/names/elf.json';
import human from '../data/content/names/human.json';
import orc from '../data/content/names/orc.json';
import ashborn from '../data/content/names/ashborn.json';
import darkElf from '../data/content/names/dark-elf.json';
import gnome from '../data/content/names/gnome.json';
import halfElf from '../data/content/names/half-elf.json';
import halfling from '../data/content/names/halfling.json';
import enEpithets from '../data/locales/en/epithets.json';
import enGoals from '../data/locales/en/goals.json';
import enOrigins from '../data/locales/en/origins.json';
import enTitles from '../data/locales/en/titles.json';
import enTrainings from '../data/locales/en/trainings.json';
import enTurningPoints from '../data/locales/en/turningPoints.json';
import frEpithets from '../data/locales/fr/epithets.json';
import frGoals from '../data/locales/fr/goals.json';
import frOrigins from '../data/locales/fr/origins.json';
import frTitles from '../data/locales/fr/titles.json';
import frTrainings from '../data/locales/fr/trainings.json';
import frTurningPoints from '../data/locales/fr/turningPoints.json';
import enTraits from '../data/locales/en/traits.json';
import enWeaknesses from '../data/locales/en/weaknesses.json';
import enSecrets from '../data/locales/en/secrets.json';
import frTraits from '../data/locales/fr/traits.json';
import frWeaknesses from '../data/locales/fr/weaknesses.json';
import frSecrets from '../data/locales/fr/secrets.json';
import confrontations from '../data/content/confrontations.json';
import enConfrontations from '../data/locales/en/confrontations.json';
import frConfrontations from '../data/locales/fr/confrontations.json';
import relics from '../data/content/relics.json';
import enRelics from '../data/locales/en/relics.json';
import frRelics from '../data/locales/fr/relics.json';
import stories from '../data/content/stories.json';
import enStories from '../data/locales/en/stories.json';
import frStories from '../data/locales/fr/stories.json';
import type { Locale } from '../i18n';
import type {
  CharacterAlignment,
  CharacterClass,
  CharacterRace,
} from '../types/character';
import type { BalanceArea } from '../types/party';
import type { NpcSection, Occupation } from '../types/npc';
import type {
  CastRole,
  LootSize,
  Prepared,
  PreparedId,
  ReplyKind,
} from '../types/campaign';
import type { GenderedText } from './renderText';
import type {
  AilmentId,
  AnimalDefinition,
  ItemDefinition,
  PerkDefinition,
  Skill,
  SkillBonuses,
  SkillFamily,
} from '../types/arena';
import type { AgeBand } from './portraitPrompt';
import type {
  Act,
  AlignmentPart,
  ArcEnding,
  MoveId,
  VillainFate,
  DebtSize,
  FavourWay,
  InjuryId,
  RivalFortune,
  StandingWord,
  DistrictId,
  FactionKind,
  RegardWord,
  Rule,
  Temper,
  TownMood,
  CampAction,
  RolledOutcome,
  CostKind,
  NightKind,
  BuildingKind,
  Announcement,
  CampaignContent,
  RelicStatus,
  ThreadChange,
  ThreadEnd,
  ThreadKind,
  DireId,
  Fate,
  Outcome,
  TimeOfDay,
  Weather,
  PlaceKind,
  Season,
  ServiceKind,
} from '../types/campaign';

export type FragmentCategory =
  'title' | 'origin' | 'training' | 'turningPoint' | 'goal' | DepthCategory;

/** Personality parts (spec 017). */
export type DepthCategory = 'trait' | 'weakness' | 'secret';

export type Fragment = {
  id: string;
  category: FragmentCategory;
  race?: CharacterRace;
  characterClass?: CharacterClass;
  alignment?: CharacterAlignment;
  /** Depth fragments (spec 017): only these alignments and classes (all when absent). */
  alignments?: CharacterAlignment[];
  classes?: CharacterClass[];
  /** Weaknesses: trait ids they contradict. */
  excludes?: string[];
  /** Weaknesses: the arena flaw they become. */
  flaw?: string;
};

export const FRAGMENTS = fragments as Fragment[];
export const EPITHET_IDS: readonly string[] = epithetIds;

export type NameLists = {
  first: { male: string[]; female: string[]; neutral: string[] };
  last: string[];
};

export const NAMES: Record<CharacterRace, NameLists> = {
  Human: human,
  Elf: elf,
  Dwarf: dwarf,
  Orc: orc,
  Halfling: halfling,
  Gnome: gnome,
  'Half-elf': halfElf,
  'Dark elf': darkElf,
  Ashborn: ashborn,
};

type Texts = Record<string, GenderedText>;

/** Text of every fragment and epithet, per locale (same ids in every locale). */
export const TEXTS: Record<
  Locale,
  Record<FragmentCategory | 'epithet', Texts>
> = {
  en: {
    title: enTitles,
    origin: enOrigins,
    training: enTrainings,
    turningPoint: enTurningPoints,
    goal: enGoals,
    trait: enTraits,
    weakness: enWeaknesses,
    secret: enSecrets,
    epithet: enEpithets,
  },
  fr: {
    title: frTitles,
    origin: frOrigins,
    training: frTrainings,
    turningPoint: frTurningPoints,
    goal: frGoals,
    trait: frTraits,
    weakness: frWeaknesses,
    secret: frSecrets,
    epithet: frEpithets,
  },
};

export type PartyFragmentCategory = 'name' | 'meeting' | 'goal';

export type PartyFragment = { id: string; category: PartyFragmentCategory };

/** Party name, meeting and goal fragments (spec 004); texts use {members}, {first}, {count}. */
export const PARTY_FRAGMENTS = partyFragments as PartyFragment[];

export const PARTY_TEXTS: Record<Locale, Record<string, string>> = {
  en: enParty,
  fr: frParty,
};

// --- Party depth (spec 008) ---

export type TieType = { id: string; directed: boolean };

export type RoleDefinition = {
  id: string;
  unique: boolean;
  area: BalanceArea;
  classes: Record<CharacterClass, number>;
  alignment: Partial<Record<'lawful' | 'chaotic' | 'good' | 'evil', number>>;
};

export const TIE_TYPES = partyDepth.ties as TieType[];
export const ROLES = partyDepth.roles as RoleDefinition[];
export const HOOK_IDS = partyDepth.hooks as Record<
  'place' | 'patron' | 'threat',
  string[]
>;

export const DEPTH_TEXTS: Record<
  Locale,
  {
    ties: Record<string, string>;
    roles: Record<string, string>;
    hooks: Record<string, string>;
  }
> = {
  en: { ties: enTies, roles: enRoles, hooks: enHooks },
  fr: { ties: frTies, roles: frRoles, hooks: frHooks },
};

// --- Side characters (spec 010) ---

export type OccupationDefinition = {
  id: Occupation;
  /** Youngest age for this occupation. */
  minAge: number;
};

export type NpcFragment = {
  id: string;
  section: NpcSection;
  /** Daily-life fragments belong to an occupation; the others are shared. */
  occupation?: Occupation;
};

export const OCCUPATIONS = npcData.occupations as OccupationDefinition[];
export const NPC_FRAGMENTS = npcData.fragments as NpcFragment[];

export const NPC_TEXTS: Record<Locale, Record<string, GenderedText>> = {
  en: enNpc,
  fr: frNpc,
};

// --- Arena (spec 012) ---

export type ArenaEventKind = {
  id: string;
  type: string;
  phase?: 'day' | 'night';
  skill?: Skill;
  modifier?: number;
  damage?: number;
  weight: number;
  notable?: boolean;
  /** Actors: 1 (solo), 2 (a and b), 3 (a protects b from c) or a group of 3 to 6. */
  actors: 1 | 2 | 3 | 'group';
  /** Between a and b: same side or ally, other side, or b wounded on another side. */
  relation?: 'friend' | 'foe' | 'any';
  /** Hazards: a failure loses an item. */
  loseItem?: boolean;
  /** Melees: the best fighter still standing gets an item. */
  loot?: boolean;
  /** Social events: what a success does to b; companion events: what the animal does. */
  effect?: 'hurt' | 'take' | 'feed' | 'find' | 'heal' | 'leave' | 'share';
  /**
   * An actor carrying an item with this tag gets the `tool` outcome, without a
   * roll; with a perk that has it, the `knack` outcome (spec 013).
   */
  tool?: string;
  /** Animal events: a given animal id, or any animal with this tag, or any. */
  animal?: string;
  /** An ailment given to whoever undergoes the event (spec 015). */
  inflict?: AilmentId;
  /** Remedies: the ailment they cure. */
  cures?: AilmentId;
  /** Only in these seasons. */
  seasons?: string[];
  /** Only in these themed arenas (spec 016). */
  themes?: string[];
  /** Needs a figure of the arena with one of these occupations, or any (spec 015). */
  figure?: string[] | 'any';
  /** Team events: how much the team's cohesion changes (spec 014). */
  cohesion?: number;
  /** Weight multipliers when a has this perk, class or race (spec 013). */
  boost?: Record<string, number>;
  /** The body part its text names: a wound from this event is there (maintainer feedback). */
  part?: 'leg' | 'arm' | 'head';
  /** Crafting: a holds both items and makes the result. */
  craft?: { from: string[]; to: string };
  /** Guest arrivals: a gladiator who fights alone, or a wanderer who joins a's side. */
  guest?: 'gladiator' | 'wanderer';
  when?: {
    alignment?: 'good' | 'evil' | 'chaotic' | 'not-good';
    perk?: string;
    itemTag?: string;
    wounded?: boolean;
    tie?: 'friendly' | 'hostile';
    role?: string;
    minRound?: number;
    caster?: boolean;
    /** b must be wounded (pair events). */
    targetWounded?: boolean;
    /** b must be a's partner in a couple. */
    couple?: boolean;
    /** a must hold a grudge against b: for a personal wrong, or for a fallen friend. */
    grudge?: 'personal' | 'friend';
    /** Group attacks: attackers from different sides gang up on the most dangerous. */
    coalition?: boolean;
    /** a suffers this ailment (spec 015). */
    ailment?: AilmentId;
    /** b can cast spells (counterspells). */
    targetCaster?: boolean;
    /** a's team is united (7+) or divided (3−) (spec 014). */
    cohesion?: 'high' | 'low';
    /** a holds a grudge against b for this cause (spec 014). */
    cause?: 'hurt' | 'theft' | 'betrayal' | 'friend';
    /** a has this wound (spec 014). */
    wound?: 'leg' | 'arm' | 'head';
    /** The crowd loves (favourite) or boos (booed) a (spec 014). */
    fame?: 'favourite' | 'booed';
    /** a's class is one of these. */
    classes?: string[];
    /** a has (true) or has not (false) a companion. */
    companion?: boolean;
    /** a's hunger is at least this. */
    hunger?: number;
    /** Relic decree: nobody holds it, a holds it, or b holds it. */
    relic?: 'free' | 'held' | 'target';
  };
};

type ArenaSkillData = {
  classes: Record<
    CharacterClass,
    { signature: Skill[]; base: Record<Skill, number> }
  >;
  races: Record<CharacterRace, SkillBonuses>;
  ageBands: Record<AgeBand, SkillBonuses>;
  hp: Record<CharacterClass, number>;
  attack: Record<CharacterClass, number>;
  casters: CharacterClass[];
};

export const ARENA = arena as unknown as {
  skills: ArenaSkillData;
  perks: PerkDefinition[];
  items: ItemDefinition[];
  animals: AnimalDefinition[];
  events: ArenaEventKind[];
  themes: ArenaTheme[];
  seasons: ArenaSeason[];
  monsters: ArenaMonster[];
};

/** Items for a starting loadout: neither rare nor legendary. */
export const STARTING_ITEMS = ARENA.items.filter((i) => !i.rarity);

/** A monster the arena masters release (maintainer feedback). */
export type ArenaMonster = {
  id: string;
  hp: number;
  /** Damage of its blows. */
  damage: number;
  /** Modifier to attacks against it. */
  modifier: number;
  /** The legendary item left by its remains. */
  loot: string;
  /** Arenas it prefers (spec 016 themes). */
  themes?: string[];
};

/** A season of the games: its events, weights by type, magic and meals. */
export type ArenaSeason = {
  id: string;
  /** Weight multipliers by event type. */
  types: Record<string, number>;
  /** Bonus to magic checks by phase. */
  magic?: Partial<Record<'day' | 'night', number>>;
  /** Bonus to the off-screen search for food. */
  meals?: number;
};

/** A themed arena (spec 016): its events are likelier, its animals roam it. */
export type ArenaTheme = {
  id: string;
  /** Weight multipliers by event id. */
  boost: Record<string, number>;
  /** Animals found in this arena (the others stay away). */
  animals: string[];
};

type GenderedOutcomes = Record<string, string>;

export type ArenaTexts = {
  skills: Record<Skill, string>;
  families: Record<SkillFamily, string>;
  perks: Record<string, { name: string; description: string }>;
  items: Record<string, { a: string; the: string; description: string }>;
  animals: Record<string, { a: string; the: string }>;
  monsters: Record<string, { a: string; the: string }>;
  /** Themed arenas: name and a line for the roster. */
  themes: Record<string, { name: string; description: string }>;
  seasons: Record<string, { name: string; description: string }>;
  /** The narrator's other voices: lines by announcement id. */
  voices: Record<string, Record<string, string>>;
  events: Record<string, GenderedOutcomes>;
  /** The narrator's lines between events, by announcement id. */
  announcements: Record<string, string>;
  rounds: Record<string, string>;
  /** Joins the last two names of a list. */
  and: string;
};

export const ARENA_TEXTS = { en: enArena, fr: frArena } as unknown as Record<
  Locale,
  ArenaTexts
>;

// --- Campaign (spec 018) ------------------------------------------------------

type Loose = Record<string, unknown>;

/** A maker of objects that all have the same fields in the same order, `undefined` where one is missing. */
const shaper = (list: object[]) => {
  const keys = [...new Set(list.flatMap((x) => Object.keys(x)))];
  return (x: object): Loose =>
    Object.fromEntries(keys.map((k) => [k, (x as Loose)[k]]));
};

/**
 * The situations, their options (with their costs and needs) and their outcomes, each kind with one shape: replays read
 * them in their hottest loops, and reading a field is much faster when every object is laid out alike.
 */
const sameShape = (...files: object[][]) => {
  type Option = {
    outcomes?: Record<string, object>;
    cost?: object;
    needs?: object;
  };
  type Node = { options: Option[] };
  type Scene = { nodes: Record<string, Node> };
  const scenes = files.flat() as Scene[];
  const options = scenes.flatMap((s) =>
    Object.values(s.nodes).flatMap((n) => n.options),
  );
  const defined = (list: (object | undefined)[]) =>
    list.filter((x): x is object => !!x);
  // Costs and needs too: a cost without `gold` made the engine drop its optimized code each time it met one.
  const cost = shaper(defined(options.map((o) => o.cost)));
  const needs = shaper(defined(options.map((o) => o.needs)));
  const scene = shaper(scenes);
  const option = shaper(options);
  const result = shaper(
    options.flatMap((o) => Object.values(o.outcomes ?? {})),
  );
  const each = <T, U>(record: Record<string, T>, fn: (x: T) => U) =>
    Object.fromEntries(Object.entries(record).map(([k, x]) => [k, fn(x)]));
  return scenes.map((s) =>
    scene({
      ...s,
      nodes: each(s.nodes, (n) => ({
        ...n,
        options: n.options.map((o) =>
          option({
            ...o,
            outcomes: o.outcomes && each(o.outcomes, result),
            cost: o.cost && cost(o.cost),
            needs: o.needs && needs(o.needs),
          }),
        ),
      })),
    }),
  );
};

/**
 * Spec 027: the confrontations that belong to one adversary live in a file of their own, with how each one fights
 * (`manners`); they are merged with the rest of the campaign's content.
 */
export const CAMPAIGN = {
  ...campaign,
  situations: sameShape(
    campaign.situations,
    confrontations.situations,
    relics.situations,
    stories.situations,
  ),
  // Spec 028: stories written for one adversary, the people and the places they share.
  tuning: { ...campaign.tuning, stories: stories.tuning },
  goals: [...campaign.goals, ...stories.goals],
  world: stories.world,
  stories: stories.stories,
  // Spec 027 stage 3: storied relics and their scenes live in a file of their own too.
  relics: relics.relics,
  prices: {
    ...campaign.prices,
    ...Object.fromEntries(
      relics.relics.map((r) => [r.id, campaign.tuning.relics.price]),
    ),
  },
  villains: [...campaign.villains, ...stories.villains].map((v) => {
    const manner = (confrontations.manners as Record<string, string>)[v.id];
    return manner ? { ...v, manner } : v;
  }),
} as unknown as CampaignContent;

export type CampaignNodeTexts = {
  text: string;
  /** Spec 020 stage 4: the scene told as a dialogue (`npc`, `lieutenant`, `actor`, `other` speak); `text` stays. */
  dialogue?: [DialogueSpeaker, string][];
  options: Record<string, string>;
  outcomes: Record<string, Partial<Record<Outcome, string>>>;
  /** Spec 028: a confrontation's ground when the fight comes back to it, each line in turn. */
  again?: string[];
};

export type DialogueSpeaker =
  | 'npc'
  | 'lieutenant'
  | 'actor'
  | 'other'
  | 'creditor'
  | 'rival'
  /** Spec 022 stage 2: the other person of a conversation (`{person}`). */
  | 'person'
  /** Spec 026 stage 2: a former member of an earlier company. */
  | 'veteran';

/** The narrator's lines: arc opening, arc ends, dire states, deaths, game over, retiring. */
export type NarratorLine =
  | 'opening'
  | `end-${ArcEnding}`
  /** Spec 020 stage 4: an ending told with what became of the adversary. */
  | `end-${ArcEnding}-${VillainFate}`
  /** Spec 024 (rules 28): an arc whose last fight was against the rival company. */
  | `end-rivals-${ArcEnding}`
  | 'dire'
  | 'escalation'
  | 'death'
  | 'gameover'
  | 'retired'
  | `announce-${Announcement}`;

/** Spec 023 stage 1: personal quests' words (motifs' figures and titles, each member's own aim, past, weakness). */
export type ThreadTexts = {
  figures: Record<string, string[]>;
  /** The same figures with a definite article, once met (`{theFigure}`; rendering only). */
  theFigures?: Record<string, string[]>;
  titles: Record<string, string[]>;
  aims: Record<string, string>;
  pasts: Record<string, string>;
  flaws: Record<string, string>;
  generic: Record<string, string>;
  sentences: Record<ThreadKind, Record<string, string>>;
  notes: Record<ThreadChange, Record<ThreadKind, string[]>>;
  /** `cut`: left unfinished by a member dead or still held. */
  epilogue: Record<ThreadKind, Record<ThreadEnd | 'cut', string[]>>;
  /** The title a quest seen through gives (`resolved:<kind>`). */
  honours: Record<ThreadKind, string>;
};

/**
 * Rules 24 (camp talks): what the other member says about the arc (rendering only: the last move, a clue found or
 * still missing, a lieutenant met, the adversary) and a council's ideas (a lead by flavour, an opinion on timing).
 * `{other}` is the speaker, `{villain}` the adversary, `{lieutenant}` the lieutenant met.
 */
export type CampTexts = {
  remarks: {
    move: Record<string, string[]>;
    found: Record<string, string[]>;
    missing: Record<string, string[]>;
    lieutenant: string[];
    villain: string[];
  };
  hints: {
    lead: Record<string, Record<'lore' | 'tracks' | 'people', string[]>>;
    timing: Record<'strike' | 'hurry' | 'search', string[]>;
  };
};

/** Spec 023 stage 3: the hidden hand's sign per mastermind, its traces per kind (`{sign}`), its epilogue (`{hand}`). */
export type HandTexts = {
  signs: Record<string, string>;
  hints: Record<string, string[]>;
  epilogue: Record<string, string[]>;
};

/** Spec 024 stage 2: introduction cards (looks, manners, what is known and rumoured). */
export type IntroTexts = {
  villains: Record<string, string>;
  faces: Record<string, string>;
  manner: Record<'villain' | 'lieutenant' | 'hand', string[]>;
  known: Record<
    | 'villain'
    | 'lieutenant'
    | 'ally'
    | 'rival'
    | 'traitor'
    | 'cast'
    | 'hand'
    | 'veteran-bright'
    | 'veteran-dark',
    string
  >;
  rumoured: Record<'villain' | 'lieutenant' | 'hand', string[]>;
};

/** Spec 024 stage 3: narration beats (a member's reaction by trait, weakness or class; the stake by scene kind). */
export type BeatTexts = {
  trait: Record<string, string[]>;
  weakness: Record<string, string[]>;
  class: Record<string, string[]>;
  stakes: Record<string, string[]>;
};

/** Spec 028: a story's own words. `[[flag?text]]` is only said if it happened (`campaignTextStory.ts`). */
export type StoryTexts = {
  /** The arc opens. */
  opening: string[];
  /** Why a road is taken, by scene (or `supplies`, `rest`, `town`). */
  leads: Record<string, string>;
  /** Who taught a clue, by scene (or `<scene>.<clue kind>`). */
  sources: Record<string, string>;
  rumours: Record<string, string>;
  /** Who steps into the confrontation, and what it may cost them. */
  stepIns: Record<
    string,
    { text: string } & Partial<Record<'dead' | 'hurt', string>>
  >;
  /** What became of everyone, once the arc is over. */
  aftermath: string[];
  /** Spec 029: what the epilogue says of its adversary (by fact, `foe.broken`…), in place of the shared lines. */
  epilogue?: Record<string, string>;
  villain: Partial<CampaignTexts['villains'][string]>;
  clues: CampaignTexts['clues'];
  acts: Partial<Record<Act, Partial<CampaignTexts['acts'][Act]>>>;
  vigil: Partial<Omit<CampaignTexts['vigil'], 'nights'>> & {
    nights?: Partial<CampaignTexts['vigil']['nights']>;
  };
  /** What the end of its adversary left of whoever stands behind (`{sign}`), instead of the shared traces. */
  trace: string;
  /** Its own way to a town that another story wrote. */
  places?: Record<string, { way: string[]; back?: string[] }>;
  /** Spec 029: the same letter, when the story's people send it on later. A finale leaves none. */
  brought?: string;
  towns: Partial<Pick<CampaignTexts['towns'], 'leave'>>;
  /** The skies of its season, in its own words. */
  settings?: CampaignTexts['settings'];
  noReturn: Partial<CampaignTexts['noReturn']>;
  duel: Partial<CampaignTexts['duel']>;
  narrator: Partial<Record<NarratorLine, string[]>>;
  /** Introduction cards of its adversary (`villain`) and lieutenants. */
  intros: Record<
    string,
    { look: string; manner?: string; known: string; rumoured?: string }
  >;
};

export type CampaignTexts = {
  stories: Record<string, StoryTexts>;
  /** Spec 028: the shared world. */
  world: {
    people: Record<
      string,
      { trade?: string; look: string; known: string; rumoured?: string }
    >;
    /** A place's name (with its article), and how one gets there, the first time and back. Towns: `town:<index>`. */
    places: Record<string, { name?: string; way: string[]; back?: string[] }>;
  };
  beats?: BeatTexts;
  intros?: IntroTexts;
  threads?: ThreadTexts;
  camp?: CampTexts;
  hand?: HandTexts;
  /** Maintainer feedback: names for a company (same count in every locale, one drawn per campaign). */
  companyNames: string[];
  /** Spec 026 stage 2: a former member's own words, by part of their alignment. */
  legacy: { voices: Record<string, string[]> };
  situations: Record<
    string,
    {
      nodes: Record<string, CampaignNodeTexts>;
      /** Spec 020 stage 3: what an outcome that ends the scene means; an option id holds overrides. */
      exits?: Partial<Record<Outcome, string>> &
        Record<string, string | Partial<Record<Outcome, string>> | undefined>;
      /** Spec 020 stage 3: the company leaving the place or person of this scene. */
      leave?: string[];
      /** Spec 022 stage 2: who a conversation is with, when it is no side character (`{person}`, with its article). */
      person?: string;
    }
  >;
  /** Spec 020 stage 3: leaving lines by situation kind (`{place}`), `person` (`{npc}`). */
  leavings: Record<string, string[]>;
  /** Spec 020 stage 3: a scene's setting by time of day and weather (`{place}`). */
  settings: Record<TimeOfDay, Record<Weather, string[]>>;
  /** Spec 020 stage 3: the sky in words, for the page header. */
  sky: { time: Record<TimeOfDay, string>; weather: Record<Weather, string> };
  villains: Record<
    string,
    {
      name: string;
      epithet: string;
      /** Spec 020 stage 4: the scheme in three stages (`{villain}`), and the villain's own move lines. */
      scheme?: [string, string, string];
      moves?: Partial<Record<MoveId, string[]>>;
      /** Spec 027: what it does between two exchanges, and what it offers, in words of its own (`{villain}`). */
      duel?: {
        press: string[];
        reinforce: string[];
        lair: string[];
        bargain: string;
        surrender: string;
      };
      /** Spec 027 stage 2: what the insider a clue spoke of does during the fight (`{villain}`). */
      inside?: string;
      /** Spec 027: what becomes of what it was doing, by fate (`{villain}`). */
      fates?: Partial<Record<VillainFate, string>>;
    }
  >;
  /**
   * Spec 027 stage 2: what was prepared, or left undone, seen at the confrontation: lieutenants (`{lieutenant}`),
   * people (`{helper}`, `{npc}`, `{foe}`), a town (`{place}`), friends by trade, and what helping cost them.
   */
  prepared: Record<
    Exclude<
      PreparedId,
      'inside' | 'friend' | 'grudge' | 'relicFears' | 'relicWants'
    >,
    string[]
  > & {
    grudge: Record<NonNullable<Prepared['grudge']>, string[]>;
    trades: Record<Occupation, string[]>;
    risk: Record<NonNullable<Prepared['risk']>, string[]>;
  };
  /** Spec 020 stage 4: the adversaries' lieutenants. */
  lieutenants: Record<
    string,
    { name: string; epithet: string; gender: 'm' | 'f' | 'n' }
  >;
  /** Spec 020 stage 4: the adversary's moves (`{villain}`, `{lieutenant}`, `{npc}`, `{place}`). */
  moves: Record<MoveId, string[]>;
  /** Fourth playtest: what became of an arc's hostage, told once the arc is over (`{npc}`). */
  hostage: Record<'freed' | 'lost', string[]>;
  /** Spec 020 stage 4: those who swear the company's ruin, by group id (`{foe}`). */
  foes: Record<string, { name: string; gender: 'm' | 'f' | 'n' }>;
  /** Spec 020 stage 5: lasting injuries (`hint`: what it changes, in words; `epilogue` lines use `{name}`). */
  injuries: Record<
    InjuryId,
    { name: string; hint: string; epilogue: string[] }
  >;
  /**
   * Spec 021 stage 4: afflictions by kind id: `label` and `hint` (sheets), `blocked` (the card's line, `{actor}`),
   * lines after a roll (`burden`, `broke`, `gained`, `deepened`, `eased`, `overcome`, `{actor}`), the `epilogue`
   * (`{name}`, carried or lifted) and the `title` earned by lifting it.
   */
  afflictions: Record<
    string,
    {
      label: string;
      hint: string;
      blocked: string;
      burden: string[];
      broke?: string[];
      gained: string[];
      deepened: string[];
      eased?: string[];
      overcome?: string[];
      epilogue: { carried: string[]; overcome?: string[]; broken?: string[] };
      title?: string;
    }
  >;
  /** People the company owes or is owed (`{creditor}`), rival companies (`{rival}`). */
  creditors: Record<
    string,
    { name: string; epithet: string; gender: 'm' | 'f' | 'n' }
  >;
  rivals: Record<string, { name: string; motto: string }>;
  /** Omens: the narrator `told` them, and `recall`s them when their scene comes. */
  omens: Record<string, { told: string; recall: string }>;
  /** Spec 021 stage 5: living towns (peoples, districts, factions with their article, rulers, moods, regard). */
  living: {
    peoples: Record<string, string>;
    peopleHint: string;
    districts: Record<DistrictId, string>;
    factions: Record<string, string>;
    factionKinds: Record<FactionKind, string>;
    /** A person ruler's role, after the name (`{{m|f|n}}` by the ruler's gender). */
    rulers: Record<string, string>;
    councils: Record<'council' | 'merchants', string[]>;
    councilHint: string;
    tempers: Record<Temper, string>;
    rules: Record<Rule, string>;
    noRuler: string;
    noRulerHint: string;
    moods: Record<TownMood, string>;
    moodHints: Record<TownMood, string>;
    regard: Record<RegardWord, string>;
  };
  /** A town's standing in words, and why its doors stay shut (`{place}`). */
  standing: Record<StandingWord, string> & {
    barred: string;
    refused: string[];
  };
  /** Side leads in the journal, and the company's closing epilogue lines (`{creditor}`, `{rival}`). */
  marks: {
    debt: Record<DebtSize, string>;
    favour: Record<FavourWay, string>;
    rival: Record<Exclude<RivalFortune, 'beaten'>, string>;
    omen: string;
    standing: Record<'welcome' | 'cold' | 'barred', string>;
    /** Rules ≥ 30: a rival company freed by the company owes it their lives. */
    grateful?: string;
    epilogue: {
      debt: string[];
      favour: string[];
      rival: Record<RivalFortune, string[]>;
      /** Rules ≥ 30: rivals freed from the lair (debt paid or not), rivals left in chains. */
      freed?: string[];
      repaid?: string[];
      lost?: string[];
    };
  };
  /** `honour`: the title of whoever sees the quest through (one form for every gender). */
  goals: Record<string, { title: string; text: string; honour: string }>;
  dire: Record<DireId, { label: string; hint: string }>;
  narrator: Record<string, Record<NarratorLine, string[]>>;
  /** Arena items whose name reads wrong on the road ("a map of the arena"). */
  items: Record<string, string>;
  /** Place names per kind (stage 2); a place stores an index in its kind's list. */
  places: Record<PlaceKind, string[]>;
  /** Crossroads: the prompt per place kind, and the journal lines (`{place}`). */
  /** Spec 022 stage 1: what a find held (`{actor}`, `{theItem}`), gold in words by size. */
  loot: {
    item: string[];
    sold: string[];
    gold: Record<LootSize, string[]>;
  };
  /**
   * Spec 022 stage 2: conversations. `said` puts a reply in someone's mouth (`{actor}`, `{line}`); `labels` and
   * `replies` are the words of a reply kind and how it lands (`{person}`) when a scene has none of its own.
   */
  talk: {
    said: string;
    labels: Record<ReplyKind, string[]>;
    replies: Record<ReplyKind, Partial<Record<Outcome, string[]>>>;
  };
  roads: {
    prompt: Record<PlaceKind, string>;
    took: string;
    back: string;
    camp: string;
  };
  /** Stage 3: town descriptions (by name index), building scenes and journal lines. */
  towns: {
    descriptions: string[];
    enter: Record<BuildingKind, string[]>;
    services: Partial<Record<ServiceKind, string>>;
    leave: string[];
    /** A member sent on an errand while the company stays in town (`{member}`). */
    errand: string[];
    /** Spec 021 stage 6: a walk to another district (`{district}`). */
    walked: string;
    went: Record<BuildingKind, string>;
    rumours: Record<string, string>;
    /** Rules ≥ 26: what the tavern says of the adversary, per clue kind (`{villain}`). */
    adversaryRumours?: Record<string, string[]>;
  };
  /** Stage 4 (maintainer feedback): the company introduced at a campaign's start, and who is left at an arc's. */
  openings: {
    prologue: string[];
    members: { one: string[]; many: string[] };
    member: string;
    arc: string[];
    /** Maintainer feedback: scenes by season and by place kind (`{Place}` = the place as a title), rumours (`{villain}`). */
    seasonScenes: Record<Season, string[]>;
    placeScenes: Record<PlaceKind, string[]>;
    rumours: string[];
    /** Spec 020 stage 4: an adversary met before comes back (`{villain}`, `{place}` of the earlier meeting). */
    returning: string[];
    still: string;
    alone: string;
    missing: string;
    seasons: Record<Season, string>;
  };
  /** Spec 020: each act's name, trail sentences (`{villain}`) and, for the lead, the arc's opening line. */
  acts: Record<Act, { name: string; sentence: string[]; opening?: string[] }>;
  /** Spec 020: the vigil before an act. */
  vigil: {
    closer: string[];
    apart: string[];
    secret: string[];
    alone: string[];
    /** Spec 023 stage 2: the camp is made and two members turn to each other (the talk tells the rest). */
    fire?: string[];
    /** Second playtest: how a talk by the fire ends, by its last outcome. */
    closing: Record<Outcome, string[]>;
    watchPrompt: string[];
    campPrompt: string[];
    watch: Record<RolledOutcome, string[]>;
    camp: {
      tend: { cured: string[]; rested: string[] };
      mend: string[];
      /** Stage 2: the company studies a clue (`{clue}` = what it adds). */
      study: string[];
    };
    /** Option labels: `tend`, `mend`, `study`, and `watch` (`{name}`). */
    options: Record<CampAction | 'watch', string>;
    /** Stage 2: what a good watch saw, as knowledge for the journal (`{villain}`). */
    seen: string[];
    /**
     * Spec 021 stage 3: what a night brings, by kind and outcome (two variants each, `{actor}`, `{other}`,
     * `{villain}`); kinds that ask something have a `choice` (prompt, options, and what follows each answer).
     */
    nights: Record<
      NightKind,
      Record<RolledOutcome, string[]> & {
        choice?: {
          prompt: string[];
          options: Record<string, string>;
          after: Record<string, string[]>;
        };
      }
    >;
  };
  /**
   * Spec 021 stage 3: what a failure costs, by kind: `light` and `heavy` (`{actor}`, `{theItem}`, `{npc}`,
   * `{Creditor}`), and `purse` when the bag was empty and gold went instead.
   */
  costs: Record<
    CostKind,
    { light: string[]; heavy: string[]; purse?: string[] }
  >;
  /** Spec 021 stage 3: a cost the company may pay off (prompt, `pay` / `yield`, and the line once paid). */
  toll: Partial<
    Record<
      CostKind,
      {
        prompt: string[];
        options: { pay: string; yield: string };
        paid: string[];
      }
    >
  >;
  /**
   * Stage 2: clue texts by clue id: the fact once `found`, the shadow while `unknown`, the `option` it opens in the
   * confrontation, and what a vigil's `study` adds (`{villain}`).
   */
  clues: Record<
    string,
    { found: string; unknown: string; option: string; study: string }
  >;
  /** Stage 2: the point of no return. */
  noReturn: {
    prompt: string[];
    options: { strike: string; prepare: string };
    /** The cost in words, and the risk when the company is starving or hunted. */
    hints: {
      strike: string;
      prepare: string;
      starving: string;
      hunted: string;
    };
    /** What the company did, for the journal. */
    told: { strike: string[]; prepare: string[] };
  };
  /**
   * Spec 021 stage 2: the confrontation as a duel. A chase's lead-in, the bargain offered (by what it leaves) and the
   * surrender, their answers and what the company did (`{villain}`).
   */
  duel: {
    chase: string[];
    /** How the fight goes, by the adversary's word (`falters`, `wavers`, `holds`, `presses`). */
    prompt: Record<'falters' | 'wavers' | 'holds' | 'presses', string[]>;
    /** An approach that broke through early: the company reaches the adversary with the upper hand. */
    approach: Partial<Record<RolledOutcome, string[]>>;
    /** An exchange at the adversary's feet (`{actor}`, `{villain}`). */
    exchange: Record<RolledOutcome, string[]>;
    /** The same, when the exchange is one of words (second playtest). */
    exchangeWords: Record<RolledOutcome, string[]>;
    /** A blow that wounds the whole company, by the part hurt (no placeholder). */
    everyone: Record<'leg' | 'arm' | 'head', string>;
    /** Maintainer feedback: one member wounded by an exchange, told (`{actor}` = the wounded). */
    wound?: Record<'leg' | 'arm' | 'head', string>;
    bargain: {
      offer: Record<'debt' | 'vow' | 'curse', string[]>;
      /** Maintainer feedback: the same offers from an adversary who is not losing. */
      strong?: Record<'debt' | 'vow' | 'curse', string[]>;
      options: { accept: string; refuse: string };
      told: { accept: string[]; refuse: string[] };
    };
    surrender: {
      offer: string[];
      options: { spare: string; strike: string };
      told: { spare: string[]; strike: string[] };
    };
  };
  /** Stage 2: advice from friendly side characters, by role (`{npc}`, `{villain}`). */
  advice: Partial<Record<CastRole, string[]>>;
  /** Stage 4: a newcomer's question, and the company's refusal (`{actor}` = the recruit). */
  recruits: { prompt: string[]; declined: string[] };
  /** Stage 5: titles a member may earn (`{villain}` = the villain's name). */
  titles: Record<'bane' | 'veteran' | 'lastStanding', string>;
  /** Stage 5: what became of each member (`{name}`, `{title}`, `{friend}`). */
  epilogues: {
    fates: Record<Fate, Record<AlignmentPart, string[]>>;
    /** Spec 026: more lines for a living member, by class. */
    classes: Record<CharacterClass, string[]>;
    title: string[];
    bond: string[];
    /** Third playtest: a title told of a member dead or still held (nothing they do today). */
    titleGone: string[];
    /** Spec 026: the closest friend died on the road (`{friend}`). */
    mourned: string[];
    heading: string;
  };
  /**
   * Spec 026: the last act and the epilogue's facts. Keys of `options` and `told` are closing choices (`give.cast`,
   * `amend.place`…), keys of `facts` are fact kinds; `{actor}` is the member it is about, `{villain}` its arc's adversary.
   */
  closing: {
    prompts: Record<'holdings' | 'future', string[]>;
    options: Record<string, string>;
    told: Record<string, string[]>;
    aftermath: Record<'road' | 'lair' | 'chains' | 'scattered', string[]>;
    facts: Record<string, string[]>;
  };
  /** Spec 027 stage 3: storied relics, what the journal says of where they stand, stories left without an end. */
  relics: Record<string, RelicTexts>;
  relicStatus: Record<RelicStatus, string>;
  relicUnfinished: Record<
    'carried' | 'lost' | 'gone' | 'letgo' | 'inherited',
    string[]
  >;
  /** A relic lying among what a chest gives (`{aRelic}`). */
  relicLoot: string[];
};

/** Spec 027 stage 3: a relic in words. */
export type RelicTexts = {
  a: string;
  the: string;
  /** Who wants it. */
  seeker: string;
  look: string;
  /** The three pieces of its story, in order. */
  pieces: string[];
  ends: Record<'kept' | 'returned' | 'destroyed' | 'passed', string>;
  /** An adversary who fears it, or wants it, at the confrontation. */
  fears: string;
  wants: string;
};

/** Spec 027: an adversary's own words in a fight and at its end, next to its name. */
type OwnTexts = {
  situations: object;
  villains: Record<string, object>;
  prepared: object;
};
const withConfrontations = <
  T extends { situations: object; villains: Record<string, object> },
>(
  texts: T,
  own: OwnTexts,
) => ({
  ...texts,
  prepared: own.prepared,
  situations: { ...texts.situations, ...own.situations },
  villains: Object.fromEntries(
    Object.entries(texts.villains).map(([id, v]) => [
      id,
      { ...v, ...own.villains[id] },
    ]),
  ),
});

type RelicFile = {
  situations: object;
  relics: object;
  narrator: object;
  status: object;
  unfinished: object;
  loot: string[];
};
const withRelics = <
  T extends { situations: object; narrator: { classic: object } },
>(
  texts: T,
  own: RelicFile,
) => ({
  ...texts,
  situations: { ...texts.situations, ...own.situations },
  narrator: {
    ...texts.narrator,
    classic: { ...texts.narrator.classic, ...own.narrator },
  },
  relics: own.relics,
  relicStatus: own.status,
  relicUnfinished: own.unfinished,
  relicLoot: own.loot,
});

/** Spec 028: the scenes and quests of the written stories join the others; their own words stay apart. */
const withStories = <T extends { situations: object; goals: object }>(
  texts: T,
  own: {
    situations: object;
    goals: object;
    stories: object;
    world: object;
    villains: object;
    lieutenants: object;
    clues: object;
    narrator: object;
  },
) => ({
  ...texts,
  situations: { ...texts.situations, ...own.situations },
  goals: { ...texts.goals, ...own.goals },
  // Spec 029: adversaries faced only in a finale, and what the letters say once compared.
  ...Object.fromEntries(
    (['villains', 'lieutenants', 'clues'] as const).map((part) => [
      part,
      { ...(texts as Record<string, object>)[part], ...own[part] },
    ]),
  ),
  narrator: {
    ...(texts as unknown as { narrator: object }).narrator,
    classic: {
      ...(texts as unknown as { narrator: { classic: object } }).narrator
        .classic,
      ...own.narrator,
    },
  },
  stories: own.stories,
  world: own.world,
});

export const CAMPAIGN_TEXTS = {
  en: withStories(
    withRelics(withConfrontations(enCampaign, enConfrontations), enRelics),
    enStories,
  ),
  fr: withStories(
    withRelics(withConfrontations(frCampaign, frConfrontations), frRelics),
    frStories,
  ),
} as unknown as Record<Locale, CampaignTexts>;
