/**
 * Graded rules (rules ≥ 12, maintainer feedback after spec 021 stage 5): nothing happens at a count the player can
 * feel. Each rule is a chance that rises with a value, under a hidden ceiling, never certain.
 */
import { describe, expect, it } from 'vitest';
import {
  livingTownCampaign,
  playedCampaign,
  shopCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState, Entry, Rising } from '../types/campaign';
import {
  applyEffects,
  serviceDecision,
  skillBreakdown,
  townDecision,
  villainDaysOf,
} from './campaign';
import { depthOf, easeAffliction, gainAffliction } from './campaignAfflictions';
import { startDuel } from './campaignDuel';
import { G, jittered, rising } from './campaignGrades';
import { applyMark, injure } from './campaignMarks';
import { notePace, startPace, strikeDrawn } from './campaignPace';
import { factionKey, peopleKey } from './campaignTowns';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const curves = (): [string, Rising][] =>
  Object.entries(G()).filter(
    (entry): entry is [string, Rising] =>
      typeof entry[1] === 'object' && 'ceiling' in entry[1],
  );

/** The share of visits (0–199) on which a town's building is refused, for a regard. */
const refusedShare = (
  regard: Record<string, number>,
  building: string,
  standing = 0,
) => {
  const { campaign, state } = livingTownCampaign(1, regard);
  state.marks.standing[`town:${state.place.name}`] = standing;
  let refused = 0;
  const reasons = new Set<string>();
  for (let visit = 0; visit < 200; visit++) {
    state.town = { ...state.town!, visit };
    const door = townDecision(state, campaign).options.find(
      (o) => o.building === building,
    )!;
    if (!door.available) {
      refused++;
      reasons.add(door.reason!);
    }
  }
  return { share: refused / 200, reasons };
};

describe('graded rules', () => {
  it('starts new arcs graded, and never makes a chance certain', () => {
    expect(playedCampaign(0).state.graded).toBe(true);
    expect(playedCampaign(0, 11).state.graded).toBeUndefined();
    for (const [name, curve] of curves()) {
      if (name === 'hunger') continue; // a penalty, not a chance
      expect(curve.ceiling, name).toBeLessThan(1);
      expect(rising(1000, curve), name).toBe(curve.ceiling);
    }
  });

  it('rises with the value from nothing, smoothly', () => {
    const curve = { step: 0.2, power: 1.4, ceiling: 0.8 };
    expect(rising(0, curve)).toBe(0);
    expect(rising(-3, curve)).toBe(0);
    const values = [1, 2, 3, 4].map((v) => rising(v, curve));
    values.forEach((v, i) => {
      expect(v).toBeGreaterThan(0);
      if (i) expect(v).toBeGreaterThanOrEqual(values[i - 1]);
    });
    expect(rising(1, { step: 0.3, from: 1, ceiling: 0.9 })).toBe(0);
  });

  it('draws thresholds per arc around the tuning, always rising', () => {
    const base = [8, 13, 18];
    const drawn = Array.from({ length: 30 }, (_, i) =>
      jittered(`key:${i}`, base, [0.75, 1.3]),
    );
    for (const days of drawn) {
      days.forEach((d, i) => {
        if (i) expect(d).toBeGreaterThan(days[i - 1]);
      });
    }
    expect(new Set(drawn.map((d) => d.join(','))).size).toBeGreaterThan(10);
    const { campaign, state } = playedCampaign(0);
    expect(villainDaysOf(campaign, state)).not.toEqual(
      villainDaysOf({ ...campaign, seed: 'other' }, state),
    );
  });

  describe('town doors', () => {
    it('may shut a door as the townsfolk sour, likelier as they do, never always', () => {
      const people = peopleKey('Human');
      expect(refusedShare({}, 'tavern').share).toBe(0);
      const cold = refusedShare({ [people]: -1 }, 'tavern');
      const hated = refusedShare({ [people]: -2 }, 'tavern');
      expect(cold.share).toBeGreaterThan(0);
      expect(hated.share).toBeGreaterThan(cold.share);
      expect(hated.share).toBeLessThan(1);
      expect([...hated.reasons]).toEqual(['shunned']);
    });

    it('may shut a faction’s building, and a town that turned cold, door by door', () => {
      const faction = refusedShare(
        { [factionKey('lantern-guild')]: -2 },
        'guildHall',
      );
      expect(faction.share).toBeGreaterThan(0);
      expect(faction.share).toBeLessThan(1);
      expect(faction.reasons).toContain('faction');
      const town = refusedShare({}, 'merchant', -2);
      expect(town.share).toBeGreaterThan(0);
      expect(town.share).toBeLessThan(1);
      expect([...town.reasons]).toEqual(['barred']);
    });

    it('keeps the same doors for the whole of a visit', () => {
      const { campaign, state } = livingTownCampaign(1, {
        [peopleKey('Human')]: -2,
      });
      const once = townDecision(state, campaign).options;
      expect(townDecision(state, campaign).options).toEqual(once);
    });
  });

  describe('merchants', () => {
    const share = (attitude: number) => {
      const { campaign, state } = shopCampaign('merchant');
      const merchant = campaign.arcs[state.arc].cast!.find(
        (c) => c.role === 'merchant',
      )!;
      state.attitudes[merchant.id] = attitude;
      let hostile = 0;
      let cheaper = 0;
      const plain = structuredClone(state);
      plain.attitudes[merchant.id] = 0;
      const base = serviceDecision(plain, campaign, 'merchant').options.find(
        (o) => o.service === 'supplies',
      )!.price!;
      for (let visit = 0; visit < 200; visit++) {
        state.town = { ...state.town!, visit };
        const supplies = serviceDecision(
          state,
          campaign,
          'merchant',
        ).options.find((o) => o.service === 'supplies')!;
        if (supplies.reason === 'hostile') hostile++;
        if (supplies.price! < base) cheaper++;
      }
      return { hostile: hostile / 200, cheaper: cheaper / 200 };
    };

    it('may refuse when cold and lower prices when warm, never always', () => {
      expect(share(0)).toEqual({ hostile: 0, cheaper: 0 });
      const cold = share(-2);
      expect(cold.hostile).toBeGreaterThan(share(-1).hostile);
      expect(cold.hostile).toBeLessThan(1);
      const warm = share(2);
      expect(warm.cheaper).toBeGreaterThan(share(1).cheaper);
      expect(warm.cheaper).toBeLessThan(1);
    });
  });

  it('makes hunger weigh from the first day, more each day, up to a hidden cap', () => {
    const { campaign, state } = playedCampaign(0);
    const copy: CampaignState = structuredClone(state);
    const [a] = copy.order;
    copy.supplies = 0;
    const hunger = () =>
      skillBreakdown(copy, a, 'melee').modifiers.find(
        (m) => m.source === 'hunger',
      )?.value ?? 0;
    const seen: number[] = [];
    let ailments = 0;
    for (let day = 0; day < 12; day++) {
      const applied = applyEffects(copy, campaign, [{ days: 1 }]);
      ailments += applied.filter((e) => e.kind === 'ailment').length;
      seen.push(hunger());
    }
    expect(seen[0]).toBeLessThan(0);
    seen.forEach((v, i) => {
      if (i) expect(v).toBeLessThanOrEqual(seen[i - 1]);
      expect(v).toBeGreaterThanOrEqual(-G().hunger.ceiling);
    });
    expect(seen.at(-1)).toBe(-G().hunger.ceiling);
    expect(ailments).toBeGreaterThan(0);
    expect(copy.order.every((id) => copy.members[id].status === 'free')).toBe(
      true,
    );
  });

  describe('pace', () => {
    it('offers to strike by chance, likelier with knowledge, less soon after an offer', () => {
      const share = (knowledge: number, offered = -1, scenes = 6) => {
        let hits = 0;
        const random = createRandom('strike');
        for (let i = 0; i < 400; i++) {
          const pace = { ...startPace(), knowledge, offered, scenes };
          if (strikeDrawn(pace, random.next())) hits++;
        }
        return hits / 400;
      };
      expect(share(2)).toBe(0);
      expect(share(3)).toBeGreaterThan(0);
      expect(share(6)).toBeGreaterThan(share(3));
      expect(share(20)).toBeLessThan(1);
      expect(share(6, 5)).toBeLessThan(share(6));
    });

    it('may raise the danger after one failure, likelier after more, never for sure', () => {
      const failure: Entry = {
        kind: 'situation',
        chosen: 0,
        outcome: 'failure',
        effects: [],
        index: 0,
      };
      const raisedAfter = (failures: number) => {
        let raised = 0;
        for (let i = 0; i < 200; i++) {
          const { campaign, state } = playedCampaign(0);
          const copy = structuredClone(state);
          const pace = { ...startPace(), scenes: i * 10 };
          for (let n = 0; n < failures; n++) {
            notePace(pace, { ...campaign, seed: `run:${i}` }, copy, failure);
          }
          if (pace.raised) raised++;
        }
        return raised / 200;
      };
      const once = raisedAfter(1);
      expect(once).toBeGreaterThan(0);
      expect(raisedAfter(3)).toBeGreaterThan(once);
      expect(raisedAfter(6)).toBeLessThan(1);
    });
  });

  it('lets every point of a bond count, a little', () => {
    const step = CAMPAIGN.tuning.grades.bondStep;
    expect(Math.round(1 * step)).toBeGreaterThan(0);
    expect(Math.round(2 * step)).toBeGreaterThan(Math.round(1 * step));
  });
});

describe('rules 13: no set caps, depths, sums or resolves', () => {
  it('lets a member carry every kind of injury, each once', () => {
    const { state } = playedCampaign();
    expect(state.rules).toBeGreaterThanOrEqual(13);
    const member = state.order[0];
    for (const id of ['limp', 'scar', 'blindEye', 'stiffHand'] as const) {
      expect(injure(state, member, id, 'x')).toBeDefined();
    }
    expect(injure(state, member, 'scar', 'x')).toBeUndefined();
    expect(state.marks.injuries[member]).toHaveLength(4);
  });

  it('lets an affliction sink deeper more than once, ever less likely, and ease level by level', () => {
    const depths: number[] = [];
    for (let n = 0; n < 200; n++) {
      const { state } = playedCampaign();
      const member = state.order[0];
      for (let i = 0; i < 6; i++) {
        gainAffliction(
          state,
          member,
          'phobia-fire',
          i,
          createRandom(`deep:${n}:${i}`),
        );
      }
      depths.push(depthOf(state.marks.afflictions[member][0]));
    }
    expect(Math.min(...depths)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...depths)).toBeGreaterThan(2);
    const deeper = depths.filter((d) => d >= 3).length;
    const deepest = depths.filter((d) => d >= 5).length;
    expect(deepest).toBeLessThan(deeper);

    const { state } = playedCampaign();
    const member = state.order[0];
    state.marks.afflictions[member] = [
      { kind: 'phobia-fire', arc: 0, since: 0, deep: true, depth: 2 },
    ];
    expect(easeAffliction(state, member, 'phobia-fire', 1)?.how).toBe('eased');
    expect(depthOf(state.marks.afflictions[member][0])).toBe(1);
  });

  it('draws what a loan brings and what it costs to repay', () => {
    const { campaign, state } = playedCampaign();
    const lent = new Set<number>();
    for (let n = 0; n < 20; n++) {
      const copy = structuredClone(state);
      copy.index = n;
      const { gold } = applyMark(
        copy,
        campaign,
        { debt: 'small' },
        { creditor: 'creditor:amabel' },
      );
      lent.add(gold!);
      const debt = copy.marks.debts.at(-1)!;
      expect(debt.lent).toBe(gold);
      expect(debt.owed!).toBeGreaterThan(debt.lent!);
    }
    expect(lent.size).toBeGreaterThan(3);
  });

  it('starts duels from drawn resolves', () => {
    const { campaign, state } = playedCampaign();
    const foes = new Set<number>();
    for (let n = 0; n < 30; n++) {
      foes.add(
        startDuel({ ...campaign, seed: `${campaign.seed}:${n}` }, state).foe,
      );
    }
    expect(foes.size).toBeGreaterThan(1);
  });
});
