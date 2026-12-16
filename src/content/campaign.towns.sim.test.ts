/**
 * Living towns (spec 021 stage 5, research R6): campaigns played with random choices, once on rules 10 (before living
 * towns) and once on the current rules. Counts town visits, street scenes, greetings, regards earned, refusals and
 * rulers fallen, and checks game overs do not rise by more than a third.
 */
import type { Campaign, CampaignState } from '../types/campaign';
import { CAMPAIGN } from './data';
import { choose, startCampaign, startState } from './campaign';
import { PLOT_RULES } from './campaignPlot';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 3;
const CAMPAIGNS = 200;

const pinned = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

const play = (i: number, rules: number) => {
  const random = createRandom(`towns:${i}`);
  const company = withSeededRandom(`towns:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = pinned(
    startCampaign(company, `towns:seed:${i}`),
    rules,
  );
  let state: CampaignState = startState(campaign);
  let refusals = 0;
  for (let guard = 0; guard < 900 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
      campaign = pinned(campaign, rules);
      continue;
    }
    if (state.pending.kind === 'town') {
      refusals += state.pending.options.filter(
        (o) => o.reason === 'shunned' || o.reason === 'faction',
      ).length;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state, refusals };
};

const measure = (rules: number) => {
  const tally = {
    campaigns: 0,
    fallen: 0,
    visits: 0,
    streets: 0,
    greetings: 0,
    regards: 0,
    falls: 0,
    refusals: 0,
  };
  for (let i = 0; i < CAMPAIGNS; i++) {
    const { state, refusals } = play(i, rules);
    tally.campaigns += 1;
    tally.refusals += refusals;
    if (state.ending === 'gameover') tally.fallen += 1;
    tally.visits += state.history.filter(
      (e) => e.kind === 'crossroads' && e.place?.kind === 'town',
    ).length;
    tally.streets += state.history.filter(
      (e) =>
        e.kind === 'situation' &&
        CAMPAIGN.streets.includes(e.situationId ?? '') &&
        e.node === 'start',
    ).length;
    tally.greetings += state.history.filter(
      (e) => e.announce === 'town-kin' || e.announce === 'town-distrust',
    ).length;
    const effects = state.history.flatMap((e) => e.effects);
    tally.regards += effects.filter((e) => e.kind === 'regard').length;
    tally.falls += effects.filter((e) => e.kind === 'rulerFell').length;
  }
  return {
    ...tally,
    streetShare: tally.streets / Math.max(1, tally.visits),
    fallenShare: tally.fallen / tally.campaigns,
  };
};

describe('living towns (spec 021 stage 5)', () => {
  const baseline = measure(10);
  const current = measure(PLOT_RULES);

  it('reports the measured shares', () => {
    const pct = (n: number) => Math.round(n * 100);
    console.info(
      JSON.stringify({
        baseline: { fallenShare: pct(baseline.fallenShare) },
        current: {
          ...current,
          streetShare: pct(current.streetShare),
          fallenShare: pct(current.fallenShare),
        },
      }),
    );
    expect(baseline.streets + baseline.greetings + baseline.regards).toBe(0);
  });

  it('brings street scenes to some town visits, and towns that remember', () => {
    expect(current.streetShare).toBeGreaterThan(0.15);
    expect(current.streetShare).toBeLessThan(0.7);
    expect(current.greetings).toBeGreaterThan(0);
    expect(current.regards).toBeGreaterThan(0);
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
