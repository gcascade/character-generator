import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { Arc, FoeFate } from '../types/campaign';
import drawnBefore from './__fixtures__/drawArc-stage3.json';
import { drawArc, replay } from './campaign';
import {
  arcFate,
  foeFateOf,
  freeLieutenant,
  lieutenantOrder,
  moveFor,
  schemeStage,
} from './campaignAdversary';
import { CAMPAIGN } from './data';

describe('the adversary (spec 020 stage 4)', () => {
  it('draws arcs as before stage 4 when no foes are given', () => {
    drawnBefore.forEach((expected, i) => {
      const arcs: Arc[] = [];
      for (let n = 0; n < 3; n++) arcs.push(drawArc(`draw-${i}`, n, arcs));
      expect(arcs.map((a) => `${a.villainId}|${a.goalId}`).join(',')).toBe(
        expected,
      );
    });
  });

  it('never draws a beaten adversary again, and brings escaped ones back more often', () => {
    const villains = CAMPAIGN.villains.map((v) => v.id);
    const [beaten, escaped] = villains;
    const foes: Record<string, FoeFate> = {
      [beaten]: 'beaten',
      [escaped]: 'escaped',
    };
    const counts: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const arcs: Arc[] = [
        { villainId: villains[5], goalId: CAMPAIGN.goals[0].id },
        { villainId: villains[6], goalId: CAMPAIGN.goals[1].id },
      ];
      const { villainId } = drawArc(`foes-${i}`, 2, arcs, foes);
      counts[villainId] = (counts[villainId] ?? 0) + 1;
    }
    expect(counts[beaten]).toBeUndefined();
    const others = villains
      .filter((v) => ![beaten, escaped, villains[5], villains[6]].includes(v))
      .map((v) => counts[v] ?? 0);
    const average = others.reduce((a, b) => a + b, 0) / others.length;
    expect(counts[escaped]).toBeGreaterThan(average * 2);
  });

  it('gives a returning adversary a goal it never had', () => {
    const [villain] = CAMPAIGN.villains;
    for (let i = 0; i < 200; i++) {
      const arcs: Arc[] = [
        { villainId: villain.id, goalId: CAMPAIGN.goals[0].id },
        { villainId: CAMPAIGN.villains[1].id, goalId: CAMPAIGN.goals[1].id },
        { villainId: CAMPAIGN.villains[2].id, goalId: CAMPAIGN.goals[2].id },
      ];
      const next = drawArc(`goal-${i}`, 3, arcs, { [villain.id]: 'escaped' });
      if (next.villainId === villain.id)
        expect(next.goalId).not.toBe(CAMPAIGN.goals[0].id);
      expect(next.goalId).not.toBe(CAMPAIGN.goals[2].id);
    }
  });

  it('has no scheme, lieutenant or move in arcs begun before stage 4', () => {
    const { campaign } = playedCampaign(0);
    const old = {
      ...campaign,
      arcs: campaign.arcs.map((a) => ({ ...a, rules: 3 })),
    };
    const state = replay(old);
    expect(schemeStage(old, state)).toBeUndefined();
    expect(lieutenantOrder(old, 0)).toEqual([]);
    expect(freeLieutenant(old, state)).toBeUndefined();
    expect(moveFor(old, state, 0)).toBeUndefined();
  });

  it('draws the same lieutenants and moves for the same campaign', () => {
    const { campaign } = playedCampaign(0);
    const state = replay(campaign);
    expect(lieutenantOrder(campaign, 0)).toEqual(lieutenantOrder(campaign, 0));
    expect(moveFor(campaign, state, 0)).toBe(moveFor(campaign, state, 0));
    expect(schemeStage(campaign, state)).toBe(0);
  });

  it('tells what became of the adversary: beaten by a victory, escaped when nothing else is said', () => {
    expect(foeFateOf('beaten')).toBe('beaten');
    expect(foeFateOf('fallen')).toBe('beaten');
    expect(foeFateOf('escaped')).toBe('escaped');
    expect(foeFateOf('holds')).toBeUndefined();
    const { state } = playedCampaign(0);
    expect(arcFate(state, 5)).toBeUndefined();
  });
});
