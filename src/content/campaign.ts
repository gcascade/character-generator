import { SKILL_FAMILIES, type Skill, type Wound } from '../types/arena';
import type { Character } from '../types/character';
import {
  COMPANY_DIRE,
  DIRE_FAMILY,
  type AlignmentPart,
  type AppliedEffect,
  type Arc,
  type ArcEnding,
  type Campaign,
  type CampaignState,
  type Decision,
  type DireFamily,
  type DireId,
  type DireState,
  type Effect,
  type Entry,
  type Member,
  type MemberState,
  type Modifier,
  type OptionView,
  type Outcome,
  type Result,
  type SceneOption,
  type Situation,
  type Stage,
  type Who,
} from '../types/campaign';
import { ARENA, CAMPAIGN } from './data';
import { withDepth } from './depth';
import { createRandom, newSeed, type Random } from './random';
import { rollSkills } from './skills';

// --- Tuning ---------------------------------------------------------------------

const T = CAMPAIGN.tuning;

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

/** Villain and goal of arc n: not the villains of the last two arcs, not the last goal. */
export const drawArc = (seed: string, n: number, previous: Arc[]): Arc => {
  const random = createRandom(`${seed}:villain:${n}`);
  const recent = previous.slice(-2).map((a) => a.villainId);
  const villains = CAMPAIGN.villains.filter((v) => !recent.includes(v.id));
  const lastGoal = previous.at(-1)?.goalId;
  const goals = CAMPAIGN.goals.filter((g) => g.id !== lastGoal);
  return {
    villainId: random.pick(villains.length ? villains : CAMPAIGN.villains).id,
    goalId: random.pick(goals.length ? goals : CAMPAIGN.goals).id,
  };
};

/** A new campaign from 1–6 characters (spec 018 FR-001). */
export const startCampaign = (
  company: Character[],
  seed: string = newSeed(),
  partyId?: string,
): Campaign => {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: '',
    seed,
    createdAt: now,
    playedAt: now,
    company: company.map((character, i) => ({
      id: `m${i + 1}`,
      character,
      joinedArc: 0,
    })),
    ...(partyId && { partyId }),
    arcs: [drawArc(seed, 0, [])],
    choices: [[]],
  };
};

const kitOf = (character: Character) =>
  (CAMPAIGN.kits[character.characterClass] ?? []).filter((id) => ITEMS.has(id));

/** The company before its first decision: skills, kits, gold (research R3). */
export const startState = (campaign: Campaign): CampaignState => {
  const members: Record<string, MemberState> = {};
  for (const m of campaign.company) {
    members[m.id] = {
      status: 'free',
      skills: rollSkills(
        m.character,
        createRandom(`${campaign.seed}:skills:${m.id}`),
      ),
      wounds: [],
      ailments: [],
      dire: [],
      fatigue: 0,
      items: kitOf(m.character),
      lastFeatured: -1,
    };
  }
  const state: CampaignState = {
    arc: 0,
    turn: 0,
    length: 0,
    index: 0,
    day: 1,
    members,
    order: campaign.company.map((m) => m.id),
    gold: T.startGold,
    supplies: T.startSupplies,
    reputation: 0,
    companyStates: [],
    revealed: [],
    rumours: [],
    told: {},
    endings: [],
    log: [],
    history: [],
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

const partsOf = (alignment: string): AlignmentPart[] => {
  const lower = alignment.toLowerCase();
  return (['lawful', 'chaotic', 'good', 'evil'] as const).filter((p) =>
    lower.includes(p),
  );
};

/** Ids that `bonusFor` can name: trait, weakness, items. */
const tagsOf = (state: CampaignState, campaign: Campaign, id: string) => {
  const character = characterOf(campaign, id);
  const depth = character ? depthOf(character) : undefined;
  return [depth?.traitId, depth?.weaknessId, ...state.members[id].items].filter(
    (tag): tag is string => !!tag,
  );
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
  for (const itemId of m.items) {
    const bonus = ITEMS.get(itemId)?.bonuses?.[skill];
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
  return { base: m.skills.values[skill], modifiers };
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
): Modifier[] => {
  const modifiers: Modifier[] = [];
  if (option.difficulty) {
    modifiers.push({ source: 'difficulty', value: option.difficulty });
  }
  const tags = tagsOf(state, campaign, id);
  for (const [tag, value] of Object.entries(option.bonusFor ?? {})) {
    if (!tags.includes(tag)) continue;
    const kind = tag.startsWith('trait-')
      ? 'trait'
      : tag.startsWith('weakness-')
        ? 'weakness'
        : 'item';
    modifiers.push({
      source: kind === 'item' ? `item.${tag}` : kind,
      value,
    });
  }
  return modifiers;
};

const valueFor = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  option: SceneOption,
) => {
  if (!option.skill) return 0;
  const own = skillBreakdown(state, id, option.skill);
  return (
    own.base +
    sum(own.modifiers) +
    sum(optionModifiers(state, campaign, id, option))
  );
};

const forbidden = (campaign: Campaign, id: string, option: SceneOption) => {
  if (!option.forbids?.length) return false;
  const character = characterOf(campaign, id);
  if (!character) return false;
  const parts = partsOf(character.alignment);
  return option.forbids.some((p) => parts.includes(p));
};

/** Who acts on a party option: the best free member, ties to the least recently featured (R6). */
export const bestActor = (
  state: CampaignState,
  campaign: Campaign,
  option: SceneOption,
): string | undefined => {
  const candidates = freeMembers(state).filter(
    (id) => !forbidden(campaign, id, option),
  );
  let best: string | undefined;
  let bestValue = -Infinity;
  for (const id of candidates) {
    const value = valueFor(state, campaign, id, option);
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

const situationOf = (id: string) =>
  CAMPAIGN.situations.find((s) => s.id === id);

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
  if (!actor || (personal && forbidden(campaign, personal, option))) {
    return { ...view, available: false, reason: 'forbidden' };
  }
  if (!option.skill || option.outcomes.auto) return view;
  const own = skillBreakdown(state, actor, option.skill);
  const modifiers = [
    ...own.modifiers,
    ...optionModifiers(state, campaign, actor, option),
  ];
  return {
    ...view,
    base: own.base,
    modifiers,
    chance: shownChance(own.base + sum(modifiers)),
    ...(isCursed(state.members[actor]) && { worseOfTwo: true }),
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
    options: node.options.map((o, i) =>
      optionView(state, campaign, situation, o, i),
    ),
  };
};

// --- Drawing situations -------------------------------------------------------------

const stageAt = (state: CampaignState, seed: string): Stage => {
  if (state.turn >= state.length - 1) return 'climax';
  if (state.turn === 0) return 'opening';
  return state.turn === arcPlan(seed, state.arc).twistAt ? 'twist' : 'middle';
};

const companyHolds = (state: CampaignState, ids: readonly DireId[]) =>
  state.companyStates.some((d) => ids.includes(d.id)) ||
  freeMembers(state).some((id) =>
    state.members[id].dire.some((d) => ids.includes(d.id)),
  );

/** Members a personal situation may name (its `when` read for one member). */
const fittingMembers = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) => {
  const when = situation.when ?? {};
  return freeMembers(state).filter((id) => {
    const character = characterOf(campaign, id);
    if (!character) return false;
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
    return true;
  });
};

const fits = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) => {
  const when = situation.when ?? {};
  const free = freeMembers(state).length;
  if (when.members?.min && free < when.members.min) return false;
  if (when.members?.max && free > when.members.max) return false;
  if (when.minGold && state.gold < when.minGold) return false;
  if (when.rumour && !state.rumours.includes(when.rumour)) return false;
  if (when.dire && !companyHolds(state, when.dire)) return false;
  // Without conditions, any free member fits.
  if (!situation.when) return free > 0;
  return fittingMembers(state, campaign, situation).length > 0;
};

const weightOf = (state: CampaignState, situation: Situation) => {
  let weight = situation.weight ?? 1;
  const last = state.told[situation.id];
  if (last !== undefined && last >= state.arc - 2) weight *= 0.3;
  // A dire state calls its remedies and its hunters (R5).
  if (situation.when?.dire) weight *= 3;
  return weight;
};

const weightedPick = <T>(
  random: Random,
  items: readonly T[],
  weight: (item: T) => number,
) => {
  const total = items.reduce((s, item) => s + weight(item), 0);
  let roll = random.next() * total;
  for (const item of items) {
    roll -= weight(item);
    if (roll < 0) return item;
  }
  return items[items.length - 1];
};

const STAGES: Stage[] = ['opening', 'middle', 'twist', 'climax'];

/** Situations per stage, climaxes apart, in content order. */
const BY_STAGE = Object.fromEntries(
  STAGES.map((stage) => {
    const at = CAMPAIGN.situations.filter((s) => s.stages.includes(stage));
    return [
      stage,
      {
        climax: at.filter((s) => s.kind === 'climax'),
        other: at.filter((s) => s.kind !== 'climax'),
      },
    ];
  }),
) as Record<Stage, { climax: Situation[]; other: Situation[] }>;

/** The next situation of the arc, by weight among those whose stage and conditions hold. */
const drawSituation = (state: CampaignState, campaign: Campaign) => {
  const random = createRandom(
    `${campaign.seed}:draw:${state.arc}:${state.turn}`,
  );
  const stage = stageAt(state, campaign.seed);
  const untold = (s: Situation) => state.told[s.id] !== state.arc;
  const climax = stage === 'climax';
  // Cheap checks first: conditions are only read for the stage wanted.
  const byStage = (wanted: Stage) =>
    BY_STAGE[wanted][climax ? 'climax' : 'other'].filter(
      (s) => untold(s) && fits(state, campaign, s),
    );
  let pool = byStage(stage);
  if (!pool.length && !climax) pool = byStage('middle');
  if (!pool.length) {
    pool = CAMPAIGN.situations.filter(
      (s) => (s.kind === 'climax') === climax && fits(state, campaign, s),
    );
  }
  // Never stuck: a party situation without conditions always fits.
  if (!pool.length) {
    pool = CAMPAIGN.situations.filter(
      (s) => (s.kind === 'climax') === climax && s.scope === 'party' && !s.when,
    );
  }
  const situation = weightedPick(random, pool, (s) => weightOf(state, s));
  const fitting = fittingMembers(state, campaign, situation);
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
  const other = others.length ? random.pick(others) : undefined;
  if (actor) state.members[actor].lastFeatured = state.index;
  state.told[situation.id] = state.arc;
  state.situation = {
    id: situation.id,
    node: situation.start,
    ...(actor && { actor }),
    ...(other && { other }),
  };
  state.pending = situationDecision(state, campaign);
};

/** Starts a given situation now (tests and later stages: towns, rumours). */
export const beginSituation = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  actor?: string,
) => {
  const situation = situationOf(id);
  if (!situation) return;
  const others = freeMembers(state).filter((m) => m !== actor);
  state.told[id] = state.arc;
  state.situation = {
    id,
    node: situation.start,
    ...(actor && { actor }),
    ...(others[0] && { other: others[0] }),
  };
  state.pending = situationDecision(state, campaign);
};

const beginArc = (state: CampaignState, campaign: Campaign, arc: number) => {
  state.arc = arc;
  state.turn = 0;
  state.length = arcPlan(campaign.seed, arc).length;
  state.log = [];
  state.situation = undefined;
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
  random: Random;
  applied: AppliedEffect[];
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
  ctx.applied.push({ kind: 'death', member: id });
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

const applyEffect = (ctx: Context, effect: Effect) => {
  const { state } = ctx;
  if ('gold' in effect) {
    const value = Math.max(-state.gold, effect.gold);
    state.gold += value;
    if (value) ctx.applied.push({ kind: 'gold', value });
  } else if ('supplies' in effect) {
    state.supplies = Math.max(0, state.supplies + effect.supplies);
  } else if ('days' in effect) {
    state.day += effect.days;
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
      const m = state.members[id];
      m.ailments = m.ailments.filter((a) => a.id !== effect.ailment);
      m.ailments.push({
        id: effect.ailment,
        until: state.index + T.ailmentTurns,
      });
      ctx.applied.push({
        kind: 'ailment',
        ailment: effect.ailment,
        member: id,
      });
    }
  } else if ('fatigue' in effect) {
    for (const id of targets(ctx, effect.who)) {
      const m = state.members[id];
      m.fatigue = Math.max(0, Math.min(5, m.fatigue + effect.fatigue));
    }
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
    if (!state.rumours.includes(effect.rumour))
      state.rumours.push(effect.rumour);
  } else if ('reveal' in effect) {
    for (const id of targets(ctx, effect.reveal)) {
      if (state.revealed.includes(id)) continue;
      state.revealed.push(id);
      ctx.applied.push({ kind: 'reveal', member: id });
    }
  } else if ('death' in effect) {
    for (const id of targets(ctx, effect.death)) kill(ctx, id);
  }
  // `bond` and `villain` wait for later stages (spec 018 stages 2 and 4).
};

/** Applies effects outside a roll (later stages: services; tests). */
export const applyEffects = (
  state: CampaignState,
  campaign: Campaign,
  effects: Effect[],
  named: { actor?: string; other?: string } = {},
): AppliedEffect[] => {
  const ctx: Context = {
    state,
    campaign,
    ...named,
    random: createRandom(`${campaign.seed}:effects:${state.index}`),
    applied: [],
  };
  for (const effect of effects) applyEffect(ctx, effect);
  return ctx.applied;
};

/** Ailments pass with time. */
const expire = (state: CampaignState) => {
  for (const id of state.order) {
    const m = state.members[id];
    m.ailments = m.ailments.filter((a) => a.until > state.index);
  }
};

const arcEndDecision = (ending: ArcEnding): Decision => ({
  kind: 'arcEnd',
  ending,
  options: ['next', 'retire'].map((id, index) => ({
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

const finishSituation = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  result: Result,
  outcome: Outcome,
) => {
  state.situation = undefined;
  state.turn += 1;
  if (situation.kind === 'climax') {
    const ending = endingOf(state, result, outcome);
    state.endings[state.arc] = ending;
    state.pending = arcEndDecision(ending);
    return;
  }
  drawSituation(state, campaign);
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
  const random = campaignDice.stream(`${campaign.seed}:roll:${state.index}`);
  const actor = view.actor;
  const others = freeMembers(state).filter((id) => id !== actor);
  const other =
    current.other && current.other !== actor && others.includes(current.other)
      ? current.other
      : others.length
        ? random.pick(others)
        : undefined;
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
  const ctx: Context = { state, campaign, actor, other, random, applied: [] };
  if (option.cost?.gold) applyEffect(ctx, { gold: -option.cost.gold });
  for (const effect of result.effects) applyEffect(ctx, effect);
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
  const entry: Entry = {
    kind: 'situation',
    situationId: situation.id,
    node: current.node,
    option: option.id,
    chosen: choice,
    ...(actor && { actor }),
    ...(other && { other }),
    ...(roll !== undefined && { roll, chance: view.chance }),
    ...(rolls && { rolls }),
    outcome,
    effects: ctx.applied,
    index: state.index,
  };
  state.log.push(entry);
  state.history.push(entry);
  state.index += 1;
  expire(state);
  if (!freeMembers(state).length) {
    state.ending = 'gameover';
    state.situation = undefined;
    state.pending = undefined;
    return true;
  }
  if (result.next && situation.nodes[result.next]) {
    state.situation = { ...current, node: result.next };
    // The member named by a personal situation may have fallen: someone else steps in.
    if (current.actor && state.members[current.actor].status !== 'free') {
      state.situation.actor = freeMembers(state)[0];
    }
    state.pending = situationDecision(state, campaign);
    return true;
  }
  finishSituation(state, campaign, situation, result, outcome);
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
    if (choice === 1) {
      state.ending = 'retired';
      state.pending = undefined;
      return true;
    }
    beginArc(state, campaign, state.arc + 1);
    return true;
  }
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
export const choose = (
  campaign: Campaign,
  state: CampaignState,
  choice: number,
): { campaign: Campaign; state: CampaignState } => {
  const next = step(state, campaign, choice);
  if (next === state) return { campaign, state };
  const choices = campaign.choices.map((c) => [...c]);
  while (choices.length <= state.arc) choices.push([]);
  choices[state.arc].push(choice);
  let arcs = campaign.arcs;
  if (next.arc > state.arc) {
    while (choices.length <= next.arc) choices.push([]);
    if (!arcs[next.arc])
      arcs = [...arcs, drawArc(campaign.seed, next.arc, arcs)];
  }
  return {
    campaign: {
      ...campaign,
      arcs,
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
