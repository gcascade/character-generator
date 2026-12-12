/** The costs of failure, as pure functions (spec 021 stage 3, research R4 and R8). */
import { describe, expect, it } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { AppliedEffect, CampaignState, Entry } from '../types/campaign';
import {
  COST_KINDS,
  costKindsOf,
  costWanted,
  failureRun,
  goldLoss,
  gradedCostWanted,
  isRelic,
  itemToLose,
  leftAMark,
  nightFor,
  tollPrice,
  unrecovered,
} from './campaignCosts';
import { ARENA, CAMPAIGN } from './data';
import { createRandom } from './random';

const C = CAMPAIGN.tuning.costs;

const rolled = (outcome: Entry['outcome']): Entry => ({
  kind: 'situation',
  chosen: 0,
  roll: 50,
  outcome,
  effects: [],
  index: 0,
  day: 0,
});

const withLog = (state: CampaignState, log: Entry[]) => ({ ...state, log });

/** A random whose draws are always the given value. */
const fixed = (value: number) => ({
  ...createRandom('fixed'),
  next: () => value,
});

describe('costs of failure (spec 021 stage 3)', () => {
  const { state } = playedCampaign(0);

  it('counts the failures in a row, the one being told included', () => {
    expect(failureRun(state, 'success')).toBe(0);
    expect(failureRun(withLog(state, []), 'failure')).toBe(1);
    const log = [rolled('failure'), rolled('success'), rolled('failure')];
    expect(failureRun(withLog(state, log), 'critical-failure')).toBe(2);
    // Scenes without a roll never break nor lengthen the run.
    const unrolled = { ...rolled('success'), roll: undefined };
    expect(
      failureRun(withLog(state, [rolled('failure'), unrolled]), 'failure'),
    ).toBe(2);
  });

  it('knows which outcomes already left something lasting', () => {
    const marks: AppliedEffect[][] = [
      [{ kind: 'wound', member: 'm1', wound: 'arm' }],
      [{ kind: 'gold', value: -5 }],
      [{ kind: 'reputation', value: -1 }],
    ];
    for (const applied of marks) expect(leftAMark(applied)).toBe(true);
    expect(leftAMark([])).toBe(false);
    expect(leftAMark([{ kind: 'gold', value: 5 }])).toBe(false);
  });

  it('costs nothing on a success, always on a critical failure that left nothing', () => {
    expect(costWanted(fixed(0), 'success', false, 0)).toBeUndefined();
    expect(costWanted(fixed(0), 'critical-success', false, 0)).toBeUndefined();
    expect(C.criticalChance).toBe(1);
    expect(costWanted(fixed(0.99), 'critical-failure', false, 1)).toEqual({
      heavy: false,
    });
  });

  it('draws a cost for a failure that left nothing, and none for one that left a mark', () => {
    const below = fixed(C.failureChance - 0.01);
    const above = fixed(C.failureChance + 0.01);
    expect(costWanted(below, 'failure', false, 1)).toEqual({ heavy: false });
    expect(costWanted(above, 'failure', false, 1)).toBeUndefined();
    expect(costWanted(fixed(0), 'failure', true, 1)).toBeUndefined();
  });

  it('makes a run of failures heavy, a critical failure one sooner', () => {
    expect(costWanted(fixed(0.99), 'failure', false, C.costRun)).toEqual({
      heavy: true,
    });
    expect(
      costWanted(fixed(0.99), 'critical-failure', false, C.costRun - 1),
    ).toEqual({ heavy: true });
    expect(costWanted(fixed(0), 'failure', false, C.costRun - 1)?.heavy).toBe(
      false,
    );
  });

  it('prices tolls and gold losses by weight', () => {
    expect(tollPrice(true)).toBeGreaterThan(tollPrice(false));
    expect(goldLoss(true)).toBeGreaterThan(goldLoss(false));
  });

  it('takes the kinds from the option, else the situation, else its kind', () => {
    const situation = CAMPAIGN.situations.find((s) => s.kind === 'social')!;
    const option = Object.values(situation.nodes)[0].options[0];
    expect(costKindsOf(situation, { ...option, costs: ['debt'] })).toEqual([
      'debt',
    ]);
    expect(
      costKindsOf(
        { ...situation, costs: ['theft'] },
        { ...option, costs: undefined },
      ),
    ).toEqual(['theft']);
    expect(costKindsOf(situation, { ...option, costs: undefined })).toEqual(
      C.byKind.social,
    );
    for (const kinds of Object.values(C.byKind)) {
      for (const kind of kinds!) expect(COST_KINDS).toContain(kind);
    }
  });

  it('takes the actor’s item first, else another member’s', () => {
    const copy = structuredClone(state);
    const [a, b] = copy.order;
    for (const member of copy.order) copy.members[member].items = [];
    copy.members[b].items = ['item-dagger'];
    expect(itemToLose(copy, createRandom('x'), a, false)).toEqual({
      member: b,
      item: 'item-dagger',
    });
    copy.members[a].items = ['item-sword'];
    expect(itemToLose(copy, createRandom('x'), a, false)?.member).toBe(a);
    for (const member of copy.order) copy.members[member].items = [];
    expect(itemToLose(copy, createRandom('x'), a, true)).toBeUndefined();
  });

  it('keeps relics out of light costs', () => {
    const relics = ARENA.items.map((i) => i.id).filter(isRelic);
    expect(relics.length).toBeGreaterThan(0);
    const copy = structuredClone(state);
    for (const member of copy.order) copy.members[member].items = [];
    const [a] = copy.order;
    copy.members[a].items = [relics[0]];
    expect(itemToLose(copy, createRandom('x'), a, false)).toBeUndefined();
    copy.members[a].items = [relics[0], 'item-dagger'];
    expect(itemToLose(copy, createRandom('x'), a, true)?.item).toBe(relics[0]);
  });

  it('lists the items still to recover, most recent last', () => {
    const copy = structuredClone(state);
    copy.lost = [
      { item: 'item-dagger', member: 'm1', how: 'stolen', arc: 0 },
      {
        item: 'item-sword',
        member: 'm2',
        how: 'broken',
        arc: 0,
        recovered: true,
      },
      { item: 'item-shield', member: 'm1', how: 'left', arc: 0 },
    ];
    expect(unrecovered(copy).map((l) => l.item)).toEqual([
      'item-dagger',
      'item-shield',
    ]);
  });

  it('brings no thief to an empty-handed company, nor a sleepless friend to one alone', () => {
    const { campaign } = playedCampaign(0);
    const copy = structuredClone(state);
    for (const member of copy.order) copy.members[member].items = [];
    const [, ...others] = copy.order;
    for (const id of others) copy.members[id].status = 'gone';
    for (let n = 0; n < 200; n++) {
      const night = nightFor(campaign, copy, createRandom(`night-${n}`));
      expect(night.kind).not.toBe('thief');
      expect(night.kind).not.toBe('sleepless');
      expect([0, 1]).toContain(night.variant);
    }
  });
});

describe('graded costs (rules 9, maintainer feedback: no threshold, nothing certain)', () => {
  const G = C.graded;
  /** How often a cost comes, and how often it is heavy, over many seeded draws. */
  const rates = (outcome: Entry['outcome'], run: number, marked = false) => {
    let costs = 0;
    let heavy = 0;
    for (let n = 0; n < 4000; n++) {
      const cost = gradedCostWanted(
        createRandom(`graded:${n}`),
        outcome,
        marked,
        run,
      );
      if (cost) costs++;
      if (cost?.heavy) heavy++;
    }
    return { costs: costs / 4000, heavy: heavy / 4000 };
  };

  it('costs nothing on a success', () => {
    expect(gradedCostWanted(fixed(0), 'success', false, 0)).toBeUndefined();
  });

  it('never makes a cost or its weight certain, however long the run', () => {
    expect(G.ceiling).toBeLessThan(1);
    expect(G.criticalChance).toBeLessThan(1);
    for (let run = 1; run <= 30; run++) {
      for (const outcome of ['failure', 'critical-failure'] as const) {
        // A draw above the hidden ceiling escapes the cost at any run.
        expect(
          gradedCostWanted(fixed(G.ceiling), outcome, false, run),
        ).toBeUndefined();
      }
    }
  });

  it('raises the chances a little with each failure in a row, without a step', () => {
    const series = [1, 2, 3, 4, 5, 6].map((run) => rates('failure', run));
    for (let i = 1; i < series.length; i++) {
      expect(series[i].costs).toBeGreaterThanOrEqual(series[i - 1].costs);
      expect(series[i].heavy).toBeGreaterThan(series[i - 1].heavy);
      // No jump from one failure to the next: the step stays small.
      expect(series[i].heavy - series[i - 1].heavy).toBeLessThan(0.3);
    }
    expect(series[0].heavy).toBe(0);
    expect(series.at(-1)!.heavy).toBeLessThan(1);
  });

  it('weighs a critical failure a little more, never surely', () => {
    const plain = rates('failure', 2);
    const critical = rates('critical-failure', 2);
    expect(critical.costs).toBeGreaterThan(plain.costs);
    expect(critical.heavy).toBeGreaterThan(plain.heavy);
    expect(critical.costs).toBeLessThan(1);
    // A failure that already left a mark can still cost something once the run grows.
    expect(rates('failure', 1, true).costs).toBe(0);
    expect(rates('failure', 4, true).costs).toBeGreaterThan(0);
  });
});
