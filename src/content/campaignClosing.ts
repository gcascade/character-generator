/**
 * The last act (spec 026 stage 1, rules ≥ 34): a company that stops with someone still free has one last evening. The
 * narrator sets it, two members say farewell, then the player decides what becomes of what the company holds and
 * where its road ends. No roll, at most four choices; a step without sense is passed. Replayed from the choices, never
 * stored. This module is part of the engine's import cycle: no module-level value may call into it.
 */
import type {
  ArcEnding,
  Campaign,
  CampaignState,
  CastMember,
  ClosingChoice,
  ClosingTo,
  Decision,
  OptionView,
  Place,
} from '../types/campaign';
import {
  bondOf,
  castOf,
  characterOf,
  freeMembers,
  partsOf,
  situationOf,
} from './campaign';
import { campEvents, campWeight } from './campaignCamp';
import { isFinalArc } from './campaignHand';
import { openDebts } from './campaignMarks';
import { announce } from './campaignOutcome';
import { hasLastAct } from './campaignPlot';
import { castGone, roleOf } from './campaignRivals';
import { pushEntry, startCamp } from './campaignVigil';
import { createRandom } from './random';

/** The choice that means "end here", in the middle of an arc (older code skips it as an unknown choice). */
export const CLOSE_CHOICE = 99;

/** Whether ending the campaign now opens a last act. */
export const canClose = (campaign: Campaign, state: CampaignState) =>
  hasLastAct(campaign, state.arc) &&
  !state.closing &&
  !state.ending &&
  freeMembers(state).length > 0;

/** Where the last act begins in the history (its evening's opening), or -1. */
export const closingAt = (state: CampaignState) =>
  state.history.findIndex((e) => e.announce?.startsWith('evening-'));

/** How the arc that ends the campaign went, for the evening's opening. */
export const eveningOf = (
  campaign: Campaign,
  state: CampaignState,
  ending: ArcEnding | undefined,
) => {
  if (!ending) return 'unfinished' as const;
  const won = ending === 'victory' || ending === 'bittersweet';
  if (isFinalArc(campaign, state.arc)) return won ? 'hand-won' : 'hand-lost';
  return ending === 'victory'
    ? ('won' as const)
    : ending === 'bittersweet'
      ? ('bitter' as const)
      : ('lost' as const);
};

/** The side characters the company met, still part of its story. */
export const castMet = (campaign: Campaign, state: CampaignState) =>
  campaign.arcs
    .slice(0, state.arc + 1)
    .flatMap((_, arc) => castOf(campaign, arc))
    .filter(
      (c, i, all) =>
        state.lastSeen[c.id] !== undefined &&
        all.findIndex((x) => x.id === c.id) === i,
    );

/** Whether a side character's hostage time never ended (only when the arc was not won). */
export const stillHeld = (state: CampaignState, id: string) => {
  const ending = state.endings[state.arc];
  return (
    state.hostage === id && ending !== 'victory' && ending !== 'bittersweet'
  );
};

/** The side character the company is on the best terms with, if any is well disposed. */
const bestFriend = (campaign: Campaign, state: CampaignState, from = 1) => {
  let best: CastMember | undefined;
  let most = -1;
  for (const c of castMet(campaign, state)) {
    const attitude = state.attitudes[c.id] ?? 0;
    if (attitude < from || castGone(state, c.id) || stillHeld(state, c.id))
      continue;
    if (roleOf(state, c) === 'rival' || state.revealed.includes(`cast:${c.id}`))
      continue;
    const score = attitude * 100 + (state.acquainted?.[c.id] ?? 0);
    if (score > most) {
      most = score;
      best = c;
    }
  }
  return best;
};

/** Towns the company went through, the best disposed first, then the latest. */
const townsKnown = (state: CampaignState): Place[] => {
  const towns: Place[] = [];
  for (const { place } of [...state.trail].reverse())
    if (place.kind === 'town' && !towns.some((t) => t.name === place.name))
      towns.push(place);
  const value = (t: Place) => state.marks.standing[`town:${t.name}`] ?? 0;
  return towns.sort((a, b) => value(b) - value(a));
};

/** The town that thinks the worst of the company, if one does. */
const hostileTown = (state: CampaignState) => {
  const worst = townsKnown(state).at(-1);
  return worst && (state.marks.standing[`town:${worst.name}`] ?? 0) < 0
    ? worst
    : undefined;
};

const option = (
  id: ClosingChoice,
  index: number,
  to?: ClosingTo,
): OptionView => ({
  index,
  id,
  ...(to && { about: to }),
  modifiers: [],
  available: true,
});

/** What may become of what the company holds: only what makes sense for this company. */
const holdingsOptions = (campaign: Campaign, state: CampaignState) => {
  const free = freeMembers(state);
  const holds =
    state.gold > 0 || free.some((id) => state.members[id].items.length > 0);
  if (!holds) return [];
  const friend = bestFriend(campaign, state);
  const town = townsKnown(state)[0];
  const dead = state.order.findLast(
    (id) => state.members[id].status === 'dead',
  );
  const wanted: [ClosingChoice, ClosingTo | undefined][] = [
    ...(free.length > 1 ? [['share', undefined] as const] : []),
    ...(friend
      ? [['give', { cast: friend.id }] as const]
      : town
        ? [['give', { place: town }] as const]
        : []),
    ...(dead ? [['honour', { member: dead }] as const] : []),
    ['keep', undefined],
  ].map(([id, to]) => [id as ClosingChoice, to as ClosingTo | undefined]);
  return wanted.map(([id, to], i) => option(id, i, to));
};

/** What the company still has to put right, if anything: a captive, a town, a debt, an adversary at large. */
const amends = (state: CampaignState): ClosingTo | undefined => {
  const captive = state.order.find(
    (id) => state.members[id].status === 'captured',
  );
  if (captive) return { member: captive };
  const town = hostileTown(state);
  if (town) return { place: town };
  const debt = openDebts(state)[0];
  if (debt) return { creditor: debt.creditor };
  const ending = state.endings[state.arc];
  return ending === 'victory' || ending === 'bittersweet'
    ? undefined
    : { foe: true };
};

const futureOptions = (state: CampaignState) => {
  const amend = amends(state);
  const wanted: [ClosingChoice, ClosingTo | undefined][] = [
    ['settle', { place: townsKnown(state)[0] ?? state.place }],
    ...(freeMembers(state).length > 1
      ? [['scatter', undefined] as [ClosingChoice, undefined]]
      : []),
    ['passOn', undefined],
    ...(amend ? [['amend', amend] as [ClosingChoice, ClosingTo]] : []),
  ];
  return wanted.map(([id, to], i) => option(id, i, to));
};

/** The next step that makes sense, or the end of the campaign. */
const nextStep = (state: CampaignState, campaign: Campaign) => {
  const closing = state.closing!;
  state.situation = undefined;
  if (closing.step === 'farewell') {
    closing.step = 'holdings';
    const options = holdingsOptions(campaign, state);
    if (options.length > 1) {
      state.pending = { kind: 'closing', step: 'holdings', options };
      return;
    }
  }
  if (closing.step === 'holdings') {
    closing.step = 'future';
    state.pending = {
      kind: 'closing',
      step: 'future',
      options: futureOptions(state),
    };
    return;
  }
  closing.step = 'done';
  state.pending = undefined;
  state.ending = 'retired';
};

/**
 * Who says farewell: the two with the most between them over the whole campaign (what they lived, a strong or broken
 * bond), a tie going to whoever is drawn. The one who speaks for the player is drawn too.
 */
export const farewellPair = (campaign: Campaign, state: CampaignState) => {
  const free = freeMembers(state);
  if (free.length < 2) return undefined;
  const random = createRandom(`${campaign.seed}:closing:pair`);
  const bond = (a: string, b: string) => bondOf(state, a, b);
  let best: { pair: [string, string]; weight: number } | undefined;
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++) {
      const pair: [string, string] = [free[i], free[j]];
      const weight =
        campWeight(campEvents(state.history, pair[0], pair[1], bond)) +
        2 * Math.abs(bond(pair[0], pair[1])) +
        random.next();
      if (!best || weight > best.weight) best = { pair, weight };
    }
  const [a, b] = best!.pair;
  const [actor, other] = random.next() < 0.5 ? [a, b] : [b, a];
  return {
    actor,
    other,
    events: campEvents(state.history, actor, other, bond),
  };
};

/** Opens the last act: the road, the town or the scene under way is left where it stands. */
export const openClosing = (
  state: CampaignState,
  campaign: Campaign,
  from: NonNullable<CampaignState['closing']>['from'],
) => {
  state.situation = undefined;
  state.pending = undefined;
  delete state.town;
  delete state.offer;
  delete state.errand;
  delete state.vigil;
  delete state.toll;
  delete state.duel;
  // Between two arcs everyone comes back; in the middle of one, those sent away are still on their road.
  if (from !== 'road')
    for (const id of state.order) {
      const m = state.members[id];
      if (m.status === 'away') {
        m.status = 'free';
        delete m.awayUntil;
      }
    }
  state.closing = { from, step: 'farewell' };
  const evening = eveningOf(
    campaign,
    state,
    from === 'road' ? undefined : state.endings[state.arc],
  );
  announce(state, `evening-${evening}`, [], undefined, undefined, {
    place: state.place,
  });
  const captive = state.order.find(
    (id) => state.members[id].status === 'captured',
  );
  if (captive) announce(state, 'evening-absent', [], captive);
  const pair = farewellPair(campaign, state);
  if (!pair) {
    // Alone: a moment with a friend met on the road, or with the fire.
    const friend = bestFriend(campaign, state, 2);
    announce(
      state,
      friend ? 'evening-friend' : 'evening-alone',
      [],
      freeMembers(state)[0],
      friend?.id,
    );
    nextStep(state, campaign);
    return;
  }
  const person = (id: string) => {
    const character = characterOf(campaign, id);
    return {
      cls: character?.characterClass,
      parts: partsOf(character?.alignment ?? ''),
    };
  };
  state.closing.pair = [pair.actor, pair.other];
  startCamp(
    state,
    campaign,
    {
      kind: 'farewell',
      actor: pair.actor,
      other: pair.other,
      events: pair.events,
      people: [person(pair.actor), person(pair.other)],
      key: `${campaign.seed}:closing`,
    },
    { closing: true },
  );
};

/** The farewell is over: how it ended is remembered, and the evening goes on. */
export const afterFarewell = (
  state: CampaignState,
  campaign: Campaign,
  current: NonNullable<CampaignState['situation']>,
) => {
  const last = state.log.findLast((e) => e.kind === 'situation');
  const reply = situationOf(last?.situationId ?? '')?.nodes[
    last?.node ?? ''
  ]?.options.find((o) => o.id === last?.option)?.reply;
  const moved = (current.mood ?? 0) - (current.moodFrom ?? 0);
  state.closing!.tone =
    moved > 0
      ? 'warm'
      : moved < 0
        ? 'cold'
        : reply === 'silent' || reply === 'leave'
          ? 'silent'
          : (current.mood ?? 0) < 0
            ? 'cold'
            : 'warm';
  nextStep(state, campaign);
};

/** What the company does with what it holds, or with its road. */
export const resolveClosing = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending as Extract<Decision, { kind: 'closing' }>;
  const chosen = pending.options[choice];
  if (!chosen?.available || !state.closing) return false;
  const id = chosen.id as ClosingChoice;
  // The purse goes with it, unless the company keeps it.
  const spent =
    pending.step === 'holdings' && id !== 'keep' && state.gold > 0
      ? state.gold
      : 0;
  state.gold -= spent;
  const to = chosen.about;
  if (pending.step === 'holdings')
    state.closing = {
      ...state.closing,
      holdings: { id, ...(to && { to }) },
    };
  else state.closing = { ...state.closing, future: { id, ...(to && { to }) } };
  pushEntry(state, {
    kind: 'closing',
    closing: { step: pending.step, id, ...(to && { to }) },
    option: id,
    ...(to?.cast && { cast: to.cast }),
    ...(to?.place && { place: to.place }),
    ...(to?.member && { member: to.member }),
    ...(to?.creditor && { creditor: to.creditor }),
    chosen: choice,
    outcome: 'auto',
    effects: spent ? [{ kind: 'gold', value: -spent }] : [],
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  state.clock += 1;
  nextStep(state, campaign);
  return true;
};
