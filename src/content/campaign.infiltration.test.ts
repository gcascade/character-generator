/**
 * Rules 13: slipping into a refused building, being spotted in town, and the arrest that follows (prison in a city,
 * driven out of a smaller town; fight, talk or both, drawn). Rolls are forced through `campaignDice.stream`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { townCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { campaignDice, step, townDecision, townOf } from './campaign';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

/** A town where the company is barred and at least one door refused, so a sneak row is listed. */
const shutTown = (size?: 'city' | 'small') => {
  for (let name = 0; name < 12; name++) {
    const isCity = townOf({ kind: 'town', name }).size === 'city';
    if (size && (size === 'city') !== isCity) continue;
    const { campaign, state } = townCampaign(name);
    state.marks.standing[`town:${name}`] = -2;
    state.pending = townDecision(state, campaign);
    const row = state.pending.options.findIndex((o) => o.service === 'sneak');
    if (row >= 0) return { campaign, state, row };
  }
  throw new Error('no shut door');
};

const sneakIn = (
  campaign: Campaign,
  state: CampaignState,
  row: number,
  roll: number,
) => {
  const inside = step(state, campaign, row);
  expect(inside.situation?.id).toBe('town-sneak');
  forceRoll(roll);
  const after = step(inside, campaign, 0);
  vi.restoreAllMocks();
  return after;
};

describe('infiltration (rules 13)', () => {
  it('lists a way in right after each shut building, never after an open one', () => {
    const { state } = shutTown();
    const options = state.pending!.options;
    options.forEach((o, i) => {
      if (o.service !== 'sneak') return;
      const shut = options[i - 1];
      expect(shut.building).toBe(o.building);
      expect(shut.available).toBe(false);
      expect(o.available).not.toBe(false);
    });
  });

  it('has no way in for older arcs', () => {
    const { campaign, state } = shutTown();
    delete state.rules;
    campaign.arcs[state.arc].rules = 12;
    const options = townDecision(state, campaign).options;
    expect(options.some((o) => o.service === 'sneak')).toBe(false);
  });

  it('leads into the building on a success, its services listed', () => {
    const { campaign, state, row } = shutTown();
    const building = state.pending!.options[row].building;
    const after = sneakIn(campaign, state, row, 5);
    expect(after.pending?.kind).toBe('service');
    expect(after.town?.building).toBe(building);
    expect(after.town?.heat ?? 0).toBeGreaterThan(0);
    expect(after.history.at(-1)?.effects).toContainEqual({
      kind: 'sneaked',
      building,
    });
  });

  it('turns the company back to the street on a failure', () => {
    const { campaign, state, row } = shutTown();
    const after = sneakIn(campaign, state, row, 89);
    expect(after.pending?.kind).toBe('town');
    expect(after.town?.building).toBeUndefined();
  });

  it('starts an arrest when caught, prison in a city, a chase elsewhere', () => {
    for (const size of ['city', 'small'] as const) {
      const { campaign, state, row } = shutTown(size);
      const after = sneakIn(campaign, state, row, 99);
      const prefix = size === 'city' ? 'town-arrest-' : 'town-chase-';
      expect(after.situation?.id.startsWith(prefix)).toBe(true);
      expect(after.situation?.inTown).toBe(true);
    }
  });

  it('draws whether the arrest is a fight, a talk or both', () => {
    const variants = new Set<string>();
    for (let n = 0; n < 40 && variants.size < 3; n++) {
      const { campaign, state, row } = shutTown();
      campaign.seed = `${campaign.seed}:${n}`;
      const after = sneakIn(campaign, state, row, 99);
      variants.add(after.situation!.id.split('-').at(-1)!);
    }
    expect([...variants].sort()).toEqual(['both', 'fight', 'talk']);
  });

  it('may get the company spotted once inside, more often with more heat', () => {
    const { campaign, state, row } = shutTown();
    const inside = sneakIn(campaign, state, row, 5);
    let caught = 0;
    for (let n = 0; n < 60; n++) {
      const copy = structuredClone(inside);
      copy.town!.heat = 3;
      const next = step(
        copy,
        { ...campaign, seed: `${campaign.seed}:${n}` },
        copy.pending!.options.length - 1,
      );
      if (next.situation?.id.startsWith('town-')) caught++;
    }
    expect(caught).toBeGreaterThan(0);
    expect(caught).toBeLessThan(60);
  });

  it('sends a city prisoner to jail: days pass, a fine, and the town is left', () => {
    const { campaign, state, row } = shutTown('city');
    const caught = sneakIn(campaign, state, row, 99);
    const day = caught.day;
    const gold = caught.gold;
    forceRoll(99);
    const after = step(caught, campaign, 0);
    expect(after.day).toBeGreaterThan(day);
    expect(after.gold).toBeLessThanOrEqual(gold);
    expect(after.town).toBeUndefined();
    const effects = after.history.findLast(
      (e) => e.kind === 'situation',
    )!.effects;
    expect(effects.some((e) => e.kind === 'jailed')).toBe(true);
  });

  it('drives the company out of a smaller town, no prison', () => {
    const { campaign, state, row } = shutTown('small');
    const caught = sneakIn(campaign, state, row, 99);
    forceRoll(99);
    const after = step(caught, campaign, 0);
    expect(after.town).toBeUndefined();
    const effects = after.history.findLast(
      (e) => e.kind === 'situation',
    )!.effects;
    expect(effects.some((e) => e.kind === 'driven')).toBe(true);
    expect(effects.some((e) => e.kind === 'jailed')).toBe(false);
  });

  it('lets the company go free on a success, and leave the town', () => {
    const { campaign, state, row } = shutTown();
    const caught = sneakIn(campaign, state, row, 99);
    forceRoll(5);
    const after = step(caught, campaign, 0);
    expect(after.town).toBeUndefined();
    const effects = after.history.findLast(
      (e) => e.kind === 'situation',
    )!.effects;
    expect(effects.some((e) => e.kind === 'slipped')).toBe(true);
  });
});
