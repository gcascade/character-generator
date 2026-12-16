/**
 * Lasting afflictions (spec 021 stage 4, research R5): campaigns played with random choices, once on rules 9 (before
 * afflictions) and once on the current rules. Counts the share of campaigns where someone is afflicted, the gains by
 * family, the overcomings and vows broken, and checks game overs do not rise by more than a third.
 */
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { afflictionKind } from './campaignAfflictions';
import { PLOT_RULES } from './campaignPlot';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 3;
const CAMPAIGNS = 300;

const pinned = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

const play = (i: number, rules: number) => {
  const random = createRandom(`afflictions:${i}`);
  const company = withSeededRandom(`afflictions:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = pinned(
    startCampaign(company, `afflictions:seed:${i}`),
    rules,
  );
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 900 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
      campaign = pinned(campaign, rules);
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state };
};

const measure = (rules: number) => {
  const tally = {
    campaigns: 0,
    afflicted: 0,
    fallen: 0,
    gained: {} as Record<string, number>,
    deepened: 0,
    burdens: 0,
    overcome: 0,
    eased: 0,
    broke: 0,
  };
  for (let i = 0; i < CAMPAIGNS; i++) {
    const { state } = play(i, rules);
    tally.campaigns += 1;
    if (state.ending === 'gameover') tally.fallen += 1;
    const effects = state.history.flatMap((e) => e.effects);
    let any = false;
    for (const e of effects) {
      if (e.kind !== 'affliction') continue;
      any = true;
      if (e.how === 'gained') {
        const family = afflictionKind(e.affliction)?.family ?? '?';
        tally.gained[family] = (tally.gained[family] ?? 0) + 1;
      } else if (e.how === 'burden') tally.burdens += 1;
      else tally[e.how] += 1;
    }
    if (any) tally.afflicted += 1;
  }
  return {
    ...tally,
    afflictedShare: tally.afflicted / tally.campaigns,
    fallenShare: tally.fallen / tally.campaigns,
  };
};

describe('lasting afflictions (spec 021 stage 4)', () => {
  const baseline = measure(9);
  const current = measure(PLOT_RULES);

  it('reports the measured shares', () => {
    const pct = (n: number) => Math.round(n * 100);
    console.info(
      JSON.stringify({
        baseline: { fallenShare: pct(baseline.fallenShare) },
        current: {
          ...current,
          afflictedShare: pct(current.afflictedShare),
          fallenShare: pct(current.fallenShare),
        },
      }),
    );
    expect(baseline.afflicted).toBe(0);
  });

  it('afflicts some companies, from several sources, and some overcome them', () => {
    expect(current.afflictedShare).toBeGreaterThan(0.1);
    expect(current.afflictedShare).toBeLessThan(0.9);
    expect(Object.keys(current.gained).length).toBeGreaterThanOrEqual(3);
    expect(current.overcome + current.eased).toBeGreaterThan(0);
    expect(current.burdens).toBeGreaterThan(0);
  });

  it('keeps game overs within a third more than before', () => {
    // Spec 022 stage 4 (rules 18) makes lost confrontations deadly on purpose: this stage's own share is measured on
    // the rules just before them.
    const own = measure(Math.min(PLOT_RULES, 17));
    expect(own.fallenShare).toBeLessThanOrEqual(
      baseline.fallenShare * (4 / 3) + 0.01,
    );
  }, 120_000);
});
