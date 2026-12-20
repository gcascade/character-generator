import {
  SKILL_FAMILIES,
  type AilmentId,
  type Skill,
  type Wound,
} from '../types/arena';
import type { Character } from '../types/character';
import { Occupations, type Npc, type Occupation } from '../types/npc';
import {
  type Danger,
  type HandMove,
  type HandSource,
  type RivalryWhy,
  type ThreadChange,
  type QuestRef,
  COMPANY_DIRE,
  DIRE_FAMILY,
  type AlignmentPart,
  type AppliedEffect,
  type Arc,
  type ArcEnding,
  type Campaign,
  type CampaignState,
  type Decision,
  type DuelAction,
  type CostKind,
  type NightKind,
  type Toll,
  type VillainFate,
  type DireFamily,
  type FoeFate,
  type DireId,
  type DireState,
  type Effect,
  type Entry,
  type Member,
  type MemberState,
  type Modifier,
  type OptionView,
  type Outcome,
  type Place,
  type PlaceKind,
  type Result,
  type Season,
  type SceneOption,
  type Situation,
  type SituationWhen,
  type Stage,
  type Who,
  type Act,
  type Announcement,
  type BuildingKind,
  type CompanyFlag,
  type DistrictId,
  type LootSize,
  type CureTarget,
  type ServiceKind,
  type Passive,
  CAMP_ACTIONS,
  type CastMember,
  type CastRole,
  type AttitudeWord,
  BUILDINGS,
  PASSIVES,
  PLACE_KINDS,
  SEASONS,
  type ClueKind,
} from '../types/campaign';
import { ARENA, CAMPAIGN, CAMPAIGN_TEXTS, STARTING_ITEMS } from './data';
import { lootOf } from './campaignLoot';
import { withDepth } from './depth';
import { generateRandomCharacter } from './generate';
import { generateNpc } from './npc';
import { createRandom, newSeed, withSeededRandom, type Random } from './random';
import { rollSkills } from './skills';
import {
  actAt,
  actPlan,
  actsOf,
  hasDuel,
  hasCosts,
  hasAfflictions,
  hasGradedCosts,
  hasGradedRules,
  hasHubs,
  hasLoot,
  hasInfiltration,
  hasPace,
  hasTalk,
  hasTownTalk,
  hasHarshDefeats,
  hasVariedDuel,
  hasThreads,
  hasCamp,
  hasCouncil,
  hasHand,
  hasLeadingRumours,
  hasPlaytestFixes,
  PLOT_RULES,
  rulesOf,
} from './campaignPlot';
import {
  castFateOf,
  outOfRace,
  castGone,
  castRulesRivals,
  drawLair,
  heldAtLair,
  returningCast,
  rivalBack,
  hasRivalSequels,
  hasRivalEndings,
  hasStoryRivals,
  settleCast,
  isHiddenRival,
  noteRivals,
  raceRival,
  roleOf,
  startAttitudeOf,
  storyCast,
  unmask,
} from './campaignRivals';
import {
  longestAsleep,
  moveThread,
  startThreads,
  threadFits,
  threadOf,
  threadSkill,
  questDrawn,
} from './campaignThreads';
import { captivesOf, defeatPlan, INJURIES } from './campaignDefeat';
import { handGoalOf, handOf, hintDrawn, isFinalArc } from './campaignHand';
import {
  campDrawn,
  campKind,
  campMood,
  campPair,
  councilWeight,
  sinceCamp,
} from './campaignCamp';
import {
  clampMood,
  isTownTalk,
  nextOf,
  openingMood,
  townTalkRegard,
} from './campaignTalk';
import { drawOf, G, happens, jittered, rising } from './campaignGrades';
import {
  notePace,
  noteMove,
  paceStep,
  raiseScheme,
  runRaisesDanger,
  startPace,
} from './campaignPace';
import { skyModifiers, skyOf } from './campaignSky';
import {
  anyAfflicted,
  afflictionsOf,
  afflictionKind,
  breakVow,
  easeAffliction,
  fearsOf,
  gainAffliction,
  sceneAffliction,
  tagsOf as afflictionTags,
  tierOf,
  weightOn,
  type Weight,
} from './campaignAfflictions';
import {
  applyRegard,
  echoStanding,
  factionIn,
  fallRuler,
  gradedRefusal,
  greetingsOf,
  hasLivingTowns,
  refusalOf,
  factionKey,
  regardValue,
  regardWord,
  rulerHere,
  rulerKeyHere,
  streetChance,
  townData,
  townFits,
  townMemberFits,
  townRegard,
  townPriceFactor,
  townWeight,
} from './campaignTowns';
import {
  adversaryAction,
  duelEnd,
  fightWords,
  startDuel,
  turnable,
  unbeatenLieutenants,
  wear,
  type DuelEnd,
} from './campaignDuel';
import {
  ITEM_COSTS,
  TOLL_KINDS,
  costKindsOf,
  costStream,
  costWanted,
  gradedCostWanted,
  failureRun,
  goldLoss,
  itemToLose,
  leftAMark,
  nightAsks,
  nightFor,
  tollPrice,
  unrecovered,
} from './campaignCosts';
import {
  clueModifiers,
  cluesFor,
  clueWanted,
  endingWithClues,
  foundClues,
  foundOfKind,
  revealClue,
  withClueSlots,
} from './campaignClues';
import {
  allyCandidates,
  fateOfEntry,
  foeFateOf,
  freeLieutenant,
  hasAdversary,
  hostageCandidates,
  isClosed,
  moveFor,
  placeKey,
  townToClose,
  villainAt,
} from './campaignAdversary';
import {
  applyMark,
  emptyMarks,
  fulfilOmen,
  injuryModifiers,
  hasMarks,
  injuriesOf,
  injure,
  isMarkEffect,
  limpDays,
  markFits,
  markMemberFits,
  markWeight,
  townKey,
  openDebts,
  sceneMarks,
  standingFactor,
  standingOf,
  withFavourSlots,
  type MarkEffect,
} from './campaignMarks';

// --- Tuning ---------------------------------------------------------------------

const T = CAMPAIGN.tuning;
const HUB = () => T.hubs;

/** Skills each wound hampers, as in the arena (spec 014). */
export const WOUNDED_SKILLS: Record<Wound, Skill[]> = {
  leg: ['athletics', 'stealth'],
  arm: ['melee', 'ranged'],
  head: ['perception', 'lore'],
};

/** Skills each ailment hampers, and by how much. */
export const AILING: Partial<Record<string, Partial<Record<Skill, number>>>> = {
  poisoned: { endurance: 10, athletics: 10, melee: 5 },
  sick: { endurance: 10, athletics: 10 },
  blinded: { perception: 20, ranged: 20 },
  silenced: { magic: 30, persuasion: 10 },
  frightened: { intimidation: 10, melee: 5, persuasion: 5 },
  bleeding: { athletics: 5, endurance: 10 },
  exhausted: { athletics: 5, melee: 5, endurance: 5, stealth: 5 },
};

/** Member dire states: penalty on every skill. */
const DIRE_PENALTY: Partial<Record<DireId, number>> = {
  deathsDoor: 15,
  gravelyIll: 10,
};
const HELD_CURSE_PENALTY = 10;
const SOCIAL: readonly Skill[] = SKILL_FAMILIES.social;
/** Company dire states: penalty on social skills. */
const STANDING_PENALTY: Partial<Record<DireId, number>> = {
  outlawed: 5,
  swornEnemy: 5,
  hunted: 10,
};
const SAVING_ITEM = 'item-healing-potion';
const MAX_HUNGER_PENALTY = 20;
const ITEMS = new Map(ARENA.items.map((i) => [i.id, i]));

// --- Starting a campaign --------------------------------------------------------

/** Arc length (situations, climax included) and where the twist falls: never shown. */
export const arcPlan = (seed: string, arc: number) => {
  const random = createRandom(`${seed}:arc:${arc}`);
  const length = T.arcMin + random.int(T.arcMax - T.arcMin + 1);
  const middle = Math.floor(length / 2);
  const twistAt = middle + random.int(Math.max(1, length - 1 - middle));
  return { length, twistAt };
};

/**
 * Villain and goal of arc n: not the villains of the last two arcs, not the last goal. Without `foes`, as before
 * spec 020 stage 4 (only the villains and goals known then). With `foes` (new arcs, rules ≥ 4): every villain, a beaten
 * one never again, an escaped one more often (`returnWeight`) and never with a goal it already had.
 */
export const drawArc = (
  seed: string,
  n: number,
  previous: Arc[],
  foes?: Record<string, FoeFate>,
): Arc => {
  const random = createRandom(`${seed}:villain:${n}`);
  const lastGoal = previous.at(-1)?.goalId;
  if (!foes) {
    const recent = previous.slice(-2).map((a) => a.villainId);
    const known = CAMPAIGN.villains.filter((v) => !v.since);
    const villains = known.filter((v) => !recent.includes(v.id));
    const allGoals = CAMPAIGN.goals.filter((g) => !g.since);
    const goals = allGoals.filter((g) => g.id !== lastGoal);
    return {
      villainId: random.pick(villains.length ? villains : known).id,
      goalId: random.pick(goals.length ? goals : allGoals).id,
    };
  }
  const last = previous.at(-1)?.villainId;
  const recent = previous.slice(-2).map((a) => a.villainId);
  const ordinary = CAMPAIGN.villains.filter((v) => !v.hand);
  const open = ordinary.filter(
    (v) =>
      foes[v.id] !== 'beaten' &&
      v.id !== last &&
      (foes[v.id] === 'escaped' || !recent.includes(v.id)),
  );
  const villain = weightedPick(random, open.length ? open : ordinary, (v) =>
    foes[v.id] === 'escaped' ? T.returnWeight : 1,
  );
  const had = previous
    .filter((a) => a.villainId === villain.id)
    .map((a) => a.goalId);
  const anyGoal = CAMPAIGN.goals.filter((g) => !g.hand);
  const goals = anyGoal.filter((g) => g.id !== lastGoal && !had.includes(g.id));
  return {
    villainId: villain.id,
    goalId: random.pick(goals.length ? goals : anyGoal).id,
  };
};

/** The season a campaign starts in (older campaigns get the same draw). */
export const startSeasonOf = (seed: string) =>
  createRandom(`${seed}:season`).int(SEASONS.length);

/** The season of a day (research R7): seasons of `seasonDays` days from the starting one. */
export const seasonOf = (campaign: Campaign, day: number): Season =>
  SEASONS[
    ((campaign.startSeason ?? startSeasonOf(campaign.seed)) +
      Math.floor((day - 1) / T.seasonDays)) %
      SEASONS.length
  ];

/** A new campaign from 1–6 characters (spec 018 FR-001). */
export const startCampaign = (
  company: Character[],
  seed: string = newSeed(),
  partyId?: string,
  /** The party hook's place: the first arc starts in a place of its kind. */
  placeId?: string,
  /** My collection: characters who may be met on the road (stage 4). */
  pool: Character[] = [],
  /** Saved side characters who may come back in the cast (stage 5), and how often each was used. */
  npcs: Npc[] = [],
  npcUse: Record<string, number> = {},
): Campaign => {
  const now = new Date().toISOString();
  const members: Member[] = company.map((character, i) => ({
    id: `m${i + 1}`,
    character,
    joinedArc: 0,
  }));
  const first = {
    ...drawArc(seed, 0, [], {}),
    ...(placeId && { placeId }),
    rules: PLOT_RULES,
  };
  return {
    id: crypto.randomUUID(),
    name: '',
    seed,
    createdAt: now,
    playedAt: now,
    company: members,
    ...(partyId && { partyId }),
    arcs: [
      {
        ...first,
        recruits: recruitsFor(seed, 0, members, [], pool),
        cast: castFor(seed, 0, npcs, npcUse, PLOT_RULES),
      },
    ],
    choices: [[]],
    startSeason: startSeasonOf(seed),
  };
};

/** The generated recruit of an arc (the same for a seed and an arc). */
export const generatedRecruit = (seed: string, arc: number, id: string) => ({
  id,
  character: withSeededRandom(`${seed}:recruit:${arc}`, () =>
    generateRandomCharacter(),
  ),
  joinedArc: arc,
  origin: 'generated' as const,
});

/**
 * The newcomers an arc may meet (research R12, R13): one generated character and, when My collection holds
 * characters outside the company, one of them (not offered before when possible). Ids continue the company's.
 */
export const recruitsFor = (
  seed: string,
  arc: number,
  company: Member[],
  previous: Arc[],
  pool: Character[],
): Member[] => {
  const earlier = previous.flatMap((a) => a.recruits ?? []);
  let next = company.length + earlier.length;
  const newId = () => `m${++next}`;
  const recruits: Member[] = [generatedRecruit(seed, arc, newId())];
  const taken = new Set(
    [...company, ...earlier]
      .map((m) => m.character.id)
      .filter((id): id is string => !!id),
  );
  const outside = pool.filter((c) => !c.id || !taken.has(c.id));
  if (outside.length) {
    const random = createRandom(`${seed}:collection:${arc}`);
    recruits.push({
      id: newId(),
      character: random.pick(outside),
      joinedArc: arc,
      origin: 'collection',
    });
  }
  return recruits;
};

// --- Cast (stage 5, research R13, R14) ---------------------------------------------

/** Trades that fit a role (a traitor passes for an ally). */
const ROLE_OCCUPATIONS: Record<CastRole, Occupation[]> = {
  ally: [
    Occupations.Farmer,
    Occupations.Innkeeper,
    Occupations.Healer,
    Occupations.Priest,
    Occupations.Miller,
    Occupations.Baker,
    Occupations.Hunter,
    Occupations.Fisher,
    Occupations.Stablehand,
  ],
  merchant: [
    Occupations.Merchant,
    Occupations.Tailor,
    Occupations.Blacksmith,
    Occupations.Alchemist,
  ],
  informant: [
    Occupations.Scribe,
    Occupations.Beggar,
    Occupations.Minstrel,
    Occupations.Gravedigger,
    Occupations.Sailor,
  ],
  rival: [
    Occupations.Noble,
    Occupations.Guard,
    Occupations.Hunter,
    Occupations.Sailor,
  ],
  traitor: [],
  stranger: [],
};
ROLE_OCCUPATIONS.traitor = ROLE_OCCUPATIONS.ally;
// Rules ≥ 27: a rival slot turned stranger keeps the trade drawn for it.
ROLE_OCCUPATIONS.stranger = ROLE_OCCUPATIONS.rival;

const BASE_ROLES: CastRole[] = ['ally', 'merchant', 'informant', 'rival'];

/**
 * An arc's side characters (R13): one ally, merchant, informant and rival, 0–2 more roles, a traitor in about one
 * arc in three. At most half of them are saved side characters (the least used first, by weight); the others are
 * generated from the seed, so the same arc always has the same cast.
 */
export const castFor = (
  seed: string,
  arc: number,
  npcs: Npc[] = [],
  npcUse: Record<string, number> = {},
  /** The arc's rules: from 27 on, rival slots are strangers or hidden rivals (spec 024). */
  rules = 0,
): CastMember[] => {
  const random = createRandom(`${seed}:cast:${arc}`);
  const size = T.castMin + random.int(T.castMax - T.castMin + 1);
  const roles: CastRole[] = [...BASE_ROLES];
  if (random.next() < T.traitorChance) roles.push('traitor');
  while (roles.length < size) roles.push(random.pick(BASE_ROLES));
  // Saved side characters take random places (never more than half).
  const saved = Math.min(Math.floor(roles.length / 2), npcs.length);
  const places = roles.map((_, i) => i);
  for (let i = places.length - 1; i > 0; i--) {
    const j = random.int(i + 1);
    [places[i], places[j]] = [places[j], places[i]];
  }
  const fromSaved = new Map<number, Npc>();
  const left = [...npcs];
  for (const place of places.slice(0, saved)) {
    const npc = weightedPick(
      random,
      left,
      (n) => 1 / (1 + (npcUse[n.id ?? ''] ?? 0)),
    );
    left.splice(left.indexOf(npc), 1);
    fromSaved.set(place, npc);
  }
  const cast = roles.map((role, i): CastMember => {
    const id = `c${arc}-${i + 1}`;
    const saved = fromSaved.get(i);
    if (saved) {
      // Painted portraits stay in this browser.
      const npc = { ...saved };
      delete npc.portraitId;
      return { id, npc, ...(saved.id && { sourceId: saved.id }), role };
    }
    const occupation = random.pick(ROLE_OCCUPATIONS[role]);
    const npc = withSeededRandom(`${seed}:npc:${arc}:${i}`, () =>
      generateNpc({ occupation }),
    );
    return { id, npc, role };
  });
  return castRulesRivals(rules) ? storyCast(seed, arc, cast) : cast;
};

/** An attitude in words (−3..+3). */
export const attitudeWord = (value: number): AttitudeWord =>
  value <= -2
    ? 'hostile'
    : value < 0
      ? 'wary'
      : value === 0
        ? 'neutral'
        : value < 3
          ? 'friendly'
          : 'loyal';

export const isHostile = (value: number) => value <= -2;
export const isFriendly = (value: number) => value >= 2;

/** The arc's side characters. */
export const castOf = (campaign: Campaign, arc: number): CastMember[] =>
  campaign.arcs[arc]?.cast ?? [];

export const castMember = (campaign: Campaign, id: string) => {
  for (const arc of campaign.arcs) {
    const found = arc.cast?.find((c) => c.id === id);
    if (found) return found;
  }
  return undefined;
};

/** Unmasked traitors are known by everyone (`revealed` holds `cast:<id>`). */
export const isRevealed = (state: CampaignState, id: string) =>
  state.revealed.includes(`cast:${id}`);

/** The side character a cast scene would name now: fitting role and attitude, least recently seen. */
const castFit = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) => {
  const when = situation.when;
  if (!when?.cast) return undefined;
  const fitting = castOf(campaign, state.arc).filter((c) => {
    // Spec 024: the role played now (a hidden rival passes for a stranger); a reveal scene wants a hidden rival.
    if (
      when.hidden
        ? !isHiddenRival(state, c)
        : !when.cast!.includes(roleOf(state, c))
    )
      return false;
    // A traitor plays the ally until the twist unmasks them, once; a showdown (rules ≥ 28) wants one unmasked.
    if (
      c.role === 'traitor' &&
      castFateOf(state, c.id) !== 'turned' &&
      isRevealed(state, c.id) !== !!when.unmasked
    )
      return false;
    // Rules ≥ 28: the dead and the gone are not met again.
    if (castGone(state, c.id)) return false;
    // Spec 020 stage 4: a hostage is not met on the road.
    if (c.id === state.hostage) return false;
    const attitude = state.attitudes[c.id] ?? 0;
    if (when.attitude === 'hostile' && !isHostile(attitude)) return false;
    if (when.attitude === 'friendly' && !isFriendly(attitude)) return false;
    return true;
  });
  if (!fitting.length) return undefined;
  const seen = (c: CastMember) => state.lastSeen[c.id] ?? -1;
  return fitting.reduce((a, b) => (seen(b) < seen(a) ? b : a));
};

const kitOf = (character: Character) =>
  (CAMPAIGN.kits[character.characterClass] ?? []).filter((id) => ITEMS.has(id));

/** A member as they join: arena skills, their class kit, fed and rested, a hidden tolerance (stage 4). */
const joinState = (seed: string, m: Member): MemberState => {
  const skills = rollSkills(
    m.character,
    createRandom(`${seed}:skills:${m.id}`),
  );
  return {
    status: 'free',
    skills,
    wounds: [],
    ailments: [],
    dire: [],
    fatigue: 0,
    hunger: 0,
    items: kitOf(m.character),
    upgrades: {},
    lastFeatured: -1,
    base: { ...skills.values },
    discontent: 0,
    tolerance:
      T.toleranceMin +
      createRandom(`${seed}:tolerance:${m.id}`).int(
        T.toleranceMax - T.toleranceMin + 1,
      ),
  };
};

/** The company before its first decision: skills, kits, gold (research R3). */
export const startState = (campaign: Campaign): CampaignState => {
  const members: Record<string, MemberState> = {};
  for (const m of campaign.company) members[m.id] = joinState(campaign.seed, m);
  const state: CampaignState = {
    arc: 0,
    turn: 0,
    length: 0,
    index: 0,
    day: 1,
    arcDay: 1,
    place: { kind: 'road', name: 0 },
    places: [],
    trail: [],
    villainBonus: 0,
    villainStage: 0,
    members,
    order: campaign.company.map((m) => m.id),
    gold: T.startGold,
    supplies: T.startSupplies,
    reputation: 0,
    companyStates: [],
    revealed: [],
    rumours: [],
    heard: [],
    flags: [],
    clock: 0,
    told: {},
    endings: [],
    log: [],
    history: [],
    bonds: {},
    offered: [],
    situations: 0,
    used: {},
    attitudes: {},
    lastSeen: {},
    informed: [],
    arcEnds: [],
    fallen: {},
    actStart: 0,
    clues: [],
    cluesFound: {},
    prepared: 0,
    studied: [],
    seen: [],
    moves: [],
    lieutenants: {},
    foes: {},
    marks: emptyMarks(),
    lost: [],
  };
  beginArc(state, campaign, 0);
  return state;
};

// --- Members ----------------------------------------------------------------------

const members = new WeakMap<Campaign, Map<string, Member>>();

/** A member by id (cached per campaign object: asked for every option). */
const memberOf = (campaign: Campaign, id: string) => {
  let byId = members.get(campaign);
  if (!byId) {
    byId = new Map(
      [
        ...campaign.company,
        ...campaign.arcs.flatMap((a) => a.recruits ?? []),
      ].map((m) => [m.id, m]),
    );
    members.set(campaign, byId);
  }
  return byId.get(id);
};

export const characterOf = (campaign: Campaign, id: string) =>
  memberOf(campaign, id)?.character;

export const freeMembers = (state: CampaignState) =>
  state.order.filter((id) => state.members[id].status === 'free');

const depths = new WeakMap<
  Character,
  ReturnType<typeof withDepth> | undefined
>();

/** Trait, weakness and secret ids (cached: asked for every option and member). */
const depthOf = (character: Character) => {
  if (!depths.has(character)) {
    depths.set(
      character,
      character.content ? withDepth(character, character.content) : undefined,
    );
  }
  return depths.get(character);
};

const PARTS = new Map<string, readonly AlignmentPart[]>();

/** The parts of an alignment (cached: asked for every member and scene). */
export const partsOf = (alignment: string): readonly AlignmentPart[] => {
  let parts = PARTS.get(alignment);
  if (!parts) {
    const lower = alignment.toLowerCase();
    parts = (['lawful', 'chaotic', 'good', 'evil'] as const).filter((p) =>
      lower.includes(p),
    );
    PARTS.set(alignment, parts);
  }
  return parts;
};

/** What a member's items lend them (stage 4, research R12). */
const NO_PASSIVES: Passive[] = [];
export const passivesOf = (m: MemberState): Passive[] =>
  m.items.length
    ? [...new Set(m.items.flatMap((item) => CAMPAIGN.passives[item] ?? []))]
    : NO_PASSIVES;

const isPassive = (tag: string): tag is Passive =>
  (PASSIVES as readonly string[]).includes(tag);

/** A free member carries something that lends this passive. */
const companyHas = (state: CampaignState, passive: Passive) =>
  freeMembers(state).some((id) =>
    passivesOf(state.members[id]).includes(passive),
  );

/** Ids that `bonusFor` can name: trait, weakness, items, passives. */
const tagsOf = (state: CampaignState, campaign: Campaign, id: string) => {
  const character = characterOf(campaign, id);
  const depth = character ? depthOf(character) : undefined;
  const m = state.members[id];
  return [
    depth?.traitId,
    depth?.weaknessId,
    `season.${seasonOf(campaign, state.day)}`,
    ...m.items,
    ...passivesOf(m),
  ].filter((tag): tag is string => !!tag);
};

const hasDire = (m: MemberState, id: DireId) => m.dire.some((d) => d.id === id);

const isCursed = (m: MemberState) => hasDire(m, 'cursed');

/** The member's own value for a skill and what changes it (no option modifiers). */
export const skillBreakdown = (
  state: CampaignState,
  id: string,
  skill: Skill,
): { base: number; modifiers: Modifier[] } => {
  const m = state.members[id];
  const modifiers: Modifier[] = [];
  for (const itemId of m.items.length > 1 ? new Set(m.items) : m.items) {
    const bonus = itemBonus(m, itemId, skill);
    if (bonus) modifiers.push({ source: `item.${itemId}`, value: bonus });
  }
  for (const w of m.wounds) {
    if (WOUNDED_SKILLS[w].includes(skill)) {
      modifiers.push({ source: `wound.${w}`, value: -10 });
    }
  }
  for (const a of m.ailments) {
    const malus = AILING[a.id]?.[skill];
    if (malus) modifiers.push({ source: `ailment.${a.id}`, value: -malus });
  }
  for (const d of m.dire) {
    const malus = d.held ? HELD_CURSE_PENALTY : DIRE_PENALTY[d.id];
    if (malus) modifiers.push({ source: `dire.${d.id}`, value: -malus });
  }
  if (SOCIAL.includes(skill)) {
    for (const d of state.companyStates) {
      const malus = STANDING_PENALTY[d.id];
      if (malus) modifiers.push({ source: `dire.${d.id}`, value: -malus });
    }
  }
  if (m.fatigue > 0) {
    modifiers.push({ source: 'fatigue', value: -5 * m.fatigue });
  }
  if (state.graded) {
    // Graded rules: the first hungry day already weighs a little, then more.
    const malus = Math.round(rising(m.hunger, G().hunger));
    if (malus) modifiers.push({ source: 'hunger', value: -malus });
  } else if (m.hunger >= T.hungerFrom) {
    modifiers.push({
      source: 'hunger',
      value: -Math.min(MAX_HUNGER_PENALTY, 5 * (m.hunger - 1)),
    });
  }
  // Bought in town (stage 3): used by the next test.
  if (skill === 'lore' && state.flags.includes('studied')) {
    modifiers.push({ source: 'study', value: T.flagBonus });
  }
  if (state.flags.includes('blessed')) {
    modifiers.push({ source: 'blessing', value: T.flagBonus });
  }
  return { base: m.skills.values[skill], modifiers };
};

/** An item's bonus to a skill, with the blacksmith's levels (stage 3). */
export const itemBonus = (m: MemberState, itemId: string, skill: Skill) => {
  const own = ITEMS.get(itemId)?.bonuses?.[skill] ?? 0;
  const level =
    CAMPAIGN.forge[itemId] === skill ? (m.upgrades?.[itemId] ?? 0) : 0;
  return own + level * T.forgeStep;
};

const sum = (modifiers: Modifier[]) =>
  modifiers.reduce((total, m) => total + m.value, 0);

/** The chance shown and rolled against: success or better, 10–90 (research R4). */
export const shownChance = (raw: number) =>
  Math.min(T.maxShown, Math.max(T.minShown, Math.round(raw)));

const optionModifiers = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  option: SceneOption,
): Modifier[] => [
  ...sharedModifiers(state, campaign, option),
  ...memberModifiers(state, campaign, id, option),
];

/** What weighs on an option whoever leads it: difficulty, danger, sky, the adversary's ward. */
const sharedModifiers = (
  state: CampaignState,
  campaign: Campaign,
  option: SceneOption,
): Modifier[] => {
  const modifiers: Modifier[] = [];
  if (option.difficulty) {
    modifiers.push({ source: 'difficulty', value: option.difficulty });
  }
  // Where the company is (maintainer feedback): every roll in a dangerous place is harder, not in town.
  const danger = T.dangerDifficulty[dangerHere(state)];
  if (danger && !state.situation?.inTown) {
    modifiers.push({ source: 'danger', value: danger });
  }
  // The scene's sky (spec 020 stage 3): only where its setting line said so, never in a town's buildings.
  if (!state.situation?.inTown && option.skill) {
    modifiers.push(...skyModifiers(state.situation?.sky, option.skill));
  }
  // Spec 020 stage 4: the adversary's ward hardens the confrontation until its weakness is known.
  if (
    state.moves.includes('ward') &&
    state.situation &&
    facesAdversary(situationOf(state.situation.id)!) &&
    !foundOfKind(campaign, state, 'weakness')
  ) {
    modifiers.push({ source: 'move', value: T.wardPenalty });
  }
  return modifiers;
};

/** What weighs on an option for the member who leads it: injuries, traits, items, bonds. */
const memberModifiers = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  option: SceneOption,
): Modifier[] => {
  const modifiers: Modifier[] = [];
  // Spec 020 stage 5: lasting injuries (told only after the roll).
  if (option.skill) modifiers.push(...injuryModifiers(state, id, option.skill));
  // Tags are only read for options that name some (most do not).
  const tags = option.bonusFor ? tagsOf(state, campaign, id) : [];
  for (const [tag, value] of Object.entries(option.bonusFor ?? {})) {
    if (!tags.includes(tag)) continue;
    const kind = tag.startsWith('trait-')
      ? 'trait'
      : tag.startsWith('weakness-')
        ? 'weakness'
        : tag.startsWith('season.')
          ? 'season'
          : isPassive(tag)
            ? 'passive'
            : 'item';
    modifiers.push({
      source:
        kind === 'item'
          ? `item.${tag}`
          : kind === 'passive'
            ? `passive.${tag}`
            : kind,
      value,
    });
  }
  // Bonds are visible (stage 4): close friends help, rivals hinder, when the scene names the other.
  const other = state.situation?.other;
  if (other && other !== id && NAMES_OTHER.has(state.situation!.id)) {
    const bond = bondOf(state, id, other);
    if (state.graded) {
      // Graded rules: every point of a bond counts a little.
      const value = Math.min(
        G().bondMax,
        Math.round(Math.abs(bond) * G().bondStep),
      );
      if (value)
        modifiers.push({ source: 'bond', value: Math.sign(bond) * value });
    } else if (Math.abs(bond) >= T.bondAt) {
      modifiers.push({
        source: 'bond',
        value: Math.sign(bond) * T.bondModifier,
      });
    }
  }
  return modifiers;
};

/** How dangerous a place is (its kind's danger): weighs encounters and hardens every roll there. */
export const dangerOf = (place: Place): Danger =>
  CAMPAIGN.places[place.kind]?.danger ?? 'low';

const DANGER_STEPS: Danger[] = ['low', 'medium', 'high'];

/**
 * How dangerous the company's place is now: spec 021 stage 1 raises it a step after a run of failures in a paced
 * arc (rules ≥ 6), outside towns.
 */
export const dangerHere = (state: CampaignState): Danger => {
  const base = dangerOf(state.place);
  if (state.town || !runRaisesDanger(state.pace)) return base;
  return DANGER_STEPS[Math.min(2, DANGER_STEPS.indexOf(base) + 1)];
};

/** Situations whose texts name the scene's other member. */
const NAMES_OTHER = new Set(
  Object.entries(CAMPAIGN_TEXTS.en.situations)
    .filter(([, texts]) => JSON.stringify(texts).includes('{other}'))
    .map(([id]) => id),
);

const bondKey = (a: string, b: string) => [a, b].sort().join('|');

export const bondOf = (state: CampaignState, a: string, b: string) =>
  state.bonds[bondKey(a, b)] ?? 0;

const addBond = (state: CampaignState, a: string, b: string, by: number) => {
  const key = bondKey(a, b);
  const next = Math.max(
    -T.bondLimit,
    Math.min(T.bondLimit, (state.bonds[key] ?? 0) + by),
  );
  const value = next - (state.bonds[key] ?? 0);
  state.bonds[key] = next;
  return value;
};

const valueFor = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  option: SceneOption,
  // The same for every member: counted once by the caller.
  shared: number,
) => {
  if (!option.skill) return 0;
  const own = skillBreakdown(state, id, option.skill);
  return (
    own.base +
    sum(own.modifiers) +
    shared +
    sum(memberModifiers(state, campaign, id, option))
  );
};

const forbidden = (campaign: Campaign, id: string, option: SceneOption) => {
  if (!option.forbids?.length) return false;
  const character = characterOf(campaign, id);
  if (!character) return false;
  const parts = partsOf(character.alignment);
  return option.forbids.some((p) => parts.includes(p));
};

/** Free members still in the fight (stage 4: a boss may throw some out); everyone when nobody is left. */
const fighters = (state: CampaignState) => {
  const free = freeMembers(state);
  const out = state.situation?.out ?? [];
  const left = free.filter((id) => !out.includes(id));
  return left.length ? left : free;
};

/** Who acts on a party option: the best free member, ties to the least recently featured (R6). */
export const bestActor = (
  state: CampaignState,
  campaign: Campaign,
  option: SceneOption,
): string | undefined => {
  const candidates = fighters(state).filter(
    (id) => !forbidden(campaign, id, option),
  );
  // Spec 021 stage 4: afflictions decide who may lead before skills do.
  if (hasAfflictions(campaign, state.arc) && anyAfflicted(state)) {
    return leaderFor(state, campaign, option, candidates).actor;
  }
  return bestOf(state, campaign, option, candidates);
};

const bestOf = (
  state: CampaignState,
  campaign: Campaign,
  option: SceneOption,
  candidates: readonly string[],
): string | undefined => {
  let best: string | undefined;
  let bestValue = -Infinity;
  const shared =
    option.skill && candidates.length
      ? sum(sharedModifiers(state, campaign, option))
      : 0;
  for (const id of candidates) {
    const value = valueFor(state, campaign, id, option, shared);
    if (
      value > bestValue ||
      (value === bestValue &&
        best !== undefined &&
        state.members[id].lastFeatured < state.members[best].lastFeatured)
    ) {
      best = id;
      bestValue = value;
    }
  }
  return best;
};

/**
 * Spec 021 stage 4 (research R5): who leads an option when afflictions weigh on it. Members it does not weigh on come
 * first; then those it blocks (they lead burdened); a vow-bearer leads only when nobody else can, and breaks the vow.
 * `blocked` names the best-suited member when an affliction kept them from leading.
 */
const leaderFor = (
  state: CampaignState,
  campaign: Campaign,
  option: SceneOption,
  candidates: readonly string[],
): { actor?: string; blocked?: { member: string; kind: string } } => {
  const tags = afflictionTags(option);
  if (!tags.length)
    return { actor: bestOf(state, campaign, option, candidates) };
  const weights = new Map(
    candidates.map((id) => [id, weightOn(state, id, tags)]),
  );
  let actor: string | undefined;
  for (const tier of [0, 1, 2]) {
    const pool = candidates.filter((id) => tierOf(weights.get(id)!) === tier);
    if (pool.length) {
      actor = bestOf(state, campaign, option, pool);
      break;
    }
  }
  const best = bestOf(state, campaign, option, candidates);
  const weight = best ? weights.get(best) : undefined;
  const kind = weight && (weight.breaks ?? weight.blocks);
  return {
    actor,
    ...(best && kind && best !== actor && { blocked: { member: best, kind } }),
  };
};

/** How the leader's afflictions weigh on an option (rules ≥ 10). */
const leaderWeight = (
  state: CampaignState,
  campaign: Campaign,
  actor: string,
  option: SceneOption,
): Weight =>
  hasAfflictions(campaign, state.arc) && anyAfflicted(state)
    ? weightOn(state, actor, afflictionTags(option))
    : {};

/** Situations by id, the first of each id (asked for at every step). */
const SITUATIONS = new Map<string, Situation>();
for (const s of CAMPAIGN.situations) {
  if (!SITUATIONS.has(s.id)) SITUATIONS.set(s.id, s);
}
const situationOf = (id: string) => SITUATIONS.get(id);

const hasItem = (state: CampaignState, itemId: string) =>
  freeMembers(state).some((id) => state.members[id].items.includes(itemId));

/** An option as the player sees it: who would act, the chance and its sources (FR-006c). */
export const optionView = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  option: SceneOption,
  index: number,
): OptionView => {
  const personal =
    situation.scope === 'personal' ? state.situation?.actor : undefined;
  const actor = personal ?? bestActor(state, campaign, option);
  const view: OptionView = {
    index,
    id: option.id,
    approach: option.approach,
    skill: option.skill,
    actor,
    modifiers: [],
    available: true,
    ...(option.reply && { reply: option.reply }),
  };
  const needs = option.needs;
  if (needs?.gold !== undefined && state.gold < needs.gold) {
    return { ...view, available: false, reason: 'gold' };
  }
  if (option.cost?.gold !== undefined && state.gold < option.cost.gold) {
    return { ...view, available: false, reason: 'gold' };
  }
  if (needs?.reputation !== undefined && state.reputation < needs.reputation) {
    return { ...view, available: false, reason: 'reputation' };
  }
  if (needs?.item && !hasItem(state, needs.item)) {
    return { ...view, available: false, reason: 'item' };
  }
  if (needs?.season && seasonOf(campaign, state.day) !== needs.season) {
    return { ...view, available: false, reason: 'season' };
  }
  if (
    needs?.passive &&
    isPassive(needs.passive) &&
    !companyHas(state, needs.passive)
  ) {
    return { ...view, available: false, reason: 'passive' };
  }
  if (!actor || (personal && forbidden(campaign, personal, option))) {
    return { ...view, available: false, reason: 'forbidden' };
  }
  // Spec 021 stage 4: a leader an affliction weighs on keeps the worse of two rolls; a vow may break.
  const weight = leaderWeight(state, campaign, actor, option);
  const burden = weight.blocks ?? weight.burdens;
  const blocked =
    !personal && hasAfflictions(campaign, state.arc) && anyAfflicted(state)
      ? leaderFor(
          state,
          campaign,
          option,
          fighters(state).filter((id) => !forbidden(campaign, id, option)),
        ).blocked
      : undefined;
  if (weight.breaks) view.breaks = weight.breaks;
  if (blocked) view.blocked = blocked;
  if (!option.skill || option.outcomes.auto) return view;
  const own = skillBreakdown(state, actor, option.skill);
  const modifiers = [
    ...own.modifiers,
    ...optionModifiers(state, campaign, actor, option),
  ];
  // The villain's plan has advanced: the climax is harder (research R7).
  if (facesAdversary(situation) && state.villainStage > 0) {
    modifiers.push({
      source: 'villain',
      value: -T.villainPenalty * state.villainStage,
    });
  }
  // Stage 2: what the company knows (never shown before the roll).
  if (isClimax(situation) || situation.kind === 'boss') {
    modifiers.push(
      ...clueModifiers(campaign, state, option, facesAdversary(situation)),
    );
  }
  return {
    ...view,
    base: own.base,
    modifiers,
    chance: shownChance(own.base + sum(modifiers)),
    ...((isCursed(state.members[actor]) || burden) && { worseOfTwo: true }),
    ...(burden && { burdened: burden }),
  };
};

const situationDecision = (
  state: CampaignState,
  campaign: Campaign,
): Decision | undefined => {
  const current = state.situation;
  if (!current) return undefined;
  const situation = situationOf(current.id);
  const node = situation?.nodes[current.node];
  if (!situation || !node) return undefined;
  return {
    kind: 'situation',
    situationId: situation.id,
    node: current.node,
    ...(current.actor && { actor: current.actor }),
    // Spec 022 stage 2: an exchange of a conversation (its node speaks).
    ...(situation.talk &&
      situation.nodes[current.node]?.dialogue &&
      current.mood !== undefined && { talk: true as const }),
    ...(situation.kind === 'boss' &&
      !isDuel(campaign, state, situation) && {
        pressure: pressureLevel(
          current.pressure ?? 0,
          situation.threshold ?? 1,
        ),
      }),
    // Spec 021 stage 2: the fight in words, the adversary's last action, a chase.
    ...(state.duel && {
      duel: {
        words: fightWords(state.duel),
        ...(state.duel.last && { action: state.duel.last }),
        ...(state.duel.fleeing && { chase: true as const }),
      },
    }),
    options: withFavourSlots(
      state,
      node.options,
      withClueSlots(
        campaign,
        state,
        node.options,
        node.options.map((o, i) =>
          optionView(state, campaign, situation, o, i),
        ),
      ),
    ),
  };
};

/** How shaken a boss is, in words only (0 untouched … 3 about to fall): never a number. */
export const pressureLevel = (pressure: number, threshold: number) => {
  if (pressure <= 0) return 0;
  const share = pressure / threshold;
  return share < 0.4 ? 1 : share < 0.75 ? 2 : 3;
};

/** A climax: the decisive scene, or a villain's boss fight (stage 4). */
export const isClimax = (s: Situation) =>
  s.kind === 'climax' || (s.kind === 'boss' && s.stages.includes('climax'));

// --- Drawing situations -------------------------------------------------------------

const stageAt = (state: CampaignState, seed: string): Stage => {
  // Spec 021 stage 1: a paced arc reaches its climax when the confrontation begins, its twist when the scheme turns.
  if (state.pace) {
    if (state.act === 'confrontation') return 'climax';
    if (state.turn === 0) return 'opening';
    return state.twistDue && state.act === 'hunt' ? 'twist' : 'middle';
  }
  // Each "prepare more" (stage 2) puts the climax one situation later.
  if (state.turn >= state.length - 1 + state.prepared) return 'climax';
  if (state.turn === 0) return 'opening';
  return state.turn === arcPlan(seed, state.arc).twistAt ? 'twist' : 'middle';
};

const companyHolds = (state: CampaignState, ids: readonly DireId[]) =>
  state.companyStates.some((d) => ids.includes(d.id)) ||
  freeMembers(state).some((id) =>
    state.members[id].dire.some((d) => ids.includes(d.id)),
  );

/** Members a personal situation may name (its `when` read for one member). */
/** Whether a free member may act in a situation. */
const memberFits = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  id: string,
) => {
  const when = whenOf(situation);
  const character = characterOf(campaign, id);
  if (!character) return false;
  if (when.betrayer && id !== state.betrayer) return false;
  if (when.classes && !when.classes.includes(character.characterClass)) {
    return false;
  }
  if (
    when.alignments &&
    !when.alignments.some((p) => partsOf(character.alignment).includes(p))
  ) {
    return false;
  }
  const depth = depthOf(character);
  if (when.weakness && !when.weakness.includes(depth?.weaknessId ?? '')) {
    return false;
  }
  if (when.trait && !when.trait.includes(depth?.traitId ?? '')) return false;
  if (when.secret && (!depth?.secretId || state.revealed.includes(id))) {
    return false;
  }
  if (
    situation.scope === 'personal' &&
    when.dire &&
    !state.members[id].dire.some((d) => when.dire!.includes(d.id))
  ) {
    return false;
  }
  // Spec 020 stage 5: an injury scene names the injured.
  if (!markMemberFits(state, when, id)) return false;
  // Spec 021 stage 4: a scene about an affliction names someone who carries it.
  if (when.affliction && !sceneAffliction(state, id, when.affliction)) {
    return false;
  }
  // Spec 021 stage 5: a scene about kin or distrust names a member of that people.
  if (!townMemberFits(state, when, character.race)) return false;
  // Spec 023 stage 1: a scene of a personal quest names the member it belongs to, where their quest stands.
  if (when.thread && !threadFits(state, id, when.thread)) return false;
  return true;
};

const fittingMembers = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) =>
  freeMembers(state).filter((id) => memberFits(state, campaign, situation, id));

/** Every condition a situation may set, in one order (spec 020 stage 5: replays read them thousands of times). */
const WHEN_KEYS = [
  'classes',
  'alignments',
  'weakness',
  'trait',
  'secret',
  'rumour',
  'dire',
  'members',
  'minGold',
  'noSupplies',
  'recruit',
  'desperate',
  'betrayer',
  'cast',
  'attitude',
  'clue',
  'lieutenant',
  'move',
  'sworn',
  'debt',
  'favour',
  'standing',
  'rival',
  'omen',
  'injury',
  'lost',
  'captive',
  'affliction',
  'ruler',
  'rule',
  'regard',
  'kin',
  'distrusted',
  'townFaction',
  'thread',
  'hidden',
  'unmasked',
  'lairWon',
] as const satisfies readonly (keyof SituationWhen)[];
const WHENS = new WeakMap<Situation, SituationWhen>();
/**
 * A situation's conditions with every key present in the same order: one object shape for all situations keeps the
 * many reads in `fits`, `memberFits` and `weightOf` fast. Same values as `situation.when ?? {}`.
 */
const whenOf = (situation: Situation): SituationWhen => {
  let when = WHENS.get(situation);
  if (!when) {
    const source = (situation.when ?? {}) as Record<string, unknown>;
    when = Object.fromEntries(
      WHEN_KEYS.map((key) => [key, source[key]]),
    ) as SituationWhen;
    WHENS.set(situation, when);
  }
  return when;
};

/** Conditions `memberFits` reads about the member (the rest are about the company). */
const MEMBER_KEYS = [
  'betrayer',
  'classes',
  'alignments',
  'weakness',
  'trait',
  'secret',
  'dire',
  'injury',
  'affliction',
  'kin',
  'distrusted',
  'thread',
] as const;
const NAMES_MEMBER = new Map<Situation, boolean>();
const namesMember = (situation: Situation) => {
  let names = NAMES_MEMBER.get(situation);
  if (names === undefined) {
    const when = (situation.when ?? {}) as Record<string, unknown>;
    names = MEMBER_KEYS.some((key) => when[key] !== undefined);
    NAMES_MEMBER.set(situation, names);
  }
  return names;
};

/** A scene without conditions, season or roaming boss: `fits` only asks for a free member. */
const isPlain = (situation: Situation) =>
  !situation.when && !situation.seasons && situation.kind !== 'boss';

const fits = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  // Counted once per draw by the caller (replays draw thousands of times).
  free = freeMembers(state).length,
) => {
  // Most scenes set no condition: nothing below could refuse them (replays draw thousands of times).
  if (isPlain(situation)) return free > 0;
  const when = whenOf(situation);
  if (when.members?.min && free < when.members.min) return false;
  if (when.members?.max && free > when.members.max) return false;
  if (when.minGold && state.gold < when.minGold) return false;
  if (when.rumour && !state.rumours.includes(when.rumour)) return false;
  if (when.dire && !companyHolds(state, when.dire)) return false;
  if (when.noSupplies && state.supplies >= 2 * free) return false;
  if (when.desperate && free !== 1) return false;
  if (
    when.betrayer &&
    !(state.betrayer && freeMembers(state).includes(state.betrayer))
  ) {
    return false;
  }
  if (when.recruit && !recruitFor(state, campaign, when.recruit)) return false;
  if (when.cast && !castFit(state, campaign, situation)) return false;
  // Spec 024: the last fight against the rival company is only ever played when it beat the adversary.
  if (when.lairWon && state.rivalLair?.outcome !== 'won') return false;
  // Stage 2: a clue scene only while such a clue is still to be found.
  if (when.clue && !clueWanted(campaign, state, when.clue)) return false;
  // Spec 020 stage 4: the adversary's people, moves and sworn enemies.
  if (when.lieutenant && !freeLieutenant(campaign, state)) return false;
  if (when.move && !state.moves.includes(when.move)) return false;
  if (when.move === 'hostage' && !state.hostage) return false;
  if (when.sworn && !state.sworn) return false;
  // Spec 020 stage 5: debts, favours, standing, rivals, omens and injuries come back.
  if (!markFits(state, situation, when, campaign.seed)) return false;
  // Spec 021 stage 3: a recovery scene needs something lost.
  if (
    when.lost &&
    !unrecovered(state, hasPlaytestFixes(campaign, state.arc)).length
  )
    return false;
  // Spec 022 stage 4: a rescue needs someone held.
  if (when.captive && !captivesOf(state).length) return false;
  // Spec 021 stage 5: a street scene answers the town's ruler, regard and factions.
  if (!townFits(campaign, state, when)) return false;
  if (
    situation.kind === 'boss' &&
    !isClimax(situation) &&
    (!roamingFits(state) || (state.act && state.act !== 'hunt'))
  ) {
    return false;
  }
  if (
    situation.seasons &&
    !situation.seasons.includes(seasonOf(campaign, state.day))
  ) {
    return false;
  }
  // Without conditions, any free member fits; nor do conditions about the company, not about who acts.
  if (!situation.when || !namesMember(situation)) return free > 0;
  return state.order.some(
    (id) =>
      state.members[id].status === 'free' &&
      memberFits(state, campaign, situation, id),
  );
};

/** Whether a situation could be drawn now (tests). */
export const situationFits = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
) => {
  const situation = situationOf(id);
  return !!situation && fits(state, campaign, situation);
};

/** Members the company counts (free, away or captured): recruits fill it up to six. */
export const companySize = (state: CampaignState) =>
  state.order.filter((id) =>
    ['free', 'away', 'captured'].includes(state.members[id].status),
  ).length;

/** The newcomer a recruit scene would bring now, if any (research R12, R13). */
const recruitFor = (
  state: CampaignState,
  campaign: Campaign,
  origin: 'generated' | 'collection',
) => {
  if (!T.recruitWeights[companySize(state)]) return undefined;
  if (state.recruitedArc === state.arc) return undefined;
  const death = state.lastDeath;
  if (death && death.arc === state.arc) {
    const since = state.turn - death.turn;
    if (state.graded) {
      // Graded rules: mourning fades turn by turn, never at a set count.
      const { start, step } = G().mourning;
      const key = `${campaign.seed}:mourning:${state.arc}:${state.turn}:${origin}`;
      if (drawOf(key) < start - step * since) return undefined;
    } else if (since < T.recruitCooldown) {
      return undefined;
    }
  }
  return arcOf(campaign, state.arc).recruits?.find(
    (m) =>
      (m.origin ?? 'generated') === origin &&
      !state.offered.includes(m.id) &&
      !state.members[m.id],
  );
};

/** The last situation told in this arc. */
const lastSituation = (state: CampaignState) => {
  const entry = state.log.findLast((e) => e.kind === 'situation' && !e.inTown);
  return entry?.situationId ? situationOf(entry.situationId) : undefined;
};

/** Roaming bosses: from the third situation, once per arc, never right after a fight. */
const roamingFits = (state: CampaignState) => {
  if (state.turn < T.bossFromTurn) return false;
  if (ROAMING.some((s) => state.told[s.id] === state.arc)) return false;
  const last = lastSituation(state);
  return !last || (last.kind !== 'boss' && last.kind !== 'encounter');
};

const weightOf = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) => {
  const when = whenOf(situation);
  let weight = situation.weight ?? 1;
  // Side characters come back (stage 5): first those not met yet, then the ones whose feelings have turned.
  if (when.cast) {
    const cast = castFit(state, campaign, situation);
    if (cast && state.lastSeen[cast.id] === undefined) weight *= T.castWeight;
    if (when.attitude) weight *= T.attitudeWeight;
  }
  // Small companies meet more newcomers (R12); the betrayer's hour comes fast.
  if (when.recruit) weight *= T.recruitWeights[companySize(state)];
  if (when.betrayer) weight *= T.betrayalWeight;
  const last = state.told[situation.id];
  if (last !== undefined && last >= state.arc - 2) weight *= 0.3;
  // A dire state calls its remedies and its hunters (R5), hunger its food.
  if (when.dire) weight *= 3;
  if (when.noSupplies) weight *= 3;
  // A rumour heard in town leads somewhere (stage 3).
  if (when.rumour) weight *= 3;
  // Stage 2: the trail leads to what is still unknown.
  if (when.clue) weight *= T.clueWeight;
  // Rules ≥ 24: a council pointed the way.
  if (when.clue && when.clue !== 'any' && state.leads?.includes(when.clue))
    weight *= CAMPAIGN.tuning.camp?.council?.leadWeight ?? 1;
  // The place shows (R8): its own situations come first, and dangerous roads bring encounters.
  if (situation.places) weight *= 1.5;
  if (situation.kind === 'encounter') {
    weight *= T.dangerWeight[dangerHere(state)];
  }
  // Spec 020 stage 4: the adversary's people come after a move, sworn enemies come back, favourite haunts.
  if (hasAdversary(campaign, state.arc)) {
    if (when.lieutenant && state.moves.includes('lieutenant'))
      weight *= T.moveWeight;
    if (when.move) weight *= T.moveWeight;
    if (when.sworn) weight *= T.swornWeight;
    const haunts = situation.places && villainAt(campaign, state.arc)?.places;
    if (haunts && situation.places!.some((p) => haunts.includes(p)))
      weight *= T.placeWeight;
  }
  // Spec 021 stage 3: what was lost can be found again.
  if (when.lost) weight *= T.markWeight;
  if (when.captive) weight *= T.defeat?.rescueWeight ?? 1;
  // Spec 021 stage 4: an affliction brings its own scenes.
  if (when.affliction) weight *= T.markWeight;
  // Spec 020 stage 5: what the company left behind comes back first.
  return hasMarks(campaign, state.arc)
    ? weight * markWeight(situation)
    : weight;
};

const weightedPick = <T>(
  random: Random,
  items: readonly T[],
  weight: (item: T) => number,
) => {
  // Each weight once (the same sums, in the same order, as weighing twice).
  const weights = items.map(weight);
  const total = weights.reduce((s, w) => s + w, 0);
  let roll = random.next() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
};

const STAGES: Stage[] = ['opening', 'middle', 'twist', 'climax'];

/** Situations the arc draws by itself. */
const drawable = (s: Situation) =>
  s.kind !== 'town' && s.kind !== 'errand' && !s.camp;

/** Situations per stage, climaxes apart, in content order. */
const BY_STAGE = Object.fromEntries(
  STAGES.map((stage) => {
    // Town situations only start in their buildings (stage 3), errands when leaving a town (stage 4).
    const at = CAMPAIGN.situations.filter(
      (s) => s.stages.includes(stage) && drawable(s),
    );
    return [
      stage,
      {
        // Villain bosses come with their villain, never at random.
        climax: at.filter((s) => s.kind === 'climax'),
        other: at.filter((s) => !isClimax(s)),
      },
    ];
  }),
) as Record<Stage, { climax: Situation[]; other: Situation[] }>;

/**
 * The stage's situations that fit a place, a rules level and an act, in content order (cached: these never change).
 * `place` undefined keeps every place.
 */
/** A situation drawn in arcs of these rules: not before its `since`, not from its `until` (spec 022 stage 2). */
const inRules = (s: Situation, rules: number) =>
  (s.since ?? 0) <= rules && (s.until === undefined || rules < s.until);

type Pool = {
  situations: Situation[];
  /** Ids, read in one place: situations have many shapes, so reading `s.id` in the loop is slow. */
  ids: string[];
  /** Scenes without any condition: only a free member is needed. */
  plain: boolean[];
};
const POOLS = new Map<string, Pool>();
const poolFor = (
  stage: Stage,
  climax: boolean,
  place: string | undefined,
  rules: number,
  act: string | undefined,
): Pool => {
  const key = `${stage}|${climax}|${place}|${rules}|${act}`;
  let pool = POOLS.get(key);
  if (!pool) {
    const situations = BY_STAGE[stage][climax ? 'climax' : 'other'].filter(
      (s) =>
        // Spec 023: personal quest scenes have a draw of their own (`drawQuest`).
        !s.when?.thread &&
        (!place || !s.places || s.places.includes(place as PlaceKind)) &&
        inRules(s, rules) &&
        (!act || actsOf(s).includes(act as Act)),
    );
    pool = {
      situations,
      ids: situations.map((s) => s.id),
      plain: situations.map(isPlain),
    };
    POOLS.set(key, pool);
  }
  return pool;
};

/** Bosses that roam the roads (stage 4). */
const ROAMING = CAMPAIGN.situations.filter(
  (s) => s.kind === 'boss' && !isClimax(s),
);

/** The arc's climax is its villain's boss fight, half the time (`${seed}:arc:${n}:boss`). */
export const villainBossOf = (campaign: Campaign, arc: number) => {
  const villain = CAMPAIGN.villains.find(
    (v) => v.id === arcOf(campaign, arc).villainId,
  );
  if (!villain?.bossId) return undefined;
  const drawn =
    createRandom(`${campaign.seed}:arc:${arc}:boss`).next() <
    T.bossClimaxChance;
  return drawn ? situationOf(villain.bossId) : undefined;
};

/** The next situation of the arc, by weight among those whose stage and conditions hold. */
/** Spec 023 stage 1: the personal quest scenes, drawn apart from the others. */
const QUEST_SCENES = CAMPAIGN.situations.filter((s) => s.when?.thread);

/**
 * Spec 023 stage 1 (research R2): before an ordinary scene, a member's quest may take the evening, more likely the
 * longer it has slept (graded, own streams `${seed}:quest:${arc}:${situations}`); the hunt's own draws stay as they
 * were. The member whose quest slept longest gets it; a scene they already lived weighs less.
 */
const drawQuest = (state: CampaignState, campaign: Campaign) => {
  if (!hasThreads(campaign, state.arc)) return false;
  const rules = rulesOf(campaign, state.arc);
  const free = freeMembers(state).length;
  const scenes = QUEST_SCENES.filter(
    (s) => inRules(s, rules) && fits(state, campaign, s, free),
  );
  if (!scenes.length) return false;
  // Who each scene could name, worked out once (replays draw here before every scene).
  const fitting = scenes.map((s) => fittingMembers(state, campaign, s));
  const members = [...new Set(fitting.flat())];
  const key = `${campaign.seed}:quest:${state.arc}:${state.situations}`;
  const spaced = hasPlaytestFixes(campaign, state.arc);
  if (!questDrawn(state, members, key, spaced)) return false;
  const member = longestAsleep(state, members)[0];
  const told = threadOf(state, member)?.told ?? [];
  const mine = scenes.filter((_, i) => fitting[i].includes(member));
  const random = createRandom(`${key}:scene`);
  // Rules 31: a scene someone else lived in this arc weighs less too.
  const heard = (s: Situation) => spaced && state.told[s.id] === state.arc;
  const situation = weightedPick(
    random,
    mine,
    (s) =>
      (s.weight ?? 1) * (told.includes(s.id) ? 0.3 : 1) * (heard(s) ? 0.3 : 1),
  );
  if (spaced) state.questAt = state.situations;
  startSituation(state, campaign, situation, random, false, member);
  return true;
};

const drawSituation = (state: CampaignState, campaign: Campaign) => {
  const random = createRandom(
    `${campaign.seed}:draw:${state.arc}:${state.turn}`,
  );
  const stage = stageAt(state, campaign.seed);
  if (stage !== 'climax' && state.turn > 0 && drawQuest(state, campaign))
    return;
  // The twist is drawn once.
  if (stage === 'twist' && state.pace) state.twistDue = false;
  const climax = stage === 'climax';
  const free = freeMembers(state).length;
  // Spec 024 (rules ≥ 28): the rival company may have reached the lair first; too late, there is no confrontation.
  if (climax && rivalAtLair(state, campaign)) return;
  // Spec 020: newer scenes never reach older arcs; with acts, a scene keeps to its acts.
  const rules = rulesOf(campaign, state.arc);
  const known = (s: Situation) => inRules(s, rules);
  // Place, rules and act come from a cached pool; only what changes with the state is checked here.
  const byStage = (wanted: Stage, placed: boolean) => {
    const { situations, ids, plain } = poolFor(
      wanted,
      climax,
      placed ? state.place.kind : undefined,
      rules,
      state.act,
    );
    const fitting: Situation[] = [];
    for (let i = 0; i < situations.length; i++) {
      if (state.told[ids[i]] === state.arc) continue;
      if (plain[i] ? free > 0 : fits(state, campaign, situations[i], free)) {
        fitting.push(situations[i]);
      }
    }
    return fitting;
  };
  // The place first (R8), then any place: the arc never gets stuck.
  let pool = byStage(stage, true);
  if (!pool.length && !climax) pool = byStage('middle', true);
  if (!pool.length) pool = byStage(stage, false);
  if (!pool.length && !climax) pool = byStage('middle', false);
  if (!pool.length) {
    pool = CAMPAIGN.situations.filter(
      (s) =>
        drawable(s) &&
        known(s) &&
        s.kind !== 'boss' &&
        (s.kind === 'climax') === climax &&
        !s.when?.thread &&
        fits(state, campaign, s),
    );
  }
  // Never stuck: a party situation without conditions always fits.
  if (!pool.length) {
    pool = CAMPAIGN.situations.filter(
      (s) =>
        drawable(s) &&
        s.kind !== 'boss' &&
        known(s) &&
        (s.kind === 'climax') === climax &&
        s.scope === 'party' &&
        !s.when,
    );
  }
  const situation =
    (climax && state.rivalLair?.outcome === 'won' && RIVAL_PRIZE) ||
    (climax && villainBossOf(campaign, state.arc)) ||
    weightedPick(random, pool, (s) => weightOf(state, campaign, s));
  // Spec 021 stage 6: an adversary with a lair in a town waits for the company there, in one of its districts.
  if (climax) goToLair(state, campaign);
  // Reaching the climax before the villain's plan has moved is rewarded (R7).
  if (climax && state.villainStage === 0) {
    const ctx = contextFor(state, campaign, 'swift');
    applyEffect(ctx, { gold: T.swiftReward.gold });
    applyEffect(ctx, { reputation: T.swiftReward.reputation });
    announce(state, 'swift', ctx.applied);
  }
  startSituation(state, campaign, situation, random);
};

/** Spec 021 stage 6: a town lair (rules ≥ 14), drawn at the confrontation: a town met before, or a new one. */
const goToLair = (state: CampaignState, campaign: Campaign) => {
  if (state.lairTown || !hasHubs(campaign, state.arc)) return;
  const villainId = arcOf(campaign, state.arc).villainId;
  if (CAMPAIGN.villains.find((v) => v.id === villainId)?.lair !== 'town')
    return;
  const random = createRandom(`${campaign.seed}:lair:${state.arc}`);
  const known = state.places.filter((p) => p.kind === 'town');
  const place =
    known.length && random.next() < 0.7
      ? random.pick(known)
      : newPlace(state, random, 'town', rulesOf(campaign, state.arc));
  const districts = townData(place).districts ?? [];
  const district = districts.length ? random.pick(districts).id : undefined;
  state.lairTown = { place, ...(district && { district }) };
  state.town = undefined;
  visit(state, place);
  announce(state, 'lair-town', [], undefined, undefined, {
    place,
    ...(district && { district }),
  });
};

/** Spec 021 stage 6: the lair's town takes the confrontation's outcome to heart. */
/** Spec 024 (rules ≥ 28): the last fight when the rival company beat the adversary (never drawn otherwise). */
const RIVAL_PRIZE = CAMPAIGN.situations.find((s) => s.id === 'rv-prize');

/**
 * Spec 024 (rules ≥ 28, research R9): when the confrontation begins with the rival company ahead (never in the hidden
 * hand's last arc), what the company finds: the rivals broken by the adversary (who is worn; a clue on them, maybe), a
 * standoff (worn, the rivals behind), the rivals' victory (the last fight is against them) or nothing left to do: too
 * late, the arc ends. Returns whether the arc ended.
 */
const rivalAtLair = (state: CampaignState, campaign: Campaign) => {
  if (
    !hasRivalEndings(state) ||
    state.rivalLair ||
    isFinalArc(campaign, state.arc)
  )
    return false;
  const lair = drawLair(
    campaign,
    state,
    !!villainAt(campaign, state.arc)?.bossId,
  );
  if (!lair) return false;
  state.rivalLair = lair;
  const rival = state.marks.rivals.at(-1)!;
  const ctx = contextFor(state, campaign, 'rival');
  // Rules ≥ 30: some of the broken rivals may be held alive in the lair.
  const held = lair.outcome === 'beaten' && heldAtLair(campaign, state);
  if (held) rival.held = state.arc;
  if (lair.outcome === 'beaten' || lair.outcome === 'standoff') {
    rival.fortune = lair.outcome === 'beaten' ? 'fallen' : 'behind';
    ctx.applied.push({
      kind: 'rival',
      rival: rival.id,
      fortune: rival.fortune,
    });
  }
  // On the broken rivals, or from those who fell back bloodied (half as often), something learned about the adversary.
  if (
    (lair.outcome === 'beaten' || lair.outcome === 'standoff') &&
    createRandom(`${campaign.seed}:rival:lair:${state.arc}:clue`).next() <
      T.rivals!.lair!.clue * (lair.outcome === 'beaten' ? 1 : 0.5)
  ) {
    const clue = revealClue(campaign, state, 'weakness');
    if (clue) ctx.applied.push({ kind: 'clue', clue });
  }
  if (lair.outcome === 'late') {
    rival.fame = (rival.fame ?? 0) + 1;
    applyEffect(ctx, { reputation: -1 });
  }
  const line = held
    ? 'rival-lair-held'
    : lair.outcome === 'won' && lair.fate === 'escaped'
      ? 'rival-lair-fled'
      : (`rival-lair-${lair.outcome}` as const);
  announce(state, line, ctx.applied, undefined, undefined, { rival: rival.id });
  if (lair.outcome !== 'late') return false;
  state.situation = undefined;
  state.endings[state.arc] = 'late';
  closeArc(state, campaign, 'late', lair.fate);
  state.pending = arcEndDecision('late');
  return true;
};

/** The fight against the rival company: won, a bitter victory (the adversary fell to others); lost, forestalled. */
const prizeEnd = (
  ending: ArcEnding,
  fate: VillainFate = 'fallen',
): { ending: ArcEnding; fate: VillainFate } =>
  ending === 'victory' || ending === 'bittersweet'
    ? { ending: 'bittersweet', fate }
    : { ending: 'forestalled', fate };

/** Spec 024: a confrontation with the adversary (not the fight against the rival company that beat it). */
const facesAdversary = (situation: Situation) =>
  isClimax(situation) && !situation.rivalFight;

/**
 * Spec 021 stage 2: a confrontation is fought as a duel from rules 7; spec 024: never the fight against the rival
 * company (a scene of its own, whose foes are many).
 */
const isDuel = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
) =>
  hasDuel(campaign, state.arc) && isClimax(situation) && !situation.rivalFight;

/** After the fight against the rival company: beaten, or richer in fame. */
const prizeSettled = (ctx: Context, ending: ArcEnding) => {
  const { state } = ctx;
  const lair = state.rivalLair;
  if (lair?.outcome !== 'won') return;
  const rival = state.marks.rivals.findLast((r) => r.id === lair.rival);
  if (!rival) return;
  if (ending === 'forestalled') rival.fame = (rival.fame ?? 0) + 1;
  else {
    rival.fortune = 'beaten';
    ctx.applied.push({ kind: 'rival', rival: rival.id, fortune: 'beaten' });
  }
};

/**
 * Rules ≥ 30: rivals held at the lair go free when the company wins (they owe it their lives), and stay in chains when
 * it does not.
 */
const captivesSettled = (ctx: Context, ending: ArcEnding) => {
  const { state } = ctx;
  const rival = state.marks.rivals.find((r) => r.held === state.arc);
  if (!rival) return;
  delete rival.held;
  const won = ending === 'victory' || ending === 'bittersweet';
  if (won) rival.freed = state.arc;
  else rival.lost = true;
  ctx.announced.push([
    won ? 'rival-freed' : 'rival-captives-lost',
    undefined,
    { rival: rival.id },
  ]);
};

/**
 * Spec 024 (rules ≥ 28): a rival company that got there first, or took the prize, is praised in the towns of later
 * arcs: told at most once an arc, more likely the more fame it has (never certain).
 */
const hailRivals = (state: CampaignState, campaign: Campaign) => {
  if (!hasRivalEndings(state) || state.told['rival-hailed'] === state.arc)
    return;
  const rival = state.marks.rivals.findLast(
    (r) => (r.fame ?? 0) > 0 && !outOfRace(r.fortune) && r.arc < state.arc,
  );
  if (!rival) return;
  const chance = 1 - T.rivals!.lair!.hailed ** (rival.fame ?? 0);
  if (
    createRandom(`${campaign.seed}:rival:hailed:${state.index}`).next() >=
    chance
  )
    return;
  state.told['rival-hailed'] = state.arc;
  announce(state, 'rival-hailed', [], undefined, undefined, {
    rival: rival.id,
  });
};

const lairTownReacts = (ctx: Context, ending: ArcEnding) => {
  const { state } = ctx;
  const lair = state.lairTown;
  if (!lair || !samePlace(state.place, lair.place)) return;
  const won = ending === 'victory' || ending === 'bittersweet';
  const by = HUB().lairStanding * (won ? 1 : -1);
  applyEffect(ctx, { standing: by });
  announce(
    state,
    won ? 'lair-town-won' : 'lair-town-lost',
    [],
    undefined,
    undefined,
    {
      place: lair.place,
    },
  );
};

/** The sky over a scene (spec 020 stage 3): none in towns, on errands, or in arcs begun before rules 3. */
const skyFor = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  inTown = false,
) =>
  inTown || situation.kind === 'town' || situation.kind === 'errand'
    ? undefined
    : skyOf(campaign, state.arc, state.turn, seasonOf(campaign, state.day));

/** A situation begins: who it names, and its first decision. */
const startSituation = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  random: Random,
  inTown = false,
  /** Errands (stage 4): the member sent on it. */
  forced?: string,
) => {
  const fitting = forced
    ? [forced]
    : fittingMembers(state, campaign, situation);
  const oldest = Math.min(
    ...fitting.map((id) => state.members[id].lastFeatured),
  );
  const actor =
    situation.scope === 'personal'
      ? random.pick(
          fitting.filter((id) => state.members[id].lastFeatured === oldest),
        )
      : undefined;
  const others = freeMembers(state).filter((id) => id !== actor);
  // A recruit scene's other is the newcomer (stage 4).
  const recruit = situation.when?.recruit
    ? recruitFor(state, campaign, situation.when.recruit)?.id
    : undefined;
  if (recruit) state.offered.push(recruit);
  // Spec 022 stage 4: a rescue names the captive, the longest held first.
  const captive = situation.when?.captive ? captivesOf(state)[0] : undefined;
  const other =
    recruit ?? captive ?? (others.length ? random.pick(others) : undefined);
  // Spec 020 stage 4: a rescue names the hostage; a lieutenant scene the first lieutenant still free.
  const cast =
    situation.when?.move === 'hostage'
      ? state.hostage
      : castFit(state, campaign, situation)?.id;
  if (cast) state.lastSeen[cast] = state.index;
  const lieutenant = situation.when?.lieutenant
    ? freeLieutenant(campaign, state)
    : undefined;
  // Spec 020 stage 5: the person, rival company and omen the scene names.
  const marked = sceneMarks(state, campaign, situation, cast);
  if (marked.omen) foretold(state, marked.omen);
  if (situation.kind === 'boss') announce(state, 'boss');
  if (actor) state.members[actor].lastFeatured = state.index;
  state.told[situation.id] = state.arc;
  // The rumour has led here: it is spent.
  const rumour = situation.when?.rumour;
  if (rumour) state.rumours = state.rumours.filter((r) => r !== rumour);
  const sky = skyFor(state, campaign, situation, inTown);
  // Spec 023 stage 1: a scene of a personal quest names its figure and its member's own aim, past or weakness.
  const thread =
    actor && situation.when?.thread ? threadOf(state, actor) : undefined;
  if (thread) thread.told = [...(thread.told ?? []), situation.id];
  const quest: QuestRef | undefined = thread && {
    member: actor!,
    kind: thread.kind,
    motif: thread.motif,
    ...(thread.ref && { ref: thread.ref }),
    figure: thread.figure,
  };
  state.situation = {
    id: situation.id,
    node: situation.start,
    ...(actor && { actor }),
    ...(other && { other }),
    ...(inTown && { inTown }),
    ...(cast && { cast }),
    ...(lieutenant && { lieutenant }),
    ...(situation.kind === 'boss' && { pressure: 0, out: [] }),
    ...(sky && { sky }),
    ...(quest && { quest }),
    ...marked,
    ...townNames(state, campaign, situation, random),
  };
  // Spec 022 stage 2: the other person in a conversation starts from their attitude, or a stranger's humour.
  if (situation.talk && hasTalk(campaign, state.arc)) {
    const mood = openingMood(
      campaign,
      state,
      cast,
      townTalkLean(campaign, state, situation),
    );
    state.situation.mood = mood;
    state.situation.moodFrom = mood;
  }
  state.pending = situationDecision(state, campaign);
};

/** Spec 022 stage 3: how the town sees the company, for a conversation held there (0 elsewhere and before). */
const townTalkLean = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
) => {
  if (!hasTownTalk(campaign, state.arc) || !isTownTalk(situation)) return 0;
  const who = townTalkRegard(situation, state.situation?.faction);
  if ('faction' in who) return regardValue(state, factionKey(who.faction));
  if ('ruler' in who) {
    const key = state.situation?.ruler;
    return key ? regardValue(state, key) : 0;
  }
  const place = state.town?.place ?? state.place;
  return place.kind === 'town' ? townRegard(state, place) : 0;
};

/** The omen of a scene comes true (spec 020 stage 5): the narrator recalls it. */
const foretold = (state: CampaignState, omen: string) => {
  const done = fulfilOmen(state, omen);
  if (done)
    announce(state, 'omen-fulfilled', [done], undefined, undefined, { omen });
};

/** Starts a given situation now (tests and later stages: towns, rumours). */
export const beginSituation = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  actor?: string,
  /** Spec 021 stage 5: begun in a town (street scenes): the company comes back to it after. */
  inTown = false,
) => {
  const situation = situationOf(id);
  if (!situation) return;
  const others = freeMembers(state).filter((m) => m !== actor);
  state.told[id] = state.arc;
  const rumour = situation.when?.rumour;
  if (rumour) state.rumours = state.rumours.filter((r) => r !== rumour);
  // A recruit scene names its newcomer (stage 4).
  const recruit = situation.when?.recruit
    ? recruitFor(state, campaign, situation.when.recruit)?.id
    : undefined;
  if (recruit) state.offered.push(recruit);
  const captive = situation.when?.captive ? captivesOf(state)[0] : undefined;
  const other = recruit ?? captive ?? others[0];
  const cast = castFit(state, campaign, situation)?.id;
  if (cast) state.lastSeen[cast] = state.index;
  const marked = sceneMarks(state, campaign, situation, cast);
  if (marked.omen) foretold(state, marked.omen);
  const sky = skyFor(state, campaign, situation);
  state.situation = {
    id,
    node: situation.start,
    ...(actor && { actor }),
    ...(other && { other }),
    ...(inTown && { inTown }),
    ...(cast && { cast }),
    ...(situation.kind === 'boss' && { pressure: 0, out: [] }),
    ...(sky && { sky }),
    ...marked,
    ...townNames(
      state,
      campaign,
      situation,
      createRandom(`${campaign.seed}:town:${state.index}`),
    ),
  };
  state.pending = situationDecision(state, campaign);
};

/** Spec 021 stage 5: the faction and ruler a town scene names (rules ≥ 11). */
const townNames = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  random: Random,
): { faction?: string; ruler?: string } => {
  if (situation.kind !== 'town' || !hasLivingTowns(campaign, state.arc)) {
    return {};
  }
  const place = state.town?.place ?? state.place;
  const kind = situation.when?.townFaction;
  const faction = kind ? factionIn(place, kind, random) : undefined;
  const ruler = rulerKeyHere(campaign, state);
  return { ...(faction && { faction }), ...(ruler && { ruler }) };
};

/** A new place of a kind, its name not yet used (research R8). */
const newPlace = (
  state: CampaignState,
  random: Random,
  kind: PlaceKind,
  rules: number,
): Place => {
  const count = CAMPAIGN.places[kind].names;
  const used = new Set(
    state.places.filter((p) => p.kind === kind).map((p) => p.name),
  );
  // Spec 021 stage 6: places added later (hamlets, the capital) only reach new arcs (research R9).
  const names = Array.from({ length: count }, (_, i) => i).filter(
    (i) => kind !== 'town' || (CAMPAIGN.towns[i]?.since ?? 0) <= rules,
  );
  const fresh = names.filter((n) => !used.has(n));
  return { kind, name: random.pick(fresh.length ? fresh : names) };
};

export const samePlace = (a: Place, b: Place) =>
  a.kind === b.kind && a.name === b.name;

const visit = (state: CampaignState, place: Place) => {
  state.place = place;
  state.trail.push({ place, arc: state.arc });
  if (!state.places.some((p) => samePlace(p, place))) state.places.push(place);
};

/** Rules ≥ 26: the scenes a rumour leads to. */
const rumourScenes = (rumour: string, rules: number) =>
  CAMPAIGN.situations.filter(
    (s) => s.when?.rumour === rumour && inRules(s, rules),
  );

/**
 * Rules ≥ 26 (maintainer feedback): a rumour heard leads somewhere the roads will then show: a known place of the
 * kind its scene is found in, or a new one (`${seed}:rumour:place:<rumour>:<index>`). Rumours found anywhere lead
 * nowhere in particular.
 */
const placeRumour = (
  state: CampaignState,
  campaign: Campaign,
  rumour: string,
) => {
  if (!hasLeadingRumours(campaign, state.arc)) return;
  const rules = rulesOf(campaign, state.arc);
  const kinds = [
    ...new Set(rumourScenes(rumour, rules).flatMap((s) => s.places ?? [])),
  ].filter((k) => k !== 'town');
  if (!kinds.length) return;
  const random = createRandom(
    `${campaign.seed}:rumour:place:${rumour}:${state.index}`,
  );
  const known = state.places.filter(
    (p) =>
      (kinds as PlaceKind[]).includes(p.kind) && !samePlace(p, state.place),
  );
  const place =
    known.length && random.next() < 0.5
      ? random.pick(known)
      : newPlace(state, random, random.pick(kinds), rules);
  (state.rumourPlaces ??= {})[rumour] = place;
};

/** Rules ≥ 26: the rumour the roads point to (the oldest one heard whose place is elsewhere). */
const leadingRumour = (state: CampaignState, campaign: Campaign) =>
  hasLeadingRumours(campaign, state.arc)
    ? state.rumours.find((r) => {
        const place = state.rumourPlaces?.[r];
        return !!place && !samePlace(place, state.place);
      })
    : undefined;

/**
 * Rules ≥ 26: the company reached the place a rumour spoke of: its scene, most likely (`tuning.rumours.follow`,
 * `${seed}:rumour:follow:<index>`), else the narrator says it led nowhere and the road goes on.
 */
const followRumour = (
  state: CampaignState,
  campaign: Campaign,
  rumour: string,
) => {
  const rules = rulesOf(campaign, state.arc);
  if (state.rumourPlaces) delete state.rumourPlaces[rumour];
  const scenes = rumourScenes(rumour, rules).filter(
    (s) =>
      (!s.places || s.places.includes(state.place.kind)) &&
      fits(state, campaign, s),
  );
  const random = createRandom(`${campaign.seed}:rumour:follow:${state.index}`);
  if (
    scenes.length &&
    random.next() < (CAMPAIGN.tuning.rumours?.follow ?? 0.85)
  ) {
    beginSituation(state, campaign, random.pick(scenes).id);
    return true;
  }
  state.rumours = state.rumours.filter((r) => r !== rumour);
  announce(state, 'rumour-cold', [], undefined, undefined, { rumour });
  return false;
};

const beginArc = (state: CampaignState, campaign: Campaign, arc: number) => {
  state.arc = arc;
  state.turn = 0;
  state.length = arcPlan(campaign.seed, arc).length;
  state.log = [];
  state.situation = undefined;
  // Between two arcs, weeks pass: the company rests, eats and restocks (R7).
  if (arc > 0) state.day += T.arcGapDays;
  for (const id of state.order) {
    const m = state.members[id];
    m.fatigue = 0;
    m.hunger = 0;
    // Those sent away are back (stage 4).
    if (m.status === 'away') {
      m.status = 'free';
      delete m.awayUntil;
    }
  }
  state.used = {};
  state.errand = undefined;
  // The arc's side characters (stage 5).
  for (const c of castOf(campaign, arc)) {
    state.attitudes[c.id] ??= startAttitudeOf(c.role, rulesOf(campaign, arc));
  }
  state.supplies = Math.max(
    state.supplies,
    T.restockDays * freeMembers(state).length,
  );
  state.arcDay = state.day;
  state.villainBonus = 0;
  state.villainStage = 0;
  // Spec 020: arcs begun with the plot open on the lead.
  state.act = rulesOf(campaign, arc) >= 1 ? 'lead' : undefined;
  state.actStart = state.index;
  state.vigil = undefined;
  // Stage 2: a new arc, new clues to find.
  state.clues = [];
  state.leads = undefined;
  state.prepared = 0;
  // Spec 021 stage 1: no drawn length: the arc's pace decides when it ends.
  // Graded rules (rules ≥ 12): no threshold the player can feel.
  const graded = hasGradedRules(campaign, arc);
  if (graded) state.graded = true;
  else delete state.graded;
  if (rulesOf(campaign, arc) >= 13) state.rules = rulesOf(campaign, arc);
  else delete state.rules;
  // Spec 023 stage 1: every member has a personal quest from now on.
  if (hasThreads(campaign, arc))
    startThreads(state, campaign, (id) => characterOf(campaign, id));
  if (hasPace(campaign, arc)) {
    state.pace = startPace(
      graded
        ? (jittered(
            `${campaign.seed}:schemeAt:${arc}`,
            CAMPAIGN.tuning.pace.schemeAt,
            G().schemeJitter,
          ) as [number, number, number])
        : undefined,
    );
  } else delete state.pace;
  delete state.twistDue;
  state.studied = [];
  state.seen = [];
  // Stage 4: the adversary's moves are this arc's.
  state.moves = [];
  delete state.hostage;
  delete state.closedTown;
  delete state.lairTown;
  delete state.rivalLair;
  const random = createRandom(`${campaign.seed}:place:${arc}`);
  const hooked = arc === 0 ? arcOf(campaign, 0).placeId : undefined;
  const kind =
    (hooked && CAMPAIGN.hookPlaces[hooked]) || random.pick(PLACE_KINDS);
  visit(state, newPlace(state, random, kind, rulesOf(campaign, arc)));
  // Spec 020 stage 4: an adversary who got away comes back, and the company remembers where.
  const villainId = arcOf(campaign, arc).villainId;
  if (hasAdversary(campaign, arc) && state.foes[villainId] === 'escaped') {
    const before = campaign.arcs.findLastIndex(
      (a, i) => i < arc && a.villainId === villainId,
    );
    const where = state.trail.findLast((stop) => stop.arc === before)?.place;
    announce(state, 'returning', [], undefined, undefined, {
      ...(where && { place: where }),
    });
  }
  // Spec 023 stage 3: the last arc, against the hand itself.
  if (hasHand(campaign, arc) && isFinalArc(campaign, arc)) {
    announce(state, 'hand-final');
  }
  // Rules ≥ 30: a spared rival is back on the road; a famous rival company may be in front again.
  if (hasRivalSequels(state)) {
    for (const c of castOf(campaign, arc))
      if (!c.id.startsWith(`c${arc}-`))
        announce(state, 'rival-returns', [], undefined, c.id);
    const back = rivalBack(state, campaign);
    if (back)
      announce(
        state,
        'rival-back-ahead',
        [{ kind: 'rival', rival: back.id, fortune: 'ahead' }],
        undefined,
        undefined,
        { rival: back.id },
      );
  }
  // Spec 023 stage 2: between two arcs, two members may talk by the fire before the road begins.
  const camp = arc > 0 ? campFor(state, campaign, 'arc') : undefined;
  if (camp) {
    startCamp(state, campaign, camp, {});
    return;
  }
  drawSituation(state, campaign);
};

/** The arc's villain and goal (drawn again if the stored arc is missing). */
export const arcOf = (campaign: Campaign, n: number): Arc =>
  campaign.arcs[n] ?? drawArc(campaign.seed, n, campaign.arcs.slice(0, n));

// --- Resolving a choice ---------------------------------------------------------------

/** The dice: one seeded stream per decision (tests may replace it). */
export const campaignDice = {
  stream: (seed: string): Random => createRandom(seed),
};

/** One d100 read against the chance (research R4). */
export const outcomeOf = (roll: number, chance: number): Outcome =>
  roll <= T.criticalSuccess
    ? 'critical-success'
    : roll >= T.criticalFailure
      ? 'critical-failure'
      : roll <= chance
        ? 'success'
        : 'failure';

const FALLBACK: Record<Outcome, Outcome[]> = {
  'critical-success': ['critical-success', 'success'],
  success: ['success'],
  failure: ['failure'],
  'critical-failure': ['critical-failure', 'failure'],
  auto: ['auto', 'success'],
};

const resultFor = (option: SceneOption, outcome: Outcome): Result =>
  FALLBACK[outcome].map((o) => option.outcomes[o]).find(Boolean) ?? {
    effects: [],
  };

type Context = {
  state: CampaignState;
  campaign: Campaign;
  actor?: string;
  other?: string;
  /** Stage 5: the scene's side character. */
  cast?: string;
  /** Spec 020 stage 4: the lieutenant a scene names. */
  lieutenant?: string;
  /** Spec 023 stage 1: how the roll went and what it tested (a personal quest's step counts them). */
  outcome?: Outcome;
  skill?: Skill;
  random: Random;
  applied: AppliedEffect[];
  /** Narrator announcements raised while applying (told after the entry), with the member they name. */
  announced: (
    | Announcement
    | [Announcement, string]
    | [Announcement, string | undefined, Partial<Entry>]
  )[];
  /** Spec 024: grievances the scene gave its side character (hidden). */
  grievances?: { why: RivalryWhy; by: number }[];
};

/**
 * Spec 023 stage 1 (research R3–R4): the actor's personal quest moves. Seen through, it leaves a gift (the skill it
 * used most grows, discontent eases, a weakness's fear lets go); betrayed, a mark (discontent, the company's name, the
 * weakness may take hold as an affliction). Nothing in older arcs.
 */
const moveQuest = (ctx: Context, change: ThreadChange) => {
  const { state, campaign, actor } = ctx;
  if (!actor || !hasThreads(campaign, state.arc)) return;
  const done = moveThread(
    state,
    campaign.seed,
    actor,
    change,
    ctx.outcome === 'critical-success',
    ctx.skill,
  );
  const thread = threadOf(state, actor);
  if (!done || !thread) return;
  ctx.applied.push({
    kind: 'thread',
    member: actor,
    thread: thread.kind,
    change: done,
  });
  const tuning = T.threads!;
  const m = state.members[actor];
  if (done === 'resolved') {
    const skill = threadSkill(thread);
    if (skill && m.status === 'free')
      grow(ctx, actor, skill, tuning.gift.progress);
    m.discontent = Math.max(0, m.discontent - tuning.gift.discontent);
    if (thread.kind === 'weakness' && hasAfflictions(campaign, state.arc)) {
      const carried = afflictionsOf(state, actor).find(
        (a) =>
          a.overcome === undefined &&
          a.broken === undefined &&
          (a.kind === 'nightmares' || a.kind.startsWith('phobia-')),
      );
      const eased =
        carried && easeAffliction(state, actor, carried.kind, state.index);
      if (eased) ctx.applied.push(eased);
    }
  } else if (done === 'betrayed') {
    m.discontent += tuning.mark.discontent;
    if (thread.kind !== 'weakness')
      applyEffect(ctx, { reputation: -tuning.mark.reputation });
    else if (
      hasAfflictions(campaign, state.arc) &&
      createRandom(`${campaign.seed}:thread:mark:${state.index}`).next() <
        tuning.mark.affliction
    )
      afflict(ctx, actor, 'nightmares', 'thread');
  }
};

/** Spec 021 stage 4: gives a free member an affliction (a kind or a family), drawn from its own stream. */
const afflict = (
  ctx: Context,
  member: string,
  kindOrFamily: string,
  key: string,
) => {
  const { state, campaign } = ctx;
  if (state.members[member]?.status !== 'free') return;
  const done = gainAffliction(
    state,
    member,
    kindOrFamily,
    state.index,
    createRandom(`${campaign.seed}:affliction:${state.index}:${key}`),
  );
  if (done) ctx.applied.push(done);
};

/**
 * Spec 021 stage 4 (research R5): what an option's roll did with afflictions. A burden is told; a vow broken ends,
 * offends its bearer and costs the company's name; a critical failure facing a fear may leave it, a critically lost
 * exchange of the confrontation a handicap, a death nightmares. Every source is a draw, never certain.
 */
const afflictionsAfter = (
  ctx: Context,
  view: OptionView,
  option: SceneOption,
  outcome: Outcome,
  duelMode: boolean,
  rolled: boolean,
) => {
  const { state, campaign, actor } = ctx;
  const A = T.afflictions;
  if (actor && view.burdened && rolled) {
    ctx.applied.push({
      kind: 'affliction',
      member: actor,
      affliction: view.burdened,
      how: 'burden',
    });
  }
  if (actor && view.breaks) {
    const done = breakVow(state, actor, view.breaks, state.index);
    if (done) {
      ctx.applied.push(done);
      state.members[actor].discontent += A.vowDiscontent;
      applyEffect(ctx, { reputation: -1 });
    }
  }
  const random = createRandom(`${campaign.seed}:affliction:${state.index}`);
  if (actor && outcome === 'critical-failure') {
    const fears = fearsOf(option);
    if (fears.length && random.next() < A.phobiaChance) {
      afflict(ctx, actor, random.pick(fears), 'fear');
    } else if (duelMode && random.next() < A.handicapChance) {
      afflict(ctx, actor, 'handicap', 'duel');
    }
  }
  if (ctx.applied.some((e) => e.kind === 'death')) nightmares(ctx, random);
};

/** A death or a lost confrontation may leave someone nightmares (a draw, never certain). */
const nightmares = (ctx: Context, random: Random) => {
  const free = freeMembers(ctx.state);
  if (!free.length || random.next() >= T.afflictions.nightmareChance) return;
  afflict(ctx, random.pick(free), 'nightmares', 'dread');
};

const contextFor = (
  state: CampaignState,
  campaign: Campaign,
  key: string,
): Context => ({
  state,
  campaign,
  random: createRandom(`${campaign.seed}:${key}:${state.index}`),
  applied: [],
  announced: [],
});

/** A narrator announcement in the journal (no decision). */
const announce = (
  state: CampaignState,
  line: Announcement,
  effects: AppliedEffect[] = [],
  member?: string,
  cast?: string,
  /** Spec 020 stage 4: the move, lieutenant, sworn enemy or act an announcement tells. */
  extra: Partial<Entry> = {},
) => {
  const entry: Entry = {
    kind: 'announcement',
    announce: line,
    ...(member && { member }),
    ...(cast && { cast }),
    ...extra,
    chosen: -1,
    outcome: 'auto',
    effects,
    index: state.index,
    day: state.day,
  };
  state.log.push(entry);
  state.history.push(entry);
};

const flush = (ctx: Context) => {
  for (const line of ctx.announced) {
    if (typeof line === 'string') announce(ctx.state, line);
    else announce(ctx.state, line[0], [], line[1], undefined, line[2]);
  }
  ctx.announced = [];
};

/** The villain's clock (R7): days in the arc and what the villain gained. */
export const villainClock = (state: CampaignState) =>
  state.day - state.arcDay + state.villainBonus;

/** The villain's thresholds: fixed before rules 12, drawn per arc around them after (`${seed}:villainDays:${arc}`). */
export const villainDaysOf = (campaign: Campaign, state: CampaignState) =>
  state.graded
    ? jittered(
        `${campaign.seed}:villainDays:${state.arc}`,
        T.villainDays,
        G().villainJitter,
      )
    : T.villainDays;

const advanceVillain = (ctx: Context) => {
  const { state } = ctx;
  const days = villainDaysOf(ctx.campaign, state);
  while (
    state.villainStage < days.length &&
    villainClock(state) >= days[state.villainStage]
  ) {
    state.villainStage += 1;
    ctx.announced.push(`villain-${state.villainStage}` as Announcement);
  }
};

const addAilment = (ctx: Context, id: string, ailment: AilmentId) => {
  const m = ctx.state.members[id];
  // An antidote carried keeps poison away (stage 4).
  if (ailment === 'poisoned' && passivesOf(m).includes('poisonResist')) {
    ctx.applied.push({ kind: 'resisted', member: id, ailment });
    return;
  }
  m.ailments = m.ailments.filter((a) => a.id !== ailment);
  m.ailments.push({ id: ailment, until: ctx.state.clock + T.ailmentTurns });
  ctx.applied.push({ kind: 'ailment', ailment, member: id });
};

/** The company eats: hunger is gone. */
const eat = (ctx: Context) => {
  const hungry = freeMembers(ctx.state).filter(
    (id) => ctx.state.members[id].hunger > 0,
  );
  for (const id of hungry) ctx.state.members[id].hunger = 0;
  if (hungry.length) ctx.applied.push({ kind: 'ate' });
};

/** Days pass (R7): food runs down, hunger bites, seasons turn, the villain moves. */
const passDays = (ctx: Context, days: number, fed = false) => {
  const { state, campaign } = ctx;
  let worst = 0;
  for (let d = 0; d < days; d++) {
    const season = seasonOf(campaign, state.day);
    state.day += 1;
    const free = freeMembers(state);
    if (fed) {
      // Someone else cooks: an inn's table (stage 3).
      eat(ctx);
    } else if (state.supplies >= free.length) {
      state.supplies -= free.length;
      eat(ctx);
    } else {
      state.supplies = 0;
      for (const id of free) {
        const m = state.members[id];
        m.hunger += 1;
        worst = Math.max(worst, m.hunger);
        if (m.hunger === T.hungerFrom && !ctx.announced.includes('hungry')) {
          ctx.announced.push('hungry');
        }
        // Starving (R7): ailments, never death; they last until the company eats.
        if (state.graded) {
          // Graded rules: each hungry day may bring one, more likely as hunger lasts.
          const key = `${campaign.seed}:starve:${state.day}:${id}`;
          if (happens(key, m.hunger, G().starve)) {
            const sick = drawOf(`${key}:kind`) < 0.5;
            addAilment(ctx, id, sick ? 'sick' : 'exhausted');
          }
        } else {
          const starving = m.hunger - T.starveFrom;
          if (starving >= 0 && starving % 2 === 0) {
            addAilment(ctx, id, starving % 4 === 0 ? 'exhausted' : 'sick');
          }
        }
      }
    }
    const now = seasonOf(campaign, state.day);
    if (now !== season) ctx.announced.push(`season-${now}`);
    advanceVillain(ctx);
  }
  if (worst > 0) ctx.applied.push({ kind: 'hunger', value: worst });
};

const targets = (ctx: Context, who: Who = 'actor'): string[] => {
  const free = freeMembers(ctx.state);
  if (who === 'all') return free;
  if (who === 'other') {
    const other = ctx.other ?? ctx.actor;
    return other && free.includes(other) ? [other] : [];
  }
  if (who === 'weakest') {
    const weakest = [...free].sort(
      (a, b) =>
        ctx.state.members[a].skills.values.endurance -
        ctx.state.members[b].skills.values.endurance,
    )[0];
    return weakest ? [weakest] : [];
  }
  return ctx.actor && free.includes(ctx.actor) ? [ctx.actor] : [];
};

const kill = (ctx: Context, id: string) => {
  const m = ctx.state.members[id];
  // A healing draught pulls them back from the brink, once.
  const potion = m.items.indexOf(SAVING_ITEM);
  if (potion >= 0) {
    m.items.splice(potion, 1);
    if (!hasDire(m, 'deathsDoor'))
      m.dire.push({ id: 'deathsDoor', family: 'body' });
    ctx.applied.push({ kind: 'saved', member: id, item: SAVING_ITEM });
    return;
  }
  m.status = 'dead';
  ctx.state.lastDeath = { arc: ctx.state.arc, turn: ctx.state.turn };
  // Where they fell (records, stage 5).
  ctx.state.fallen[id] = { arc: ctx.state.arc, place: ctx.state.place };
  if (ctx.state.betrayer === id) ctx.state.betrayer = undefined;
  ctx.applied.push({ kind: 'death', member: id });
};

/** A member leaves the company: in anger, or with a betrayal (stage 4). */
const depart = (ctx: Context, id: string, betrayed = false) => {
  const m = ctx.state.members[id];
  if (m.status !== 'free' && m.status !== 'away') return;
  m.status = 'gone';
  if (ctx.state.betrayer === id) ctx.state.betrayer = undefined;
  ctx.applied.push({ kind: betrayed ? 'betrayed' : 'left', member: id });
  ctx.announced.push([betrayed ? 'betrayal' : 'departure', id]);
};

/** The family's worst (R5): death, the hunt, a curse that takes hold. */
const escalate = (ctx: Context, family: DireFamily, member?: string) => {
  if (family === 'standing') {
    if (!ctx.state.companyStates.some((d) => d.id === 'hunted')) {
      ctx.state.companyStates.push({ id: 'hunted', family: 'standing' });
    }
    ctx.applied.push({ kind: 'dire', dire: 'hunted', escalated: true });
    return;
  }
  if (!member) return;
  const m = ctx.state.members[member];
  if (family === 'body') {
    kill(ctx, member);
    return;
  }
  const curse = m.dire.find((d) => d.id === 'cursed');
  if (curse) curse.held = true;
  else m.dire.push({ id: 'cursed', family: 'magic', held: true });
  ctx.applied.push({ kind: 'dire', dire: 'cursed', member, escalated: true });
};

const holdsFamily = (ctx: Context, family: DireFamily, member?: string) =>
  family === 'standing'
    ? ctx.state.companyStates.length > 0
    : !!member &&
      ctx.state.members[member].dire.some((d) => d.family === family);

const setDire = (ctx: Context, id: DireId, member?: string) => {
  const family = DIRE_FAMILY[id];
  if (holdsFamily(ctx, family, member)) {
    escalate(ctx, family, member);
    return;
  }
  const state: DireState = { id, family };
  if (COMPANY_DIRE.includes(id)) ctx.state.companyStates.push(state);
  else if (member) ctx.state.members[member].dire.push(state);
  else return;
  ctx.applied.push({ kind: 'dire', dire: id, ...(member && { member }) });
};

const cure = (
  ctx: Context,
  what: DireId | 'body' | 'wounds' | 'ailments' | 'all',
  ids: string[],
) => {
  if (what === 'all' || (COMPANY_DIRE as readonly string[]).includes(what)) {
    const removed = ctx.state.companyStates.filter(
      (d) => what === 'all' || d.id === what,
    );
    ctx.state.companyStates = ctx.state.companyStates.filter(
      (d) => !removed.includes(d),
    );
    for (const d of removed) ctx.applied.push({ kind: 'cure', dire: d.id });
    if (what !== 'all') return;
  }
  for (const id of ids) {
    const m = ctx.state.members[id];
    const dire = m.dire.filter(
      (d) =>
        what === 'all' ||
        d.id === what ||
        (what === 'body' && d.family === 'body'),
    );
    m.dire = m.dire.filter((d) => !dire.includes(d));
    for (const d of dire) {
      ctx.applied.push({ kind: 'cure', dire: d.id, member: id });
    }
    if (what === 'all' || what === 'wounds' || what === 'body') {
      for (const w of m.wounds) {
        ctx.applied.push({ kind: 'cure', wound: w, member: id });
      }
      m.wounds = [];
    }
    if (what === 'all' || what === 'ailments' || what === 'body') {
      for (const a of m.ailments) {
        ctx.applied.push({ kind: 'cure', ailment: a.id, member: id });
      }
      m.ailments = [];
    }
  }
};

/** Spec 020 stage 4: the sworn enemy lets the grudge go (and the company is no longer anyone's sworn enemy). */
const makeAmends = (ctx: Context) => {
  const sworn = ctx.state.sworn;
  if (!sworn) return;
  delete ctx.state.sworn;
  cure(ctx, 'swornEnemy', []);
  ctx.applied.push({ kind: 'amends', by: sworn.by });
};

/**
 * Spec 020 stage 4, after a scene's effects (rules ≥ 4): a `swornEnemy` gained gets a face (the scene's side
 * character, else whoever the scene names), a cure of it is amends; a hostage freed on a success.
 */
const adversaryAfter = (
  ctx: Context,
  situation: Situation,
  outcome: Outcome,
): Partial<Entry> => {
  const { state, campaign } = ctx;
  if (!hasAdversary(campaign, state.arc)) return {};
  const extra: Partial<Entry> = {};
  const gained = ctx.applied.some(
    (e) => e.kind === 'dire' && e.dire === 'swornEnemy',
  );
  const by = ctx.cast ? `cast:${ctx.cast}` : situation.swornBy;
  if (gained && by) {
    state.sworn = { by, since: state.index };
    ctx.applied.push({ kind: 'sworn', by });
    extra.swornBy = by;
  }
  const cured = ctx.applied.some(
    (e) => e.kind === 'cure' && e.dire === 'swornEnemy',
  );
  if (cured && state.sworn) {
    const was = state.sworn.by;
    delete state.sworn;
    ctx.applied.push({ kind: 'amends', by: was });
  }
  if (
    situation.when?.move === 'hostage' &&
    (outcome === 'success' || outcome === 'critical-success')
  ) {
    delete state.hostage;
  }
  return extra;
};

/** Stage 2: the clues that counted in a roll (`clue:<kind>` sources), as entry ids to tell after it. */
const knewOf = (
  campaign: Campaign,
  state: CampaignState,
  view: OptionView,
): { knew?: string[] } => {
  const kinds = view.modifiers
    .filter((m) => m.source.startsWith('clue:'))
    .map((m) => m.source.slice(5));
  if (!kinds.length) return {};
  const knew = cluesFor(campaign, state.arc)
    .filter((c) => kinds.includes(c.kind))
    .map((c) => c.id);
  return knew.length ? { knew } : {};
};

const applyEffect = (ctx: Context, effect: Effect) => {
  const { state } = ctx;
  // A content fix kept off newer arcs: the effect only holds under older rules.
  const until = (effect as { until?: number }).until;
  if (until !== undefined && rulesOf(ctx.campaign, state.arc) >= until) return;
  if (isMarkEffect(effect)) {
    applyMarkEffect(ctx, effect);
  } else if ('castFate' in effect) {
    // Spec 024 (rules ≥ 28): what a showdown leaves of its side character.
    if (ctx.cast && hasRivalEndings(state)) {
      const fate = settleCast(state, ctx.campaign, ctx.cast, effect.castFate);
      ctx.applied.push({ kind: 'castFate', cast: ctx.cast, fate });
    }
  } else if ('grievance' in effect) {
    // Spec 024: a wrong the scene's side character will remember (rules ≥ 27; read after the outcome).
    if (ctx.cast && hasStoryRivals(state))
      (ctx.grievances ??= []).push({ why: effect.why, by: effect.grievance });
  } else if ('regard' in effect) {
    // Spec 021 stage 5: a people, faction or ruler sees the company differently.
    ctx.applied.push(
      ...applyRegard(
        ctx.campaign,
        state,
        effect.regard,
        state.situation?.faction,
      ),
    );
  } else if ('ruler' in effect) {
    ctx.applied.push(...fallRuler(ctx.campaign, state));
  } else if ('sneak' in effect) {
    applySneak(ctx, effect);
  } else if ('arrest' in effect) {
    applyArrest(ctx, effect.arrest);
  } else if ('lieutenant' in effect) {
    // Spec 020 stage 4: what became of the scene's lieutenant (first sight only for `met`).
    const id = ctx.lieutenant;
    if (!id) return;
    const was = state.lieutenants[id] ?? 'unmet';
    if (effect.lieutenant === 'met' && was !== 'unmet') return;
    if (was === 'beaten') return;
    state.lieutenants[id] = effect.lieutenant;
    ctx.applied.push({
      kind: 'lieutenant',
      lieutenant: id,
      fate: effect.lieutenant,
    });
    // Spec 023 stage 3: a lieutenant beaten or spared may let slip who they really serve.
    if (effect.lieutenant === 'beaten' || effect.lieutenant === 'spared')
      handHint(ctx, 'lieutenant');
  } else if ('amends' in effect) {
    makeAmends(ctx);
  } else if ('recover' in effect) {
    recover(ctx);
  } else if ('rescue' in effect) {
    rescue(ctx);
  } else if ('affliction' in effect) {
    // Spec 021 stage 4: an affliction comes (or deepens) on the actor or the other.
    if (!hasAfflictions(ctx.campaign, state.arc)) return;
    const member = effect.who === 'other' ? ctx.other : ctx.actor;
    if (member) afflict(ctx, member, effect.affliction, 'effect');
  } else if ('discontent' in effect) {
    // Spec 023 stage 2: hidden, never told.
    for (const id of targets(ctx, effect.who ?? 'actor')) {
      const m = state.members[id];
      if (m) m.discontent = Math.max(0, m.discontent + effect.discontent);
    }
  } else if ('overcome' in effect && state.situation?.camp) {
    // Spec 023 stage 2: a talk by the fire eases what one of the pair carries (the one confiding first).
    if (!hasAfflictions(ctx.campaign, state.arc)) return;
    for (const member of [ctx.other, ctx.actor]) {
      const kind =
        member &&
        afflictionsOf(state, member).find(
          (a) => afflictionKind(a.kind)?.overcome,
        )?.kind;
      if (!member || !kind) continue;
      const done = easeAffliction(state, member, kind, state.index);
      if (done) ctx.applied.push(done);
      break;
    }
  } else if ('overcome' in effect) {
    // The scene's affliction eases, or lets go of its bearer.
    const wanted = state.situation
      ? situationOf(state.situation.id)?.when?.affliction
      : undefined;
    const member = ctx.actor;
    const kind = wanted && member && sceneAffliction(state, member, wanted);
    if (!kind || !hasAfflictions(ctx.campaign, state.arc)) return;
    const done = easeAffliction(state, member, kind, state.index);
    if (done) ctx.applied.push(done);
  } else if ('thread' in effect) {
    moveQuest(ctx, effect.thread);
  } else if ('clue' in effect) {
    // Stage 2: something learned about the adversary (nothing in arcs without clues).
    const clue = revealClue(ctx.campaign, state, effect.clue);
    if (clue) {
      ctx.applied.push({ kind: 'clue', clue });
      ctx.announced.push('clue');
      handHint(ctx, 'clue');
    }
  } else if ('gold' in effect) {
    const value = Math.max(-state.gold, effect.gold);
    state.gold += value;
    if (value) ctx.applied.push({ kind: 'gold', value });
  } else if ('supplies' in effect) {
    const next = Math.max(0, state.supplies + effect.supplies);
    if (next !== state.supplies) {
      ctx.applied.push({ kind: 'supplies', value: next - state.supplies });
    }
    state.supplies = next;
    if (effect.supplies > 0) eat(ctx);
  } else if ('days' in effect) {
    if (effect.days > 0) {
      ctx.applied.push({ kind: 'days', value: effect.days });
      passDays(ctx, effect.days);
    }
  } else if ('attitude' in effect) {
    changeAttitude(ctx, effect.attitude);
  } else if ('mood' in effect) {
    // Spec 022 stage 2: told by the other's next line, never as a number.
    const current = state.situation;
    if (current?.mood !== undefined) {
      current.mood = clampMood(current.mood + effect.mood);
    }
  } else if ('villain' in effect) {
    state.villainBonus += effect.villain;
    advanceVillain(ctx);
  } else if ('reputation' in effect) {
    const next = Math.max(
      -5,
      Math.min(5, state.reputation + effect.reputation),
    );
    if (next !== state.reputation) {
      ctx.applied.push({ kind: 'reputation', value: next - state.reputation });
    }
    state.reputation = next;
  } else if ('item' in effect) {
    const [id] = targets(ctx, 'actor').concat(freeMembers(state));
    if (id && ITEMS.has(effect.item)) {
      state.members[id].items.push(effect.item);
      ctx.applied.push({ kind: 'item', item: effect.item, member: id });
    }
  } else if ('loseItem' in effect) {
    const owners = freeMembers(state).filter((id) =>
      effect.loseItem === 'random'
        ? state.members[id].items.length > 0
        : state.members[id].items.includes(effect.loseItem),
    );
    const owner =
      ctx.actor && owners.includes(ctx.actor) ? ctx.actor : owners[0];
    if (!owner) return;
    const items = state.members[owner].items;
    const index =
      effect.loseItem === 'random'
        ? ctx.random.int(items.length)
        : items.indexOf(effect.loseItem);
    const [lost] = items.splice(index, 1);
    forgetUpgrade(state.members[owner], lost);
    ctx.applied.push({ kind: 'loseItem', item: lost, member: owner });
  } else if ('wound' in effect) {
    for (const id of targets(ctx, effect.who)) {
      const m = state.members[id];
      if (m.wounds.includes(effect.wound)) continue;
      m.wounds.push(effect.wound);
      ctx.applied.push({ kind: 'wound', wound: effect.wound, member: id });
    }
  } else if ('ailment' in effect) {
    for (const id of targets(ctx, effect.who)) {
      addAilment(ctx, id, effect.ailment);
    }
  } else if ('fatigue' in effect) {
    for (const id of targets(ctx, effect.who)) tire(ctx, id, effect.fatigue);
  } else if ('dire' in effect) {
    if (COMPANY_DIRE.includes(effect.dire)) setDire(ctx, effect.dire);
    else
      for (const id of targets(ctx, effect.who)) setDire(ctx, effect.dire, id);
  } else if ('cure' in effect) {
    cure(ctx, effect.cure, targets(ctx, effect.who));
  } else if ('rest' in effect) {
    for (const id of freeMembers(state)) {
      const m = state.members[id];
      const wound = m.wounds.shift();
      if (wound) ctx.applied.push({ kind: 'cure', wound, member: id });
      for (const a of m.ailments) {
        ctx.applied.push({ kind: 'cure', ailment: a.id, member: id });
      }
      m.ailments = [];
      m.fatigue = 0;
    }
  } else if ('rumour' in effect) {
    if (!state.rumours.includes(effect.rumour)) {
      state.rumours.push(effect.rumour);
      placeRumour(state, ctx.campaign, effect.rumour);
    }
  } else if ('hint' in effect) {
    giveHint(ctx, effect.hint);
  } else if ('reveal' in effect) {
    for (const id of targets(ctx, effect.reveal)) {
      if (state.revealed.includes(id)) continue;
      state.revealed.push(id);
      ctx.applied.push({ kind: 'reveal', member: id });
      // Spec 023 stage 2: a secret told by the fire wakes or moves the quest of that past.
      const thread = state.situation?.camp ? threadOf(state, id) : undefined;
      if (thread?.kind === 'past' && hasCamp(ctx.campaign, state.arc)) {
        if (thread.state === 'dormant') moveQuest({ ...ctx, actor: id }, 'met');
        else if (thread.state === 'open')
          moveQuest({ ...ctx, actor: id }, 'advanced');
      }
    }
  } else if ('death' in effect) {
    for (const id of targets(ctx, effect.death)) kill(ctx, id);
  } else if ('flag' in effect) {
    if (!state.flags.includes(effect.flag)) {
      state.flags.push(effect.flag);
      ctx.applied.push({ kind: 'flag', flag: effect.flag });
    }
  } else if ('pressure' in effect) {
    if (state.situation) {
      state.situation.pressure =
        (state.situation.pressure ?? 0) + effect.pressure;
    }
  } else if ('outOfFight' in effect) {
    if (state.situation?.out) {
      for (const id of targets(ctx, effect.outOfFight)) {
        if (state.situation.out.includes(id)) continue;
        state.situation.out.push(id);
        ctx.applied.push({ kind: 'outOfFight', member: id });
      }
    }
  } else if ('recruit' in effect) {
    const recruit = ctx.other;
    if (recruit && !state.members[recruit] && state.situation) {
      state.offer = {
        member: recruit,
        situationId: state.situation.id,
        ...(state.situation.inTown && { inTown: true }),
      };
    }
  } else if ('leave' in effect) {
    for (const id of targets(ctx, effect.leave)) {
      depart(ctx, id, effect.betrayed);
    }
  } else if ('away' in effect) {
    for (const id of targets(ctx, effect.away)) {
      // Someone always stays with the company.
      if (freeMembers(state).length < 2) break;
      state.members[id].status = 'away';
      state.members[id].awayUntil = state.situations + effect.turns;
      ctx.applied.push({ kind: 'away', member: id });
    }
  } else if ('bond' in effect) {
    const actor = ctx.actor;
    if (!actor) return;
    const named =
      ctx.other && state.situation && NAMES_OTHER.has(state.situation.id)
        ? [ctx.other]
        : freeMembers(state).filter((id) => id !== actor);
    for (const id of named) {
      if (!state.members[id]) continue;
      const value = addBond(state, actor, id, effect.bond);
      if (value)
        ctx.applied.push({ kind: 'bond', member: actor, other: id, value });
    }
  }
};

/** Spec 020 stage 5: a mark made or settled; loans and repayments move gold, the narrator tells omens and rivals. */
const applyMarkEffect = (ctx: Context, effect: MarkEffect) => {
  const { state } = ctx;
  const { applied, gold } = applyMark(state, ctx.campaign, effect, {
    actor: ctx.actor,
    other: ctx.other,
    creditor: state.situation?.creditor,
    rival: state.situation?.rival,
    situationId: state.situation?.id,
  });
  ctx.applied.push(...applied);
  // Spec 021 stage 5: in a town of one people, its people remember too.
  if ('standing' in effect && applied.some((a) => a.kind === 'standing')) {
    ctx.applied.push(...echoStanding(ctx.campaign, state, effect.standing));
  }
  if (gold) applyEffect(ctx, { gold });
  for (const done of applied) {
    if (done.kind === 'omen' && !done.fulfilled)
      ctx.announced.push(['omen', undefined, { omen: done.omen }]);
    if (done.kind === 'rival' && done.fortune === 'ahead')
      ctx.announced.push(['rival-ahead', undefined, { rival: done.rival }]);
  }
};

/** The scene's side character warms up or cools down (stage 5), within −3..+3. */
const changeAttitude = (ctx: Context, by: number) => {
  const cast = ctx.cast;
  if (!cast || !by) return;
  const before = ctx.state.attitudes[cast] ?? 0;
  const value = Math.max(-3, Math.min(3, before + by));
  if (value === before) return;
  ctx.state.attitudes[cast] = value;
  ctx.applied.push({ kind: 'attitude', cast, value, by: value - before });
};

// --- Costs of failure (spec 021 stage 3, research R4) ----------------------------

type CostPlan = {
  kind: CostKind;
  heavy: boolean;
  item?: { member: string; item: string };
  cast?: string;
  creditor?: string;
};

/** The side character a cost to an ally falls on: the scene's, else the friendliest one met in this arc. */
const allyTarget = (state: CampaignState, cast: string | undefined) => {
  const ok = (id: string) =>
    (state.attitudes[id] ?? 0) > -3 && id !== state.hostage;
  if (cast && ok(cast)) return cast;
  return Object.keys(state.lastSeen)
    .filter((id) => id.startsWith(`c${state.arc}-`) && ok(id))
    .sort(
      (a, b) =>
        (state.attitudes[b] ?? 0) - (state.attitudes[a] ?? 0) ||
        a.localeCompare(b),
    )[0];
};

/**
 * What this outcome costs, if anything: the kind comes from the option, the situation or its kind; an item cost with
 * an empty bag takes gold, with an empty purse the company's name; a cost to an ally with nobody met does too.
 */
const planCost = (
  ctx: Context,
  situation: Situation,
  option: SceneOption,
  outcome: Outcome,
  creditor: string | undefined,
): CostPlan | undefined => {
  const { state, campaign } = ctx;
  const random = costStream(campaign, state);
  // Rules 8 had a threshold (heavy from the third failure in a row); later rules only raise chances.
  const wanted = (
    hasGradedCosts(campaign, state.arc) ? gradedCostWanted : costWanted
  )(random, outcome, leftAMark(ctx.applied), failureRun(state, outcome));
  if (!wanted) return undefined;
  const { heavy } = wanted;
  let kind = random.pick(
    costKindsOf(
      situation,
      option,
      hasPlaytestFixes(campaign, state.arc),
      !!ctx.cast,
    ),
  );
  if (ITEM_COSTS[kind]) {
    const item = itemToLose(state, random, ctx.actor, heavy);
    if (item) return { kind, heavy, item };
    if (state.gold > 0) return { kind, heavy };
    kind = 'name';
  }
  if (kind === 'ally') {
    const cast = allyTarget(state, ctx.cast);
    if (cast) return { kind, heavy, cast };
    kind = 'name';
  }
  if (kind === 'debt') {
    const person =
      creditor ??
      (ctx.cast
        ? `cast:${ctx.cast}`
        : `creditor:${random.pick(CAMPAIGN.creditors)}`);
    return { kind, heavy, creditor: person };
  }
  return { kind, heavy };
};

/** Applies a cost; returns what the entry tells of it. */
const applyCost = (
  ctx: Context,
  plan: CostPlan,
): NonNullable<Entry['cost']> => {
  const { state } = ctx;
  const { kind, heavy } = plan;
  const how = ITEM_COSTS[kind];
  if (how) {
    if (!plan.item) {
      applyEffect(ctx, { gold: -goldLoss(heavy) });
      return { kind, heavy };
    }
    const { member, item } = plan.item;
    const items = state.members[member].items;
    const at = items.indexOf(item);
    if (at >= 0) items.splice(at, 1);
    forgetUpgrade(state.members[member], item);
    const by =
      kind === 'theft' || kind === 'seizure'
        ? ctx.cast
          ? `cast:${ctx.cast}`
          : townKey(state)
        : undefined;
    state.lost.push({
      item,
      member,
      how,
      ...(by && { by }),
      arc: state.arc,
    });
    ctx.applied.push({ kind: 'lost', item, member, how });
    return { kind, heavy, item, how };
  }
  if (kind === 'ally') {
    changeAttitude({ ...ctx, cast: plan.cast }, heavy ? -3 : -1);
    return { kind, heavy, ...(plan.cast && { cast: plan.cast }) };
  }
  if (kind === 'debt' && plan.creditor) {
    const size = heavy ? 'heavy' : 'small';
    state.marks.debts.push({
      creditor: plan.creditor,
      size,
      arc: state.arc,
      state: 'open',
    });
    ctx.applied.push({
      kind: 'debt',
      creditor: plan.creditor,
      size,
      state: 'open',
    });
    return { kind, heavy, creditor: plan.creditor };
  }
  // The company's name: in a town, the town's welcome; elsewhere, its reputation. Rules ≥ 26: the welcome moves one
  // step, and a heavy cost reaches the company's name too (maintainer feedback: one failure closed a whole town).
  if (townKey(state) && hasLeadingRumours(ctx.campaign, state.arc)) {
    applyEffect(ctx, { standing: -1 });
    if (heavy) applyEffect(ctx, { reputation: -1 });
  } else if (townKey(state)) applyEffect(ctx, { standing: heavy ? -2 : -1 });
  else applyEffect(ctx, { reputation: heavy ? -2 : -1 });
  return { kind: 'name', heavy };
};

/** A lost item comes back (the most recent one), to its owner or whoever has room. */
const recover = (ctx: Context) => {
  const { state } = ctx;
  const loss = unrecovered(state, hasPlaytestFixes(ctx.campaign, state.arc)).at(
    -1,
  );
  if (!loss) return;
  loss.recovered = true;
  const free = freeMembers(state);
  const member = [loss.member, ...free].find(
    (id) =>
      state.members[id]?.status === 'free' &&
      state.members[id].items.length < T.maxItems,
  );
  if (!member) return;
  state.members[member].items.push(loss.item);
  ctx.applied.push({ kind: 'recovered', item: loss.item, member });
};

/** Spec 022 stage 4: the captive a rescue scene names comes back, maybe with a lasting injury. */
const rescue = (ctx: Context) => {
  const { state, campaign } = ctx;
  const id = ctx.other;
  const m = id ? state.members[id] : undefined;
  if (!id || !m || m.status !== 'captured') return;
  m.status = 'free';
  delete m.captiveSince;
  ctx.applied.push({ kind: 'rescued', member: id });
  const random = createRandom(`${campaign.seed}:rescue:${state.index}`);
  if (random.next() < (T.defeat?.rescueInjury ?? 0)) {
    const done = injure(state, id, random.pick(INJURIES), 'rescue');
    if (done) ctx.applied.push(done);
  }
};

/** Spec 022 stage 4: a lost confrontation's price, drawn for each free member and for the company. */
const harshDefeat = (ctx: Context) => {
  const { state, campaign } = ctx;
  const plan = defeatPlan(campaign, state);
  for (const { member, kind, injury } of plan.members) {
    const m = state.members[member];
    if (kind === 'death') kill(ctx, member);
    else if (kind === 'capture') {
      m.status = 'captured';
      m.captiveSince = state.arc;
      delete m.awayUntil;
      if (state.betrayer === member) state.betrayer = undefined;
      ctx.applied.push({ kind: 'captured', member });
    } else if (injury) {
      const done = injure(state, member, injury, 'defeat');
      if (done) ctx.applied.push(done);
    }
  }
  if (plan.loss) {
    const random = createRandom(`${campaign.seed}:defeat:${state.arc}:loss`);
    const item = itemToLose(state, random, undefined, false);
    if (item) applyCost(ctx, { kind: 'seizure', heavy: false, item });
  }
  if (plan.ally) {
    const cast = allyTarget(state, undefined);
    if (cast) applyCost(ctx, { kind: 'ally', heavy: false, cast });
  }
};

const tollDecision = (toll: Toll): Decision => ({
  kind: 'toll',
  toll,
  options: ['pay', 'yield'].map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
    ...(id === 'pay' && { price: toll.price }),
  })),
});

/** A skill grows (stage 4): never past `base + progressCeiling`, nor `skillMax`. */
const grow = (ctx: Context, id: string, skill: Skill, by: number) => {
  const m = ctx.state.members[id];
  const ceiling = Math.min(
    T.skillMax,
    (m.base?.[skill] ?? m.skills.values[skill]) + T.progressCeiling,
  );
  const before = m.skills.values[skill];
  const after = Math.max(before, Math.min(ceiling, before + by));
  if (after === before) return;
  m.skills.values[skill] = after;
  ctx.applied.push({
    kind: 'progress',
    member: id,
    skill,
    value: after - before,
  });
};

/**
 * Alignment clashes (research R10): members with a part the option offends disapprove. Their hidden discontent
 * fills by a hidden 1–3; once past their hidden tolerance, a clash may break them: the evil plan a betrayal, the
 * others leave. Nothing of it is shown, only the protest.
 */
const clash = (ctx: Context, option: SceneOption) => {
  const { state, campaign, actor } = ctx;
  if (!option.clashes?.length || !actor) return;
  const seed = campaign.seed;
  for (const id of freeMembers(state)) {
    if (id === actor) continue;
    const character = characterOf(campaign, id);
    if (!character) continue;
    const parts = partsOf(character.alignment);
    if (!option.clashes.some((p) => parts.includes(p))) continue;
    ctx.applied.push({ kind: 'offended', member: id });
    addBond(state, actor, id, -1);
    const m = state.members[id];
    m.discontent +=
      T.clashMin +
      createRandom(`${seed}:clash:${state.index}:${id}`).int(
        T.clashMax - T.clashMin + 1,
      );
    if (m.discontent < m.tolerance) continue;
    if (
      createRandom(`${seed}:break:${state.index}:${id}`).next() >= T.breakChance
    ) {
      continue;
    }
    if (parts.includes('evil')) {
      state.betrayer ??= id;
    } else if (freeMembers(state).length > 1) {
      depart(ctx, id);
    }
  }
};

const tire = (ctx: Context, id: string, by: number) => {
  const m = ctx.state.members[id];
  const next = Math.max(0, Math.min(5, m.fatigue + by));
  if (next !== m.fatigue) {
    ctx.applied.push({ kind: 'fatigue', member: id, value: next - m.fatigue });
  }
  m.fatigue = next;
};

/** Applies effects outside a roll (later stages: services; tests). */
export const applyEffects = (
  state: CampaignState,
  campaign: Campaign,
  effects: Effect[],
  named: { actor?: string; other?: string; cast?: string } = {},
): AppliedEffect[] => {
  const ctx: Context = {
    ...contextFor(state, campaign, 'effects'),
    ...named,
  };
  for (const effect of effects) applyEffect(ctx, effect);
  flush(ctx);
  return ctx.applied;
};

/** Ailments pass with time. */
const expire = (state: CampaignState) => {
  for (const id of state.order) {
    const m = state.members[id];
    m.ailments = m.ailments.filter((a) => a.until > state.clock);
  }
};

/** An arc's end: set out again or retire; the last arc against the hand only ends the campaign. */
const arcEndDecision = (ending: ArcEnding, final = false): Decision => ({
  kind: 'arcEnd',
  ending,
  options: (final ? ['end'] : ['next', 'retire']).map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

const endingOf = (state: CampaignState, result: Result, outcome: Outcome) => {
  const told: ArcEnding =
    result.ending ??
    (outcome === 'critical-failure'
      ? 'defeat'
      : outcome === 'failure'
        ? 'bittersweet'
        : 'victory');
  // A victory paid with a life is bittersweet.
  const lost = state.log.some((e) => e.effects.some((x) => x.kind === 'death'));
  return told === 'victory' && lost ? 'bittersweet' : told;
};

/** Nobody is left free: the campaign is over. */
const overIfNobody = (state: CampaignState) => {
  if (freeMembers(state).length) return false;
  state.ending = 'gameover';
  state.situation = undefined;
  state.pending = undefined;
  return true;
};

/** Whether a crossroads comes before the next situation (R8). */
const crossroadsNow = (state: CampaignState, campaign: Campaign) =>
  state.turn > 0 &&
  stageAt(state, campaign.seed) !== 'climax' &&
  createRandom(`${campaign.seed}:road:${state.arc}:${state.turn}`).next() <
    T.crossroadsChance;

/** 2–3 destinations of distinct kinds, sometimes a known place, and a camp when tired (R8). */
export const crossroadsFor = (
  state: CampaignState,
  campaign: Campaign,
): Decision => {
  const random = createRandom(
    `${campaign.seed}:road:${state.arc}:${state.turn}:ways`,
  );
  const count = 2 + random.int(2);
  const places: { place: Place; known: boolean }[] = [];
  const known = state.places.filter((p) => !samePlace(p, state.place));
  if (known.length && random.next() < 1 / 3) {
    places.push({ place: random.pick(known), known: true });
  }
  const kinds = PLACE_KINDS.filter(
    (k) => !places.some((p) => p.place.kind === k),
  );
  while (places.length < count) {
    const kind = random.pick(kinds);
    kinds.splice(kinds.indexOf(kind), 1);
    places.push({
      place: newPlace(state, random, kind, rulesOf(campaign, state.arc)),
      known: false,
    });
  }
  // Rules ≥ 26: a rumour heard points one road to where it leads (in place of the road of that kind, else the last).
  const rumour = leadingRumour(state, campaign);
  const rumoured = rumour ? state.rumourPlaces![rumour] : undefined;
  if (rumoured && !places.some((p) => samePlace(p.place, rumoured))) {
    const same = places.findIndex((p) => p.place.kind === rumoured.kind);
    places[same >= 0 ? same : places.length - 1] = {
      place: rumoured,
      known: state.places.some((p) => samePlace(p, rumoured)),
    };
  }
  places.sort(
    (a, b) =>
      PLACE_KINDS.indexOf(a.place.kind) - PLACE_KINDS.indexOf(b.place.kind),
  );
  // A cart bought at the stables shortens the next road (stage 3), a map the wild ones (stage 4).
  const cart = state.flags.includes('cart') ? T.cartDays : 0;
  const pathfinder = companyHas(state, 'pathfinder');
  const options: OptionView[] = places.map((destination, index) => {
    const data = CAMPAIGN.places[destination.place.kind];
    const [min, max] = data.travel;
    const days = min + random.int(max - min + 1);
    const wild = ['forest', 'mountain', 'marsh'].includes(
      destination.place.kind,
    );
    const saved = cart + (pathfinder && wild ? 1 : 0);
    return {
      index,
      id: destination.place.kind,
      destination,
      ...(rumoured &&
        samePlace(destination.place, rumoured) && { rumour: rumour! }),
      // Spec 020 stage 5: a limp slows the company on wild roads.
      cost: {
        days:
          Math.max(1, days - saved) + limpDays(state, destination.place.kind),
      },
      danger: data.danger,
      modifiers: [],
      available: true,
    };
  });
  const tired = freeMembers(state).some((id) => state.members[id].fatigue >= 2);
  if (tired) {
    options.push({
      index: options.length,
      id: 'camp',
      cost: { days: 1 },
      modifiers: [],
      available: true,
    });
  }
  return { kind: 'crossroads', options };
};

const finishSituation = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  result: Result,
  outcome: Outcome,
  /** Spec 021 stage 2: how the duel ended, when the confrontation was one. */
  end?: DuelEnd,
) => {
  state.situation = undefined;
  // Errands are told on the way out of a town, outside the arc's count (stage 4); so are personal quest scenes.
  if (situation.kind !== 'errand' && !situation.when?.thread) state.turn += 1;
  state.situations += 1;
  // The betrayer's scene is over, whatever happened.
  if (situation.when?.betrayer) state.betrayer = undefined;
  // A situation takes its time (R7).
  const ctx = contextFor(state, campaign, 'day');
  passDays(ctx, T.situationDays);
  // Those sent away come back (stage 4).
  for (const id of state.order) {
    const m = state.members[id];
    if (
      m.status === 'away' &&
      m.awayUntil !== undefined &&
      m.awayUntil <= state.situations
    ) {
      m.status = 'free';
      delete m.awayUntil;
      ctx.applied.push({ kind: 'rejoined', member: id });
      ctx.announced.push(['rejoin', id]);
    }
  }
  flush(ctx);
  if (overIfNobody(state)) return;
  // Spec 021 stage 1: the scene counts for the arc's pace (errands are told outside it). Spec 023: so are personal
  // quest scenes, which never take the hunt's place.
  const pace = state.pace;
  if (
    pace &&
    situation.kind !== 'errand' &&
    !isClimax(situation) &&
    !situation.when?.thread
  ) {
    const entry = state.log.findLast((e) => e.kind === 'situation');
    if (entry)
      notePace(
        pace,
        campaign,
        state,
        entry,
        // Rules 31: going after a lost item is a detour too; the adversary's trail does not grow colder for it.
        situation.aside ||
          (!!situation.when?.lost && hasPlaytestFixes(campaign, state.arc)),
      );
    tellScheme(state, campaign);
  }
  if (isClimax(situation)) {
    let ending = end
      ? duelEnding(state, campaign, end, outcome)
      : endingWithClues(
          endingOf(state, result, outcome),
          outcome,
          campaign,
          state,
        );
    let fate = end?.fate;
    // Spec 024 (rules ≥ 28): against the rival company, the adversary's fate was already sealed.
    if (state.rivalLair?.outcome === 'won') {
      ({ ending, fate } = prizeEnd(ending, state.rivalLair.fate));
    }
    state.endings[state.arc] = ending;
    closeArc(state, campaign, ending, fate);
    state.duel = undefined;
    // Spec 022 stage 4: a defeat may have left nobody standing.
    if (overIfNobody(state)) return;
    state.pending = arcEndDecision(ending, isFinalArc(campaign, state.arc));
    return;
  }
  if (pace) {
    // Spec 023: a personal quest's scene leaves the hunt where it was.
    if (!situation.when?.thread && pacedTurn(state, campaign)) return;
  } else if (state.act) {
    // Spec 020: the act is over: a night's vigil, then the next act.
    const act = actAt(
      state.turn,
      actPlan(campaign.seed, state.arc, state.length, state.prepared),
    );
    if (act !== state.act) {
      // Stage 2: before the confrontation, the point of no return.
      if (act === 'confrontation' && rulesOf(campaign, state.arc) >= 2) {
        state.pending = noReturnDecision(state);
        announce(state, 'noReturn');
        return;
      }
      beginVigil(state, campaign, act);
      return;
    }
  }
  // Spec 023: a personal quest's scene does not count as a turn, so it leaves the road's draw to the next scene.
  if (!situation.when?.thread && crossroadsNow(state, campaign)) {
    state.pending = crossroadsFor(state, campaign);
    return;
  }
  drawSituation(state, campaign);
};

/** Spec 021 stage 1: the scheme's new stages are told; at its second stage, the twist is due. */
const tellScheme = (state: CampaignState, campaign: Campaign) => {
  const pace = state.pace;
  if (!pace || !hasAdversary(campaign, state.arc)) return;
  const before = pace.scheme;
  if (!raiseScheme(pace, state)) return;
  for (let stage = before + 1; stage <= Math.min(2, pace.scheme); stage++) {
    if (stage === 2) state.twistDue = true;
    announce(state, 'scheme', [], undefined, undefined, {
      act: stage === 1 ? 'hunt' : 'confrontation',
    });
  }
};

/**
 * Spec 021 stage 1: after a scene of a paced arc, the lead may give way to the hunt, the company may strike, the scheme
 * may force the confrontation, or the trail may go cold. Returns whether the turn was taken.
 */
const pacedTurn = (state: CampaignState, campaign: Campaign) => {
  const pace = state.pace!;
  const step = paceStep(campaign, state);
  if (step === 'hunt') {
    beginVigil(state, campaign, 'hunt');
    return true;
  }
  if (step === 'strikeOffer') {
    pace.offered = pace.scenes;
    state.pending = noReturnDecision(state);
    announce(state, 'noReturn');
    return true;
  }
  if (step === 'forced') {
    pace.scheme = 3;
    announce(state, 'scheme-complete');
    beginVigil(state, campaign, 'confrontation');
    return true;
  }
  if (step === 'cold') {
    state.endings[state.arc] = 'cold';
    closeArc(state, campaign, 'cold');
    announce(state, 'trail-cold');
    state.pending = arcEndDecision('cold', isFinalArc(campaign, state.arc));
    return true;
  }
  return false;
};

/**
 * An arc's end (stage 4): a victory raises everyone's most used skill and soothes the hidden gauges a little more;
 * any end soothes them by one. The growth shows on the arc's last entry.
 */
const closeArc = (
  state: CampaignState,
  campaign: Campaign,
  ending: ArcEnding,
  /** Spec 021 stage 2: the fate a duel gave the adversary. */
  told?: VillainFate,
) => {
  const last = state.log.at(-1);
  const ctx = contextFor(state, campaign, 'arcEnd');
  // Spec 022 stage 4: a lost confrontation may kill, take captives, scar, strip and estrange.
  if (ending === 'defeat' && hasHarshDefeats(campaign, state.arc)) {
    harshDefeat(ctx);
  }
  // What the arc's end leaves (records and epilogues, stage 5).
  const present = state.order.filter((id) =>
    ['free', 'away', 'captured'].includes(state.members[id].status),
  );
  const fate = !hasAdversary(campaign, state.arc)
    ? undefined
    : told
      ? told
      : ending === 'victory'
        ? ('beaten' as const)
        : ending === 'cold'
          ? ('escaped' as const)
          : (fateOfEntry(
              state.log.findLast((e) => e.kind === 'situation' && !e.inTown),
            ) ?? 'escaped');
  state.arcEnds.push({
    arc: state.arc,
    ending,
    ...(fate && { fate }),
    ...(state.rivalLair?.outcome === 'won' && { rivals: true as const }),
    free: freeMembers(state),
    present,
    wounds: Object.fromEntries(
      present
        .filter((id) => state.members[id].wounds.length)
        .map((id) => [id, [...new Set(state.members[id].wounds)]]),
    ),
  });
  for (const id of freeMembers(state)) {
    const m = state.members[id];
    let soothe = 1;
    if (ending === 'victory') {
      soothe += createRandom(`${campaign.seed}:soothe:${state.arc}:${id}`).int(
        T.sootheMax + 1,
      );
      const used = Object.entries(state.used[id] ?? {}) as [Skill, number][];
      used.sort(
        (a, b) => b[1] - a[1] || m.skills.values[b[0]] - m.skills.values[a[0]],
      );
      if (used.length) grow(ctx, id, used[0][0], T.victoryProgress);
    }
    m.discontent = Math.max(0, m.discontent - soothe);
  }
  // Spec 021 stage 4: a lost confrontation may haunt someone's sleep.
  if (ending === 'defeat' && hasAfflictions(campaign, state.arc)) {
    nightmares(
      ctx,
      createRandom(`${campaign.seed}:affliction:${state.arc}:defeat`),
    );
  }
  lairTownReacts(ctx, ending);
  // Spec 024 (rules ≥ 28): the last fight against the rival company decides its fortune.
  prizeSettled(ctx, ending);
  captivesSettled(ctx, ending);
  // Spec 023 stage 3: a beaten villain may leave a trace of whoever stood behind it.
  if (ending === 'victory' || (fate && foeFateOf(fate) === 'beaten')) {
    handHint(ctx, 'villain');
  }
  if (last) last.effects.push(...ctx.applied);
  flush(ctx);
  // Spec 020 stage 4: what became of the adversary decides whether it may come back.
  if (fate) {
    const foe = foeFateOf(fate);
    if (foe) state.foes[arcOf(campaign, state.arc).villainId] = foe;
  }
};

/** The road chosen at a crossroads, or a day's camp (R8). */
const resolveCrossroads = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const view = state.pending?.options[choice];
  if (!view) return false;
  const ctx = contextFor(state, campaign, 'road');
  const days = view.cost?.days ?? 0;
  const day = state.day;
  if (view.id === 'camp') applyEffect(ctx, { rest: true });
  ctx.applied.push({ kind: 'days', value: days });
  passDays(ctx, days);
  if (view.destination) {
    visit(state, view.destination.place);
    if (state.flags.includes('cart')) {
      state.flags = state.flags.filter((f) => f !== 'cart');
    }
  }
  const entry: Entry = {
    kind: 'crossroads',
    option: view.id,
    chosen: choice,
    ...(view.destination && { place: view.destination.place }),
    ...(view.destination?.known && { known: true }),
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day,
  };
  state.log.push(entry);
  state.history.push(entry);
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  expire(state);
  if (overIfNobody(state)) return true;
  // Rules ≥ 26: the place a rumour spoke of.
  if (
    view.rumour &&
    view.destination &&
    followRumour(state, campaign, view.rumour)
  )
    return true;
  // A town opens its gates (stage 3); anywhere else, the road goes on.
  if (view.destination?.place.kind === 'town') enterTown(state, campaign);
  else drawSituation(state, campaign);
  return true;
};

const resolveSituation = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const current = state.situation!;
  const situation = situationOf(current.id);
  const option = situation?.nodes[current.node]?.options[choice];
  const view = state.pending?.options[choice];
  if (!situation || !option || !view?.available) return false;
  // Spec 021 stage 2: the confrontation is a duel; its first roll is the first exchange.
  const duelMode = isDuel(campaign, state, situation);
  if (duelMode) state.duel ??= startDuel(campaign, state);
  const random = campaignDice.stream(`${campaign.seed}:roll:${state.index}`);
  const actor = view.actor;
  const others = freeMembers(state).filter((id) => id !== actor);
  // A recruit scene keeps its newcomer, who is not (yet) one of the company.
  const keepsOther =
    (!!situation.when?.recruit || !!situation.when?.captive) && !!current.other;
  const other =
    current.other &&
    current.other !== actor &&
    (keepsOther || others.includes(current.other))
      ? current.other
      : others.length
        ? random.pick(others)
        : undefined;
  const day = state.day;
  // Spec 021 stage 3: a recovery scene is about the most recent lost item.
  const lostItem = situation.when?.lost
    ? unrecovered(state, hasPlaytestFixes(campaign, state.arc)).at(-1)?.item
    : undefined;
  // Spec 020 stage 4: a sworn enemy's scene keeps who swore, even if amends are made in it.
  const foe = situation.when?.sworn ? state.sworn?.by : undefined;
  let outcome: Outcome = 'auto';
  let roll: number | undefined;
  let rolls: number[] | undefined;
  if (view.chance !== undefined) {
    const first = random.roll();
    roll = first;
    if (view.worseOfTwo) {
      const second = random.roll();
      rolls = [first, second];
      roll = Math.max(first, second);
    }
    outcome = outcomeOf(roll, view.chance);
  }
  const result = resultFor(option, outcome);
  const cast = current.cast;
  const ctx: Context = {
    state,
    campaign,
    actor,
    other,
    ...(cast && { cast }),
    ...(current.lieutenant && { lieutenant: current.lieutenant }),
    outcome,
    ...(option.skill && roll !== undefined && { skill: option.skill }),
    random,
    applied: [],
    announced: [],
  };
  if (option.cost?.gold) applyEffect(ctx, { gold: -option.cost.gold });
  if (option.cost?.supplies) {
    applyEffect(ctx, { supplies: -option.cost.supplies });
  }
  if (option.cost?.days) applyEffect(ctx, { days: option.cost.days });
  for (const effect of result.effects) applyEffect(ctx, effect);
  // Spec 022 stage 2: a side character leaves a conversation warmer or colder than it began.
  const talkNext = nextOf(result, current.mood);
  if (
    cast &&
    current.moodFrom !== undefined &&
    current.mood !== undefined &&
    current.mood !== current.moodFrom &&
    !(talkNext && situation.nodes[talkNext]) &&
    !result.effects.some((e) => 'attitude' in e)
  ) {
    changeAttitude(ctx, Math.sign(current.mood - current.moodFrom));
  }
  // Spec 023 stage 2: a talk by the fire leaves the pair closer or further apart.
  if (current.camp && !(talkNext && situation.nodes[talkNext])) {
    endCampTalk(ctx, current);
  }
  // Spec 022 stage 3: a town conversation that ends warmer or colder may move how the town sees the company.
  if (
    !cast &&
    isTownTalk(situation) &&
    hasTownTalk(campaign, state.arc) &&
    current.moodFrom !== undefined &&
    current.mood !== undefined &&
    current.mood !== current.moodFrom &&
    !(talkNext && situation.nodes[talkNext]) &&
    !result.effects.some((e) => 'regard' in e) &&
    createRandom(`${campaign.seed}:talk:regard:${state.index}`).next() <
      (T.talk.regardChance ?? 0)
  ) {
    applyEffect(ctx, {
      regard: {
        ...townTalkRegard(situation, current.faction),
        by: Math.sign(current.mood - current.moodFrom),
      },
    });
  }
  // Spec 023 stage 3: a conversation that ends warmly may tell of someone behind the villain.
  if (
    situation.talk &&
    !current.camp &&
    !(talkNext && situation.nodes[talkNext]) &&
    (current.mood ?? 0) >= 1
  ) {
    handHint(ctx, 'talk');
  }
  // Spec 022 stage 1: a chest, a cache or a search that succeeds really gives something.
  if (
    option.loot &&
    (outcome === 'success' || outcome === 'critical-success') &&
    hasLoot(campaign, state.arc) &&
    rulesOf(campaign, state.arc) >= (option.lootSince ?? 0)
  ) {
    findLoot(ctx, option.loot, outcome);
  }
  if (hasAfflictions(campaign, state.arc)) {
    afflictionsAfter(ctx, view, option, outcome, duelMode, !!rolls);
  }
  // Spec 020 stage 5: a wound taken in a critically failed fight or climb may last for good.
  if (
    outcome === 'critical-failure' &&
    actor &&
    (option.skill === 'melee' || option.skill === 'athletics') &&
    hasMarks(campaign, state.arc)
  ) {
    const wound = ctx.applied.find(
      (e) => e.kind === 'wound' && e.member === actor,
    );
    const marks = createRandom(`${campaign.seed}:marks:${state.index}:injury`);
    // Rules ≥ 13: no cap, but each injury carried makes another less likely.
    const carried =
      (state.rules ?? 0) >= 13 ? injuriesOf(state, actor).length : 0;
    if (
      wound?.kind === 'wound' &&
      marks.next() < T.injuryChance * G().injuryFade ** carried
    ) {
      const injury =
        wound.wound === 'leg'
          ? 'limp'
          : wound.wound === 'arm'
            ? 'stiffHand'
            : marks.pick(['scar', 'blindEye'] as const);
      const done = injure(state, actor, injury, situation.id);
      if (done) ctx.applied.push(done);
    }
  }
  // A side character remembers a blunder (stage 5).
  if (cast && outcome === 'critical-failure') changeAttitude(ctx, -1);
  // Stage 4: someone may disapprove (never told before the choice), skills grow with use.
  clash(ctx, option);
  const succeeded = outcome === 'success' || outcome === 'critical-success';
  if (actor && option.skill && roll !== undefined) {
    const used = (state.used[actor] ??= {});
    used[option.skill] = (used[option.skill] ?? 0) + 1;
    if (option.notable && succeeded && state.members[actor].status === 'free') {
      const gain =
        T.progressMin +
        createRandom(`${campaign.seed}:progress:${state.index}`).int(
          T.progressMax - T.progressMin + 1,
        ) +
        (outcome === 'critical-success' ? 1 : 0);
      grow(ctx, actor, option.skill, Math.min(T.progressMax, gain));
    }
  }
  // A boss gives way under pressure (research R11).
  if (current.pressure !== undefined && !duelMode) {
    if (outcome === 'critical-success') current.pressure += 2;
    else if (outcome === 'success') current.pressure += 1;
  }
  // A lost fight tires whoever fought it.
  if (
    actor &&
    (option.skill === 'melee' || option.skill === 'ranged') &&
    (outcome === 'failure' || outcome === 'critical-failure') &&
    state.members[actor].status === 'free'
  ) {
    tire(ctx, actor, 1);
  }
  // A second critical failure of the same family (R5), when the text set no state itself.
  const family = situation.family;
  if (
    outcome === 'critical-failure' &&
    family &&
    !result.effects.some((e) => 'dire' in e || 'death' in e)
  ) {
    const target = family === 'standing' ? undefined : actor;
    if (
      holdsFamily(ctx, family, target) &&
      (!target || state.members[target].status === 'free')
    ) {
      escalate(ctx, family, target);
    }
  }
  if (actor) state.members[actor].lastFeatured = state.index;
  // Spec 021 stage 2: the exchange wears a side down; a lost chase lets the adversary go.
  let fight: Entry['duel'];
  let chaseLost = false;
  const ground = duelMode && onGround(campaign, state, situation, current.node);
  const early = duelMode && !!result.ending && !ground;
  if (duelMode && state.duel) {
    const chase = state.duel.fleeing;
    state.duel = wear(
      campaign,
      state,
      { ...state.duel, fleeing: false, last: undefined },
      outcome,
    );
    chaseLost =
      chase && (outcome === 'failure' || outcome === 'critical-failure');
    fight = {
      words: fightWords(state.duel),
      ...(chase && { chase: true as const }),
      ...(early
        ? { text: 'approach' as const }
        : ground
          ? { text: 'exchange' as const }
          : {}),
    };
  }
  // Spec 021 stage 3: a failure costs something; some costs can be paid off (a toll, no roll).
  let toll: Toll | undefined;
  let cost: Entry['cost'];
  if (
    hasCosts(campaign, state.arc) &&
    !duelMode &&
    // Spec 024 (rules 28): the fight against the rival company is a confrontation too: its stakes are the arc's.
    !situation.rivalFight &&
    situation.kind !== 'errand' &&
    !isInfiltration(situation.id) &&
    // Spec 022 stage 2: a reply that lands badly costs goodwill, not gear.
    !option.reply &&
    roll !== undefined
  ) {
    const plan = planCost(ctx, situation, option, outcome, current.creditor);
    if (plan) {
      const price = tollPrice(plan.heavy);
      if (TOLL_KINDS.includes(plan.kind) && state.gold >= price) {
        toll = {
          kind: plan.kind,
          heavy: plan.heavy,
          price,
          ...(plan.cast && { cast: plan.cast }),
          ...(plan.creditor && { creditor: plan.creditor }),
        };
      } else cost = applyCost(ctx, plan);
    }
  }
  const adversary = adversaryAfter(ctx, situation, outcome);
  const entry: Entry = {
    kind: 'situation',
    situationId: situation.id,
    node: current.node,
    option: option.id,
    chosen: choice,
    ...(actor && { actor }),
    ...(other && { other }),
    ...(cast && { cast }),
    ...(roll !== undefined && { roll, chance: view.chance }),
    ...(rolls && { rolls }),
    ...(current.inTown && { inTown: true }),
    ...(current.sky && { sky: current.sky }),
    ...(roll !== undefined && knewOf(campaign, state, view)),
    ...(current.lieutenant && { lieutenant: current.lieutenant }),
    ...(foe && { swornBy: foe }),
    ...(current.creditor && { creditor: current.creditor }),
    ...(current.rival && { rival: current.rival }),
    ...(current.faction && { faction: current.faction }),
    ...(current.ruler && { ruler: current.ruler }),
    ...(current.quest && { quest: current.quest }),
    ...(roll !== undefined &&
      view.modifiers.some((m) => m.source === 'move') && { warded: true }),
    ...(fight && { duel: fight }),
    ...(cost && { cost }),
    ...(lostItem && { item: lostItem }),
    ...adversary,
    outcome,
    effects: ctx.applied,
    index: state.index,
    day,
  };
  state.log.push(entry);
  state.history.push(entry);
  state.index += 1;
  state.clock += 1;
  // Spec 020 stage 4: the narrator tells a new sworn enemy, and amends made.
  const swearing = ctx.applied.find((e) => e.kind === 'sworn');
  if (swearing)
    announce(state, 'sworn', [], undefined, undefined, {
      swornBy: swearing.by,
    });
  const amends = ctx.applied.find((e) => e.kind === 'amends');
  if (amends)
    announce(state, 'amends', [], undefined, undefined, { swornBy: amends.by });
  // Bought in town: spent on this test (stage 3).
  if (roll !== undefined) {
    state.flags = state.flags.filter(
      (f) => f !== 'blessed' && (f !== 'studied' || option.skill !== 'lore'),
    );
  }
  flush(ctx);
  // The twist unmasks a traitor (stage 5): the narrator says it once.
  if (
    cast &&
    situation.when?.cast?.length === 1 &&
    situation.when.cast[0] === 'traitor' &&
    !isRevealed(state, cast)
  ) {
    state.revealed.push(`cast:${cast}`);
    announce(state, 'traitor', [], undefined, cast);
  }
  storyRivals(state, campaign, situation, outcome, ctx, cast);
  expire(state);
  if (overIfNobody(state)) return true;
  if (duelMode) {
    continueDuel(state, campaign, situation, current, option, result, outcome, {
      chaseLost,
      early,
    });
    return true;
  }
  if (toll) {
    state.toll = { ...toll, choice };
    state.pending = tollDecision(toll);
    return true;
  }
  proceedAfter(state, campaign, situation, current, result, outcome);
  return true;
};

/**
 * Spec 024 (rules ≥ 27): after an outcome, a hidden rival its scene unmasks is told; wrongs turn side characters into
 * rivals and kindness may win them back (graded draws); the rival company's lead moves with the road's luck.
 */
const storyRivals = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  outcome: Outcome,
  ctx: Context,
  cast: string | undefined,
) => {
  if (!hasStoryRivals(state)) return;
  if (cast && situation.when?.hidden && unmask(state, cast)) {
    announce(state, 'rival-revealed', [], undefined, cast);
  }
  const { turned, won } = noteRivals(
    state,
    campaign,
    castOf(campaign, state.arc),
    ctx.applied,
    { cast, grievances: ctx.grievances ?? [] },
  );
  for (const t of turned)
    announce(state, 'rivalry', [{ kind: 'rivalry', ...t }], undefined, t.cast);
  for (const id of won)
    announce(
      state,
      'rival-won',
      [{ kind: 'rivalWon', cast: id }],
      undefined,
      id,
    );
  const raced = raceRival(state, campaign, situation, outcome, ctx.applied);
  const rival = state.marks.rivals.at(-1);
  if (raced && rival)
    announce(
      state,
      raced === 'ahead' ? 'rival-ahead' : 'rival-behind',
      [{ kind: 'rival', rival: rival.id, fortune: raced }],
      undefined,
      undefined,
      { rival: rival.id },
    );
};

/** Where the story goes once a scene's outcome is told: the next node, a newcomer, the town, or the scene's end. */
const proceedAfter = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  current: NonNullable<CampaignState['situation']>,
  result: Result,
  outcome: Outcome,
) => {
  const beaten =
    situation.threshold !== undefined &&
    current.node !== 'beaten' &&
    (current.pressure ?? 0) >= situation.threshold &&
    situation.nodes.beaten
      ? 'beaten'
      : undefined;
  const nextNode = beaten ?? nextOf(result, current.mood);
  if (nextNode && situation.nodes[nextNode]) {
    state.situation = { ...current, node: nextNode };
    // The member named by a personal situation may have fallen: someone else steps in.
    if (current.actor && state.members[current.actor].status !== 'free') {
      state.situation.actor = freeMembers(state)[0];
    }
    state.pending = situationDecision(state, campaign);
    return true;
  }
  // Spec 023 stage 2: the talk by the fire is over: the night goes on to the watch, or the arc begins.
  if (current.camp) {
    state.situation = undefined;
    if (current.camp.act)
      state.pending = watchDecision(state, current.camp.act);
    else drawSituation(state, campaign);
    return true;
  }
  // The newcomer waits for the company's answer (stage 4).
  if (state.offer && situationOf(state.offer.situationId)) {
    state.situation = undefined;
    state.pending = recruitDecision(state.offer.member);
    return true;
  }
  if (current.inTown && state.town) {
    // Spec 021 stage 5: town scenes move the arc on too.
    if (state.pace && hasLivingTowns(campaign, state.arc)) {
      const last = state.log.findLast((e) => e.kind === 'situation');
      if (last) notePace(state.pace, campaign, state, last);
      tellScheme(state, campaign);
    }
    // Rules ≥ 13: caught slipping in, the watch closes in; after an arrest, the company leaves the town.
    const after = state.town.after;
    delete state.town.after;
    state.situation = undefined;
    if (after === 'arrest' && startArrest(state, campaign)) return true;
    if (after === 'leave') {
      leaveTown(state, campaign);
      return true;
    }
    // Back in town, where the company was (stage 3).
    state.pending = state.town.building
      ? serviceDecision(state, campaign, state.town.building)
      : townDecision(state, campaign);
    return true;
  }
  finishSituation(state, campaign, situation, result, outcome);
  return true;
};

/** Spec 021 stage 3: the company pays the toll, or yields to the cost; then the story goes on. */
const resolveToll = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const toll = state.toll;
  const current = state.situation;
  const view = pending?.kind === 'toll' ? pending.options[choice] : undefined;
  if (!toll || !current || !view?.available) return false;
  const situation = situationOf(current.id);
  const option = situation?.nodes[current.node]?.options[toll.choice];
  const told = state.log.findLast((e) => e.kind === 'situation');
  if (!situation || !option || !told) return false;
  const ctx = contextFor(state, campaign, 'toll');
  ctx.actor = told.actor;
  if (toll.cast) ctx.cast = toll.cast;
  let cost: NonNullable<Entry['cost']>;
  if (view.id === 'pay') {
    applyEffect(ctx, { gold: -toll.price });
    cost = {
      kind: toll.kind,
      heavy: toll.heavy,
      paid: true,
      ...(toll.cast && { cast: toll.cast }),
      ...(toll.creditor && { creditor: toll.creditor }),
    };
  } else {
    cost = applyCost(ctx, {
      kind: toll.kind,
      heavy: toll.heavy,
      ...(toll.cast && { cast: toll.cast }),
      ...(toll.creditor && { creditor: toll.creditor }),
    });
  }
  pushEntry(state, {
    kind: 'toll',
    chosen: choice,
    option: view.id,
    ...(told.actor && { actor: told.actor }),
    ...(toll.cast && { cast: toll.cast }),
    ...(toll.creditor && { creditor: toll.creditor }),
    ...(current.inTown && { inTown: true }),
    cost,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  state.clock += 1;
  state.toll = undefined;
  flush(ctx);
  if (overIfNobody(state)) return true;
  proceedAfter(
    state,
    campaign,
    situation,
    current,
    resultFor(option, told.outcome),
    told.outcome,
  );
  return true;
};

// --- The duel (spec 021 stage 2, research R3) -------------------------------------

/** A climax node whose options lead nowhere further: the adversary's own ground (a boss's `beaten` node aside). */
const isTerminal = (situation: Situation, node: string) =>
  node !== 'beaten' &&
  !!situation.nodes[node]?.options.every((o) =>
    Object.values(o.outcomes).every((r) => !r?.next),
  );

const terminalNode = (situation: Situation) =>
  Object.keys(situation.nodes).find((n) => isTerminal(situation, n)) ?? 'start';

/**
 * Whether an exchange is fought at the adversary's feet: on the climax's last node, or (rules 20) anywhere once the
 * fight has reached it, since later exchanges move between the climax's grounds.
 */
const onGround = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
  node: string,
) =>
  isTerminal(situation, node) ||
  (hasVariedDuel(campaign, state.arc) && !!state.duel?.ground);

/**
 * Maintainer feedback (rules 20): the next exchange is drawn among the climax's grounds (every node with choices but
 * `beaten`), never the one just fought on, so the same two choices do not come back again and again.
 */
const groundFor = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
  current: string,
) => {
  const grounds = Object.keys(situation.nodes).filter(
    (n) =>
      n !== 'beaten' && n !== current && situation.nodes[n].options.length > 0,
  );
  if (!grounds.length) return current;
  return createRandom(
    `${campaign.seed}:duel:${state.arc}:${state.duel?.exchanges ?? 0}:ground`,
  ).pick(grounds);
};

/** A duel's ending: a victory paid with a life is bittersweet, and spec 020's clues still weigh on a victory. */
const duelEnding = (
  state: CampaignState,
  campaign: Campaign,
  end: DuelEnd,
  outcome: Outcome,
): ArcEnding => {
  if (end.ending !== 'victory') return end.ending;
  const lost = state.log.some((e) => e.effects.some((x) => x.kind === 'death'));
  return endingWithClues(
    lost ? 'bittersweet' : 'victory',
    outcome,
    campaign,
    state,
  );
};

const duelChoice = (
  kind: 'bargain' | 'surrender',
  ids: string[],
): Decision => ({
  kind,
  options: ids.map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

/**
 * After an exchange: the fight may be over; else the adversary may act (told by the narrator), and the next exchange
 * is offered on the climax's next node, or on the adversary's own ground once the approach is over.
 */
const continueDuel = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  current: NonNullable<CampaignState['situation']>,
  option: SceneOption,
  result: Result,
  outcome: Outcome,
  { chaseLost, early }: { chaseLost: boolean; early: boolean },
) => {
  const duel = state.duel!;
  const over = duelEnd(campaign, state, duel, option.approach, chaseLost);
  if (over) {
    finishSituation(state, campaign, situation, result, outcome, over);
    return;
  }
  const varied =
    hasVariedDuel(campaign, state.arc) &&
    (early || onGround(campaign, state, situation, current.node));
  if (varied) duel.ground = true;
  const node = varied
    ? groundFor(campaign, state, situation, current.node)
    : result.next && situation.nodes[result.next]
      ? result.next
      : early
        ? terminalNode(situation)
        : current.node;
  state.situation = { ...current, node };
  if (current.actor && state.members[current.actor].status !== 'free') {
    state.situation.actor = freeMembers(state)[0];
  }
  const action = adversaryAction(campaign, state, duel);
  if (action) {
    const after = takeAction(state, campaign, action);
    if (after === 'decision') return;
    if (after) {
      finishSituation(state, campaign, situation, result, outcome, after);
      return;
    }
  }
  state.pending = situationDecision(state, campaign);
};

/** The adversary acts between two exchanges; returns how the fight ended, or `'decision'` for a bargain or surrender. */
const takeAction = (
  state: CampaignState,
  campaign: Campaign,
  action: DuelAction,
): DuelEnd | 'decision' | undefined => {
  const duel = state.duel!;
  duel.actions.push(action);
  duel.last = action;
  const effects: AppliedEffect[] = [];
  const extra: Partial<Entry> = {};
  let cast: string | undefined;
  if (action === 'press') duel.company = Math.max(0, duel.company - 1);
  if (action === 'reinforce') duel.reinforced += T.duel.reinforceWear;
  if (action === 'flee') duel.fleeing = true;
  if (action === 'sacrifice') {
    const lieutenant = unbeatenLieutenants(campaign, state)[0];
    if (lieutenant) {
      state.lieutenants[lieutenant] = 'beaten';
      extra.lieutenant = lieutenant;
      duel.foe += 1;
    }
  }
  if (action === 'turn') {
    cast = turnable(campaign, state);
    if (cast) {
      const before = state.attitudes[cast] ?? 0;
      const value = Math.min(before, -2);
      state.attitudes[cast] = value;
      if (value !== before)
        effects.push({ kind: 'attitude', cast, value, by: value - before });
    }
    duel.company = Math.max(0, duel.company - 1);
  }
  announce(state, `duel-${action}`, effects, undefined, cast, extra);
  if (action === 'bargain') {
    state.pending = duelChoice('bargain', ['refuse', 'accept']);
    return 'decision';
  }
  if (action === 'surrender') {
    state.pending = duelChoice('surrender', ['spare', 'strike']);
    return 'decision';
  }
  return duelEnd(campaign, state, duel);
};

/**
 * The company's answer to a bargain (accept: a bitter end and the adversary's mark; refuse: the fight goes on) or a
 * surrender (spare: the adversary is taken alive; strike: slain, and good members disapprove).
 */
const resolveDuelChoice = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const current = state.situation;
  const situation = current && situationOf(current.id);
  if (
    !pending ||
    (pending.kind !== 'bargain' && pending.kind !== 'surrender') ||
    !situation
  ) {
    return false;
  }
  const view = pending.options[choice];
  if (!view) return false;
  const leader = current.actor ?? freeMembers(state)[0];
  const ctx: Context = {
    state,
    campaign,
    actor: leader,
    random: createRandom(
      `${campaign.seed}:duel:${state.arc}:${pending.kind}:${state.index}`,
    ),
    applied: [],
    announced: [],
  };
  let end: DuelEnd | undefined;
  if (pending.kind === 'bargain' && view.id === 'accept') {
    const villain = arcOf(campaign, state.arc).villainId;
    const mark =
      CAMPAIGN.villains.find((v) => v.id === villain)?.bargain?.mark ?? 'debt';
    if (mark === 'curse') {
      if (leader) setDire(ctx, 'cursed', leader);
    } else {
      const { applied } = applyMark(
        state,
        campaign,
        mark === 'debt' ? { debt: 'heavy' } : { favour: 'owing' },
        { actor: leader, creditor: `villain:${villain}` },
      );
      ctx.applied.push(...applied);
    }
    // Spec 021 stage 4: a dark bargain may bind its leader with a vow, or the blood curse.
    if (leader && hasAfflictions(campaign, state.arc)) {
      const bound = createRandom(`${campaign.seed}:affliction:${state.index}`);
      if (bound.next() < T.afflictions.bargainChance) {
        const curse = mark !== 'curse' && bound.next() < 0.5;
        afflict(ctx, leader, curse ? 'curse-blood' : 'vow', 'bargain');
      }
    }
    end = { ending: 'bittersweet', fate: 'bargained' };
  }
  if (pending.kind === 'surrender') {
    if (view.id === 'strike') {
      clash(ctx, { clashes: ['good'] } as SceneOption);
      end = { ending: 'victory', fate: 'slain' };
    } else {
      end = { ending: 'victory', fate: 'surrendered' };
    }
  }
  const entry: Entry = {
    kind: pending.kind,
    option: view.id,
    chosen: choice,
    ...(leader && { actor: leader }),
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  };
  state.log.push(entry);
  state.history.push(entry);
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  if (overIfNobody(state)) return true;
  if (end) {
    finishSituation(state, campaign, situation, { effects: [] }, 'auto', end);
    return true;
  }
  state.pending = situationDecision(state, campaign);
  return true;
};

// --- Recruits (stage 4, research R12) ---------------------------------------------

const recruitDecision = (recruit: string): Decision => ({
  kind: 'recruit',
  recruit,
  options: ['accept', 'decline'].map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

/** The newcomer welcomed or not; then the road (or the town) goes on. */
const resolveRecruit = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const offer = state.offer;
  const member = offer && memberOf(campaign, offer.member);
  if (!offer || !member || choice > 1) return false;
  const accepted = choice === 0;
  const effects: AppliedEffect[] = [];
  if (accepted && !state.members[member.id]) {
    state.members[member.id] = joinState(campaign.seed, member);
    state.order.push(member.id);
    state.recruitedArc = state.arc;
    if (hasThreads(campaign, state.arc))
      startThreads(state, campaign, (id) => characterOf(campaign, id));
    effects.push({ kind: 'joined', member: member.id });
  }
  const entry: Entry = {
    kind: 'recruit',
    situationId: offer.situationId,
    member: member.id,
    accepted,
    chosen: choice,
    ...(offer.inTown && { inTown: true }),
    outcome: 'auto',
    effects,
    index: state.index,
    day: state.day,
  };
  state.log.push(entry);
  state.history.push(entry);
  state.index += 1;
  state.offer = undefined;
  if (accepted) announce(state, 'recruit', [], member.id);
  if (offer.inTown && state.town) {
    state.pending = state.town.building
      ? serviceDecision(state, campaign, state.town.building)
      : townDecision(state, campaign);
    return true;
  }
  // Recruit scenes are never a climax: their outcome no longer matters.
  const situation = situationOf(offer.situationId)!;
  finishSituation(state, campaign, situation, { effects: [] }, 'auto');
  return true;
};

// --- Vigils and acts (spec 020, research R3) ----------------------------------------

/** How likely a talk by the fire brings two members closer: shared ideals help, opposed ones hurt. */
const closerChance = (
  state: CampaignState,
  campaign: Campaign,
  a: string,
  b: string,
) => {
  const pa = partsOf(characterOf(campaign, a)?.alignment ?? '');
  const pb = partsOf(characterOf(campaign, b)?.alignment ?? '');
  const shared = pa.filter((p) => pb.includes(p)).length;
  const opposed = pa.filter((p) => pb.includes(OPPOSED_PART[p])).length;
  const bond = bondOf(state, a, b);
  const leaning = state.graded
    ? Math.max(-0.15, Math.min(0.15, (0.1 * bond) / T.bondAt))
    : bond >= T.bondAt
      ? 0.1
      : bond <= -T.bondAt
        ? -0.1
        : 0;
  return Math.max(
    0.15,
    Math.min(0.85, 0.55 + 0.15 * shared - 0.2 * opposed + leaning),
  );
};

const OPPOSED_PART: Record<AlignmentPart, AlignmentPart> = {
  lawful: 'chaotic',
  chaotic: 'lawful',
  good: 'evil',
  evil: 'good',
};

/** A secret kept until a vigil, now and then told by the fire. */
const VIGIL_SECRET_CHANCE = 0.35;

const pushEntry = (state: CampaignState, entry: Entry) => {
  state.log.push(entry);
  state.history.push(entry);
};

/** The act is over: the company makes camp. A talk by the fire, then who keeps watch. */
const beginVigil = (state: CampaignState, campaign: Campaign, act: Act) => {
  state.vigil = { act };
  const ctx = contextFor(state, campaign, 'vigil');
  // A night passes.
  passDays(ctx, 1);
  const random = createRandom(`${campaign.seed}:vigil:${state.arc}:${act}`);
  const free = freeMembers(state);
  // Spec 023 stage 2: two members may talk it out by the fire instead (a conversation of its own).
  const camp = campFor(state, campaign, act);
  if (camp) {
    pushEntry(state, {
      kind: 'vigil',
      act,
      actor: camp.actor,
      other: camp.other,
      campTalk: camp.kind,
      chosen: -1,
      outcome: 'auto',
      effects: ctx.applied,
      index: state.index,
      day: state.day,
    });
    flush(ctx);
    if (overIfNobody(state)) return;
    startCamp(state, campaign, camp, { act });
    return;
  }
  let actor: string | undefined;
  let other: string | undefined;
  if (free.length >= 2) {
    // The one least heard from speaks first.
    actor = [...free].sort(
      (a, b) => state.members[a].lastFeatured - state.members[b].lastFeatured,
    )[0];
    other = random.pick(free.filter((id) => id !== actor));
    const hidden = [actor, other].filter((id) => {
      const character = characterOf(campaign, id);
      return (
        !!character &&
        !!depthOf(character)?.secretId &&
        !state.revealed.includes(id)
      );
    });
    if (hidden.length && random.next() < VIGIL_SECRET_CHANCE) {
      const id = hidden[0];
      state.revealed.push(id);
      ctx.applied.push({ kind: 'reveal', member: id });
      // The secret is told to the other: they speak in that order.
      if (id !== actor) [actor, other] = [id, actor];
    } else {
      const closer =
        random.next() < closerChance(state, campaign, actor, other);
      const value = addBond(state, actor, other, closer ? 1 : -1);
      ctx.applied.push({
        kind: 'bond',
        member: actor,
        other,
        value: value || (closer ? 1 : -1),
      });
    }
  } else {
    actor = free[0];
  }
  pushEntry(state, {
    kind: 'vigil',
    act,
    ...(actor && { actor }),
    ...(other && { other }),
    chosen: -1,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  flush(ctx);
  if (overIfNobody(state)) return;
  state.pending = watchDecision(state, act);
  // Alone, the watch is theirs: nobody to choose.
  if (free.length === 1) resolveWatch(state, campaign, 0, true);
};

/**
 * Spec 023 stage 2: whether two members talk by the fire, who and about what. Counted from the last camp; drawn on
 * its own streams, so an older vigil's talk is untouched. Nothing before rules 23.
 */
const campFor = (state: CampaignState, campaign: Campaign, at: string) => {
  if (!hasCamp(campaign, state.arc)) return undefined;
  const free = freeMembers(state);
  const entries = sinceCamp(state);
  state.campAt = state.index;
  const key = `${campaign.seed}:camp:${state.arc}:${at}`;
  const found = campPair(
    free,
    entries,
    (a, b) => bondOf(state, a, b),
    (id) => state.members[id].lastFeatured,
    createRandom(`${key}:pair`),
  );
  // Rules ≥ 24: at a vigil, a stalled hunt calls for a council.
  const council =
    at !== 'arc' && hasCouncil(campaign, state.arc)
      ? councilWeight(
          state.pace?.stale ?? 0,
          (['weakness', 'wayIn'] as const).filter(
            (kind) =>
              cluesFor(campaign, state.arc).some((c) => c.kind === kind) &&
              !foundOfKind(campaign, state, kind),
          ).length,
        )
      : 0;
  if (!found || !campDrawn(key, found.events, council)) return undefined;
  const [actor, other] = found.pair;
  const person = (id: string) => {
    const character = characterOf(campaign, id);
    return {
      cls: character?.characterClass,
      parts: partsOf(character?.alignment ?? ''),
    };
  };
  const hidden = [actor, other].some((id) => {
    const character = characterOf(campaign, id);
    return (
      !!character &&
      !!depthOf(character)?.secretId &&
      !state.revealed.includes(id)
    );
  });
  const kind = campKind(
    found.events,
    bondOf(state, actor, other),
    person(actor),
    person(other),
    hidden,
    createRandom(`${key}:kind`),
    council,
  );
  return { actor, other, kind, key };
};

const CAMP_SCENES = CAMPAIGN.situations.filter((s) => s.camp);

/**
 * Rules ≥ 24: the other member of a council has an idea. A lead points at a clue still unknown (its scenes weigh
 * more for the rest of the arc); without one, or for a timing idea, an opinion on when to strike.
 */
const giveHint = (ctx: Context, hint: 'lead' | 'timing') => {
  const { state, campaign } = ctx;
  const member = ctx.other ?? ctx.actor;
  const key = `${campaign.seed}:hint:${state.index}`;
  if (hint === 'lead') {
    const unknown = cluesFor(campaign, state.arc).filter(
      (c) => !state.clues.includes(c.id) && !state.leads?.includes(c.kind),
    );
    if (unknown.length > 0) {
      const clue = createRandom(key).pick(unknown).kind;
      (state.leads ??= []).push(clue);
      ctx.applied.push({ kind: 'hint', hint: 'lead', clue, member });
      return;
    }
  }
  const known = (['weakness', 'wayIn'] as const).some(
    (kind) => !!foundOfKind(campaign, state, kind),
  );
  const scheme = state.pace?.scheme ?? 0;
  const random = createRandom(`${key}:timing`);
  const advice =
    scheme >= 2 && random.next() < 0.7 ? 'hurry' : known ? 'strike' : 'search';
  ctx.applied.push({ kind: 'hint', hint: 'timing', advice, member });
};

/** Starts a camp conversation between the pair; when it ends, the night goes on to the watch (or the arc begins). */
const startCamp = (
  state: CampaignState,
  campaign: Campaign,
  camp: NonNullable<ReturnType<typeof campFor>>,
  after: { act?: Act },
) => {
  const rules = rulesOf(campaign, state.arc);
  const scenes = CAMP_SCENES.filter(
    (s) => s.camp === camp.kind && inRules(s, rules),
  );
  const random = createRandom(`${camp.key}:scene`);
  const situation = weightedPick(
    random,
    scenes,
    (s) => (s.weight ?? 1) * (state.told[s.id] !== undefined ? 0.3 : 1),
  );
  startSituation(state, campaign, situation, random, false, camp.actor);
  const mood = campMood(bondOf(state, camp.actor, camp.other), random);
  state.situation = {
    ...state.situation!,
    other: camp.other,
    camp: after,
    mood,
    moodFrom: mood,
  };
  state.pending = situationDecision(state, campaign);
};

/**
 * Spec 023 stage 2: a camp conversation is over. The pair's bond moves the way the talk went (warmer, colder, or as
 * their ideals lean when it went nowhere), unless an outcome moved it already.
 */
const endCampTalk = (
  ctx: Context,
  current: NonNullable<CampaignState['situation']>,
) => {
  const { state, campaign } = ctx;
  const actor = current.actor;
  const other = current.other;
  if (!actor || !other || ctx.applied.some((e) => e.kind === 'bond')) return;
  const moved = Math.sign((current.mood ?? 0) - (current.moodFrom ?? 0));
  const by =
    moved ||
    Math.sign(current.mood ?? 0) ||
    (createRandom(`${campaign.seed}:camp:bond:${state.index}`).next() <
    closerChance(state, campaign, actor, other)
      ? 1
      : -1);
  const value = addBond(state, actor, other, by);
  if (value) ctx.applied.push({ kind: 'bond', member: actor, other, value });
};

/** One option per free member: who keeps watch (a perception roll). */
const watchDecision = (state: CampaignState, act: Act): Decision => ({
  kind: 'watch',
  act,
  options: freeMembers(state).map((id, index) => {
    const { base, modifiers } = skillBreakdown(state, id, 'perception');
    return {
      index,
      id,
      actor: id,
      skill: 'perception' as const,
      chance: shownChance(base + sum(modifiers)),
      base,
      modifiers,
      ...(isCursed(state.members[id]) && { worseOfTwo: true }),
      available: true,
    };
  }),
});

const WATCH_WOUNDS = ['arm', 'leg', 'head'] as const;

const resolveWatch = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
  alone = false,
) => {
  const pending = state.pending;
  const view = pending?.kind === 'watch' ? pending.options[choice] : undefined;
  if (!pending || pending.kind !== 'watch' || !view?.available || !view.actor) {
    return false;
  }
  const act = pending.act;
  const actor = view.actor;
  const random = campaignDice.stream(`${campaign.seed}:roll:${state.index}`);
  const first = random.roll();
  let roll = first;
  let rolls: number[] | undefined;
  if (view.worseOfTwo) {
    const second = random.roll();
    rolls = [first, second];
    roll = Math.max(first, second);
  }
  const outcome = outcomeOf(roll, view.chance!);
  const ctx: Context = {
    state,
    campaign,
    actor,
    random,
    applied: [],
    announced: [],
  };
  const free = freeMembers(state);
  // Spec 021 stage 3 (FR-067): the night brings something of its own.
  let night: Entry['night'] = hasCosts(campaign, state.arc)
    ? nightFor(
        campaign,
        state,
        createRandom(`${campaign.seed}:night:${state.arc}:${act}`),
      )
    : undefined;
  // Spec 021 stage 4: a watcher with nightmares may spend the night with them instead.
  if (
    hasAfflictions(campaign, state.arc) &&
    sceneAffliction(state, actor, 'nightmares')
  ) {
    const dream = createRandom(
      `${campaign.seed}:nightmare:${state.arc}:${act}`,
    );
    if (dream.next() < T.afflictions.nightmareNight) {
      night = { kind: 'nightmare', variant: dream.int(2) };
    }
  }
  const thief =
    night?.kind === 'thief' &&
    (outcome === 'failure' || outcome === 'critical-failure');
  if (night?.kind === 'sleepless') {
    ctx.other = createRandom(`${campaign.seed}:night:who:${state.index}`).pick(
      free.filter((id) => id !== actor),
    );
  }
  let stolen: Entry['cost'];
  if (thief) {
    // Someone crept into the camp: a light purse or bag, a relic on a critical failure.
    const heavy = outcome === 'critical-failure';
    const item = itemToLose(
      state,
      createRandom(`${campaign.seed}:night:thief:${state.index}`),
      undefined,
      heavy,
    );
    stolen = applyCost(ctx, { kind: 'theft', heavy, ...(item && { item }) });
  } else if (outcome === 'critical-success') {
    // A quiet night, well kept: everyone wakes rested.
    for (const id of free) tire(ctx, id, -state.members[id].fatigue);
    // Stage 2: the watch saw something: a clue, or something worth knowing.
    if (rulesOf(campaign, state.arc) >= 2) {
      const look = createRandom(`${campaign.seed}:watch:clue:${state.index}`);
      if (
        clueWanted(campaign, state, 'any') &&
        look.next() < T.watchClueChance
      ) {
        applyEffect(ctx, { clue: 'any' });
      } else {
        const seen = look.pick(CAMPAIGN_TEXTS.en.vigil.seen.map((_, i) => i));
        state.seen.push(`${state.arc}:${seen}`);
      }
    }
  } else if (outcome === 'failure') {
    applyEffect(ctx, { supplies: -T.watchLoss * free.length });
  } else if (outcome === 'critical-failure') {
    ctx.other = random.pick(free);
    applyEffect(ctx, { wound: random.pick(WATCH_WOUNDS), who: 'other' });
  }
  // A night spent with nightmares leaves the watcher worn.
  if (
    night?.kind === 'nightmare' &&
    (outcome === 'failure' || outcome === 'critical-failure')
  ) {
    tire(ctx, actor, 1);
  }
  pushEntry(state, {
    kind: 'watch',
    act,
    actor,
    ...(ctx.other && { other: ctx.other }),
    ...(night && { night }),
    ...(stolen && { cost: stolen }),
    chosen: alone ? -1 : choice,
    roll,
    ...(rolls && { rolls }),
    chance: view.chance,
    outcome,
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  expire(state);
  if (overIfNobody(state)) return true;
  state.pending =
    night && nightAsks(night.kind) && state.members[actor].status === 'free'
      ? nightDecision(night.kind, act)
      : campDecision(state, campaign, act);
  return true;
};

/** Spec 021 stage 3: what a night asks of the watcher (two options, no roll). */
const NIGHT_OPTIONS: Partial<Record<NightKind, [string, string]>> = {
  visitor: ['share', 'send'],
  sleepless: ['sit', 'rest'],
  sign: ['follow', 'ignore'],
};

const nightDecision = (night: NightKind, act: Act): Decision => ({
  kind: 'night',
  night,
  act,
  options: (NIGHT_OPTIONS[night] ?? ['rest', 'rest']).map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

const resolveNight = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const view = pending?.kind === 'night' ? pending.options[choice] : undefined;
  const watch = state.log.findLast((e) => e.kind === 'watch');
  if (pending?.kind !== 'night' || !view || !watch?.night || !watch.actor) {
    return false;
  }
  const ctx = contextFor(state, campaign, 'night');
  ctx.actor = watch.actor;
  if (watch.other) ctx.other = watch.other;
  const watcher = watch.actor;
  if (view.id === 'share') {
    // A stranger fed and warmed: the road talks kindly of the company, the stores a little less full.
    applyEffect(ctx, { supplies: -1 });
    applyEffect(ctx, { reputation: 1 });
  } else if (view.id === 'sit' && watch.other) {
    const value = addBond(state, watcher, watch.other, 1);
    ctx.applied.push({
      kind: 'bond',
      member: watcher,
      other: watch.other,
      value: value || 1,
    });
  } else if (view.id === 'rest') {
    tire(ctx, watcher, -state.members[watcher].fatigue);
  } else if (view.id === 'follow') {
    const look = createRandom(`${campaign.seed}:night:sign:${state.index}`);
    if (
      clueWanted(campaign, state, 'any') &&
      look.next() < T.nights.signClueChance
    ) {
      applyEffect(ctx, { clue: 'any' });
    } else {
      applyEffect(ctx, { wound: 'leg', who: 'actor' });
    }
  }
  pushEntry(state, {
    kind: 'night',
    act: pending.act,
    actor: watcher,
    ...(watch.other && { other: watch.other }),
    night: { ...watch.night, choice: view.id },
    chosen: choice,
    option: view.id,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  if (overIfNobody(state)) return true;
  state.pending = campDecision(state, campaign, pending.act);
  return true;
};

/** A clue found and not studied yet (stage 2): the vigil may look into it. */
const toStudy = (state: CampaignState, campaign: Campaign) =>
  rulesOf(campaign, state.arc) >= 2
    ? foundClues(campaign, state).find((id) => !state.studied.includes(id))
    : undefined;

const campDecision = (
  state: CampaignState,
  campaign: Campaign,
  act: Act,
): Decision => ({
  kind: 'camp',
  act,
  options: CAMP_ACTIONS.filter(
    (id) => id !== 'study' || !!toStudy(state, campaign),
  ).map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

const resolveCamp = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const view = pending?.kind === 'camp' ? pending.options[choice] : undefined;
  if (!pending || pending.kind !== 'camp' || !view) return false;
  const act = pending.act;
  const ctx = contextFor(state, campaign, 'camp');
  const free = freeMembers(state);
  if (view.id === 'tend') {
    // The most hurt is tended: one wound or ailment; with nobody hurt, everyone rests.
    const hurt = (id: string) =>
      state.members[id].wounds.length + state.members[id].ailments.length;
    const patient = [...free].sort((a, b) => hurt(b) - hurt(a))[0];
    const m = patient ? state.members[patient] : undefined;
    if (m && m.wounds.length) {
      const wound = m.wounds.shift()!;
      ctx.applied.push({ kind: 'cure', wound, member: patient });
    } else if (m && m.ailments.length) {
      const ailment = m.ailments.shift()!;
      ctx.applied.push({ kind: 'cure', ailment: ailment.id, member: patient });
    } else {
      for (const id of free) tire(ctx, id, -state.members[id].fatigue);
    }
  } else if (view.id === 'study') {
    // Stage 2: the company goes over what it learned: one more fact, a firmer grip on it.
    const clue = toStudy(state, campaign);
    if (clue) {
      state.studied.push(clue);
      ctx.applied.push({ kind: 'clue', clue, studied: true });
    }
  } else {
    // Gear mended, boots dried, food gathered around the camp.
    for (const id of free) tire(ctx, id, -state.members[id].fatigue);
    applyEffect(ctx, { supplies: free.length });
  }
  pushEntry(state, {
    kind: 'camp',
    act,
    option: view.id,
    chosen: choice,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  flush(ctx);
  state.vigil = undefined;
  startAct(state, campaign, act);
  return true;
};

// --- The point of no return (spec 020 stage 2, research R5) ---------------------------

const noReturnDecision = (state: CampaignState): Decision => ({
  kind: 'noReturn',
  options: [
    { index: 0, id: 'strike', modifiers: [], available: true },
    {
      index: 1,
      id: 'prepare',
      modifiers: [],
      // Spec 021 stage 1: in a paced arc, the scheme bounds the waiting, not a count.
      available: state.pace
        ? state.pace.scheme < 3
        : state.prepared < T.prepareMax,
      ...(!state.pace &&
        state.prepared >= T.prepareMax && { reason: 'noReturn' }),
    },
  ],
});

/** Strike now (the vigil, then the confrontation), or prepare a little more while the adversary moves. */
const resolveNoReturn = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const view = state.pending?.options[choice];
  if (state.pending?.kind !== 'noReturn' || !view?.available) return false;
  const ctx = contextFor(state, campaign, 'noReturn');
  const day = state.day;
  if (view.id === 'prepare') {
    passDays(ctx, T.prepareDays);
    applyEffect(ctx, { villain: T.prepareVillain });
    ctx.announced.push('prepare');
  }
  const preparing = view.id === 'prepare' && hasAdversary(campaign, state.arc);
  pushEntry(state, {
    kind: 'noReturn',
    option: view.id,
    chosen: choice,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day,
  });
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  expire(state);
  if (overIfNobody(state)) return true;
  if (view.id === 'strike') {
    beginVigil(state, campaign, 'confrontation');
    return true;
  }
  state.prepared += 1;
  if (preparing) {
    makeMove(state, campaign);
    handMove(state, campaign);
  }
  drawSituation(state, campaign);
  return true;
};

/** A new act: the narrator says it, then its first situation. */
const startAct = (state: CampaignState, campaign: Campaign, act: Act) => {
  state.act = act;
  state.actStart = state.index;
  // Spec 020 stage 4: while the company camped, the adversary moved; the scheme goes on.
  if (act !== 'lead' && hasAdversary(campaign, state.arc)) {
    makeMove(state, campaign);
    handMove(state, campaign);
    // Spec 021 stage 1: in a paced arc, the scheme is told when its clock says so, not at each act.
    if (!state.pace) {
      announce(state, 'scheme', [], undefined, undefined, { act });
    }
  }
  if (act !== 'lead') announce(state, `act-${act}`);
  drawSituation(state, campaign);
};

/** Whether the arc has named one of the adversary's people yet (a scene or a move). */
const lieutenantNamed = (state: CampaignState) =>
  state.log.some((e) => e.lieutenant);

/** Spec 020 stage 4: the adversary's next move, told and applied (between acts, and on each "prepare more"). */
/**
 * Spec 023 stage 3: a source may leave a trace of the hidden hand (graded, fading with what is known); each new trace
 * may get the hand named (graded on the traces known, never certain). Never in the last arc against it.
 */
const handHint = (ctx: Context, source: HandSource) => {
  const { state, campaign } = ctx;
  if (!hasHand(campaign, state.arc) || isFinalArc(campaign, state.arc)) return;
  const hand = (state.hand ??= { hints: [], moves: 0 });
  const drawn = hintDrawn(
    campaign.seed,
    state.index,
    source,
    hand.hints.length,
  );
  if (!drawn) return;
  hand.hints.push({ ...drawn, arc: state.arc, index: state.index });
  const slowHand = hasLeadingRumours(campaign, state.arc);
  ctx.applied.push({ kind: 'hand', hint: drawn.kind, variant: drawn.variant });
  if (
    !hand.named &&
    happens(
      `${campaign.seed}:hand:name:${state.index}`,
      // Rules ≥ 26 (maintainer feedback: named at the first arc's end): the traces and the arcs already played.
      slowHand ? hand.hints.length + state.arc : hand.hints.length,
      (slowHand && CAMPAIGN.tuning.hand!.named) || CAMPAIGN.tuning.hand!.name,
    )
  ) {
    hand.named = { arc: state.arc, index: state.index };
    ctx.announced.push('hand-named');
  }
};

/** Spec 023 stage 3: once named, the next arc may be the last, against the hand (graded on what is known and time). */
const finalDrawn = (
  campaign: Campaign,
  state: CampaignState,
  n: number,
): Arc | undefined => {
  const named = state.hand?.named;
  if (!named || PLOT_RULES < 25) return undefined;
  const known = state.hand!.hints.length + (n - 1 - named.arc);
  if (
    !happens(
      `${campaign.seed}:hand:final:${n}`,
      known,
      CAMPAIGN.tuning.hand!.final,
    )
  )
    return undefined;
  const hand = handOf(campaign);
  return { villainId: hand.id, goalId: handGoalOf(hand.id) };
};

/**
 * Spec 023 stage 3: where the adversary moves, a named hand may move too (a draw below certainty, so never more
 * often): it buys an ally, turns a town, frees a beaten lieutenant, or sends an agent (the scheme hurries).
 */
const handMove = (state: CampaignState, campaign: Campaign) => {
  if (!hasHand(campaign, state.arc) || isFinalArc(campaign, state.arc)) return;
  if (!state.hand?.named) return;
  const key = `${campaign.seed}:hand:move:${state.index}`;
  const random = createRandom(key);
  if (random.next() >= CAMPAIGN.tuning.hand!.move) return;
  const ally = allyCandidates(campaign, state)[0];
  const towns = [
    ...new Map(
      state.trail
        .filter((s) => s.place.kind === 'town')
        .map((s) => [placeKey(s.place), s.place] as const),
    ).values(),
  ].filter((p) => (state.marks.standing[placeKey(p)] ?? 0) > -2);
  const freed = Object.entries(state.lieutenants)
    .filter(([, fate]) => fate === 'beaten')
    .map(([id]) => id);
  const moves: HandMove[] = [
    ...(ally ? (['buyAlly'] as const) : []),
    ...(towns.length ? (['turnTown'] as const) : []),
    ...(freed.length ? (['freeFoe'] as const) : []),
    'agent',
  ];
  const move = random.pick(moves);
  const ctx = contextFor(state, campaign, `hand:${state.hand.moves}`);
  const extra: Partial<Entry> = {};
  let cast: string | undefined;
  if (move === 'buyAlly') {
    cast = ally.id;
    const was = state.attitudes[cast] ?? 0;
    state.attitudes[cast] = -2;
    ctx.applied.push({ kind: 'attitude', cast, value: -2, by: -2 - was });
  } else if (move === 'turnTown') {
    const place = random.pick(towns);
    const town = placeKey(place);
    const before = state.marks.standing[town] ?? 0;
    state.marks.standing[town] = before - 1;
    ctx.applied.push({ kind: 'standing', town, value: before - 1, by: -1 });
    extra.place = place;
  } else if (move === 'freeFoe') {
    const id = random.pick(freed);
    state.lieutenants[id] = 'escaped';
    extra.lieutenant = id;
  } else {
    applyEffect(ctx, { villain: 1 });
  }
  state.hand.moves += 1;
  announce(state, `hand-${move}`, ctx.applied, undefined, cast, extra);
  flush(ctx);
};

const makeMove = (state: CampaignState, campaign: Campaign) => {
  let move = moveFor(campaign, state, state.moves.length);
  // Before the confrontation, the company has at least heard of one of the adversary's people.
  if (
    state.act === 'confrontation' &&
    !lieutenantNamed(state) &&
    freeLieutenant(campaign, state)
  ) {
    move = 'lieutenant';
  }
  if (!move) return;
  if (!state.moves.includes(move)) state.moves.push(move);
  if (state.pace) noteMove(state.pace);
  const ctx = contextFor(state, campaign, `move:${state.moves.length}`);
  const extra: Partial<Entry> = { move };
  let cast: string | undefined;
  switch (move) {
    case 'lieutenant':
      extra.lieutenant = freeLieutenant(campaign, state);
      break;
    case 'closeTown':
      state.closedTown = townToClose(state);
      break;
    case 'hostage':
      cast = ctx.random.pick(hostageCandidates(campaign, state)).id;
      state.hostage = cast;
      break;
    case 'bounty':
      if (!state.companyStates.some((d) => d.id === 'hunted'))
        setDire(ctx, 'hunted');
      else applyEffect(ctx, { villain: 1 });
      break;
    case 'ally': {
      cast = allyCandidates(campaign, state)[0].id;
      const was = state.attitudes[cast] ?? 0;
      state.attitudes[cast] = -2;
      ctx.applied.push({ kind: 'attitude', cast, value: -2, by: -2 - was });
      break;
    }
    case 'ward':
      break;
  }
  announce(state, `move-${move}`, ctx.applied, undefined, cast, extra);
  flush(ctx);
};

// --- Towns (stage 3, research R9) -------------------------------------------------

const ERRANDS = CAMPAIGN.situations.filter((s) => s.kind === 'errand');

const RECIPES = ARENA.events.flatMap((k) => (k.craft ? [k.craft] : []));

/** A town's size and buildings: fixed per name, so a town that comes back is the same. */
export const townOf = (place: Place) =>
  CAMPAIGN.towns[place.name] ?? CAMPAIGN.towns[0];

const forgetUpgrade = (m: MemberState, itemId: string) => {
  if (!m.items.includes(itemId) && m.upgrades?.[itemId]) {
    delete m.upgrades[itemId];
  }
};

const wanted = (state: CampaignState) =>
  state.companyStates.some((d) => d.id === 'outlawed' || d.id === 'hunted');

/** What a service or an item costs now: reputation lowers it, a price on the company's head raises it. */
export const priceOf = (state: CampaignState, base: number) => {
  const price = Math.round(base * (1 - T.priceStep * state.reputation));
  // Spec 020 stage 5: a town that welcomes the company sells cheaper, a cold one dearer.
  const standing = state.town ? standingFactor(state, state.town.place) : 1;
  // Spec 021 stage 5: the town's people, kin and ruler (rules ≥ 11).
  const town = state.town?.factor ?? 1;
  return Math.max(
    1,
    Math.round(price * (wanted(state) ? T.wantedFactor : 1) * standing * town),
  );
};

const basePrice = (id: string) => CAMPAIGN.prices[id] ?? 10;

const servicePrice = (state: CampaignState, id: string) =>
  priceOf(state, basePrice(`service.${id}`));

/** The skill an item serves: the blacksmith's, else its first bonus. */
const itemSkill = (itemId: string): Skill | undefined =>
  CAMPAIGN.forge[itemId] ??
  (Object.keys(ITEMS.get(itemId)?.bonuses ?? {})[0] as Skill | undefined);

/** Who takes a bought item: the free member who gains most, with room to carry it. */
export const receiverOf = (state: CampaignState, itemId: string) => {
  const room = freeMembers(state).filter(
    (id) => state.members[id].items.length < T.maxItems,
  );
  const skill = itemSkill(itemId);
  let best: string | undefined;
  for (const id of room) {
    if (!best) {
      best = id;
      continue;
    }
    const a = state.members[id];
    const b = state.members[best];
    const better = skill
      ? a.skills.values[skill] > b.skills.values[skill]
      : a.items.length < b.items.length;
    if (better) best = id;
  }
  return best;
};

/** The merchant's stock: the same during an arc (`${seed}:stock:${arc}:${name}`). */
export const stockOf = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
) => {
  const place = state.town?.place ?? state.place;
  const data = CAMPAIGN.buildings[building];
  const random = createRandom(
    `${campaign.seed}:stock:${state.arc}:${place.name}:${building}`,
  );
  if (building === 'merchant') {
    const size = townOf(place).size;
    const items = random
      .shuffle(STARTING_ITEMS.map((i) => i.id))
      .slice(0, T.stock[size]);
    if (size === 'city') {
      const rare = ARENA.items.filter((i) => i.rarity === 'rare');
      items.push(random.pick(rare).id);
    }
    return items;
  }
  const sells = data.sells ?? [];
  return data.stock ? random.shuffle([...sells]).slice(0, data.stock) : sells;
};

/**
 * Spec 022 stage 1: the find goes to whoever found it, else to a free member with room; with every bag full it is sold
 * on the spot for what a buyer would pay. Gold is gold.
 */
const findLoot = (
  ctx: Context,
  size: LootSize,
  outcome: 'success' | 'critical-success',
) => {
  const { state, campaign } = ctx;
  const loot = lootOf(campaign.seed, state.index, size, outcome);
  if (loot.item) {
    const room = (id: string) => state.members[id].items.length < T.maxItems;
    const free = freeMembers(state);
    const member =
      ctx.actor && free.includes(ctx.actor) && room(ctx.actor)
        ? ctx.actor
        : free.find(room);
    if (member) {
      state.members[member].items.push(loot.item);
      ctx.applied.push({
        kind: 'loot',
        size: loot.size,
        item: loot.item,
        member,
      });
      return;
    }
    const gold = Math.max(1, Math.floor(basePrice(loot.item) * T.sellRate));
    state.gold += gold;
    ctx.applied.push({
      kind: 'loot',
      size: loot.size,
      item: loot.item,
      sold: true,
      gold,
    });
    return;
  }
  state.gold += loot.gold!;
  ctx.applied.push({ kind: 'loot', size: loot.size, gold: loot.gold });
};

/** The town's buildings, in their order, then "Leave". */
export const townDecision = (
  state: CampaignState,
  campaign?: Campaign,
): Decision => {
  const place = state.town?.place ?? state.place;
  const own = townOf(place).buildings;
  // Spec 021 stage 5: districts, and doors shut by the townsfolk or a faction (rules ≥ 11).
  const living = !!campaign && hasLivingTowns(campaign, state.arc);
  const districts = living ? townData(place).districts : undefined;
  // Spec 020 stage 4: a town the adversary bought keeps its doors shut.
  const closed = isClosed(state, place);
  // Spec 020 stage 5: a town that barred the company keeps its buildings shut too (graded rules: door by door).
  const graded = !!campaign && !!state.graded;
  const barred = !graded && !closed && standingOf(state, place) === 'barred';
  const listed = BUILDINGS.filter((b) => own.includes(b));
  // Spec 021 stage 6: in a town of several districts, the company is in one of them at a time (rules ≥ 14).
  const walks =
    !!districts && districts.length > 1 && hasHubs(campaign!, state.arc);
  const here = walks ? state.town?.district : undefined;
  const buildings = walks
    ? here
      ? listed.filter((b) =>
          districts!.find((d) => d.id === here)?.buildings.includes(b),
        )
      : []
    : districts
      ? districts.flatMap((d) => listed.filter((b) => d.buildings.includes(b)))
      : listed;
  // Stage 4: one member may go about their own business while the others visit.
  const free = freeMembers(state);
  const errands =
    free.length >= 2 && !state.errand && !closed
      ? free.map((member) => ({
          id: `errand:${member}`,
          service: 'errand' as const,
          member,
        }))
      : [];
  // Rules ≥ 13: a door that refused the company can be slipped through (a row of its own, after the building).
  const sneaky = !!campaign && hasInfiltration(campaign, state.arc);
  const rows: Omit<OptionView, 'index'>[] = [];
  for (const building of buildings) {
    const refused = closed
      ? undefined
      : graded
        ? gradedRefusal(campaign!, state, place, building)
        : living && !barred
          ? refusalOf(campaign!, state, place, building)
          : undefined;
    const district = districts?.find((d) => d.buildings.includes(building))?.id;
    const shut = closed || barred || !!refused;
    rows.push({
      id: building,
      building,
      modifiers: [],
      available: !shut,
      ...(closed && { reason: 'closed' }),
      ...(barred && { reason: 'barred' }),
      ...(refused && { reason: refused }),
      ...(district && { district }),
    });
    if (shut && sneaky) {
      rows.push({
        id: `sneak:${building}`,
        service: 'sneak',
        building,
        modifiers: [],
        available: true,
        ...(district && { district }),
      });
    }
  }
  if (walks) {
    for (const d of districts!) {
      if (d.id === here) continue;
      rows.push({
        id: `district:${d.id}`,
        service: 'district',
        district: d.id,
        modifiers: [],
        available: true,
      });
    }
  }
  for (const errand of errands) {
    rows.push({ ...errand, modifiers: [], available: true });
  }
  rows.push({
    id: 'leave',
    service: 'leave',
    modifiers: [],
    available: true,
  });
  return {
    kind: 'town',
    place,
    options: rows.map((row, index) => ({ ...row, index })),
  };
};

type Offer = Omit<OptionView, 'index' | 'modifiers' | 'available'> & {
  available?: boolean;
  reason?: string;
};

const cureOffers = (state: CampaignState, building: BuildingKind): Offer[] => {
  const offers: Offer[] = [];
  const lifts = building === 'temple' || building === 'mageTower';
  for (const member of freeMembers(state)) {
    const m = state.members[member];
    const add = (cure: CureTarget, price: string) =>
      offers.push({
        id: `cure:${member}:${cure.wound ?? cure.ailment ?? cure.dire}`,
        service: 'cure',
        member,
        cure,
        price: servicePrice(state, price),
      });
    if (building !== 'mageTower') {
      for (const wound of m.wounds) add({ wound }, 'cure.wound');
      for (const a of m.ailments) add({ ailment: a.id }, 'cure.ailment');
      for (const d of m.dire) {
        if (d.family === 'body') add({ dire: d.id }, 'cure.body');
      }
    }
    if (lifts && hasDire(m, 'cursed')) {
      add(
        { dire: 'cursed' },
        building === 'temple' ? 'cure.cursed' : 'cure.cursed.tower',
      );
    }
  }
  return offers;
};

const sellOffers = (state: CampaignState, full: boolean): Offer[] => {
  const seen = new Set<string>();
  const offers: Offer[] = [];
  for (const member of freeMembers(state)) {
    for (const item of state.members[member].items) {
      if (seen.has(item)) continue;
      seen.add(item);
      const base = basePrice(item);
      offers.push({
        id: `sell:${item}`,
        service: 'sell',
        item,
        member,
        price: Math.max(1, full ? base : Math.floor(base * T.sellRate)),
      });
    }
  }
  return offers;
};

/** The arc's merchants (stage 5): a friendly one lowers the prices, a hostile one turns the company away. */
export const merchantMood = (state: CampaignState, campaign: Campaign) => {
  const moods = castOf(campaign, state.arc)
    .filter((c) => c.role === 'merchant')
    .map((c) => state.attitudes[c.id] ?? 0);
  if (state.graded) {
    // Graded rules: per visit, warmth may lower prices and coldness may shut the stall, never for certain.
    const key = `${campaign.seed}:merchant:${state.town?.visit ?? state.index}`;
    const best = Math.max(0, ...moods);
    const worst = Math.min(0, ...moods);
    if (happens(`${key}:friendly`, best, G().friendly))
      return 'friendly' as const;
    if (happens(`${key}:hostile`, -worst, G().merchant))
      return 'hostile' as const;
    return undefined;
  }
  if (moods.some(isFriendly)) return 'friendly' as const;
  if (moods.some(isHostile)) return 'hostile' as const;
  return undefined;
};

const merchantPrice = (
  state: CampaignState,
  campaign: Campaign,
  base: number,
) =>
  merchantMood(state, campaign) === 'friendly'
    ? Math.max(1, Math.round(priceOf(state, base) * (1 - T.friendlyDiscount)))
    : priceOf(state, base);

const buyOffers = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
): Offer[] => {
  const merchant = building === 'merchant';
  const refused = merchant && merchantMood(state, campaign) === 'hostile';
  return stockOf(state, campaign, building).map((item) => {
    const member = receiverOf(state, item);
    return {
      id: `buy:${item}`,
      service: 'buy',
      item,
      ...(member && { member }),
      price: merchant
        ? merchantPrice(state, campaign, basePrice(item))
        : priceOf(state, basePrice(item)),
      ...(!member && { available: false, reason: 'full' }),
      ...(refused && { available: false, reason: 'hostile' }),
    };
  });
};

/**
 * Rules ≥ 26: whether the tavern talks of the adversary (`tuning.rumours.adversary`, always once every other rumour
 * is heard): a clue kind still unknown and not yet pointed to, else nothing.
 */
const adversaryRumour = (
  state: CampaignState,
  campaign: Campaign,
  noneLeft: boolean,
): ClueKind | undefined => {
  if (!hasLeadingRumours(campaign, state.arc)) return undefined;
  const unknown = cluesFor(campaign, state.arc).filter(
    (c) => !state.clues.includes(c.id) && !state.leads?.includes(c.kind),
  );
  if (!unknown.length) return undefined;
  const random = createRandom(
    `${campaign.seed}:rumour:adversary:${state.index}`,
  );
  if (!noneLeft && random.next() >= (CAMPAIGN.tuning.rumours?.adversary ?? 0))
    return undefined;
  return random.pick(unknown).kind;
};

/** A friendly informant tells one rumour per arc for nothing (stage 5). */
export const informantFree = (state: CampaignState, campaign: Campaign) =>
  !state.informed.includes(state.arc) &&
  castOf(campaign, state.arc).some((c) => {
    const attitude = state.attitudes[c.id] ?? 0;
    if (c.role !== 'informant') return false;
    // Graded rules: a warm informant may share for nothing, drawn per visit.
    return state.graded
      ? happens(
          `${campaign.seed}:informant:${state.town?.visit ?? state.index}:${c.id}`,
          attitude,
          G().friendly,
        )
      : isFriendly(attitude);
  });

const smithOffers = (state: CampaignState): Offer[] => {
  const offers: Offer[] = [];
  for (const member of freeMembers(state)) {
    const m = state.members[member];
    for (const item of new Set(m.items)) {
      if (!CAMPAIGN.forge[item]) continue;
      const level = (m.upgrades?.[item] ?? 0) + 1;
      if (level > T.forgeMax) continue;
      offers.push({
        id: `upgrade:${member}:${item}`,
        service: 'upgrade',
        member,
        item,
        level,
        price: priceOf(state, T.forgePrice * level),
      });
    }
  }
  for (const recipe of RECIPES) {
    const [first, second] = recipe.from;
    const holder = freeMembers(state).find((id) =>
      state.members[id].items.includes(first),
    );
    const other = freeMembers(state).find((id) => {
      const items = state.members[id].items;
      return first === second
        ? items.filter((i) => i === second).length > (id === holder ? 1 : 0)
        : items.includes(second);
    });
    if (!holder || !other) continue;
    offers.push({
      id: `forge:${recipe.to}`,
      service: 'forge',
      member: holder,
      item: first,
      to: recipe.to,
      price: priceOf(state, T.craftPrice),
    });
  }
  return offers;
};

const flagOffer = (
  state: CampaignState,
  service: 'study' | 'cart' | 'bless',
  flag: CompanyFlag,
): Offer => ({
  id: service,
  service,
  price: servicePrice(state, service),
  ...(state.flags.includes(flag) && { available: false, reason: 'flag' }),
});

const rumourOffer = (
  state: CampaignState,
  campaign: Campaign,
  price: string,
): Offer => ({
  id: 'rumour',
  service: 'rumour',
  price: informantFree(state, campaign) ? 0 : servicePrice(state, price),
  ...(CAMPAIGN.rumours.every((r) => state.heard.includes(r)) && {
    available: false,
    reason: 'rumours',
  }),
});

/** A building's services, each with its price (research R9), then "Back to the town". */
export const serviceDecision = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
): Decision => {
  refreshTownFactor(state, campaign);
  const offers: Offer[] = [];
  switch (building) {
    case 'merchant':
      offers.push(...buyOffers(state, campaign, building), {
        id: 'supplies',
        service: 'supplies',
        price: merchantPrice(state, campaign, basePrice('service.supplies')),
        ...(merchantMood(state, campaign) === 'hostile' && {
          available: false,
          reason: 'hostile',
        }),
      });
      offers.push(...sellOffers(state, false));
      break;
    case 'blacksmith':
      offers.push(...smithOffers(state));
      break;
    case 'healer':
      offers.push(...cureOffers(state, building));
      break;
    case 'temple': {
      const refused = state.companyStates.some((d) => d.id === 'outlawed');
      offers.push(
        ...cureOffers(state, building).map((o) =>
          refused ? { ...o, available: false, reason: 'outlawed' } : o,
        ),
      );
      break;
    }
    case 'tavern':
      offers.push(
        {
          id: 'inn',
          service: 'inn',
          price: priceOf(
            state,
            basePrice('service.inn') * freeMembers(state).length,
          ),
        },
        rumourOffer(state, campaign, 'rumour'),
      );
      break;
    case 'library':
      offers.push(rumourOffer(state, campaign, 'rumour.library'));
      offers.push(flagOffer(state, 'study', 'studied'));
      break;
    case 'mageTower':
      offers.push(...cureOffers(state, building));
      offers.push(...buyOffers(state, campaign, building));
      break;
    case 'guildHall':
      offers.push(...buyOffers(state, campaign, building));
      offers.push(...sellOffers(state, true));
      break;
    case 'stables':
      offers.push(flagOffer(state, 'cart', 'cart'));
      break;
    case 'arena': {
      const fight = CAMPAIGN.buildings.arena.situations[0];
      const told = state.told[fight] === state.arc;
      offers.push({
        id: 'fight',
        service: 'fight',
        price: servicePrice(state, 'fight'),
        ...(told && { available: false, reason: 'told' }),
      });
      break;
    }
    case 'shrine':
      offers.push(flagOffer(state, 'bless', 'blessed'));
      break;
  }
  offers.push({ id: 'back', service: 'back' });
  const place = state.town?.place ?? state.place;
  return {
    kind: 'service',
    place,
    building,
    options: offers.map(({ available, reason, ...offer }, index) => {
      const short =
        available !== false &&
        offer.service !== 'sell' &&
        (offer.price ?? 0) > state.gold;
      return {
        ...offer,
        index,
        modifiers: [],
        available: available !== false && !short,
        ...((reason || short) && { reason: reason ?? 'gold' }),
      };
    }),
  };
};

/** The company reaches a town: guards at the gate if it is hunted, else its streets. */
const enterTown = (state: CampaignState, campaign: Campaign) => {
  state.town = {
    place: state.place,
    entered: [],
    ...(state.graded && { visit: state.index }),
  };
  if (hasLivingTowns(campaign, state.arc)) greet(state, campaign);
  // Spec 020 stage 4: a town the adversary bought turns the company away (the next one reached, if none yet).
  if (state.closedTown === '*') state.closedTown = placeKey(state.place);
  hailRivals(state, campaign);
  const random = createRandom(`${campaign.seed}:guards:${state.index}`);
  const guards = situationOf(CAMPAIGN.guards);
  if (
    guards &&
    state.companyStates.some((d) => d.id === 'hunted') &&
    random.next() < T.guardChance &&
    fits(state, campaign, guards)
  ) {
    startSituation(state, campaign, guards, random, true);
    return;
  }
  // Spec 020 stage 5: a debt from an earlier arc may wait at the gate.
  const collector = situationOf(DEBT_COLLECTOR);
  const due = openDebts(state).find((d) =>
    state.graded
      ? happens(
          `${campaign.seed}:debt:${state.index}:${d.creditor}`,
          state.arc - d.arc + 1,
          G().debt,
        )
      : d.arc + T.debtDue <= state.arc,
  );
  if (
    collector &&
    due &&
    hasMarks(campaign, state.arc) &&
    state.told[collector.id] !== state.arc &&
    createRandom(`${campaign.seed}:marks:${state.index}:due`).next() <
      T.debtCallChance &&
    fits(state, campaign, collector)
  ) {
    announce(state, 'debt-due', [], undefined, undefined, {
      creditor: due.creditor,
    });
    startSituation(state, campaign, collector, random, true);
    return;
  }
  // Spec 021 stage 5: sometimes the streets have a story of their own.
  const street = streetFor(state, campaign);
  if (street) {
    startSituation(
      state,
      campaign,
      street,
      createRandom(`${campaign.seed}:streets:${state.index}:who`),
      true,
    );
    return;
  }
  // Spec 021 stage 6: incidents break out on arrival in a town walked as one (else in each district).
  const districts = townData(state.place).districts ?? [];
  if (districts.length <= 1 && startIncident(state, campaign)) return;
  state.pending = townDecision(state, campaign);
};

/** Spec 021 stage 5: what the town does to prices, as the company stands now. */
const refreshTownFactor = (state: CampaignState, campaign: Campaign) => {
  if (!state.town || !hasLivingTowns(campaign, state.arc)) return;
  state.town.factor = townPriceFactor(
    campaign,
    state,
    freeMembers(state).map((id) => characterOf(campaign, id)?.race),
  );
};

/** Spec 021 stage 5: the first time the company reaches a town in an arc, kin are greeted and distrust shows. */
const greet = (state: CampaignState, campaign: Campaign) => {
  const place = state.place;
  const stops = state.trail.filter(
    (s) => s.arc === state.arc && samePlace(s.place, place),
  ).length;
  if (stops > 1) return;
  const random = createRandom(`${campaign.seed}:greet:${state.index}`);
  const { kin, distrusted } = greetingsOf(
    place,
    freeMembers(state).map((id) => ({
      id,
      race: characterOf(campaign, id)?.race,
    })),
  );
  if (kin.length) announce(state, 'town-kin', [], random.pick(kin));
  if (distrusted.length)
    announce(state, 'town-distrust', [], random.pick(distrusted));
};

/** Spec 021 stage 5: a street scene on entering a town (`${seed}:streets:${index}`), or none. */
const streetFor = (state: CampaignState, campaign: Campaign) => {
  if (!hasLivingTowns(campaign, state.arc)) return undefined;
  const random = createRandom(`${campaign.seed}:streets:${state.index}`);
  if (random.next() >= streetChance(campaign, state)) return undefined;
  const rules = rulesOf(campaign, state.arc);
  const free = freeMembers(state).length;
  const pool = CAMPAIGN.streets
    .map(situationOf)
    .filter(
      (s): s is Situation =>
        !!s &&
        inRules(s, rules) &&
        state.told[s.id] !== state.arc &&
        fits(state, campaign, s, free),
    );
  return pool.length
    ? weightedPick(random, pool, (s) => (s.weight ?? 1) * townWeight(s.when))
    : undefined;
};

const DEBT_COLLECTOR = 'debt-collector';

const logTown = (state: CampaignState, entry: Omit<Entry, 'index' | 'day'>) => {
  const full: Entry = { ...entry, index: state.index, day: state.day };
  state.log.push(full);
  state.history.push(full);
  state.index += 1;
};

// --- Infiltration (rules ≥ 13) ------------------------------------------------------------------------------

const SNEAK_SCENE = 'town-sneak';

/** Slipping in and arrests carry their own price (heat, prison, a seized item): no ordinary failure cost on top. */
const isInfiltration = (id: string) =>
  id === SNEAK_SCENE ||
  id.startsWith('town-arrest-') ||
  id.startsWith('town-chase-');

/** How a slip into a refused building went. */
const applySneak = (
  ctx: Context,
  effect: { sneak: 'in' | 'out' | 'caught'; heat?: number },
) => {
  const town = ctx.state.town;
  if (!town?.sneaking) return;
  town.heat = (town.heat ?? 0) + (effect.heat ?? 0);
  if (effect.sneak === 'in') {
    town.building = town.sneaking;
    if (!town.entered.includes(town.sneaking)) town.entered.push(town.sneaking);
    ctx.applied.push({ kind: 'sneaked', building: town.sneaking });
  } else if (effect.sneak === 'out') {
    ctx.applied.push({ kind: 'turnedBack' });
  } else {
    town.after = 'arrest';
    ctx.applied.push({ kind: 'caught' });
  }
  delete town.sneaking;
};

/** How an arrest ends: free (fled or talked out), in prison (a city), or driven out; the town is left after. */
const applyArrest = (ctx: Context, how: 'free' | 'prison' | 'driven') => {
  const { state, campaign } = ctx;
  const town = state.town;
  if (!town) return;
  town.after = 'leave';
  if (how === 'free') {
    ctx.applied.push({ kind: 'slipped' });
    return;
  }
  if (how === 'driven') {
    ctx.applied.push({ kind: 'driven' });
    applyEffect(ctx, { standing: -1 });
    return;
  }
  // Prison: days behind bars (fed, if poorly), a fine, and something seized.
  const random = createRandom(`${campaign.seed}:prison:${state.index}`);
  const [d0, d1] = G().prisonDays;
  const days = d0 + random.int(d1 - d0 + 1);
  const [f0, f1] = G().prisonFine;
  const fine = Math.round(state.gold * (f0 + random.next() * (f1 - f0)));
  ctx.applied.push({ kind: 'jailed', days });
  passDays(ctx, days, true);
  if (fine > 0) applyEffect(ctx, { gold: -fine });
  const item = itemToLose(state, random, undefined, false);
  if (item) applyCost(ctx, { kind: 'seizure', heavy: false, item });
  applyEffect(ctx, { standing: -1 });
};

/** The arrest's scene: a city threatens prison, a smaller town only wants the company gone; fight, talk, or both. */
const arrestScene = (state: CampaignState, campaign: Campaign) => {
  const place = state.town?.place ?? state.place;
  const prefix = townOf(place).size === 'city' ? 'town-arrest' : 'town-chase';
  const ruler = rulerHere(campaign, state);
  const harsh =
    ruler?.temper === 'hostile' ||
    ruler?.rule === 'persecuting' ||
    regardWord(townRegard(state, place)) === 'hated';
  const mild = ruler?.temper === 'welcoming' || ruler?.rule === 'loved';
  const w = G().arrestWeights;
  const weights = {
    both: w.both,
    fight: w.fight * (harsh ? G().arrestHarsh : 1),
    talk: w.talk * (mild ? G().arrestMild : 1),
  };
  const random = createRandom(`${campaign.seed}:arrest:${state.index}`);
  const variant = weightedPick(
    random,
    ['both', 'fight', 'talk'] as const,
    (id) => weights[id],
  );
  return situationOf(`${prefix}-${variant}`);
};

/** The town's watch closes in: the arrest scene starts, in town. */
const startArrest = (state: CampaignState, campaign: Campaign) => {
  const scene = arrestScene(state, campaign);
  if (!scene || !state.town) return false;
  state.town.building = undefined;
  startSituation(
    state,
    campaign,
    scene,
    createRandom(`${campaign.seed}:arrest:${state.index}:start`),
    true,
  );
  return true;
};

/** After slipping in somewhere, each step in town may get the company spotted (`${seed}:spotted:${index}`). */
const spotted = (state: CampaignState, campaign: Campaign) =>
  (state.town?.heat ?? 0) > 0 &&
  happens(
    `${campaign.seed}:spotted:${state.index}`,
    state.town!.heat!,
    G().spotted,
  );

/** The company leaves the town; a member sent on an errand comes back with a story of their own (stage 4). */
const leaveTown = (state: CampaignState, campaign: Campaign) => {
  state.town = undefined;
  const errand = state.errand;
  if (errand) {
    // The member sent away comes back with a story of their own (stage 4).
    state.errand = undefined;
    const m = state.members[errand];
    if (m.status === 'away') m.status = 'free';
    const random = createRandom(`${campaign.seed}:errand:${state.index}`);
    const rules = rulesOf(campaign, state.arc);
    const pool = ERRANDS.filter(
      (s) => state.told[s.id] !== state.arc && inRules(s, rules),
    );
    if (m.status === 'free' && pool.length) {
      startSituation(state, campaign, random.pick(pool), random, false, errand);
      return;
    }
  }
  drawSituation(state, campaign);
};

// --- Hubs (spec 021 stage 6, rules ≥ 14) -----------------------------------------------------------------

/** A walk to another district: hours pass (a full day of them passes a day), then maybe an incident. */
const walkTo = (
  state: CampaignState,
  campaign: Campaign,
  option: string,
  choice: number,
  district: DistrictId,
) => {
  const town = state.town!;
  const ctx = contextFor(state, campaign, 'walk');
  const hours = (town.hours ?? 0) + HUB().districtHours;
  town.hours = hours % 24;
  if (hours >= 24) {
    ctx.applied.push({ kind: 'days', value: 1 });
    passDays(ctx, 1);
  }
  town.district = district;
  town.building = undefined;
  logTown(state, {
    kind: 'town',
    option,
    service: 'district',
    district,
    chosen: choice,
    place: town.place,
    outcome: 'auto',
    effects: ctx.applied,
  });
  if (startIncident(state, campaign)) return;
  state.pending = townDecision(state, campaign);
};

/** An incident breaking out where the company is (`${seed}:incident:${index}`), by the town's size; or none. */
const incidentFor = (state: CampaignState, campaign: Campaign) => {
  if (!hasHubs(campaign, state.arc) || !state.town) return undefined;
  const place = state.town.place;
  const random = createRandom(`${campaign.seed}:incident:${state.index}`);
  if (random.next() >= HUB().incidentChance[townOf(place).size]) {
    return undefined;
  }
  const rules = rulesOf(campaign, state.arc);
  const free = freeMembers(state).length;
  const district = state.town.district;
  const pool = CAMPAIGN.incidents
    .map(situationOf)
    .filter(
      (s): s is Situation =>
        !!s &&
        inRules(s, rules) &&
        (!s.acts || !state.act || s.acts.includes(state.act)) &&
        state.told[s.id] !== state.arc &&
        (!district || !s.districts || s.districts.includes(district)) &&
        fits(state, campaign, s, free),
    );
  return pool.length
    ? weightedPick(
        random,
        pool,
        (s) =>
          (s.weight ?? 1) *
          townWeight(s.when) *
          (s.acts?.length === 1 && s.acts[0] === 'hunt' ? HUB().huntAgents : 1),
      )
    : undefined;
};

const startIncident = (state: CampaignState, campaign: Campaign) => {
  const incident = incidentFor(state, campaign);
  if (!incident) return false;
  state.town!.building = undefined;
  startSituation(
    state,
    campaign,
    incident,
    createRandom(`${campaign.seed}:incident:${state.index}:who`),
    true,
  );
  return true;
};

/** A building chosen, or the town left (stage 3). */
const resolveTown = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const view = state.pending?.options[choice];
  const town = state.town;
  if (!view || !town) return false;
  // Rules ≥ 13: whoever slipped in somewhere may be spotted on the next step (even at the gate).
  if (view.service !== 'errand' && spotted(state, campaign)) {
    logTown(state, {
      kind: 'town',
      option: view.id,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [{ kind: 'caught' }],
    });
    return startArrest(state, campaign);
  }
  if (view.service === 'sneak' && view.building) {
    logTown(state, {
      kind: 'town',
      option: view.id,
      service: 'sneak',
      building: view.building,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [],
    });
    const scene = situationOf(SNEAK_SCENE);
    if (!scene) return false;
    town.sneaking = view.building;
    startSituation(
      state,
      campaign,
      scene,
      createRandom(`${campaign.seed}:sneak:${state.index}`),
      true,
    );
    return true;
  }
  if (view.service === 'district' && view.district) {
    walkTo(state, campaign, view.id, choice, view.district);
    return true;
  }
  if (view.service === 'leave') {
    logTown(state, {
      kind: 'town',
      option: 'leave',
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [],
    });
    leaveTown(state, campaign);
    return true;
  }
  if (view.service === 'errand' && view.member) {
    state.members[view.member].status = 'away';
    state.errand = view.member;
    logTown(state, {
      kind: 'town',
      option: 'errand',
      service: 'errand',
      member: view.member,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [{ kind: 'away', member: view.member }],
    });
    state.pending = townDecision(state, campaign);
    return true;
  }
  const building = view.building!;
  logTown(state, {
    kind: 'town',
    option: building,
    building,
    chosen: choice,
    place: town.place,
    outcome: 'auto',
    effects: [],
  });
  town.building = building;
  const first = !town.entered.includes(building);
  if (first) town.entered.push(building);
  // Sometimes the building has a story of its own (once per visit).
  const story = first && buildingStory(state, campaign, building);
  if (story) {
    startSituation(state, campaign, story.situation, story.random, true);
    return true;
  }
  state.pending = serviceDecision(state, campaign, building);
  return true;
};

/**
 * The story a building tells on entering it, if any (drawn on `${seed}:visit:<index>:<building>`; `state` as it is
 * once the company stepped in). Returns the random stream so the scene goes on with it.
 */
const buildingStory = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
) => {
  const random = createRandom(
    `${campaign.seed}:visit:${state.index}:${building}`,
  );
  const own = CAMPAIGN.buildings[building].situations
    .filter(
      (id) =>
        building !== 'arena' || id !== CAMPAIGN.buildings.arena.situations[0],
    )
    .map(situationOf)
    .filter(
      (s): s is Situation =>
        !!s &&
        inRules(s, rulesOf(campaign, state.arc)) &&
        state.told[s.id] !== state.arc &&
        fits(state, campaign, s),
    );
  if (!own.length || random.next() >= T.buildingSituationChance)
    return undefined;
  return { situation: random.pick(own), random };
};

/**
 * Maintainer feedback: the buildings of a town decision where something waits on entering (a "!" on the row). The
 * same draw as entering (the step it takes counted), so the mark never lies.
 */
export const storiesWaiting = (
  state: CampaignState,
  campaign: Campaign,
): Set<string> => {
  const waiting = new Set<string>();
  const town = state.town;
  if (state.pending?.kind !== 'town' || !town) return waiting;
  for (const view of state.pending.options) {
    const building = view.building;
    if (!building || view.service || !view.available) continue;
    if (town.entered.includes(building)) continue;
    const stepped: CampaignState = {
      ...state,
      index: state.index + 1,
      town: { ...town, building, entered: [...town.entered, building] },
    };
    if (buildingStory(stepped, campaign, building)) waiting.add(building);
  }
  return waiting;
};

const takeItem = (state: CampaignState, itemId: string, except?: string) => {
  const holder =
    freeMembers(state).find(
      (id) => id !== except && state.members[id].items.includes(itemId),
    ) ??
    freeMembers(state).find((id) => state.members[id].items.includes(itemId));
  if (!holder) return;
  const m = state.members[holder];
  m.items.splice(m.items.indexOf(itemId), 1);
  forgetUpgrade(m, itemId);
};

/** A service bought (or an item sold): applied at once, then back to the building. */
const resolveService = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const view = pending?.options[choice];
  const town = state.town;
  if (!view || !view.available || !town || pending?.kind !== 'service') {
    return false;
  }
  const building = pending.building;
  // Rules ≥ 13: whoever slipped in somewhere may be spotted while busy inside.
  if (spotted(state, campaign)) {
    logTown(state, {
      kind: 'service',
      option: view.id,
      building,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [{ kind: 'caught' }],
    });
    return startArrest(state, campaign);
  }
  if (view.service === 'back') {
    state.index += 1;
    town.building = undefined;
    state.pending = townDecision(state, campaign);
    return true;
  }
  const ctx = contextFor(state, campaign, 'service');
  const service = view.service as ServiceKind;
  let rumour: string | undefined;
  if (service === 'sell') {
    takeItem(state, view.item!);
    ctx.applied.push({ kind: 'sold', item: view.item!, member: view.member! });
    applyEffect(ctx, { gold: view.price ?? 0 });
  } else {
    applyEffect(ctx, { gold: -(view.price ?? 0) });
  }
  const member = view.member;
  const m = member ? state.members[member] : undefined;
  switch (service) {
    case 'buy':
      m!.items.push(view.item!);
      ctx.applied.push({ kind: 'bought', item: view.item!, member: member! });
      break;
    case 'supplies':
      applyEffect(ctx, { supplies: T.supplyPack });
      break;
    case 'upgrade':
      m!.upgrades = { ...m!.upgrades, [view.item!]: view.level! };
      ctx.applied.push({
        kind: 'upgraded',
        item: view.item!,
        member: member!,
        level: view.level!,
      });
      break;
    case 'forge': {
      const recipe = RECIPES.find((r) => r.to === view.to)!;
      takeItem(state, recipe.from[0]);
      takeItem(state, recipe.from[1]);
      m!.items.push(recipe.to);
      ctx.applied.push({ kind: 'forged', item: recipe.to, member: member! });
      break;
    }
    case 'cure': {
      const cure = view.cure!;
      if (cure.wound) {
        m!.wounds = m!.wounds.filter((w) => w !== cure.wound);
        ctx.applied.push({ kind: 'cure', wound: cure.wound, member: member! });
      } else if (cure.ailment) {
        m!.ailments = m!.ailments.filter((a) => a.id !== cure.ailment);
        ctx.applied.push({
          kind: 'cure',
          ailment: cure.ailment,
          member: member!,
        });
      } else if (cure.dire) {
        m!.dire = m!.dire.filter((d) => d.id !== cure.dire);
        ctx.applied.push({ kind: 'cure', dire: cure.dire, member: member! });
      }
      break;
    }
    case 'inn':
      ctx.applied.push({ kind: 'days', value: 1 });
      passDays(ctx, 1, true);
      applyEffect(ctx, { rest: true });
      break;
    case 'rumour': {
      const left = CAMPAIGN.rumours.filter((r) => !state.heard.includes(r));
      // Rules ≥ 26: some talk is of the adversary, a lead on a clue still unknown.
      const lead = adversaryRumour(state, campaign, !left.length);
      if (lead) {
        (state.leads ??= []).push(lead);
        ctx.applied.push({ kind: 'hint', hint: 'lead', clue: lead });
        rumour = `adversary:${lead}`;
        if (view.price === 0) state.informed.push(state.arc);
        break;
      }
      rumour = createRandom(
        `${campaign.seed}:rumour:${state.heard.length}`,
      ).pick(left);
      state.heard.push(rumour);
      state.rumours.push(rumour);
      placeRumour(state, campaign, rumour);
      ctx.applied.push({ kind: 'rumour', rumour });
      if (view.price === 0) state.informed.push(state.arc);
      break;
    }
    case 'study':
    case 'cart':
    case 'bless': {
      const flag: CompanyFlag =
        service === 'study'
          ? 'studied'
          : service === 'cart'
            ? 'cart'
            : 'blessed';
      state.flags.push(flag);
      ctx.applied.push({ kind: 'flag', flag });
      if (service === 'bless') {
        for (const id of freeMembers(state)) {
          const before = state.members[id].ailments.length;
          state.members[id].ailments = state.members[id].ailments.filter(
            (a) => a.id !== 'exhausted',
          );
          if (state.members[id].ailments.length < before) {
            ctx.applied.push({
              kind: 'cure',
              ailment: 'exhausted',
              member: id,
            });
          }
        }
      }
      break;
    }
    default:
      break;
  }
  logTown(state, {
    kind: 'service',
    building,
    service,
    option: view.id,
    chosen: choice,
    place: town.place,
    ...(view.item && { item: view.to ?? view.item }),
    ...(member && { member }),
    ...(view.price !== undefined && { price: view.price }),
    ...(view.cure && { cure: view.cure }),
    ...(rumour && { rumour }),
    outcome: 'auto',
    effects: ctx.applied,
  });
  flush(ctx);
  if (service === 'fight') {
    const fight = situationOf(CAMPAIGN.buildings.arena.situations[0]);
    if (fight) {
      startSituation(
        state,
        campaign,
        fight,
        createRandom(`${campaign.seed}:fight:${state.index}`),
        true,
      );
      return true;
    }
  }
  state.pending = serviceDecision(state, campaign, building);
  return true;
};

/** Applies a choice in place; false when the choice is not possible (nothing changed). */
const advance = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
): boolean => {
  const pending = state.pending;
  if (!pending || state.ending) return false;
  if (pending.kind === 'arcEnd') {
    state.history.push({
      kind: 'arcEnd',
      chosen: choice,
      outcome: 'auto',
      effects: [],
      index: state.index,
    });
    state.index += 1;
    state.clock += 1;
    // Spec 023 stage 3: the last arc against the hand ends the campaign, whatever its end.
    if (choice === 1 || isFinalArc(campaign, state.arc)) {
      state.ending = 'retired';
      state.pending = undefined;
      return true;
    }
    beginArc(state, campaign, state.arc + 1);
    return true;
  }
  if (pending.kind === 'crossroads') {
    return resolveCrossroads(state, campaign, choice);
  }
  if (pending.kind === 'town') return resolveTown(state, campaign, choice);
  if (pending.kind === 'recruit')
    return resolveRecruit(state, campaign, choice);
  if (pending.kind === 'watch') return resolveWatch(state, campaign, choice);
  if (pending.kind === 'camp') return resolveCamp(state, campaign, choice);
  if (pending.kind === 'noReturn') {
    return resolveNoReturn(state, campaign, choice);
  }
  if (pending.kind === 'service') {
    return resolveService(state, campaign, choice);
  }
  if (pending.kind === 'bargain' || pending.kind === 'surrender') {
    return resolveDuelChoice(state, campaign, choice);
  }
  if (pending.kind === 'toll') return resolveToll(state, campaign, choice);
  if (pending.kind === 'night') return resolveNight(state, campaign, choice);
  if (!state.situation) return false;
  return resolveSituation(state, campaign, choice);
};

/** One choice, on a copy of the state: deterministic (FR-014). */
export const step = (
  previous: CampaignState,
  campaign: Campaign,
  choice: number,
): CampaignState => {
  if (!previous.pending || previous.ending) return previous;
  const state = structuredClone(previous);
  return advance(state, campaign, choice) ? state : previous;
};

/** Every stored choice folded from the start (R1); unknown choices are skipped. */
export const replay = (campaign: Campaign): CampaignState => {
  const state = startState(campaign);
  for (let arc = 0; arc < campaign.choices.length; arc++) {
    for (const choice of campaign.choices[arc]) {
      if (state.arc !== arc || state.ending) break;
      advance(state, campaign, choice);
    }
  }
  // Retired between two decisions (the company stops where it stands).
  if (campaign.retired && !state.ending) retireNow(state);
  return state;
};

const retireNow = (state: CampaignState) => {
  state.ending = 'retired';
  state.pending = undefined;
  state.situation = undefined;
};

/** Retires the company now, at an arc's end or in the middle of one (FR-016). */
export const retire = (
  campaign: Campaign,
  state: CampaignState,
): { campaign: Campaign; state: CampaignState } => {
  if (state.ending) return { campaign, state };
  if (state.pending?.kind === 'arcEnd') return choose(campaign, state, 1);
  const next = structuredClone(state);
  retireNow(next);
  return {
    campaign: {
      ...campaign,
      retired: true,
      playedAt: new Date().toISOString(),
    },
    state: next,
  };
};

/** Records a choice and steps the state; a new arc gets its villain and goal stored. */
/**
 * A new arc's side characters. Rules ≥ 30: a rival spared earlier may cross the company's road again; rules ≥ 31: in
 * the place of the last one drawn when the arc already has its full cast.
 */
const arcCast = (
  campaign: Campaign,
  state: CampaignState,
  n: number,
  npcs: Npc[],
  npcUse: Record<string, number>,
): CastMember[] => {
  const drawn = castFor(campaign.seed, n, npcs, npcUse, PLOT_RULES);
  const back = PLOT_RULES >= 30 ? returningCast(campaign, state, n) : [];
  const room =
    PLOT_RULES >= 31
      ? Math.min(drawn.length, T.castMax - back.length)
      : drawn.length;
  return [...drawn.slice(0, room), ...back];
};

export const choose = (
  campaign: Campaign,
  state: CampaignState,
  choice: number,
  /** My collection: characters who may be met in the next arc (stage 4). */
  pool: Character[] = [],
  /** Saved side characters who may come back in the next arc's cast (stage 5). */
  npcs: Npc[] = [],
  npcUse: Record<string, number> = {},
): { campaign: Campaign; state: CampaignState } => {
  let arcs = campaign.arcs;
  // A new arc is drawn before it begins, with its recruits (the state reads them).
  const n = state.arc + 1;
  if (
    state.pending?.kind === 'arcEnd' &&
    choice === 0 &&
    !arcs[n] &&
    !isFinalArc(campaign, state.arc)
  ) {
    arcs = [
      ...arcs,
      {
        // Spec 020 stage 4: escaped adversaries may come back, beaten ones never.
        // Spec 023 stage 3: once named, the hand itself may be the next arc's adversary.
        ...(finalDrawn(campaign, state, n) ??
          drawArc(campaign.seed, n, arcs, state.foes)),
        rules: PLOT_RULES,
        recruits: recruitsFor(campaign.seed, n, campaign.company, arcs, pool),
        cast: arcCast(campaign, state, n, npcs, npcUse),
      },
    ];
  }
  const played = arcs === campaign.arcs ? campaign : { ...campaign, arcs };
  const next = step(state, played, choice);
  if (next === state) return { campaign, state };
  const choices = campaign.choices.map((c) => [...c]);
  while (choices.length <= state.arc) choices.push([]);
  choices[state.arc].push(choice);
  if (next.arc > state.arc) {
    while (choices.length <= next.arc) choices.push([]);
  }
  return {
    campaign: {
      ...played,
      choices,
      playedAt: new Date().toISOString(),
      ...(next.ending === 'retired' && { retired: true }),
    },
    state: next,
  };
};

/** In progress, retired or over (FR-016). */
export const campaignStatus = (state: CampaignState) =>
  state.ending === 'gameover'
    ? 'gameover'
    : state.ending === 'retired'
      ? 'retired'
      : 'playing';

export const situationById = situationOf;
