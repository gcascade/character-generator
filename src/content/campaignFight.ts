/**
 * The confrontation as a duel (spec 021 stage 2, research R3; rules ≥ 20 for its grounds): exchanges, the adversary's
 * actions, bargains and surrenders. Moved out of `campaign.ts`; the pure rules are in `campaignDuel.ts`.
 */

import type {
  AppliedEffect,
  ArcEnding,
  Campaign,
  CampaignState,
  Decision,
  DuelAction,
  Entry,
  Outcome,
  Result,
  SceneOption,
  Situation,
} from '../types/campaign';
import { endingWithClues } from './campaignClues';
import {
  adversaryAction,
  duelEnd,
  turnable,
  unbeatenLieutenants,
} from './campaignDuel';
import type { DuelEnd } from './campaignDuel';
import { applyMark } from './campaignMarks';
import { stepIn } from './campaignPrepared';
import { hasAfflictions, hasSoundScenes, hasVariedDuel } from './campaignPlot';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import type { Context } from './campaignOutcome';
import {
  arcOf,
  finishSituation,
  freeMembers,
  overIfNobody,
  situationDecision,
  situationOf,
  T,
} from './campaign';
import { afflict, announce, clash, flush, setDire } from './campaignOutcome';
import { rememberLieutenant } from './campaignStory';

// --- The duel (spec 021 stage 2, research R3) -------------------------------------

/** A climax node whose options lead nowhere further: the adversary's own ground (a boss's `beaten` node aside). */
const isTerminal = (situation: Situation, node: string) =>
  node !== 'beaten' &&
  !situation.nodes[node]?.ground &&
  !!situation.nodes[node]?.options.every((o) =>
    Object.values(o.outcomes).every((r) => !r?.next),
  );

const terminalNode = (situation: Situation) =>
  Object.keys(situation.nodes).find((n) => isTerminal(situation, n)) ?? 'start';

/**
 * Whether an exchange is fought at the adversary's feet: on the climax's last node, or (rules 20) anywhere once the
 * fight has reached it, since later exchanges move between the climax's grounds.
 */
export const onGround = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
  node: string,
) =>
  isTerminal(situation, node) ||
  (hasVariedDuel(campaign, state.arc) && !!state.duel?.ground);

/**
 * Maintainer feedback (rules 20): the next exchange is drawn among the climax's grounds (every node with choices but
 * `beaten`), never the one just fought on, so the same two choices do not come back again and again. Rules 33: never
 * the approach either (nobody climbs the tower twice); the climax's own `ground` nodes take its place.
 */
const groundFor = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
  current: string,
) => {
  const sound = hasSoundScenes(campaign, state.arc);
  const grounds = Object.keys(situation.nodes).filter(
    (n) =>
      n !== 'beaten' &&
      n !== current &&
      !situation.nodes[n].chase &&
      !situation.nodes[n].way &&
      (sound ? n !== situation.start : !situation.nodes[n].ground) &&
      situation.nodes[n].options.length > 0,
  );
  if (!grounds.length) return current;
  // Rules 33: the least fought-on ground first, so the fight keeps moving.
  if (sound) {
    const uses = new Map(grounds.map((n) => [n, 0]));
    for (let j = state.history.length - 1; j >= 0; j--) {
      const { kind, situationId, node } = state.history[j];
      if (kind === 'arcEnd') break;
      if (situationId === situation.id && node && uses.has(node))
        uses.set(node, uses.get(node)! + 1);
    }
    const least = Math.min(...uses.values());
    grounds.splice(
      0,
      grounds.length,
      ...grounds.filter((n) => uses.get(n) === least),
    );
  }
  return createRandom(
    `${campaign.seed}:duel:${state.arc}:${state.duel?.exchanges ?? 0}:ground`,
  ).pick(grounds);
};

/** A duel's ending: a victory paid with a life is bittersweet, and spec 020's clues still weigh on a victory. */
export const duelEnding = (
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
export const continueDuel = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  current: NonNullable<CampaignState['situation']>,
  option: SceneOption,
  result: Result,
  outcome: Outcome,
  {
    chaseLost,
    chaseWon,
    early,
  }: { chaseLost: boolean; chaseWon: boolean; early: boolean },
) => {
  const duel = state.duel!;
  const over = duelEnd(
    campaign,
    state,
    duel,
    option.approach,
    chaseLost,
    chaseWon,
  );
  if (over) {
    finishSituation(state, campaign, situation, result, outcome, over);
    return;
  }
  const varied =
    hasVariedDuel(campaign, state.arc) &&
    (early || onGround(campaign, state, situation, current.node));
  if (varied) duel.ground = true;
  // Rules 33: an approach cut short leads to the adversary's own ground first, as the scene tells it.
  const arriving = early && hasSoundScenes(campaign, state.arc);
  const node = arriving
    ? terminalNode(situation)
    : varied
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
  // Spec 027 stage 2: something prepared, or left undone, takes the adversary's turn.
  const action = stepIn(state, campaign)
    ? undefined
    : adversaryAction(campaign, state, duel, outcome);
  if (action) {
    const after = takeAction(state, campaign, action);
    if (after === 'decision') return;
    if (after) {
      finishSituation(state, campaign, situation, result, outcome, after);
      return;
    }
    // Spec 027: the adversary runs, and the next exchange is the chase its own confrontation tells.
    const chase =
      duel.fleeing &&
      Object.keys(situation.nodes).find((n) => situation.nodes[n].chase);
    if (chase) state.situation = { ...state.situation, node: chase };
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
  if (action === 'press' || action === 'lair')
    duel.company = Math.max(0, duel.company - 1);
  if (action === 'reinforce') duel.reinforced += T.duel.reinforceWear;
  if (action === 'flee') duel.fleeing = true;
  if (action === 'sacrifice') {
    const lieutenant = unbeatenLieutenants(campaign, state)[0];
    if (lieutenant) {
      state.lieutenants[lieutenant] = 'beaten';
      rememberLieutenant(state, lieutenant, 'beaten');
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
      (duel.involved ??= []).push(cast);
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
export const resolveDuelChoice = (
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
    // A written story may ask for an oath, or leave one burden of its own, and nothing else.
    const story = CAMPAIGN.stories.find((s) => s.id === state.story?.id);
    const own = story?.oath ? 'vow' : story?.burden;
    if (own) {
      if (leader) afflict(ctx, leader, own, 'bargain');
    } else if (mark === 'curse') {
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
    // Spec 021 stage 4: a dark bargain may bind its leader with a vow, or the blood curse (unless the story says that
    // the debt is all there is).
    if (leader && !own && !story?.debt && hasAfflictions(campaign, state.arc)) {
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
