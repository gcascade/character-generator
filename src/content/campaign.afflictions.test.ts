/**
 * Afflictions through the engine (spec 021 stage 4, research R5): who leads an option an affliction weighs on, the
 * card's words, burdened rolls, broken vows, where afflictions come from and the scenes that lift them. Dice are
 * forced through `campaignDice.stream`; chances are raised in the tuning where a test needs a source to fire.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { AppliedEffect, Campaign, CampaignState } from '../types/campaign';
import {
  beginSituation,
  campaignDice,
  choose,
  situationFits,
} from './campaign';
import {
  afflictionsOf,
  everyAffliction,
  gainAffliction,
} from './campaignAfflictions';
import { hasAfflictions } from './campaignPlot';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const A = CAMPAIGN.tuning.afflictions;
const tuning = { ...A };

afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(A, tuning);
});

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

const afflicted = (
  kinds: Record<string, string[]>,
  rules?: number,
): { campaign: Campaign; state: CampaignState } => {
  const { campaign, state } = playedCampaign(3, rules);
  const copy = structuredClone(state);
  const random = createRandom('test');
  for (const [member, list] of Object.entries(kinds)) {
    for (const kind of list) gainAffliction(copy, member, kind, 0, random);
  }
  return { campaign, state: copy };
};

const viewOf = (state: CampaignState, id: string) =>
  state.pending!.options.find((o) => o.id === id)!;

/** The last scene entry (announcements may follow it). */
const scene = (state: CampaignState) =>
  state.history.findLast((e) => e.kind === 'situation')!;

const told = (state: CampaignState): AppliedEffect[] => scene(state).effects;

describe('afflictions in the engine (spec 021 stage 4)', () => {
  it('lets someone else lead what an affliction blocks, and the card says who could not', () => {
    const { campaign, state } = playedCampaign();
    const plain = structuredClone(state);
    beginSituation(plain, campaign, 'wolves');
    const best = viewOf(plain, 'fire').actor!;
    const copy = structuredClone(state);
    gainAffliction(copy, best, 'phobia-fire', 0, createRandom('t'));
    beginSituation(copy, campaign, 'wolves');
    const view = viewOf(copy, 'fire');
    expect(view.actor).not.toBe(best);
    expect(view.blocked).toEqual({ member: best, kind: 'phobia-fire' });
    expect(view.available).toBe(true);
    expect(view.worseOfTwo).toBeUndefined();
    // Other options are not touched.
    expect(viewOf(copy, 'scare').blocked).toBeUndefined();
  });

  it('has the bearer lead burdened when nobody else can, and tells it after the roll', () => {
    const { campaign, state } = afflicted(
      Object.fromEntries(
        playedCampaign().state.order.map((id) => [id, ['phobia-fire']]),
      ),
    );
    beginSituation(state, campaign, 'wolves');
    const view = viewOf(state, 'fire');
    expect(view.actor).toBeDefined();
    expect(view.blocked).toBeUndefined();
    expect(view.worseOfTwo).toBe(true);
    expect(view.burdened).toBe('phobia-fire');
    forceRoll(50);
    const next = choose(campaign, state, view.index).state;
    const entry = scene(next);
    expect(entry.rolls).toHaveLength(2);
    expect(told(next)).toContainEqual({
      kind: 'affliction',
      member: view.actor,
      affliction: 'phobia-fire',
      how: 'burden',
    });
  });

  it('breaks a vow when its bearer must lead what it forbids', () => {
    const order = playedCampaign().state.order;
    const { campaign, state } = afflicted(
      Object.fromEntries(order.map((id) => [id, ['vow-truth']])),
    );
    beginSituation(state, campaign, 'toll-knights');
    const view = viewOf(state, 'bluff');
    expect(view.breaks).toBe('vow-truth');
    const reputation = state.reputation;
    forceRoll(50);
    const next = choose(campaign, state, view.index).state;
    expect(told(next)).toContainEqual({
      kind: 'affliction',
      member: view.actor,
      affliction: 'vow-truth',
      how: 'broke',
    });
    expect(afflictionsOf(next, view.actor!)).toEqual([]);
    expect(everyAffliction(next, view.actor!)[0].broken).toBeDefined();
    expect(next.reputation).toBeLessThan(reputation + 1);
  });

  it('leaves older arcs alone', () => {
    const { campaign, state } = playedCampaign(3, 9);
    expect(hasAfflictions(campaign, 0)).toBe(false);
    const copy = structuredClone(state);
    const plain = structuredClone(state);
    beginSituation(plain, campaign, 'wolves');
    const best = viewOf(plain, 'fire').actor!;
    gainAffliction(copy, best, 'phobia-fire', 0, createRandom('t'));
    beginSituation(copy, campaign, 'wolves');
    expect(viewOf(copy, 'fire').actor).toBe(best);
    expect(viewOf(copy, 'fire').blocked).toBeUndefined();
  });

  it('may leave a fear after a critical failure facing it (a draw, not a certainty)', () => {
    A.phobiaChance = 1;
    const { campaign, state } = playedCampaign();
    const copy = structuredClone(state);
    beginSituation(copy, campaign, 'wolves');
    const view = viewOf(copy, 'fire');
    forceRoll(100);
    const next = choose(campaign, copy, view.index).state;
    expect(told(next)).toContainEqual({
      kind: 'affliction',
      member: view.actor,
      affliction: 'phobia-fire',
      how: 'gained',
    });
    // Never certain in the content.
    for (const value of Object.values(tuning)) {
      if (value <= 1) expect(value).toBeLessThan(1);
    }
  });

  it('brings a scene about an affliction only with a bearer, and a win there lifts it', () => {
    const { campaign, state } = playedCampaign();
    expect(situationFits(state, campaign, 'fear-fire-forge')).toBe(false);
    const member = state.order[1];
    const copy = structuredClone(state);
    gainAffliction(copy, member, 'phobia-fire', 0, createRandom('t'));
    gainAffliction(copy, member, 'phobia-fire', 0, createRandom('t'));
    expect(situationFits(copy, campaign, 'fear-fire-forge')).toBe(true);
    beginSituation(copy, campaign, 'fear-fire-forge', member);
    forceRoll(5);
    // Deep: the first win eases it.
    let next = choose(campaign, copy, viewOf(copy, 'face').index).state;
    expect(told(next)).toContainEqual({
      kind: 'affliction',
      member,
      affliction: 'phobia-fire',
      how: 'eased',
    });
    const again = structuredClone(next);
    beginSituation(again, campaign, 'fear-fire-pyre', member);
    next = choose(campaign, again, viewOf(again, 'face').index).state;
    expect(told(next)).toContainEqual({
      kind: 'affliction',
      member,
      affliction: 'phobia-fire',
      how: 'overcome',
    });
    expect(afflictionsOf(next, member)).toEqual([]);
  });

  it('deepens it on a critical failure in its own scene', () => {
    const { campaign, state } = playedCampaign();
    const member = state.order[0];
    const copy = structuredClone(state);
    gainAffliction(copy, member, 'nightmares', 0, createRandom('t'));
    beginSituation(copy, campaign, 'nightmares-shrine', member);
    forceRoll(100);
    const next = choose(campaign, copy, viewOf(copy, 'face').index).state;
    expect(told(next)).toContainEqual({
      kind: 'affliction',
      member,
      affliction: 'nightmares',
      how: 'deepened',
    });
  });

  it('keeps an option open whatever everyone carries (FR-045)', () => {
    const order = playedCampaign().state.order;
    const every = CAMPAIGN.afflictions.map((k) => k.id);
    const { campaign, state } = afflicted(
      Object.fromEntries(order.map((id) => [id, every])),
    );
    for (const id of [
      'wolves',
      'wildfire',
      'toll-knights',
      'turncoat',
      'envoy',
    ]) {
      const copy = structuredClone(state);
      beginSituation(copy, campaign, id);
      const options = copy.pending!.options.filter((o) => !o.hidden);
      expect(
        options.some((o) => o.available),
        id,
      ).toBe(true);
      for (const o of options) {
        if (o.available) expect(o.actor, `${id}.${o.id}`).toBeDefined();
      }
    }
  });
});
