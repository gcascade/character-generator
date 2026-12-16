/**
 * Harsh defeats and captives (spec 022 stage 4, rules 18): what a lost confrontation costs is drawn per member and
 * for the company, death rises with how hurt a member is and is never certain, nobody is taken if that would leave
 * the company with no one free, and rescue scenes bring captives back.
 */
import { describe, expect, it } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { beginSituation, choose } from './campaign';
import {
  captivesOf,
  deathChance,
  defeatPlan,
  severityOf,
} from './campaignDefeat';
import { hasHarshDefeats, PLOT_RULES } from './campaignPlot';
import { questOf } from './campaignQuest';
import { CAMPAIGN } from './data';

const RESCUES = CAMPAIGN.situations.filter((s) => s.when?.captive);

/** A company of three: the first at death's door and wounded, the others unhurt. */
const hurt = () => {
  const { campaign, state } = playedCampaign(0);
  const [first] = state.order;
  state.members[first].dire.push({ id: 'deathsDoor', family: 'body' });
  state.members[first].wounds.push('leg');
  return { campaign, state, first };
};

const captured = () => {
  const { campaign, state } = playedCampaign(0);
  const captive = state.order[1];
  state.members[captive].status = 'captured';
  state.members[captive].captiveSince = 0;
  return { campaign, state, captive };
};

const pick = (campaign: Campaign, state: CampaignState, id: string) => {
  const view = state.pending?.options.find((o) => o.id === id);
  if (!view) throw new Error(`no option ${id}`);
  return choose(campaign, state, view.index);
};

describe('harsh defeats (spec 022 stage 4)', () => {
  it('starts new arcs on the rules of harsh defeats', () => {
    const { campaign } = playedCampaign(0);
    expect(PLOT_RULES).toBeGreaterThanOrEqual(18);
    expect(hasHarshDefeats(campaign, 0)).toBe(true);
    expect(hasHarshDefeats(playedCampaign(0, 17).campaign, 0)).toBe(false);
  });

  it('makes death likelier for the badly hurt, and certain for nobody', () => {
    const { campaign, state, first } = hurt();
    const unhurt = state.order[2];
    expect(severityOf(state, first)).toBeGreaterThan(severityOf(state, unhurt));
    expect(deathChance(state, first)).toBeLessThan(1);
    expect(deathChance(state, unhurt)).toBeGreaterThan(0);
    const deaths: Record<string, number> = {};
    const kinds = new Set<string>();
    const N = 3000;
    for (let i = 0; i < N; i++) {
      const plan = defeatPlan({ ...campaign, seed: `defeat:${i}` }, state);
      for (const m of plan.members) {
        kinds.add(m.kind);
        if (m.kind === 'death') deaths[m.member] = (deaths[m.member] ?? 0) + 1;
      }
      if (plan.loss) kinds.add('loss');
      if (plan.ally) kinds.add('ally');
    }
    expect(deaths[first]).toBeGreaterThanOrEqual(3 * (deaths[unhurt] ?? 0));
    expect(deaths[unhurt]).toBeGreaterThan(0);
    expect(deaths[first]).toBeLessThan(N);
    expect([...kinds].sort()).toEqual(
      ['ally', 'capture', 'death', 'injury', 'loss'].sort(),
    );
  });

  it('never takes the last one standing captive', () => {
    const { campaign, state } = playedCampaign(0);
    for (const id of state.order.slice(1)) state.members[id].status = 'dead';
    for (let i = 0; i < 500; i++) {
      const plan = defeatPlan({ ...campaign, seed: `alone:${i}` }, state);
      expect(plan.members.some((m) => m.kind === 'capture')).toBe(false);
    }
  });

  it('lists a captive as a lead to follow', () => {
    const { campaign, state, captive } = captured();
    expect(captivesOf(state)).toEqual([captive]);
    const quest = questOf(campaign, state, 'en');
    const lead = quest.sideQuests.find((q) => q.kind === 'rescue');
    expect(lead?.text).toMatch(/^Free /);
  });

  it('names the captive in a rescue scene, and frees them on a success', () => {
    expect(RESCUES.length).toBeGreaterThanOrEqual(3);
    for (const s of RESCUES) expect(s.since, s.id).toBe(18);
    let freed = 0;
    let held = 0;
    for (let offset = 0; offset < 30; offset++) {
      const { campaign, state, captive } = captured();
      state.index += offset;
      beginSituation(state, campaign, 'rescue-stockade', state.order[0]);
      expect(state.situation?.other).toBe(captive);
      const after = pick(campaign, state, 'creep').state;
      const entry = after.history.findLast((e) => e.kind === 'situation')!;
      if (after.members[captive].status === 'free') {
        freed++;
        expect(entry.outcome).toMatch(/success/);
        expect(entry.effects).toContainEqual({
          kind: 'rescued',
          member: captive,
        });
        expect(after.members[captive].captiveSince).toBeUndefined();
      } else {
        held++;
        expect(after.members[captive].status).toBe('captured');
      }
    }
    expect(freed).toBeGreaterThan(0);
    expect(held).toBeGreaterThan(0);
  });
});
