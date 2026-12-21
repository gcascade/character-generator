/**
 * The company's members in a campaign (spec 018): who is free, their skills, items and dire states, the chances shown
 * for each option and their breakdown, bonds. Moved out of `campaign.ts`.
 */

import type { Skill } from '../types/arena';
import { PASSIVES } from '../types/campaign';
import type {
  AlignmentPart,
  Campaign,
  CampaignState,
  Danger,
  Decision,
  DireId,
  Member,
  MemberState,
  Modifier,
  OptionView,
  Passive,
  Place,
  SceneOption,
  Situation,
} from '../types/campaign';
import type { Character } from '../types/character';
import {
  anyAfflicted,
  tagsOf as afflictionTags,
  tierOf,
  weightOn,
} from './campaignAfflictions';
import type { Weight } from './campaignAfflictions';
import { clueModifiers, foundOfKind, withClueSlots } from './campaignClues';
import { facesAdversary, isDuel } from './campaignDraw';
import { fightWords } from './campaignDuel';
import { G, rising } from './campaignGrades';
import { injuryModifiers, withFavourSlots } from './campaignMarks';
import { runRaisesDanger } from './campaignPace';
import { hasAfflictions } from './campaignPlot';
import { skyModifiers } from './campaignSky';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { withDepth } from './depth';
import {
  AILING,
  DIRE_PENALTY,
  HELD_CURSE_PENALTY,
  ITEMS,
  MAX_HUNGER_PENALTY,
  SOCIAL,
  STANDING_PENALTY,
  T,
  WOUNDED_SKILLS,
  seasonOf,
} from './campaign';

// --- Members ----------------------------------------------------------------------

export const members = new WeakMap<Campaign, Map<string, Member>>();

/** A member by id (cached per campaign object: asked for every option). */
export const memberOf = (campaign: Campaign, id: string) => {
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
    passivesOf(state.members[id]).includes(passive),
  );

/** Ids that `bonusFor` can name: trait, weakness, items, passives. */
export const tagsOf = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
) => {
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
  const level =
    CAMPAIGN.forge[itemId] === skill ? (m.upgrades?.[itemId] ?? 0) : 0;
  return own + level * T.forgeStep;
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
