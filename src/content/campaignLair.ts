/**
 * Who waits at the lair: the lair in town, the rival company that got there first, and what the arc owes them at its
 * end. Part of `campaign.ts`; no module-level value may call into the cycle.
 */
import type {
  ArcEnding,
  Campaign,
  CampaignState,
  PlaceKind,
  Situation,
  VillainFate,
} from '../types/campaign';
import { villainAt } from './campaignAdversary';
import { revealClue } from './campaignClues';
import { isFinalArc } from './campaignHand';
import { hasDuel, hasHubs, hasOwnConfrontation, rulesOf } from './campaignPlot';
import {
  drawLair,
  hasRivalEndings,
  heldAtLair,
  outOfRace,
} from './campaignRivals';
import { townData } from './campaignTowns';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import type { Context } from './campaignOutcome';
import {
  HUB,
  T,
  arcEndDecision,
  arcOf,
  closeArc,
  isClimax,
  situationById,
} from './campaign';
import { announce, applyEffect, contextFor } from './campaignOutcome';
import { newPlace, samePlace, visit } from './campaignRoad';
import { isWorldPlace } from './campaignStory';

/** Spec 027: an earlier arc of this campaign ended in a confrontation with the same adversary. */
export const facedBefore = (campaign: Campaign, state: CampaignState) => {
  const villain = arcOf(campaign, state.arc).villainId;
  return state.arcEnds.some(
    (e) =>
      e.arc < state.arc &&
      !e.rivals &&
      FACED.has(e.ending) &&
      campaign.arcs[e.arc]?.villainId === villain,
  );
};

/** The endings an adversary was faced for (not a cold trail, nor a prize the rivals took). */
const FACED: ReadonlySet<ArcEnding> = new Set([
  'victory',
  'bittersweet',
  'defeat',
  'escape',
]);

/** Spec 027 (rules ≥ 37): the adversary's own confrontation, the first time it is faced. */
export const confrontationOf = (
  campaign: Campaign,
  state: CampaignState,
): Situation | undefined => {
  if (!hasOwnConfrontation(campaign, state.arc) || facedBefore(campaign, state))
    return undefined;
  const { villainId } = arcOf(campaign, state.arc);
  // Spec 028: a written story has its own end.
  if (state.story) return STORY_ENDS.get(state.story.id);
  // Stage 2 (rules ≥ 38): the five adversaries with an older boss fight have a confrontation like the others'.
  const own = OWN.get(villainId);
  if (own && (own.since ?? 0) <= rulesOf(campaign, state.arc)) return own;
  const boss = villainAt(campaign, state.arc)?.bossId;
  return boss ? situationById(boss) : undefined;
};

const STORY_ENDS = new Map(
  CAMPAIGN.situations
    .filter((s) => s.villain && s.story)
    .map((s) => [s.story!.id, s]),
);

const OWN = new Map(
  CAMPAIGN.situations
    .filter((s) => s.villain && !s.story)
    .map((s) => [s.villain, s]),
);

/** Spec 027: the lair stands in another kind of place: the company goes there, a place it knows or a new one. */
const goToWildLair = (
  state: CampaignState,
  campaign: Campaign,
  kind: PlaceKind,
) => {
  if (state.place.kind === kind) return;
  const random = createRandom(`${campaign.seed}:lair:${state.arc}`);
  const known = state.places.filter((p) => p.kind === kind && !isWorldPlace(p));
  const place =
    known.length && random.next() < 0.5
      ? random.pick(known)
      : newPlace(state, random, kind, rulesOf(campaign, state.arc));
  state.town = undefined;
  visit(state, place);
  announce(state, 'lair-wild', [], undefined, undefined, { place });
};

/** Spec 021 stage 6: a town lair (rules ≥ 14), drawn at the confrontation: a town met before, or a new one. */
export const goToLair = (state: CampaignState, campaign: Campaign) => {
  if (state.lairTown || !hasHubs(campaign, state.arc)) return;
  const villainId = arcOf(campaign, state.arc).villainId;
  // Spec 027: a confrontation of its own says where the lair stands.
  const kind = confrontationOf(campaign, state)?.places?.[0];
  if (kind && kind !== 'town') {
    goToWildLair(state, campaign, kind);
    return;
  }
  if (
    kind !== 'town' &&
    CAMPAIGN.villains.find((v) => v.id === villainId)?.lair !== 'town'
  )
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
export const RIVAL_PRIZE = CAMPAIGN.situations.find((s) => s.id === 'rv-prize');

/**
 * Spec 024 (rules ≥ 28, research R9): when the confrontation begins with the rival company ahead (never in the hidden
 * hand's last arc), what the company finds: the rivals broken by the adversary (who is worn; a clue on them, maybe), a
 * standoff (worn, the rivals behind), the rivals' victory (the last fight is against them) or nothing left to do: too
 * late, the arc ends. Returns whether the arc ended.
 */
export const rivalAtLair = (state: CampaignState, campaign: Campaign) => {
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
  state.pending = arcEndDecision(state, campaign, 'late');
  return true;
};

/** The fight against the rival company: won, a bitter victory (the adversary fell to others); lost, forestalled. */
export const prizeEnd = (
  ending: ArcEnding,
  fate: VillainFate = 'fallen',
): { ending: ArcEnding; fate: VillainFate } =>
  ending === 'victory' || ending === 'bittersweet'
    ? { ending: 'bittersweet', fate }
    : { ending: 'forestalled', fate };

/** Spec 024: a confrontation with the adversary (not the fight against the rival company that beat it). */
export const facesAdversary = (situation: Situation) =>
  isClimax(situation) && !situation.rivalFight;

/**
 * Spec 021 stage 2: a confrontation is fought as a duel from rules 7; spec 024: never the fight against the rival
 * company (a scene of its own, whose foes are many).
 */
export const isDuel = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
) =>
  hasDuel(campaign, state.arc) && isClimax(situation) && !situation.rivalFight;

/** After the fight against the rival company: beaten, or richer in fame. */
export const prizeSettled = (ctx: Context, ending: ArcEnding) => {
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
export const captivesSettled = (ctx: Context, ending: ArcEnding) => {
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
export const hailRivals = (state: CampaignState, campaign: Campaign) => {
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

export const lairTownReacts = (ctx: Context, ending: ArcEnding) => {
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
