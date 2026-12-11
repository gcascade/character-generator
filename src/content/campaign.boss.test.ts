import { afterEach, describe, expect, it, vi } from 'vitest';
import { bossCampaign, knowing, onward } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  applyEffects,
  campaignDice,
  choose,
  freeMembers,
  isClimax,
  pressureLevel,
  situationById,
} from './campaign';
import { renderDecision } from './campaignText';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

const BOSSES = CAMPAIGN.situations.filter((s) => s.kind === 'boss');

/** Plays the boss fight to its end with the first available option; returns the nodes met. */
const fight = (campaign: Campaign, start: CampaignState) => {
  let state = start;
  const id = state.situation!.id;
  const nodes: string[] = [];
  const outs: string[][] = [];
  for (let i = 0; i < 20 && state.situation?.id === id; i++) {
    nodes.push(state.situation.node);
    const pending = state.pending!;
    // Nobody out of the fight acts in it while someone else can.
    const out = state.situation.out ?? [];
    const standing = freeMembers(state).some((m) => !out.includes(m));
    if (pending.kind === 'situation' && standing) {
      outs.push(
        pending.options.flatMap((o) =>
          o.actor && out.includes(o.actor) ? [o.actor] : [],
        ),
      );
    }
    ({ campaign, state } = choose(
      campaign,
      state,
      onward(pending.options).index,
    ));
  }
  return { state, nodes, outs };
};

describe('campaign bosses (spec 018 US2b)', () => {
  it('beats every boss with critical successes before its last step', () => {
    forceRoll(1);
    for (const boss of BOSSES) {
      // Spec 021 stage 2: from rules 7, a climax boss is fought as a duel (no pressure).
      const { campaign, state } = bossCampaign(boss.id, 6);
      knowing(campaign, state);
      expect(state.situation).toMatchObject({ pressure: 0, out: [] });
      const steps = Object.keys(boss.nodes).filter((n) => n !== 'beaten');
      const { state: after, nodes } = fight(campaign, state);
      expect(nodes, boss.id).toContain('beaten');
      expect(nodes.indexOf('beaten'), boss.id).toBeLessThan(steps.length);
      if (isClimax(boss)) {
        expect(after.pending?.kind, boss.id).toBe('arcEnd');
        expect(after.endings[0], boss.id).toBe('victory');
      } else {
        expect(after.pending?.kind, boss.id).not.toBe('arcEnd');
      }
    }
  });

  it('loses with critical failures: never beaten, members out of the fight', () => {
    forceRoll(100);
    for (const boss of BOSSES) {
      const { campaign, state } = bossCampaign(boss.id);
      const { state: after, nodes, outs } = fight(campaign, state);
      expect(nodes, boss.id).not.toContain('beaten');
      for (const acting of outs) expect(acting, boss.id).toEqual([]);
      if (isClimax(boss) && !after.ending) {
        expect(after.endings[0], boss.id).not.toBe('victory');
      }
    }
  });

  it('tells how shaken the enemy is in words, never as a number', () => {
    forceRoll(8);
    const { campaign, state } = bossCampaign('boss-salt-colossus', 6);
    expect(renderDecision(state, campaign, 'en')!.pressure).toBe(0);
    const next = choose(campaign, state, onward(state.pending!.options).index);
    const pressure = next.state.situation!.pressure!;
    expect(pressure).toBeGreaterThan(0);
    expect(renderDecision(next.state, next.campaign, 'en')!.pressure).toBe(
      pressureLevel(pressure, situationById('boss-salt-colossus')!.threshold!),
    );
    for (let p = 0; p <= 6; p++) {
      expect(pressureLevel(p, 3)).toBeGreaterThanOrEqual(0);
      expect(pressureLevel(p, 3)).toBeLessThanOrEqual(3);
    }
  });

  it('makes a climax victory paid with a life bittersweet', () => {
    forceRoll(1);
    const { campaign, state } = bossCampaign('boss-bog-mother');
    const fallen = state.order[2];
    state.log.push({
      kind: 'announcement',
      chosen: 0,
      outcome: 'auto',
      effects: applyEffects(state, campaign, [{ death: 'actor' }], {
        actor: fallen,
      }),
      index: state.index,
      day: state.day,
    });
    const { state: after } = fight(campaign, state);
    expect(after.endings[0]).toBe('bittersweet');
  });

  it('gives the first villains a boss of their own (stage 5 villains have none)', () => {
    const bossIds = new Set(BOSSES.map((b) => b.id));
    const withBoss = CAMPAIGN.villains.filter((v) => v.bossId);
    expect(withBoss.length).toBeGreaterThanOrEqual(5);
    for (const v of withBoss) expect(bossIds.has(v.bossId!)).toBe(true);
  });
});
