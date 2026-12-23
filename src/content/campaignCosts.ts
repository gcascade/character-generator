/**
 * Spec 021 stage 3 (research R4): what a failure costs. Costs are layered on top of a scene's own outcome, only in
 * arcs with plot rules ≥ 8: a failure that left nothing lasting may cost an item, an ally, a debt or the company's
 * name, a critical failure nearly always does, and a run of failures makes the cost heavy. Some costs can be paid off
 * with gold (a toll, chosen without a roll). Pure and seeded: every draw comes from `${seed}:cost:${index}`.
 */
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  CostKind,
  Loss,
  LossHow,
  NightKind,
  Outcome,
  SceneOption,
  Situation,
} from '../types/campaign';
import { CAMPAIGN, ARENA } from './data';
import { createRandom, type Random } from './random';

const C = () => CAMPAIGN.tuning.costs;
const N = () => CAMPAIGN.tuning.nights;

export const COST_KINDS: readonly CostKind[] = [
  'theft',
  'fall',
  'flight',
  'seizure',
  'ally',
  'debt',
  'name',
];

/** Costs that take an item from the bag, and how it leaves. */
export const ITEM_COSTS: Partial<Record<CostKind, LossHow>> = {
  theft: 'stolen',
  fall: 'broken',
  flight: 'left',
  seizure: 'seized',
};

/** Costs the company can pay off with gold instead (a toll). */
export const TOLL_KINDS: readonly CostKind[] = [
  'seizure',
  'ally',
  'debt',
  'name',
];

export const NIGHT_KINDS: readonly Exclude<NightKind, 'nightmare'>[] = [
  'noise',
  'visitor',
  'thief',
  'beast',
  'weather',
  'sleepless',
  'sign',
];

const RARITIES = new Map(ARENA.items.map((i) => [i.id, i.rarity]));

/** Something with a past (spec 027 stage 3): a light cost never takes it, a heavy one no sooner than the rest. */
const hasPast = (item: string) => item.startsWith('relic-');

/** Rare and legendary items are relics. */
export const isRelic = (item: string) => {
  const rarity = RARITIES.get(item);
  return rarity === 'rare' || rarity === 'legendary';
};

export const costStream = (campaign: Campaign, state: CampaignState) =>
  createRandom(`${campaign.seed}:cost:${state.index}`);

const failed = (outcome: Outcome) =>
  outcome === 'failure' || outcome === 'critical-failure';

/** Failures in a row in this arc's rolled scenes, the one being told included. */
export const failureRun = (state: CampaignState, outcome: Outcome) => {
  if (!failed(outcome)) return 0;
  let run = 1;
  for (let i = state.log.length - 1; i >= 0; i--) {
    const e = state.log[i];
    if (e.kind !== 'situation' || e.roll === undefined) continue;
    if (!failed(e.outcome)) break;
    run += 1;
  }
  return run;
};

/** Whether an outcome already left something the company carries on. */
export const leftAMark = (applied: readonly AppliedEffect[]) =>
  applied.some(
    (e) =>
      [
        'wound',
        'ailment',
        'dire',
        'loseItem',
        'lost',
        'debt',
        'injury',
        'death',
        'left',
      ].includes(e.kind) ||
      ((e.kind === 'attitude' || e.kind === 'standing') && e.by < 0) ||
      ((e.kind === 'gold' || e.kind === 'reputation') && e.value < 0),
  );

/** The cost kinds a failure here may bring: the option's, else the situation's, else by kind. */
export const costKindsOf = (
  situation: Situation,
  option: SceneOption,
  byApproach = false,
  /** Rules 31: a side character is part of the scene. */
  witness = false,
): CostKind[] => {
  const scene = option.costs ?? situation.costs;
  if (scene) return scene;
  const byKind = C().byKind[situation.kind];
  // Rules 31: a cost follows what the company tried (no flight while pushing a cart), and the scene where it can.
  const tried =
    byApproach && option.approach
      ? C().byApproach?.[option.approach]
      : undefined;
  if (tried) {
    const both = tried.filter((k) => byKind?.includes(k));
    const kinds = both.length ? both : tried;
    // Someone met in the scene saw the failure: they may think less of the company, whatever it tried.
    return witness && !kinds.includes('ally') ? [...kinds, 'ally'] : kinds;
  }
  return byKind ?? ['name'];
};

/**
 * Whether this outcome costs something, and how heavy: a failure that left nothing lasting with `failureChance`, a
 * critical failure that left nothing with `criticalChance`, one that did with `criticalExtra`; heavy from `costRun`
 * failures in a row (a critical failure one sooner).
 */
export const costWanted = (
  random: Random,
  outcome: Outcome,
  marked: boolean,
  run: number,
): { heavy: boolean } | undefined => {
  if (!failed(outcome)) return undefined;
  const critical = outcome === 'critical-failure';
  const chance = critical
    ? marked
      ? C().criticalExtra
      : C().criticalChance
    : marked
      ? 0
      : C().failureChance;
  const heavy = run >= C().costRun - (critical ? 1 : 0);
  // A heavy failure always costs: the run is the point.
  if (!heavy && random.next() >= chance) return undefined;
  if (heavy && marked && !critical && random.next() >= C().failureChance) {
    return undefined;
  }
  return { heavy };
};

/**
 * Rules ≥ 9 (maintainer feedback): the same question with no threshold and nothing certain. Each earlier failure in
 * the run adds a little to the chance of a cost and to the chance it is heavy; every chance stays under a hidden
 * ceiling. Two draws, always in this order.
 */
export const gradedCostWanted = (
  random: Random,
  outcome: Outcome,
  marked: boolean,
  run: number,
): { heavy: boolean } | undefined => {
  if (!failed(outcome)) return undefined;
  const g = C().graded;
  const critical = outcome === 'critical-failure';
  const earlier = Math.max(0, run - 1);
  const base = critical
    ? marked
      ? C().criticalExtra
      : g.criticalChance
    : marked
      ? 0
      : C().failureChance;
  const chance = Math.min(g.ceiling, base + g.runStep * earlier);
  if (random.next() >= chance) return undefined;
  const heavyChance = Math.min(
    g.ceiling,
    g.heavyStep * earlier + (critical ? g.heavyCritical : 0),
  );
  return { heavy: random.next() < heavyChance };
};

export const tollPrice = (heavy: boolean) =>
  heavy ? C().tollPrice.heavy : C().tollPrice.light;

export const goldLoss = (heavy: boolean) =>
  heavy ? C().goldLoss.heavy : C().goldLoss.light;

/**
 * The item a cost takes: the actor's bag first, else any free member's. Heavy costs take a relic when one is carried;
 * light ones never take a relic.
 */
export const itemToLose = (
  state: CampaignState,
  random: Random,
  actor: string | undefined,
  heavy: boolean,
  /** Something with a past is spared this time. */
  spared = false,
): { member: string; item: string } | undefined => {
  const free = state.order.filter((id) => state.members[id].status === 'free');
  const owners = [
    ...(actor && free.includes(actor) ? [actor] : []),
    ...free.filter((id) => id !== actor),
  ];
  for (const member of owners) {
    const items = spared
      ? state.members[member].items.filter((i) => !hasPast(i))
      : state.members[member].items;
    const pool = heavy
      ? items.some(isRelic)
        ? items.filter(isRelic)
        : items
      : items.filter((i) => !isRelic(i) && !hasPast(i));
    if (pool.length) return { member, item: random.pick(pool) };
  }
  return undefined;
};

/** Items lost and not recovered yet, most recent last. */
export const unrecovered = (
  state: CampaignState,
  /** Rules 31: a broken item is gone for good; recovery scenes only look for what someone took or found. */
  whole = false,
): Loss[] =>
  state.lost.filter((l) => !l.recovered && !(whole && l.how === 'broken'));

/** The person who took the most recent unrecovered item, if known. */
export const thiefOf = (state: CampaignState) => unrecovered(state).at(-1)?.by;

/**
 * The night a watch brings: drawn by weight, a thief only when someone carries something, a sleepless companion only
 * with two members or more.
 */
export const nightFor = (
  campaign: Campaign,
  state: CampaignState,
  random = createRandom(
    `${campaign.seed}:night:${state.arc}:${state.vigil?.act ?? ''}`,
  ),
): { kind: NightKind; variant: number } => {
  const free = state.order.filter((id) => state.members[id].status === 'free');
  const carried = free.some((id) => state.members[id].items.length);
  const kinds = NIGHT_KINDS.filter(
    (k) =>
      (k !== 'thief' || carried) &&
      (k !== 'sleepless' || free.length >= 2) &&
      // Spec 028: nobody comes out of the dark who has no part in the story.
      !(state.story && ['thief', 'visitor', 'sign'].includes(k)),
  );
  const weights = kinds.map((k) => N().weights[k]);
  const total = weights.reduce((s, w) => s + w, 0);
  let roll = random.next() * total;
  let kind = kinds[0];
  for (let i = 0; i < kinds.length; i++) {
    roll -= weights[i];
    if (roll < 0) {
      kind = kinds[i];
      break;
    }
  }
  return { kind, variant: random.int(2) };
};

export const nightAsks = (kind: NightKind) => N().choices.includes(kind);
