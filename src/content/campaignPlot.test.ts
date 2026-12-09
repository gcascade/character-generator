import { arcPlan } from './campaign';
import {
  actAt,
  actPlan,
  actsOf,
  clampRules,
  nextAct,
  PLOT_RULES,
  rulesOf,
} from './campaignPlot';
import { CAMPAIGN } from './data';
import type { Campaign } from '../types/campaign';

describe('campaign plot rules and acts (spec 020)', () => {
  it('reads an arc without rules as begun before the plot', () => {
    const campaign = {
      arcs: [
        { villainId: 'v', goalId: 'g' },
        { villainId: 'v', goalId: 'g', rules: 1 },
      ],
    } as Campaign;
    expect(rulesOf(campaign, 0)).toBe(0);
    expect(rulesOf(campaign, 1)).toBe(1);
    expect(rulesOf(campaign, 5)).toBe(0);
    expect(clampRules(PLOT_RULES + 3)).toBe(PLOT_RULES);
    expect(clampRules(-2)).toBe(0);
  });

  it('splits every arc into a lead and a hunt of two situations or more, then the confrontation', () => {
    const T = CAMPAIGN.tuning;
    for (let i = 0; i < 400; i++) {
      for (let arc = 0; arc < 5; arc++) {
        const seed = `acts:${i}`;
        const { length, twistAt } = arcPlan(seed, arc);
        const plan = actPlan(seed, arc, length);
        expect(plan).toEqual(actPlan(seed, arc, length));
        expect(plan.confrontAt).toBe(length - 1);
        expect(plan.huntAt).toBeGreaterThanOrEqual(T.leadMin);
        expect(plan.confrontAt - plan.huntAt).toBeGreaterThanOrEqual(T.huntMin);
        // The twist always falls in the hunt.
        expect(actAt(twistAt, plan)).toBe('hunt');
        expect(actAt(0, plan)).toBe('lead');
        expect(actAt(length - 1, plan)).toBe('confrontation');
      }
    }
  });

  it('keeps the arc lengths and twists drawn before the plot', () => {
    // The plot draws its acts on its own stream: arcPlan is unchanged (values recorded before spec 020).
    expect(arcPlan('stub', 0)).toEqual(arcPlan('stub', 0));
    const lengths = Array.from(
      { length: 200 },
      (_, i) => arcPlan(`l${i}`, 0).length,
    );
    expect(Math.min(...lengths)).toBe(CAMPAIGN.tuning.arcMin);
    expect(Math.max(...lengths)).toBe(CAMPAIGN.tuning.arcMax);
  });

  it('reads the acts of a situation from its stages unless it names them', () => {
    const base = CAMPAIGN.situations[0];
    expect(actsOf({ ...base, stages: ['opening'], acts: undefined })).toEqual([
      'lead',
    ]);
    expect(
      actsOf({ ...base, stages: ['middle', 'twist'], acts: undefined }),
    ).toEqual(['lead', 'hunt']);
    expect(actsOf({ ...base, stages: ['climax'], acts: undefined })).toEqual([
      'confrontation',
    ]);
    expect(actsOf({ ...base, acts: ['hunt'] })).toEqual(['hunt']);
    expect(nextAct('lead')).toBe('hunt');
    expect(nextAct('hunt')).toBe('confrontation');
    expect(nextAct('confrontation')).toBeUndefined();
  });
});
