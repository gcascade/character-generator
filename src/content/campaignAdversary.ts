/**
 * The adversary (spec 020 stage 4, research R8, contracts/plot-engine.md): the scheme told stage by stage, the
 * lieutenants met on the way, the moves made between acts, and what became of the adversary when an arc ends.
 *
 * Pure and seeded: lieutenants, moves and guards are drawn again from the seed, never stored; arcs begun before
 * rules 4 have none of them.
 */
import type {
  Campaign,
  CampaignState,
  CastMember,
  Entry,
  FoeFate,
  LieutenantFate,
  MoveId,
  Place,
  Villain,
  VillainFate,
} from '../types/campaign';
import { MOVES } from '../types/campaign';
import { arcOf, castOf, isHostile, situationById } from './campaign';
import { rulesOf } from './campaignPlot';
import { roleOf } from './campaignRivals';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const T = CAMPAIGN.tuning;

/** The rules that bring the adversary into the story. */
export const ADVERSARY_RULES = 4;

export const hasAdversary = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= ADVERSARY_RULES;

const VILLAINS = new Map(CAMPAIGN.villains.map((v) => [v.id, v]));

export const villainById = (id: string): Villain | undefined =>
  VILLAINS.get(id);

/** The arc's adversary. */
export const villainAt = (campaign: Campaign, arc: number) =>
  villainById(arcOf(campaign, arc).villainId);

/** How far the scheme has gone: 0 in the lead, 1 in the hunt, 2 at the confrontation (none before rules 4). */
export const schemeStage = (
  campaign: Campaign,
  state: CampaignState,
): 0 | 1 | 2 | undefined => {
  if (!hasAdversary(campaign, state.arc)) return undefined;
  return state.act === 'confrontation' ? 2 : state.act === 'hunt' ? 1 : 0;
};

const orders = new Map<string, string[]>();

/** The adversary's lieutenants in the order the company meets them (`${seed}:lieutenant:${arc}`). */
export const lieutenantOrder = (campaign: Campaign, arc: number): string[] => {
  if (!hasAdversary(campaign, arc)) return [];
  const villain = villainAt(campaign, arc);
  const key = `${campaign.seed}|${arc}|${villain?.id}`;
  const known = orders.get(key);
  if (known) return known;
  const order = createRandom(`${campaign.seed}:lieutenant:${arc}`).shuffle(
    villain?.lieutenants ?? [],
  );
  orders.set(key, order);
  return order;
};

/** The arc's lieutenants and what became of them so far (fates are campaign-wide). */
export const lieutenantsOf = (
  campaign: Campaign,
  arc: number,
  state: CampaignState,
): { id: string; fate: LieutenantFate }[] =>
  lieutenantOrder(campaign, arc).map((id) => ({
    id,
    fate: state.lieutenants[id] ?? 'unmet',
  }));

/** The first lieutenant of the arc still in the adversary's service (never one beaten). */
export const freeLieutenant = (
  campaign: Campaign,
  state: CampaignState,
): string | undefined =>
  lieutenantOrder(campaign, state.arc).find(
    (id) => state.lieutenants[id] !== 'beaten',
  );

/** The lieutenant guarding the confrontation, if one does (`${seed}:lieutenant:${arc}:guard`). */
export const guardOf = (
  campaign: Campaign,
  state: CampaignState,
): string | undefined => {
  const free = freeLieutenant(campaign, state);
  if (!free) return undefined;
  const random = createRandom(`${campaign.seed}:lieutenant:${state.arc}:guard`);
  return random.next() < T.lieutenantGuard ? free : undefined;
};

export const placeKey = (place: Place) => `${place.kind}:${place.name}`;

/** Towns the company reached in this arc, the latest first. */
const townsOfArc = (state: CampaignState) =>
  state.trail
    .filter((s) => s.arc === state.arc && s.place.kind === 'town')
    .map((s) => placeKey(s.place))
    .reverse();

/** Side characters the adversary may take: allies and informants who do not hate the company. */
export const hostageCandidates = (
  campaign: Campaign,
  state: CampaignState,
): CastMember[] =>
  castOf(campaign, state.arc).filter(
    (c) =>
      (roleOf(state, c) === 'ally' || roleOf(state, c) === 'informant') &&
      !isHostile(state.attitudes[c.id] ?? 0),
  );

/** Side characters the adversary may buy: those not yet met, rivals first. */
export const allyCandidates = (
  campaign: Campaign,
  state: CampaignState,
): CastMember[] => {
  const unmet = castOf(campaign, state.arc).filter(
    (c) =>
      c.role !== 'traitor' &&
      c.role !== 'ally' &&
      c.id !== state.hostage &&
      !isHostile(state.attitudes[c.id] ?? 0),
  );
  return [
    ...unmet.filter((c) => roleOf(state, c) === 'rival'),
    ...unmet.filter((c) => roleOf(state, c) !== 'rival'),
  ];
};

/** Whether a move can be made now. */
const movePossible = (
  campaign: Campaign,
  state: CampaignState,
  move: MoveId,
) => {
  switch (move) {
    case 'lieutenant':
      return freeLieutenant(campaign, state) !== undefined;
    case 'hostage':
      return (
        state.hostage === undefined &&
        hostageCandidates(campaign, state).length > 0
      );
    case 'closeTown':
      return state.closedTown === undefined;
    case 'ally':
      return allyCandidates(campaign, state).length > 0;
    case 'bounty':
    case 'ward':
      return true;
  }
};

/**
 * The adversary's n-th move in the arc (`${seed}:move:${arc}:${n}`): one of its own moves, never twice the same in an
 * arc, only those that can change something now; none before rules 4.
 */
export const moveFor = (
  campaign: Campaign,
  state: CampaignState,
  n: number,
): MoveId | undefined => {
  if (!hasAdversary(campaign, state.arc)) return undefined;
  const own = villainAt(campaign, state.arc)?.moves ?? MOVES;
  const open = own.filter(
    (m) => !state.moves.includes(m) && movePossible(campaign, state, m),
  );
  if (!open.length) return undefined;
  return createRandom(`${campaign.seed}:move:${state.arc}:${n}`).pick(open);
};

/** The town a `closeTown` move turns against the company: the last one met in the arc, else the next one reached. */
export const townToClose = (state: CampaignState) =>
  townsOfArc(state)[0] ?? '*';

/** Whether this town turns the company away. */
export const isClosed = (state: CampaignState, place: Place) =>
  state.closedTown === placeKey(place);

/** The fate an ending entry carries (the climax's result), if any. */
export const fateOfEntry = (
  entry: Entry | undefined,
): VillainFate | undefined => {
  if (!entry?.situationId || !entry.outcome) return undefined;
  const option = situationById(entry.situationId)?.nodes[
    entry.node ?? ''
  ]?.options.find((o) => o.id === entry.option);
  return option?.outcomes[entry.outcome]?.fate;
};

/** The scene entry that ended an arc: the last one told outside a town before its end. */
const endingEntry = (state: CampaignState, arc: number): Entry | undefined => {
  let seen = 0;
  let at = -1;
  for (let i = 0; i < state.history.length; i++) {
    if (state.history[i].kind !== 'arcEnd') continue;
    if (seen === arc) {
      at = i;
      break;
    }
    seen++;
  }
  if (at < 0) return undefined;
  return state.history
    .slice(0, at)
    .findLast((e) => e.kind === 'situation' && !e.inTown);
};

/**
 * What became of the adversary at an arc's end (every arc, rendering only): beaten on a victory, else the fate the
 * ending outcome carries (`escaped` when it says nothing).
 */
export const arcFate = (
  state: CampaignState,
  arc: number,
): VillainFate | 'beaten' | undefined => {
  const end = state.arcEnds.find((e) => e.arc === arc);
  if (!end) return undefined;
  if (end.fate) return end.fate;
  if (end.ending === 'victory') return 'beaten';
  return fateOfEntry(endingEntry(state, arc)) ?? 'escaped';
};

/** The adversary's standing once an arc is over: beaten for good, or free to come back. */
export const foeFateOf = (
  fate: VillainFate | 'beaten' | undefined,
): FoeFate | undefined =>
  fate === 'beaten' ||
  fate === 'fallen' ||
  fate === 'banished' ||
  fate === 'taken' ||
  fate === 'slain' ||
  fate === 'broken' ||
  fate === 'surrendered'
    ? 'beaten'
    : fate === 'escaped' || fate === 'bargained'
      ? 'escaped'
      : undefined;
