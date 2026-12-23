/**
 * The confrontation as a duel of wills (spec 021 stage 2, research R3). Under rules ≥ 7, the climax's rolls are
 * exchanges: each wears down the adversary's resolve or the company's, the adversary acts between exchanges, and the
 * fight ends when one side breaks, however many exchanges that takes. Pure and seeded; replayed, never stored, and
 * the resolves are never shown as numbers (`fightWords`).
 */
import type {
  Approach,
  ArcEnding,
  Campaign,
  CampaignState,
  Duel,
  DuelAction,
  FightWord,
  Outcome,
  VillainFate,
} from '../types/campaign';
import { lieutenantOrder, villainAt } from './campaignAdversary';
import { foundOfKind } from './campaignClues';
import { castGone } from './campaignRivals';
import {
  hasFittingEnds,
  hasOwnConfrontation,
  hasPrepared,
} from './campaignPlot';
import { CAMPAIGN } from './data';
import { drawOf, G } from './campaignGrades';
import { createRandom } from './random';

const D = () => CAMPAIGN.tuning.duel;

export const DUEL_ACTIONS: readonly DuelAction[] = [
  'press',
  'reinforce',
  'flee',
  'bargain',
  'surrender',
  'sacrifice',
  'turn',
  'lair',
];

/** The actions of an adversary who gives up the fight. */
const YIELDING: ReadonlySet<DuelAction> = new Set([
  'flee',
  'bargain',
  'surrender',
]);

/** Fates a victory may give when the villain's data names none. */
export const DEFAULT_FATES: readonly VillainFate[] = [
  'taken',
  'slain',
  'broken',
];

/** The fate each approach leans toward when the adversary breaks. */
const LEANING: Partial<Record<Approach, VillainFate>> = {
  force: 'slain',
  finesse: 'taken',
  stealth: 'taken',
  wits: 'taken',
  care: 'taken',
  words: 'broken',
  magic: 'banished',
};

const free = (state: CampaignState) =>
  state.order.filter((id) => state.members[id].status === 'free');

/** The first lieutenant of the arc still unbeaten. */
export const unbeatenLieutenants = (campaign: Campaign, state: CampaignState) =>
  lieutenantOrder(campaign, state.arc).filter(
    (id) =>
      state.lieutenants[id] !== 'beaten' &&
      // Spec 027 stage 2: a spared lieutenant who let the company through has left the fight.
      !state.duel?.involved?.includes(id),
  );

/** Both resolves at the start: the adversary's grows with a boss and its lieutenants, the company's with its number. */
export const startDuel = (campaign: Campaign, state: CampaignState): Duel => {
  const t = D();
  const villain = villainAt(campaign, state.arc);
  // Spec 024 (rules ≥ 28): a rival company that fought the adversary first wore it down.
  const lair = state.rivalLair;
  const worn =
    lair?.outcome === 'beaten' || lair?.outcome === 'standoff'
      ? (CAMPAIGN.tuning.rivals?.lair?.wear ?? 0)
      : 0;
  const foe =
    t.foe +
    (villain?.bossId ? t.bossResolve : 0) +
    unbeatenLieutenants(campaign, state).length * t.lieutenantResolve;
  const members = free(state);
  const company = Math.max(
    1,
    t.company +
      Math.min(
        t.memberResolveMax,
        Math.max(0, members.length - 1) * t.memberResolve,
      ) -
      (members.some((id) =>
        state.members[id].dire.some((d) => d.id === 'deathsDoor'),
      )
        ? t.deathsDoorResolve
        : 0),
  );
  // Rules ≥ 13: neither side starts from a set resolve.
  const spread = (state.rules ?? 0) >= 13 ? G().duelSpread : undefined;
  const random = createRandom(`${campaign.seed}:duel:${state.arc}:resolve`);
  const by = ([low, high]: [number, number]) =>
    low + random.int(high - low + 1);
  const foeAt = Math.max(
    1,
    (spread ? Math.max(1, foe + by(spread.foe)) : foe) - worn,
  );
  const companyAt = spread
    ? Math.max(1, company + by(spread.company))
    : company;
  return {
    foe: foeAt,
    foeStart: foeAt,
    company: companyAt,
    companyStart: companyAt,
    exchanges: 0,
    actions: [],
    reinforced: 0,
    fleeing: false,
  };
};

const wardActive = (campaign: Campaign, state: CampaignState) =>
  state.moves.includes('ward') && !foundOfKind(campaign, state, 'weakness');

/**
 * One exchange's wear (a new duel): a success wears the adversary down (more with its weakness known, less behind its
 * ward), a failure the company (more after reinforcements, which then go), and a failure may still cost the adversary
 * a little (drawn from the exchange's seed).
 */
export const wear = (
  campaign: Campaign,
  state: CampaignState,
  duel: Duel,
  outcome: Outcome,
): Duel => {
  const t = D();
  const next = { ...duel, actions: [...duel.actions] };
  next.exchanges += 1;
  if (outcome === 'auto') return next;
  // Fourth playtest (rules 40): a side brought down early often holds on a little, less and less as the fight goes on.
  const holds = (side: 'foe' | 'company') =>
    (state.rules ?? 0) >= 40 && lasts(campaign, state, next.exchanges, side);
  // Rules 33: neither the opening blow nor a missed one ends the fight for the adversary.
  const sound = (state.rules ?? 0) >= 33;
  const base = t.wear[outcome];
  if (outcome === 'success' || outcome === 'critical-success') {
    let by = base.foe;
    if (foundOfKind(campaign, state, 'weakness')) by += t.weaknessWear;
    if (wardActive(campaign, state)) by -= t.wardWear;
    next.foe = Math.max(
      holds('foe') || (sound && next.exchanges === 1) ? 1 : 0,
      next.foe - Math.max(1, by),
    );
    next.company = Math.max(0, next.company - base.company);
    return next;
  }
  next.company = Math.max(
    holds('company') ? 1 : 0,
    next.company - base.company - next.reinforced,
  );
  next.reinforced = 0;
  const chip =
    outcome === 'failure'
      ? createRandom(
          `${campaign.seed}:duel:${state.arc}:${next.exchanges}:wear`,
        ).int(t.failureFoeWear + 1)
      : 0;
  next.foe = Math.max(sound ? 1 : 0, next.foe - base.foe - chip);
  return next;
};

/** A draw that fades with each exchange: a side brought down holds on, or an adversary will not give up yet. */
const lasts = (
  campaign: Campaign,
  state: CampaignState,
  exchanges: number,
  what: 'foe' | 'company' | 'yield',
) => {
  const { lasting } = D();
  return (
    !!lasting &&
    drawOf(`${campaign.seed}:duel:${state.arc}:${exchanges}:lasts:${what}`) <
      lasting.start * lasting[what] ** (exchanges - 1)
  );
};

/** How the fight goes for the adversary, from both resolves' share of their starts. */
export const fightBalance = (duel: Duel): 'losing' | 'even' | 'winning' => {
  const foe = duel.foe / Math.max(1, duel.foeStart);
  const company = duel.company / Math.max(1, duel.companyStart);
  if (foe < company - 0.2) return 'losing';
  if (foe > company + 0.2) return 'winning';
  return 'even';
};

/** Whether the adversary may take this action now. */
export const actionPossible = (
  campaign: Campaign,
  state: CampaignState,
  duel: Duel,
  action: DuelAction,
) => {
  switch (action) {
    case 'flee':
      return !duel.fleeing;
    case 'bargain':
    case 'surrender':
      return !duel.actions.includes(action);
    case 'sacrifice':
      return unbeatenLieutenants(campaign, state).length > 0;
    case 'turn':
      return free(state).length > 1 && !!turnable(campaign, state);
    case 'lair':
      // Spec 027: only at home.
      return ownScene(state)?.villain === campaign.arcs[state.arc]?.villainId;
    case 'reinforce':
      // The way in the company found is the way reinforcements would have come (FR-026).
      return !foundOfKind(campaign, state, 'wayIn');
    default:
      return true;
  }
};

/** Spec 027: the confrontation being fought, when it belongs to one adversary. */
const ownScene = (state: CampaignState) =>
  OWN_SCENES.get(state.situation?.id ?? '');

const OWN_SCENES = new Map(
  CAMPAIGN.situations.filter((s) => s.villain).map((s) => [s.id, s]),
);

/** The side character the adversary may turn against the company: one met in the arc who is not hostile yet. */
export const turnable = (campaign: Campaign, state: CampaignState) =>
  // Spec 028: the people of a written story keep to what it says of them (they are not in the arc's own cast).
  (campaign.arcs[state.arc]?.cast ?? []).find(
    (c) =>
      (state.attitudes[c.id] ?? 0) > -2 &&
      state.lastSeen[c.id] !== undefined &&
      c.id !== state.hostage &&
      // Spec 027 stage 2: nor someone who had a part in this fight, or who is dead or gone.
      (!hasPrepared(campaign, state.arc) ||
        (!state.duel?.involved?.includes(c.id) && !castGone(state, c.id))),
  )?.id;

const mapWeights = (
  weights: Record<DuelAction, number>,
  by: Partial<Record<DuelAction, number>>,
) =>
  Object.fromEntries(
    DUEL_ACTIONS.map((a) => [a, weights[a] * (by[a] ?? 1)]),
  ) as Record<DuelAction, number>;

/**
 * What the adversary does after an exchange (`${seed}:duel:${arc}:${n}`), if anything: a losing adversary tends to
 * flee, bargain or surrender, a winning one to press and call reinforcements. Rules 33: nobody gives up right after
 * the company missed its blow.
 */
export const adversaryAction = (
  campaign: Campaign,
  state: CampaignState,
  duel: Duel,
  outcome?: Outcome,
): DuelAction | undefined => {
  const t = D();
  const random = createRandom(
    `${campaign.seed}:duel:${state.arc}:${duel.exchanges}`,
  );
  if (random.next() >= t.actionChance) return undefined;
  const balance = fightBalance(duel);
  // Spec 027: each adversary leans its own way, wherever it is fought.
  const manner = hasOwnConfrontation(campaign, state.arc)
    ? villainAt(campaign, state.arc)?.manner
    : undefined;
  const leaning = manner && t.manners?.[manner];
  const weights = leaning
    ? mapWeights(t.actionWeights[balance], leaning)
    : t.actionWeights[balance];
  const missed =
    (state.rules ?? 0) >= 33 &&
    balance === 'losing' &&
    (outcome === 'failure' || outcome === 'critical-failure');
  // Fourth playtest (rules 40): hardly anyone gives up at the first blow; the reluctance fades fast.
  const proud =
    (state.rules ?? 0) >= 40 && lasts(campaign, state, duel.exchanges, 'yield');
  const open = DUEL_ACTIONS.filter(
    (a) =>
      weights[a] > 0 &&
      !((missed || proud) && YIELDING.has(a)) &&
      actionPossible(campaign, state, duel, a),
  );
  const total = open.reduce((sum, a) => sum + weights[a], 0);
  if (!total) return undefined;
  let at = random.next() * total;
  for (const action of open) {
    at -= weights[action];
    if (at < 0) return action;
  }
  return open.at(-1);
};

export type DuelEnd = { ending: ArcEnding; fate: VillainFate };

/** The fate of a broken adversary: one of the villain's own, leaning toward what the last approach suggests. */
export const victoryFate = (
  campaign: Campaign,
  arc: number,
  approach: Approach | undefined,
  chased = false,
): VillainFate => {
  // Fourth playtest (rules 40): whoever ran and was caught is taken; every chase tells a capture.
  if (chased && hasFittingEnds(campaign, arc)) return 'taken';
  const fates = villainAt(campaign, arc)?.fates ?? DEFAULT_FATES;
  const leaning = approach && LEANING[approach];
  const random = createRandom(`${campaign.seed}:duel:${arc}:fate`);
  const weights = fates.map((f) => (f === leaning ? 3 : 1));
  let at = random.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < fates.length; i++) {
    at -= weights[i];
    if (at < 0) return fates[i];
  }
  return fates[0];
};

/**
 * Whether the fight is over: the adversary broken (victory, a fate of its own), the company broken (defeat, the
 * adversary holds or slips away), a lost chase or too long a fight (the adversary escapes, never a victory).
 */
export const duelEnd = (
  campaign: Campaign,
  state: CampaignState,
  duel: Duel,
  approach?: Approach,
  chaseLost = false,
  /** The exchange was a chase, and the company won it. */
  chaseWon = false,
): DuelEnd | undefined => {
  if (chaseLost) return { ending: 'escape', fate: 'escaped' };
  if (duel.foe <= 0) {
    return {
      ending: 'victory',
      fate: victoryFate(campaign, state.arc, approach, chaseWon),
    };
  }
  if (duel.company <= 0) {
    const random = createRandom(`${campaign.seed}:duel:${state.arc}:defeat`);
    return {
      ending: 'defeat',
      fate: random.next() < 0.5 ? 'holds' : 'escaped',
    };
  }
  if (duel.exchanges >= D().duelCeiling) {
    return { ending: 'escape', fate: 'escaped' };
  }
  return undefined;
};

/** The fight in words only (never a number), from both resolves' share of their starts. */
export const fightWords = (duel: Duel): FightWord => {
  const foe = duel.foe / Math.max(1, duel.foeStart);
  const company = duel.company / Math.max(1, duel.companyStart);
  return {
    foe:
      foe <= 0.34
        ? 'falters'
        : foe <= 0.67
          ? 'wavers'
          : fightBalance(duel) === 'winning'
            ? 'presses'
            : 'holds',
    company:
      company <= 0.34 ? 'breaking' : company <= 0.67 ? 'strained' : 'holds',
  };
};
