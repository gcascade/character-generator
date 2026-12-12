/**
 * Costs of failure through the engine (spec 021 stage 3): a failure takes an item, gold, a friend's goodwill, a debt
 * or the company's name; some can be bought off with a toll (no roll); lost items can be won back. Dice are forced
 * through `campaignDice.stream`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  lostCampaign,
  playedCampaign,
  tollCampaign,
  travelledCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { campaignDice, choose, replay, situationById } from './campaign';
import {
  COST_KINDS,
  ITEM_COSTS,
  TOLL_KINDS,
  unrecovered,
} from './campaignCosts';
import { hasCosts } from './campaignPlot';
import { renderDecision, renderEntry } from './campaignText';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

/** Plays rolled options with the dice forced, yielding to tolls, for `n` decisions. */
const failAll = (
  start: { campaign: Campaign; state: CampaignState },
  n: number,
) => {
  let { campaign, state } = start;
  forceRoll(95);
  for (let i = 0; i < n && state.pending && !state.ending; i++) {
    const pending = state.pending;
    if (pending.kind === 'arcEnd') break;
    const pick =
      pending.kind === 'toll'
        ? pending.options.find((o) => o.id === 'yield')!
        : (pending.options.find((o) => o.available && o.chance !== undefined) ??
          pending.options.find((o) => o.available)!);
    ({ campaign, state } = choose(campaign, state, pick.index));
  }
  return { campaign, state };
};

describe('costs of failure in the engine (spec 021 stage 3)', () => {
  it('leaves older arcs alone', () => {
    const { campaign, state } = failAll(playedCampaign(0, 7), 12);
    expect(hasCosts(campaign, 0)).toBe(false);
    expect(state.history.some((e) => e.cost || e.kind === 'toll')).toBe(false);
    expect(state.lost).toEqual([]);
  });

  it('makes critical failures cost something on new arcs', () => {
    const { campaign, state } = failAll(playedCampaign(0), 12);
    expect(hasCosts(campaign, 0)).toBe(true);
    const costs = state.history.filter((e) => e.cost);
    expect(costs.length).toBeGreaterThan(0);
    for (const e of costs) {
      expect(COST_KINDS).toContain(e.cost!.kind);
      if (e.cost!.item) expect(e.cost!.how).toBe(ITEM_COSTS[e.cost!.kind]);
    }
    // Each lost item left the owner’s bag.
    for (const loss of state.lost) {
      if (!loss.recovered) {
        expect(state.members[loss.member].items).not.toContain(loss.item);
      }
    }
  });

  it('offers a toll without a roll: paying costs gold, yielding costs the thing', () => {
    const { campaign, state } = tollCampaign();
    const pending = state.pending!;
    if (pending.kind !== 'toll') throw new Error('no toll');
    expect(TOLL_KINDS).toContain(pending.toll.kind);
    expect(pending.options.map((o) => o.id)).toEqual(['pay', 'yield']);
    for (const o of pending.options) expect(o.chance).toBeUndefined();
    expect(state.gold).toBeGreaterThanOrEqual(pending.toll.price);
    for (const locale of ['en', 'fr'] as const) {
      const rendered = renderDecision(state, campaign, locale)!;
      expect(rendered.text).toMatch(/\S/);
      expect(rendered.text).not.toMatch(/\d|\{/);
    }

    const paid = choose(campaign, state, 0);
    const entry = paid.state.log.findLast((e) => e.kind === 'toll')!;
    expect(entry.cost?.paid).toBe(true);
    expect(paid.state.gold).toBe(state.gold - pending.toll.price);
    expect(paid.state.pending?.kind).not.toBe('toll');
    expect(replay(paid.campaign)).toEqual(paid.state);

    const yielded = choose(campaign, state, 1);
    const told = yielded.state.log.findLast((e) => e.kind === 'toll')!;
    expect(told.cost?.paid).toBeUndefined();
    expect(told.cost?.kind).toBeDefined();
    expect(yielded.state.gold).toBeLessThanOrEqual(state.gold);
    for (const locale of ['en', 'fr'] as const) {
      expect(
        renderEntry(told, yielded.state, yielded.campaign, locale),
      ).toMatch(/\S/);
    }
  });

  it('keeps the lost item in mind until a scene wins it back', () => {
    const { state } = lostCampaign();
    expect(unrecovered(state).length).toBeGreaterThan(0);
    // Recovery scenes only come while something is lost, and a success returns it.
    let seen = 0;
    for (let n = 0; n < 30; n++) {
      const run = travelledCampaign(3, `recover-${n}`).state;
      run.history.forEach((e) => {
        if (!situationById(e.situationId ?? '')?.when?.lost) return;
        seen++;
        expect(e.item).toBeDefined();
        const won = e.outcome === 'success' || e.outcome === 'critical-success';
        const back = e.effects.some((x) => x.kind === 'recovered');
        if (won && e.node === 'start') expect(back).toBe(true);
      });
    }
    expect(seen).toBeGreaterThan(0);
  });
});
