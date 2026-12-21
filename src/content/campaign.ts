import {
  SKILL_FAMILIES,
  type AilmentId,
  type Skill,
  type Wound,
} from '../types/arena';
import type { Character } from '../types/character';
import { Occupations, type Npc, type Occupation } from '../types/npc';
import {
  type RivalryWhy,
  type ThreadChange,
  COMPANY_DIRE,
  DIRE_FAMILY,
  type AppliedEffect,
  type Arc,
  type ArcEnding,
  type Campaign,
  type CampaignState,
  type Decision,
  type CostKind,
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
  type OptionView,
  type Outcome,
  type Place,
  type Result,
  type Season,
  type SceneOption,
  type Situation,
  type SituationWhen,
  type Who,
  type Announcement,
  type CastMember,
  type CastRole,
  type AttitudeWord,
  PLACE_KINDS,
  SEASONS,
} from '../types/campaign';
import { ARENA, CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { generateNpc } from './npc';
import { createRandom, newSeed, withSeededRandom, type Random } from './random';
import { rollSkills } from './skills';
import {
  actAt,
  actPlan,
  hasCosts,
  hasAfflictions,
  hasGradedCosts,
  hasLoot,
  hasTownTalk,
  hasHarshDefeats,
  hasThreads,
  hasCamp,
  hasLeadingRumours,
  hasPlaytestFixes,
  PLOT_RULES,
  rulesOf,
} from './campaignPlot';
import {
  castFateOf,
  castGone,
  castRulesRivals,
  returningCast,
  hasRivalEndings,
  hasStoryRivals,
  settleCast,
  isHiddenRival,
  noteRivals,
  raceRival,
  roleOf,
  storyCast,
  unmask,
} from './campaignRivals';
import {
  moveThread,
  startThreads,
  threadOf,
  threadSkill,
} from './campaignThreads';
import { defeatPlan, INJURIES } from './campaignDefeat';
import { isFinalArc } from './campaignHand';
import { clampMood, isTownTalk, nextOf, townTalkRegard } from './campaignTalk';
import { drawOf, G, happens, jittered } from './campaignGrades';
import { notePace, paceStep, raiseScheme } from './campaignPace';
import {
  afflictionsOf,
  afflictionKind,
  breakVow,
  easeAffliction,
  fearsOf,
  gainAffliction,
  sceneAffliction,
} from './campaignAfflictions';
import {
  applyRegard,
  echoStanding,
  fallRuler,
  hasLivingTowns,
} from './campaignTowns';
import { fightWords, startDuel, wear, type DuelEnd } from './campaignDuel';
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
  tollPrice,
  unrecovered,
} from './campaignCosts';
import { cluesFor, endingWithClues, revealClue } from './campaignClues';
import { fateOfEntry, foeFateOf, hasAdversary } from './campaignAdversary';
import {
  applyMark,
  emptyMarks,
  hasMarks,
  injuriesOf,
  injure,
  isMarkEffect,
  limpDays,
  townKey,
  type MarkEffect,
} from './campaignMarks';
import {
  applyArrest,
  applySneak,
  enterTown,
  findLoot,
  forgetUpgrade,
  isInfiltration,
  leaveTown,
  resolveService,
  resolveTown,
  serviceDecision,
  startArrest,
  townDecision,
} from './campaignVisit';
// Members live in their own module; these stay part of the campaign's API.
export {
  addBond,
  bestActor,
  bondOf,
  characterOf,
  dangerHere,
  dangerOf,
  depthOf,
  freeMembers,
  hasDire,
  isClimax,
  isCursed,
  itemBonus,
  members,
  optionView,
  partsOf,
  passivesOf,
  pressureLevel,
  shownChance,
  situationDecision,
  situationOf,
  skillBreakdown,
  sum,
} from './campaignMembers';
// Drawing scenes lives in its own module; these stay part of the campaign's API.
export {
  arcOf,
  beginSituation,
  companySize,
  drawSituation,
  fits,
  hailRivals,
  inRules,
  placeRumour,
  samePlace,
  situationFits,
  startSituation,
  villainBossOf,
  visit,
  weightedPick,
} from './campaignDraw';
// Towns live in their own module; these stay part of the campaign's API.
export {
  informantFree,
  merchantMood,
  priceOf,
  receiverOf,
  serviceDecision,
  stockOf,
  storiesWaiting,
  townDecision,
  townOf,
} from './campaignVisit';
import {
  beginVigil,
  endCampTalk,
  finalDrawn,
  giveHint,
  handHint,
  noReturnDecision,
  pushEntry,
  resolveCamp,
  resolveNight,
  resolveNoReturn,
  resolveWatch,
  watchDecision,
} from './campaignVigil';
import {
  continueDuel,
  duelEnding,
  onGround,
  resolveDuelChoice,
} from './campaignFight';
import {
  arcOf,
  beginArc,
  captivesSettled,
  drawSituation,
  followRumour,
  isDuel,
  lairTownReacts,
  leadingRumour,
  newPlace,
  placeRumour,
  prizeEnd,
  prizeSettled,
  samePlace,
  stageAt,
  visit,
  weightedPick,
} from './campaignDraw';
import {
  NAMES_OTHER,
  addBond,
  characterOf,
  companyHas,
  freeMembers,
  hasDire,
  isClimax,
  memberOf,
  partsOf,
  passivesOf,
  situationDecision,
  situationOf,
} from './campaignMembers';

// --- Tuning ---------------------------------------------------------------------

export const T = CAMPAIGN.tuning;
export const HUB = () => T.hubs;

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
export const DIRE_PENALTY: Partial<Record<DireId, number>> = {
  deathsDoor: 15,
  gravelyIll: 10,
};
export const HELD_CURSE_PENALTY = 10;
export const SOCIAL: readonly Skill[] = SKILL_FAMILIES.social;
/** Company dire states: penalty on social skills. */
export const STANDING_PENALTY: Partial<Record<DireId, number>> = {
  outlawed: 5,
  swornEnemy: 5,
  hunted: 10,
};
const SAVING_ITEM = 'item-healing-potion';
export const MAX_HUNGER_PENALTY = 20;
export const ITEMS = new Map(ARENA.items.map((i) => [i.id, i]));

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
/** The cast conditions of a situation, as one key (scenes that ask the same share an answer within a draw). */
const CAST_KEYS = new WeakMap<Situation, string>();
const castKeyOf = (situation: Situation, when: SituationWhen) => {
  let key = CAST_KEYS.get(situation);
  if (key === undefined) {
    key = `${when.cast!.join(',')}|${!!when.hidden}|${!!when.unmasked}|${when.attitude ?? ''}`;
    CAST_KEYS.set(situation, key);
  }
  return key;
};

/** Answers of `castFit` while one draw runs (the state does not change between its checks and its weights). */
let castMemo: Map<string, CastMember | undefined> | undefined;

/** Runs a draw's checks and weights with `castFit` remembered for the draw. */
export const withCastMemo = <R>(fn: () => R): R => {
  if (castMemo) return fn();
  castMemo = new Map();
  try {
    return fn();
  } finally {
    castMemo = undefined;
  }
};

export const castFit = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) => {
  const when = situation.when;
  if (!when?.cast) return undefined;
  if (!castMemo) return findCast(state, campaign, when);
  const key = castKeyOf(situation, when);
  if (castMemo.has(key)) return castMemo.get(key);
  const found = findCast(state, campaign, when);
  castMemo.set(key, found);
  return found;
};

const findCast = (
  state: CampaignState,
  campaign: Campaign,
  when: SituationWhen,
) => {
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

export type Context = {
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
export const afflict = (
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
export const nightmares = (ctx: Context, random: Random) => {
  const free = freeMembers(ctx.state);
  if (!free.length || random.next() >= T.afflictions.nightmareChance) return;
  afflict(ctx, random.pick(free), 'nightmares', 'dread');
};

export const contextFor = (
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
export const announce = (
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

export const flush = (ctx: Context) => {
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
export const passDays = (ctx: Context, days: number, fed = false) => {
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

export const setDire = (ctx: Context, id: DireId, member?: string) => {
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

export const cure = (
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

export const applyEffect = (ctx: Context, effect: Effect) => {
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
export const applyCost = (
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
export const clash = (ctx: Context, option: SceneOption) => {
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

export const tire = (ctx: Context, id: string, by: number) => {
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
export const expire = (state: CampaignState) => {
  for (const id of state.order) {
    const m = state.members[id];
    m.ailments = m.ailments.filter((a) => a.until > state.clock);
  }
};

/** An arc's end: set out again or retire; the last arc against the hand only ends the campaign. */
export const arcEndDecision = (ending: ArcEnding, final = false): Decision => ({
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
export const overIfNobody = (state: CampaignState) => {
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

export const finishSituation = (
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
export const closeArc = (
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
