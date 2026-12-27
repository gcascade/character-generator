import { SKILL_FAMILIES, type Skill, type Wound } from '../types/arena';
import type { Character } from '../types/character';
import { type Npc } from '../types/npc';
import {
  type Danger,
  type QuestRef,
  type AlignmentPart,
  type AppliedEffect,
  type Arc,
  type ArcEnding,
  type Campaign,
  type CampaignState,
  type Decision,
  type Toll,
  type VillainFate,
  type DireId,
  type Entry,
  type Member,
  type MemberState,
  type Modifier,
  type OptionView,
  type Outcome,
  type Place,
  type PlaceKind,
  type Result,
  type SceneOption,
  type Situation,
  type SituationWhen,
  type Stage,
  type Act,
  type Passive,
  type CastMember,
  type AttitudeWord,
  PASSIVES,
  PLACE_KINDS,
} from '../types/campaign';
import { ARENA, CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { withDepth } from './depth';
import { createRandom, type Random } from './random';
import {
  actAt,
  actPlan,
  actsOf,
  hasCosts,
  hasAfflictions,
  hasGradedRules,
  hasFittingEnds,
  hasFreshScenes,
  hasOwnConfrontation,
  hasFinale,
  hasSoundScenes,
  hasLoot,
  hasPace,
  hasTalk,
  hasTownTalk,
  hasHarshDefeats,
  hasThreads,
  hasHand,
  hasPlaytestFixes,
  hasVariety,
  PLOT_RULES,
  rulesOf,
} from './campaignPlot';
import {
  castFateOf,
  castGone,
  returningCast,
  rivalBack,
  hasRivalSequels,
  hasStoryRivals,
  isHiddenRival,
  noteRivals,
  raceRival,
  roleOf,
  startAttitudeOf,
  unmask,
} from './campaignRivals';
import {
  longestAsleep,
  startThreads,
  threadFits,
  threadOf,
  questDrawn,
} from './campaignThreads';
import { captivesOf } from './campaignDefeat';
import { isFinalArc } from './campaignHand';
import {
  finaleArc,
  finaleAt,
  lastRoadOpen,
  letterFound,
  lettersSettle,
} from './campaignFinale';
import {
  drawTrace,
  foeTrace,
  legacyFoe,
  outsideLegacy,
  tracesFor,
  type Finished,
} from './campaignLegacy';
import { drawRelic, relicTold, syncRelics } from './campaignRelics';
import {
  isTownTalk,
  nextOf,
  openingMood,
  townTalkRegard,
} from './campaignTalk';
import { drawOf, G, jittered, rising } from './campaignGrades';
import {
  notePace,
  paceOfStory,
  paceStep,
  raiseScheme,
  runRaisesDanger,
  startPace,
} from './campaignPace';
import { sceneSky, skyModifiers, skyOf } from './campaignSky';
import {
  anyAfflicted,
  sceneAffliction,
  tagsOf as afflictionTags,
  tierOf,
  weightOn,
  type Weight,
} from './campaignAfflictions';
import {
  hasLivingTowns,
  factionKey,
  regardValue,
  townFits,
  townMemberFits,
  townRegard,
} from './campaignTowns';
import { openingNode, tellLieutenants } from './campaignPrepared';
import { fightWords, startDuel, wear, type DuelEnd } from './campaignDuel';
import { TOLL_KINDS, tollPrice, unrecovered } from './campaignCosts';
import {
  clueModifiers,
  clueWanted,
  endingWithClues,
  foundOfKind,
  withClueSlots,
} from './campaignClues';
import {
  fateOfEntry,
  foeFateOf,
  freeLieutenant,
  hasAdversary,
  villainAt,
} from './campaignAdversary';
import {
  fulfilOmen,
  injuryModifiers,
  hasMarks,
  injuriesOf,
  injure,
  markFits,
  markMemberFits,
  markWeight,
  sceneMarks,
  withFavourSlots,
} from './campaignMarks';
import {
  enterTown,
  findLoot,
  isInfiltration,
  leaveTown,
  resolveService,
  resolveTown,
  serviceDecision,
  startArrest,
  townDecision,
} from './campaignVisit';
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
  CLOSE_CHOICE,
  afterFarewell,
  canClose,
  openClosing,
  resolveClosing,
} from './campaignClosing';
import {
  beginVigil,
  campFor,
  endCampTalk,
  finalDrawn,
  handHint,
  noReturnDecision,
  pushEntry,
  resolveCamp,
  resolveNight,
  resolveNoReturn,
  resolveWatch,
  startCamp,
  watchDecision,
} from './campaignVigil';
import {
  continueDuel,
  duelEnding,
  onGround,
  resolveDuelChoice,
} from './campaignFight';
import {
  arcPlan,
  castFor,
  drawArc,
  isStoryGoal,
  joinState,
  recruitsFor,
  startState,
  withStory,
} from './campaignStart';
import {
  RIVAL_PRIZE,
  captivesSettled,
  facesAdversary,
  goToLair,
  isDuel,
  lairTownReacts,
  confrontationOf,
  facedBefore,
  prizeEnd,
  prizeSettled,
  rivalAtLair,
} from './campaignLair';
import {
  crossroadsFor,
  crossroadsNow,
  followRumour,
  newPlace,
  townNames,
  visit,
} from './campaignRoad';
import type { Context } from './campaignOutcome';
import {
  adversaryAfter,
  afflictionsAfter,
  announce,
  applyCost,
  applyEffect,
  changeAttitude,
  clash,
  contextFor,
  escalate,
  expire,
  flush,
  grow,
  harshDefeat,
  holdsFamily,
  knewOf,
  nightmares,
  passDays,
  planCost,
  tire,
  tollDecision,
} from './campaignOutcome';
import {
  closeStory,
  comeBack,
  holds,
  onTheWay,
  openStory,
  remember,
  roadGoesOn,
  storyCast,
  storyEve,
  storyLair,
  seasonNow,
  storySky,
  storyTurn,
  suitsStory,
  worldId,
  worldMember,
} from './campaignStory';
import { storyShare } from './campaignStoryShare';
export {
  afflict,
  contextFor,
  announce,
  flush,
  villainClock,
  villainDaysOf,
  passDays,
  setDire,
  applyEffect,
  applyCost,
  clash,
  tire,
  applyEffects,
  expire,
} from './campaignOutcome';
export type { Context } from './campaignOutcome';
export {
  newPlace,
  samePlace,
  visit,
  placeRumour,
  crossroadsFor,
} from './campaignRoad';
export { hailRivals } from './campaignLair';
export { seasonNow } from './campaignStory';
export {
  arcPlan,
  drawArc,
  startSeasonOf,
  seasonOf,
  startCampaign,
  generatedRecruit,
  recruitsFor,
  castFor,
  startState,
} from './campaignStart';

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
export const SAVING_ITEM = 'item-healing-potion';
const MAX_HUNGER_PENALTY = 20;
/** Every item the road knows: the arena's, then the storied relics (spec 027 stage 3), which only a campaign has. */
type RoadItem = { id: string; bonuses?: Partial<Record<Skill, number>> };
export const ITEMS: ReadonlyMap<string, RoadItem> = new Map(
  [
    ...(ARENA.items as RoadItem[]),
    ...CAMPAIGN.relics.map((r): RoadItem => ({
      id: r.id,
      bonuses: { [r.skill]: r.bonus },
    })),
  ].map((i) => [i.id, i]),
);
const RELIC_SKILLS = new Map(CAMPAIGN.relics.map((r) => [r.id, r.skill]));

// --- Starting a campaign --------------------------------------------------------

// --- Cast (stage 5, research R13, R14) ---------------------------------------------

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
export const castOf = (campaign: Campaign, arc: number): CastMember[] => {
  const cast = campaign.arcs[arc]?.cast ?? [];
  // Spec 028: a written story brings its own people.
  const own = storyCast(campaign, arc);
  return own.length ? [...own, ...cast] : cast;
};

export const castMember = (campaign: Campaign, id: string) => {
  for (const arc of campaign.arcs) {
    const found = arc.cast?.find((c) => c.id === id);
    if (found) return found;
  }
  // Spec 028: someone of the shared world.
  return id.startsWith('w-') ? worldMember(id) : undefined;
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
const withCastMemo = <R>(fn: () => R): R => {
  if (castMemo) return fn();
  castMemo = new Map();
  try {
    return fn();
  } finally {
    castMemo = undefined;
  }
};

const castFit = (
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

/** Spec 025 (rules 32): read from `state.rules`, set at each arc start, for functions without the campaign. */
const varietyOn = (state: CampaignState) => (state.rules ?? 0) >= 32;

/** Spec 025 (rules 32): the company has met this side character once more (replayed, never stored). */
const acquaint = (state: CampaignState, cast: string) => {
  if (!varietyOn(state)) return;
  const known = (state.acquainted ??= {});
  known[cast] = (known[cast] ?? 0) + 1;
};

/** A scene that unmasks a traitor: it names a traitor and nobody else, before the unmasking. */
const unmasks = (when: SituationWhen) =>
  when.cast?.length === 1 && when.cast[0] === 'traitor' && !when.unmasked;

const findCast = (
  state: CampaignState,
  campaign: Campaign,
  when: SituationWhen,
) => {
  // Spec 025 (rules 32): a traitor the company has never met cannot be unmasked.
  const strangers = unmasks(when) && varietyOn(state);
  const fitting = castOf(campaign, state.arc).filter((c) => {
    // Spec 024: the role played now (a hidden rival passes for a stranger); a reveal scene wants a hidden rival.
    const role = roleOf(state, c);
    // Spec 025 (rules 32): a traitor not yet unmasked passes for an ally in every ally scene.
    const passes =
      varietyOn(state) &&
      role === 'traitor' &&
      !isRevealed(state, c.id) &&
      when.cast!.includes('ally');
    if (
      when.hidden
        ? !isHiddenRival(state, c)
        : !when.cast!.includes(role) && !passes
    )
      return false;
    // A traitor plays the ally until the twist unmasks them, once; a showdown (rules ≥ 28) wants one unmasked.
    if (
      c.role === 'traitor' &&
      castFateOf(state, c.id) !== 'turned' &&
      isRevealed(state, c.id) !== !!when.unmasked
    )
      return false;
    if (strangers && c.role === 'traitor' && !state.acquainted?.[c.id])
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
  // Spec 025 (rules 32): a traitor seeks the company out before the twist.
  if (varietyOn(state) && !when.unmasked) {
    const sly = fitting.find(
      (c) => c.role === 'traitor' && !state.acquainted?.[c.id],
    );
    if (sly) return sly;
  }
  const seen = (c: CastMember) => state.lastSeen[c.id] ?? -1;
  return fitting.reduce((a, b) => (seen(b) < seen(a) ? b : a));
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
export const depthOf = (character: Character) => {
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
export const companyHas = (state: CampaignState, passive: Passive) =>
  freeMembers(state).some((id) =>
    state.members[id].items.some((item) =>
      CAMPAIGN.passives[item]?.includes(passive),
    ),
  );

/** Ids that `bonusFor` can name: trait, weakness, items, passives. */
const tagsOf = (state: CampaignState, campaign: Campaign, id: string) => {
  const character = characterOf(campaign, id);
  const depth = character ? depthOf(character) : undefined;
  const m = state.members[id];
  return [
    depth?.traitId,
    depth?.weaknessId,
    `season.${seasonNow(campaign, state)}`,
    ...m.items,
    ...passivesOf(m),
  ].filter((tag): tag is string => !!tag);
};

export const hasDire = (m: MemberState, id: DireId) =>
  m.dire.some((d) => d.id === id);

export const isCursed = (m: MemberState) => hasDire(m, 'cursed');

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
  const level = m.upgrades?.[itemId];
  if (!level) return own;
  // A relic the company chose to keep serves it better on its own skill.
  return (CAMPAIGN.forge[itemId] ?? RELIC_SKILLS.get(itemId)) === skill
    ? own + level * T.forgeStep
    : own;
};

export const sum = (modifiers: Modifier[]) =>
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
  // Rules 33: words are not harder to say in the dark.
  if (
    !state.situation?.inTown &&
    option.skill &&
    !(option.reply && hasSoundScenes(campaign, state.arc))
  ) {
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
export const NAMES_OTHER = new Set(
  Object.entries(CAMPAIGN_TEXTS.en.situations)
    .filter(([, texts]) => JSON.stringify(texts).includes('{other}'))
    .map(([id]) => id),
);

const bondKey = (a: string, b: string) => [a, b].sort().join('|');

export const bondOf = (state: CampaignState, a: string, b: string) =>
  state.bonds[bondKey(a, b)] ?? 0;

export const addBond = (
  state: CampaignState,
  a: string,
  b: string,
  by: number,
) => {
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
export const situationOf = (id: string) => SITUATIONS.get(id);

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
  // Spec 028: a way the story has not opened is not shown at all.
  if (option.if && !holds(state, option.if))
    return { ...unreadView(option, index), hidden: true };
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
  if (needs?.season && seasonNow(campaign, state) !== needs.season) {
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

/**
 * While a replay runs, the option its next stored choice takes: the views of the others, never read, are left empty.
 * Undefined everywhere else, and for the decision a replay ends on.
 */
let nextChoice: number | undefined;

const unreadView = (option: SceneOption, index: number): OptionView => ({
  index,
  id: option.id,
  approach: option.approach,
  modifiers: [],
  available: false,
});

export const situationDecision = (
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
          nextChoice === undefined || nextChoice === i
            ? optionView(state, campaign, situation, o, i)
            : unreadView(o, i),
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

export const stageAt = (state: CampaignState, seed: string): Stage => {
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
  'trace',
  'relic',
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

type Check = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  when: SituationWhen,
  free: number,
) => boolean;

/** What each condition about the company asks (those about who acts are in `memberFits`). */
const CHECKS: { [K in keyof SituationWhen]?: Check } = {
  members: (_s, _c, _t, { members }, free) =>
    !(members!.min && free < members!.min) &&
    !(members!.max && free > members!.max),
  minGold: (state, _c, _t, when) => state.gold >= when.minGold!,
  rumour: (state, _c, _t, when) => state.rumours.includes(when.rumour!),
  dire: (state, _c, _t, when) => companyHolds(state, when.dire!),
  noSupplies: (state, _c, _t, _w, free) => state.supplies < 2 * free,
  desperate: (_s, _c, _t, _w, free) => free === 1,
  betrayer: (state) =>
    !!state.betrayer && freeMembers(state).includes(state.betrayer),
  recruit: (state, campaign, _t, when) =>
    !!recruitFor(state, campaign, when.recruit!),
  cast: (state, campaign, situation) => !!castFit(state, campaign, situation),
  // Spec 024: the last fight against the rival company is only ever played when it beat the adversary.
  lairWon: (state) => state.rivalLair?.outcome === 'won',
  // Stage 2: a clue scene only while such a clue is still to be found.
  clue: (state, campaign, _t, when) => clueWanted(campaign, state, when.clue!),
  // Spec 020 stage 4: the adversary's people, moves and sworn enemies.
  lieutenant: (state, campaign) => !!freeLieutenant(campaign, state),
  move: (state, _c, _t, when) =>
    state.moves.includes(when.move!) &&
    (when.move !== 'hostage' || !!state.hostage),
  sworn: (state) => !!state.sworn,
  // Spec 021 stage 3: a recovery scene needs something lost.
  lost: (state, campaign) =>
    unrecovered(state, hasPlaytestFixes(campaign, state.arc)).length > 0,
  // Spec 022 stage 4: a rescue needs someone held.
  captive: (state) => captivesOf(state).length > 0,
};

/** Spec 020 stage 5: debts, favours, standing, rivals, omens and injuries come back. */
const MARK_KEYS = [
  'debt',
  'favour',
  'standing',
  'rival',
  'omen',
  'injury',
] as const;
const checkMarks: Check = (state, campaign, situation, when) =>
  markFits(state, situation, when, campaign.seed);

/** Spec 021 stage 5: a street scene answers the town's ruler, regard and factions. */
const TOWN_KEYS = ['ruler', 'rule', 'regard', 'townFaction'] as const;
const checkTown: Check = (state, campaign, _t, when) =>
  townFits(campaign, state, when);

const checkRoaming: Check = (state) =>
  roamingFits(state) && !(state.act && state.act !== 'hunt');

const checkSeason: Check = (state, campaign, situation) =>
  situation.seasons!.includes(seasonNow(campaign, state));

const checkMembers: Check = (state, campaign, situation, when) =>
  // A scene about an affliction while nobody carries one: no member could fit (the same answer, sooner).
  !(when.affliction && !anyAfflicted(state)) &&
  state.order.some(
    (id) =>
      state.members[id].status === 'free' &&
      memberFits(state, campaign, situation, id),
  );

const CHECKS_OF = new WeakMap<Situation, Check[]>();
/** Only the checks a situation asks for: most set one or two conditions (replays draw thousands of times). */
const checksOf = (situation: Situation) => {
  let checks = CHECKS_OF.get(situation);
  if (!checks) {
    const when = whenOf(situation);
    checks = WHEN_KEYS.flatMap((key) => (when[key] && CHECKS[key]) || []);
    if (MARK_KEYS.some((key) => when[key])) checks.push(checkMarks);
    if (TOWN_KEYS.some((key) => when[key])) checks.push(checkTown);
    if (situation.kind === 'boss' && !isClimax(situation))
      checks.push(checkRoaming);
    if (situation.seasons) checks.push(checkSeason);
    if (namesMember(situation)) checks.push(checkMembers);
    CHECKS_OF.set(situation, checks);
  }
  return checks;
};

export const fits = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  // Counted once per draw by the caller (replays draw thousands of times).
  free = freeMembers(state).length,
) => {
  // Whatever it asks, a scene needs a free member; most set no condition.
  if (free <= 0) return false;
  if (isPlain(situation)) return true;
  const when = whenOf(situation);
  for (const check of checksOf(situation))
    if (!check(state, campaign, situation, when, free)) return false;
  return true;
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

/** How much each situation weighs in this draw; what holds for the whole draw is worked out once. */
const weigher = (
  state: CampaignState,
  campaign: Campaign,
  /** Scenes told in the last arcs (looking each one up in `told` costs more). */
  recent: ReadonlySet<string>,
) => {
  const adversary = hasAdversary(campaign, state.arc);
  const haunted = adversary
    ? villainAt(campaign, state.arc)?.places
    : undefined;
  const marks = hasMarks(campaign, state.arc);
  const danger = T.dangerWeight[dangerHere(state)];
  const again = hasFreshScenes(campaign, state.arc)
    ? T.variety!.recentWeight
    : 0.3;
  return (situation: Situation) =>
    weightOf(
      state,
      campaign,
      situation,
      adversary,
      haunted,
      marks,
      danger,
      recent,
      again,
    );
};

const weightOf = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  adversary: boolean,
  haunted: readonly PlaceKind[] | undefined,
  marks: boolean,
  danger: number,
  recent: ReadonlySet<string>,
  /** How much a scene told in the last arcs still weighs. */
  again: number,
) => {
  let weight = situation.weight ?? 1;
  // Without conditions, only the last factors below could count (the same ones, in the same order).
  if (!situation.when) {
    if (recent.has(situation.id)) weight *= again;
    const places = situation.places;
    if (places) weight *= 1.5;
    if (situation.kind === 'encounter') weight *= danger;
    if (adversary && places && haunted?.some((p) => places.includes(p)))
      weight *= T.placeWeight;
    return weight;
  }
  const when = whenOf(situation);
  // Side characters come back (stage 5): first those not met yet, then the ones whose feelings have turned.
  if (when.cast) {
    const cast = castFit(state, campaign, situation);
    if (cast && state.lastSeen[cast.id] === undefined) weight *= T.castWeight;
    if (when.attitude) weight *= T.attitudeWeight;
    // Spec 025: a traitor seeks the company out; the better it knows them, the likelier the unmasking.
    if (cast?.role === 'traitor' && varietyOn(state)) {
      // A traitor met is no newcomer, yet the twist still looks for them as it did for one never met.
      if (unmasks(when))
        weight *=
          rising(state.acquainted?.[cast.id] ?? 0, T.variety!.unmask) *
          (state.lastSeen[cast.id] === undefined ? 1 : T.castWeight);
      else if (!when.unmasked && !state.acquainted?.[cast.id])
        weight *= T.variety!.traitorMeet;
    }
  }
  // Small companies meet more newcomers (R12); the betrayer's hour comes fast.
  if (when.recruit) weight *= T.recruitWeights[companySize(state)];
  if (when.betrayer) weight *= T.betrayalWeight;
  // Rules ≥ 36: a remedy, a rescue or lost goods may still be sought the same way twice.
  if (recent.has(situation.id))
    weight *=
      when.dire || when.captive || when.lost || when.noSupplies ? 0.3 : again;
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
    weight *= danger;
  }
  // Spec 020 stage 4: the adversary's people come after a move, sworn enemies come back, favourite haunts.
  if (adversary) {
    if (when.lieutenant && state.moves.includes('lieutenant'))
      weight *= T.moveWeight;
    if (when.move) weight *= T.moveWeight;
    if (when.sworn) weight *= T.swornWeight;
    const haunts = situation.places && haunted;
    if (haunts && situation.places!.some((p) => haunts.includes(p)))
      weight *= T.placeWeight;
  }
  // Spec 021 stage 3: what was lost can be found again.
  if (when.lost) weight *= T.markWeight;
  if (when.captive) weight *= T.defeat?.rescueWeight ?? 1;
  // Spec 021 stage 4: an affliction brings its own scenes.
  if (when.affliction) weight *= T.markWeight;
  // Spec 020 stage 5: what the company left behind comes back first.
  return marks ? weight * markWeight(situation) : weight;
};

export const weightedPick = <T>(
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
  !s.story &&
  s.kind !== 'town' &&
  s.kind !== 'errand' &&
  !s.camp &&
  !s.when?.trace &&
  !s.when?.relic &&
  !s.villain;

/** Told beside the hunt (personal quests, traces, storied relics): no turn, no pace, no crossroads after it. */
const isApart = (s: Situation) =>
  !!s.when?.thread ||
  !!s.when?.trace ||
  !!s.when?.relic ||
  s.story?.on === 'after';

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
export const inRules = (s: Situation, rules: number) =>
  (s.since ?? 0) <= rules && (s.until === undefined || rules < s.until);

type Pool = {
  situations: Situation[];
  /** Ids, read in one place: situations have many shapes, so reading `s.id` in the loop is slow. */
  ids: string[];
  /** Scenes without any condition: only a free member is needed. */
  plain: boolean[];
  /** The scenes that ask exactly the same share a number: one answer of `fits` serves them all within a draw. */
  asks: number[];
};
/** Everything `fits` reads of a scene, as one key (a foretold scene is looked up by its id). */
const asksOf = (s: Situation) =>
  JSON.stringify([
    s.when,
    s.seasons,
    s.scope,
    s.kind === 'boss' && (isClimax(s) ? 'climax' : 'roaming'),
    s.when?.omen && s.id,
  ]);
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
    const keys = situations.map(asksOf);
    const distinct = [...new Set(keys)];
    pool = {
      situations,
      ids: situations.map((s) => s.id),
      plain: situations.map(isPlain),
      asks: keys.map((k) => distinct.indexOf(k)),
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

/** Quest scenes by `family|kind` (`family|` when any kind fits), to skip those no member's quest could take. */
const QUEST_INDEX = (() => {
  const index = new Map<string, Situation[]>();
  for (const s of QUEST_SCENES) {
    const key = `${s.when!.thread!.family}|${s.when!.thread!.kind ?? ''}`;
    index.set(key, [...(index.get(key) ?? []), s]);
  }
  return index;
})();
const QUEST_ORDER = new Map(QUEST_SCENES.map((s, i) => [s, i]));
const NO_SCENES: Situation[] = [];

/** The families a member's quest could take a scene of now (motifs and the rest are checked by `fits`). */
const familiesOf = (state: CampaignState, member: string) => {
  const thread = threadOf(state, member);
  if (!thread) return undefined;
  if (thread.state === 'dormant')
    return { kind: thread.kind, families: ['meet'] };
  if (thread.state !== 'open') return undefined;
  return {
    kind: thread.kind,
    families: thread.due ? ['step', 'setback', 'resolve'] : ['step', 'setback'],
  };
};

/** The quest scenes some free member's quest could take now. */
const questCandidates = (state: CampaignState, members: string[]) => {
  const found = new Set<Situation>();
  for (const m of members)
    for (const s of questScenesOf(state, m)) found.add(s);
  return found;
};

/** The quest scenes a member's quest could take now, in content order. */
const questScenesOf = (state: CampaignState, member: string) => {
  const wanted = familiesOf(state, member);
  if (!wanted) return NO_SCENES;
  const scenes: Situation[] = [];
  for (const family of wanted.families) {
    for (const s of QUEST_INDEX.get(`${family}|${wanted.kind}`) ?? NO_SCENES)
      scenes.push(s);
    for (const s of QUEST_INDEX.get(`${family}|`) ?? NO_SCENES) scenes.push(s);
  }
  return scenes.sort((a, b) => QUEST_ORDER.get(a)! - QUEST_ORDER.get(b)!);
};

/** Spec 025: whether a quest scene is reserved to some members (class, alignment, trait, weakness). */
const personalFit = (s: Situation) =>
  !!(
    s.when?.classes ||
    s.when?.alignments ||
    s.when?.trait ||
    s.when?.weakness
  );

/** Before rules 32: every scene that fits, then who each could name (the members in the scenes' order). */
const olderQuestScenes = (
  state: CampaignState,
  campaign: Campaign,
  everyone: string[],
  rules: number,
  key: string,
  spaced: boolean,
) => {
  // A cheap look at the members' threads first: a scene no free member's quest could take never fits.
  const candidates = questCandidates(state, everyone);
  if (!candidates.size) return undefined;
  const free = everyone.length;
  const scenes = QUEST_SCENES.filter(
    (s) =>
      candidates.has(s) && inRules(s, rules) && fits(state, campaign, s, free),
  );
  if (!scenes.length) return undefined;
  // Who each scene could name, worked out once.
  const fitting = scenes.map((s) => fittingMembers(state, campaign, s));
  const members = [...new Set(fitting.flat())];
  if (!questDrawn(state, members, key, spaced)) return undefined;
  const member = longestAsleep(state, members)[0];
  return { member, mine: scenes.filter((_, i) => fitting[i].includes(member)) };
};

/**
 * Spec 025 (rules 32): the same members and scenes, worked out member by member (more scenes since then): a member is
 * in when one of their quest's scenes fits them, in the order of their first fitting scene.
 */
const questScenesFor = (
  state: CampaignState,
  campaign: Campaign,
  everyone: string[],
  rules: number,
  key: string,
  spaced: boolean,
) => {
  const free = everyone.length;
  const known = new Map<Situation, boolean>();
  const sceneFits = (s: Situation) => {
    let ok = known.get(s);
    if (ok === undefined) {
      ok =
        inRules(s, rules) &&
        suitsStory(campaign, state.arc, s.id) &&
        fits(state, campaign, s, free);
      known.set(s, ok);
    }
    return ok;
  };
  const candidates = new Map(everyone.map((m) => [m, questScenesOf(state, m)]));
  // Each member's first fitting scene, in content order: the members come in that order, as they always did.
  const first = new Map(
    everyone.map((m) => {
      const index = candidates
        .get(m)!
        .findIndex((s) => sceneFits(s) && memberFits(state, campaign, s, m));
      return [
        m,
        index < 0 ? -1 : QUEST_ORDER.get(candidates.get(m)![index])!,
      ] as const;
    }),
  );
  const members = everyone
    .filter((m) => first.get(m)! >= 0)
    .sort((a, b) => first.get(a)! - first.get(b)!);
  if (!members.length || !questDrawn(state, members, key, spaced))
    return undefined;
  const member = longestAsleep(state, members)[0];
  return {
    member,
    mine: candidates
      .get(member)!
      .filter((s) => sceneFits(s) && memberFits(state, campaign, s, member)),
  };
};

/**
 * Spec 023 stage 1 (research R2): before an ordinary scene, a member's quest may take the evening, more likely the
 * longer it has slept (graded, own streams `${seed}:quest:${arc}:${situations}`); the hunt's own draws stay as they
 * were. The member whose quest slept longest gets it; a scene they already lived weighs less.
 */
const drawQuest = (state: CampaignState, campaign: Campaign) => {
  if (!hasThreads(campaign, state.arc)) return false;
  const key = `${campaign.seed}:quest:${state.arc}:${state.situations}`;
  const spaced = hasPlaytestFixes(campaign, state.arc);
  const everyone = freeMembers(state);
  // The draw's chance only grows with the longest sleep, and the members a scene fits are free members: when the same
  // draw over everyone free says no, it says no for them too (replays draw here before every scene).
  if (!questDrawn(state, everyone, key, spaced)) return false;
  const rules = rulesOf(campaign, state.arc);
  // Spec 025 (rules 32): a scene made for this member weighs more, one anybody lived already much less.
  const variety = hasVariety(campaign, state.arc) ? T.variety! : undefined;
  const picked = variety
    ? questScenesFor(state, campaign, everyone, rules, key, spaced)
    : olderQuestScenes(state, campaign, everyone, rules, key, spaced);
  if (!picked) return false;
  const { member } = picked;
  let { mine } = picked;
  // Rules 33: two members never live the very same scene one after the other.
  if (hasSoundScenes(campaign, state.arc)) {
    const last = state.history.findLast((e) => e.kind !== 'announcement');
    mine = mine.filter((s) => s.id !== last?.situationId);
    if (!mine.length) return false;
  }
  const told = threadOf(state, member)?.told ?? [];
  const random = createRandom(`${key}:scene`);
  // Rules 31: a scene someone else lived in this arc weighs less too.
  const heard = (s: Situation) => spaced && state.told[s.id] === state.arc;
  const situation = weightedPick(random, mine, (s) =>
    variety
      ? (s.weight ?? 1) *
        (personalFit(s) ? variety.fitWeight : 1) *
        (state.told[s.id] !== undefined ? variety.livedWeight : 1)
      : (s.weight ?? 1) *
        (told.includes(s.id) ? 0.3 : 1) *
        (heard(s) ? 0.3 : 1),
  );
  if (spaced) state.questAt = state.situations;
  startSituation(state, campaign, situation, random, false, member);
  return true;
};

/** Something beside the hunt: what an earlier company left, a storied relic, a member's own quest. */
export const drawAside = (state: CampaignState, campaign: Campaign) =>
  drawTrace(state, campaign) ||
  drawRelic(state, campaign) ||
  drawQuest(state, campaign);

export const drawSituation = (state: CampaignState, campaign: Campaign) => {
  // Spec 028: a written story says itself what comes next, up to the confrontation.
  if (state.story) {
    if (state.relics) syncRelics(state);
    if (state.act !== 'confrontation') {
      storyTurn(state, campaign);
      return;
    }
    if (storyEve(state, campaign)) return;
  }
  const random = createRandom(
    `${campaign.seed}:draw:${state.arc}:${state.turn}`,
  );
  const stage = stageAt(state, campaign.seed);
  if (state.relics) syncRelics(state);
  if (stage !== 'climax' && state.turn > 0) {
    // Spec 026 stage 2: something an earlier company left may be met first.
    if (drawAside(state, campaign)) return;
  }
  // The twist is drawn once.
  if (stage === 'twist' && state.pace) state.twistDue = false;
  const climax = stage === 'climax';
  const free = freeMembers(state).length;
  // Spec 024 (rules ≥ 28): the rival company may have reached the lair first; too late, there is no confrontation.
  if (climax && !state.story && rivalAtLair(state, campaign)) return;
  // Spec 020: newer scenes never reach older arcs; with acts, a scene keeps to its acts.
  const rules = rulesOf(campaign, state.arc);
  const known = (s: Situation) => inRules(s, rules);
  // Scenes already told in this arc and in the last ones, once per draw (looking each one up in `told` costs more).
  const toldNow = new Set<string>();
  const recent = new Set<string>();
  for (const id in state.told) {
    const arc = state.told[id];
    if (arc === state.arc) toldNow.add(id);
    if (arc >= state.arc - 2) recent.add(id);
  }
  // Place, rules and act come from a cached pool; only what changes with the state is checked here.
  const byStage = (wanted: Stage, placed: boolean) => {
    const { situations, ids, plain, asks } = poolFor(
      wanted,
      climax,
      placed ? state.place.kind : undefined,
      rules,
      state.act,
    );
    const fitting: Situation[] = [];
    const answers: (boolean | undefined)[] = [];
    for (let i = 0; i < situations.length; i++) {
      if (toldNow.has(ids[i])) continue;
      const ok = plain[i]
        ? free > 0
        : (answers[asks[i]] ??= fits(state, campaign, situations[i], free));
      if (ok) fitting.push(situations[i]);
    }
    return fitting;
  };
  const pick = () => {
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
    // Rules ≥ 36: the adversary waits in a town, so the confrontation is not on a mountain pass.
    if (
      climax &&
      hasFreshScenes(campaign, state.arc) &&
      villainAt(campaign, state.arc)?.lair === 'town'
    ) {
      const near = pool.filter((s) => !s.wild);
      if (near.length) pool = near;
    }
    // Spec 027: an adversary faced again is not faced in a confrontation this campaign already told.
    const own = hasOwnConfrontation(campaign, state.arc);
    if (climax && own) {
      const fresh = pool.filter((s) => !(s.id in state.told));
      if (fresh.length) pool = fresh;
    }
    return (
      (climax && state.rivalLair?.outcome === 'won' && RIVAL_PRIZE) ||
      (climax &&
        (own
          ? confrontationOf(campaign, state)
          : villainBossOf(campaign, state.arc))) ||
      weightedPick(random, pool, weigher(state, campaign, recent))
    );
  };
  // `castFit` answers once per set of conditions while the pool is checked and weighed.
  const situation = withCastMemo(pick);
  // Spec 021 stage 6: an adversary with a lair in a town waits for the company there, in one of its districts.
  if (climax) {
    if (state.story) storyLair(state);
    else goToLair(state, campaign);
    if (
      hasOwnConfrontation(campaign, state.arc) &&
      !situation.rivalFight &&
      facedBefore(campaign, state)
    )
      announce(state, 'face-again');
  }
  // Reaching the climax before the villain's plan has moved is rewarded (R7).
  // Fourth playtest (rules 40): never after taking days to prepare, nor once the adversary's plan is complete.
  const late =
    hasFittingEnds(campaign, state.arc) &&
    (state.prepared > 0 || (state.pace?.scheme ?? 0) >= 3);
  if (climax && state.villainStage === 0 && !late && !state.story) {
    const ctx = contextFor(state, campaign, 'swift');
    applyEffect(ctx, { gold: T.swiftReward.gold });
    applyEffect(ctx, { reputation: T.swiftReward.reputation });
    announce(state, 'swift', ctx.applied);
  }
  if (climax && !situation.rivalFight && !state.story)
    tellLieutenants(state, campaign);
  startSituation(state, campaign, situation, random);
};

/**
 * The sky over a scene (spec 020 stage 3): none in towns, on errands, or in arcs begun before rules 3; from rules 33,
 * none by the fire either (the vigil says it is night), and one that agrees with the scene's text.
 */
const skyFor = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  inTown = false,
) => {
  // Spec 028: a story's scene says itself what the sky is like.
  if (
    inTown ||
    situation.story ||
    situation.kind === 'town' ||
    situation.kind === 'errand'
  )
    return undefined;
  const season = seasonNow(campaign, state);
  if (!hasSoundScenes(campaign, state.arc))
    return skyOf(campaign, state.arc, state.turn, season);
  return situation.camp
    ? undefined
    : sceneSky(
        campaign,
        state.arc,
        `${state.turn}:${state.situations}`,
        season,
        storySky(campaign, state.arc, situation.sky),
      );
};

/** A situation begins: who it names, and its first decision. */
export const startSituation = (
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
  const own = situation.story;
  const cast = own
    ? own.with && worldId(own.with)
    : situation.when?.move === 'hostage'
      ? state.hostage
      : castFit(state, campaign, situation)?.id;
  for (const id of [
    ...(cast ? [cast] : []),
    ...(own?.people?.map(worldId) ?? []),
  ]) {
    state.lastSeen[id] = state.index;
    acquaint(state, id);
  }
  const lieutenant = situation.when?.lieutenant
    ? freeLieutenant(campaign, state)
    : own?.lieutenant;
  // Spec 020 stage 5: the person, rival company and omen the scene names.
  const marked = sceneMarks(state, campaign, situation, cast);
  if (marked.omen) foretold(state, marked.omen);
  if (situation.kind === 'boss') announce(state, 'boss');
  if (actor) state.members[actor].lastFeatured = state.index;
  state.told[situation.id] = state.arc;
  if (own) remember(state, `told:${situation.id}`);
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
  const way = situation.villain
    ? openingNode(campaign, state, situation.id)
    : undefined;
  state.situation = {
    id: situation.id,
    node: way ?? situation.start,
    ...(way && { arrived: true }),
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
  if (cast) {
    state.lastSeen[cast] = state.index;
    acquaint(state, cast);
  }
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

export const beginArc = (
  state: CampaignState,
  campaign: Campaign,
  arc: number,
) => {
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
  // Spec 028: an adversary's own story opens where it began.
  if (openStory(state, campaign)) {
    // Spec 029: a campaign that waited for its finale under older rules knows by now why it goes there.
    if (finaleAt(campaign, arc) && state.hand?.understood === undefined)
      lettersSettle(state, campaign, true);
    if (state.pace)
      state.pace.at = state.pace.at?.map(
        (n) => n * paceOfStory(state).scheme,
      ) as typeof state.pace.at;
    const talk = arc > 0 ? campFor(state, campaign, 'arc') : undefined;
    if (talk) startCamp(state, campaign, talk, {});
    else drawSituation(state, campaign);
    return;
  }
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
  // Spec 026 stage 2: the player has met this adversary before; this company has not.
  const known = foeTrace(campaign, arc);
  if (known) {
    (state.traces ??= {})[known.id] = state.index;
    announce(state, 'legacy-foe', [], undefined, undefined, {
      trace: known.id,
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

// --- Costs of failure (spec 021 stage 3, research R4) ----------------------------

/**
 * An arc's end: set out again or retire; the last arc against the hand only ends the campaign. Spec 028: with no story
 * left to tell, the company can only retire (or wait here for one to be written): the choice keeps its index.
 */
export const arcEndDecision = (
  state: CampaignState,
  campaign: Campaign,
  ending: ArcEnding,
): Decision => ({
  kind: 'arcEnd',
  ending,
  options: (isFinalArc(campaign, state.arc)
    ? ['end']
    : ['next', 'retire', 'last']
  )
    .map((id, index) => ({ index, id, modifiers: [], available: true }))
    .filter(
      (o) =>
        (o.id !== 'next' || roadGoesOn(campaign, state)) &&
        (o.id !== 'last' || lastRoadOpen(campaign, state)),
    ),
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
  if (situation.kind !== 'errand' && !isApart(situation)) state.turn += 1;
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
    !isApart(situation)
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
    state.pending = arcEndDecision(state, campaign, ending);
    return;
  }
  if (pace) {
    // Spec 023: a personal quest's scene leaves the hunt where it was.
    // Spec 028: a road taken for someone goes to its end first.
    if (
      !isApart(situation) &&
      !state.story?.heading &&
      pacedTurn(state, campaign)
    )
      return;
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
  if (!state.story && !isApart(situation) && crossroadsNow(state, campaign)) {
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
export const pacedTurn = (state: CampaignState, campaign: Campaign) => {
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
    state.pending = arcEndDecision(state, campaign, 'cold');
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
  closeStory(state, ending, fate);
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
  // Spec 029: a written story leaves its letter, and the letters may add up.
  const letters =
    hasFinale(campaign, state.arc) && !isFinalArc(campaign, state.arc);
  if (letters && state.story) letterFound(ctx, ending, fate);
  if (last) last.effects.push(...ctx.applied);
  flush(ctx);
  // Spec 020 stage 4: what became of the adversary decides whether it may come back.
  if (fate) {
    const foe = foeFateOf(fate);
    if (foe) state.foes[arcOf(campaign, state.arc).villainId] = foe;
  }
  if (letters && freeMembers(state).length) lettersSettle(state, campaign);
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
    // Spec 028: something may happen on the way: the company is there once it is over.
    if (state.story)
      state.story.heading = {
        place: view.destination.place,
        ...(view.lead && { lead: view.lead }),
      };
    else visit(state, view.destination.place);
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
    ...(view.lead && { lead: view.lead }),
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
  if (state.story) {
    if (!view.destination || !onTheWay(state, campaign))
      storyTurn(state, campaign);
    return true;
  }
  // Spec 028: back where an older story was.
  if (view.lead && comeBack(state, campaign, view.lead)) return true;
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
  let chaseWon = false;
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
    // Spec 027: whoever runs from their own lair and is caught has nowhere left to fight.
    chaseWon = chase && !chaseLost && !!situation.nodes[current.node].chase;
    if (chaseWon) state.duel.foe = 0;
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
    // Spec 028: a story's scene tells itself what a failure costs.
    !situation.story &&
    // Spec 026 stage 2: a memory takes nothing away; nor does a relic's story (spec 027).
    !situation.when?.trace &&
    !situation.when?.relic &&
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
  if (current.relic) relicTold(ctx, situation);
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
    ...(situation.story?.people && {
      people: situation.story.people.map(worldId),
    }),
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
    ...(current.trace && { trace: current.trace }),
    ...(current.relic && { relic: current.relic }),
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
  if (state.relics) syncRelics(state);
  expire(state);
  if (overIfNobody(state)) return true;
  if (duelMode) {
    continueDuel(state, campaign, situation, current, option, result, outcome, {
      chaseLost,
      chaseWon,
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
  // Spec 028: a written story keeps its own grudges.
  if (!hasStoryRivals(state) || state.story) return;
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
  if (current.camp?.closing) {
    afterFarewell(state, campaign, current);
    return true;
  }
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
    // The road goes on, or it does not: anything else is no choice (it used to begin the next arc).
    if (choice !== 0 && choice !== 1 && choice !== 2) return false;
    // Spec 029: the last road, only where it is open and only to a finale.
    if (
      choice === 2 &&
      !(
        pending.options.some((o) => o.index === 2) &&
        finaleAt(campaign, state.arc + 1)
      )
    )
      return false;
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
      // Spec 026 (rules ≥ 34): the company has one last evening first.
      if (canClose(campaign, state)) {
        openClosing(state, campaign, choice === 1 ? 'arcEnd' : 'final');
        return true;
      }
      state.ending = 'retired';
      state.pending = undefined;
      return true;
    }
    beginArc(state, campaign, state.arc + 1);
    return true;
  }
  // Spec 026 (rules ≥ 34): the player ends the campaign in the middle of an arc.
  if (choice === CLOSE_CHOICE && canClose(campaign, state)) {
    state.index += 1;
    state.clock += 1;
    openClosing(state, campaign, 'road');
    return true;
  }
  if (pending.kind === 'closing')
    return resolveClosing(state, campaign, choice);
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

/** One choice, then wherever a relic went because of it (spec 027 stage 3). */
const follow = (state: CampaignState, campaign: Campaign, choice: number) => {
  const done = advance(state, campaign, choice);
  if (done && state.relics) syncRelics(state);
  return done;
};

/** One choice, on a copy of the state: deterministic (FR-014). */
export const step = (
  previous: CampaignState,
  campaign: Campaign,
  choice: number,
): CampaignState => {
  if (!previous.pending || previous.ending) return previous;
  const state = structuredClone(previous);
  return follow(state, campaign, choice) ? state : previous;
};

/** Every stored choice folded from the start (R1); unknown choices are skipped. */
export const replay = (campaign: Campaign): CampaignState => {
  const state = startState(campaign);
  const { choices } = campaign;
  try {
    for (let arc = 0; arc < choices.length; arc++) {
      for (let i = 0; i < choices[arc].length; i++) {
        if (state.arc !== arc || state.ending) break;
        // The last choice of an arc leaves a whole decision (the next arc's first choice reads it all the same).
        nextChoice = choices[arc][i + 1];
        const done = follow(state, campaign, choices[arc][i]);
        // A choice that was not possible changed nothing: the same decision, whole, waits for the next one.
        if (!done && state.pending?.kind === 'situation') {
          nextChoice = undefined;
          state.pending = situationDecision(state, campaign);
        }
      }
    }
  } finally {
    nextChoice = undefined;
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
  // Spec 026: the last act is under way, or opens now.
  if (state.closing) return { campaign, state };
  if (canClose(campaign, state)) return choose(campaign, state, CLOSE_CHOICE);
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
  /** Spec 026 stage 2: what the player's finished campaigns left (read only when a new arc is drawn). */
  finished: () => Finished[] = () => [],
): { campaign: Campaign; state: CampaignState } => {
  let arcs = campaign.arcs;
  // A new arc is drawn before it begins, with its recruits (the state reads them).
  const n = state.arc + 1;
  if (
    state.pending?.kind === 'arcEnd' &&
    (choice === 0 || choice === 2) &&
    !arcs[n] &&
    !isFinalArc(campaign, state.arc)
  ) {
    const last = choice === 2;
    if (last ? !lastRoadOpen(campaign, state) : !roadGoesOn(campaign, state))
      return { campaign, state };
    const left = finished();
    const foe = legacyFoe(campaign.seed, n, left, arcs);
    const arc: Arc = {
      // Spec 020 stage 4: escaped adversaries may come back, beaten ones never.
      // Spec 023 stage 3: once named, the hand itself may be the next arc's adversary.
      // Spec 029: the last road leads to a finale.
      ...((last &&
        finaleArc(campaign, new Set(left.flatMap((f) => f.finale ?? [])))) ||
        (storyShare.ordinary && finalDrawn(campaign, state, n)) ||
        withStory(campaign.seed, n, arcs, state.foes, left, foe?.villainId)),
      rules: PLOT_RULES,
      recruits: recruitsFor(
        campaign.seed,
        n,
        campaign.company,
        arcs,
        outsideLegacy(pool, arcs),
      ),
      cast: [],
    };
    // Spec 028: a written story has its own people.
    if (!isStoryGoal(arc.goalId))
      arc.cast = arcCast(campaign, state, n, npcs, npcUse);
    const legacy = tracesFor(
      campaign.seed,
      n,
      left,
      arc,
      campaign.company.map((m) => m.character),
      arcs,
      foe,
    );
    arcs = [...arcs, { ...arc, ...(legacy.length && { legacy }) }];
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
