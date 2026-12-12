/**
 * Costs of failure (spec 021 stage 3, SC-004): campaigns played with random choices, once on rules 7 (the baseline,
 * research R8) and once on the current rules. Counts the failures and critical failures outside confrontations, and
 * the share of them that leave a lasting consequence.
 */
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { PLOT_RULES } from './campaignPlot';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 3;
const CAMPAIGNS = 300;

/** Pins every arc of the campaign to `rules` (new arcs are stamped with the current rules by `choose`). */
const pinned = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

const play = (i: number, rules: number) => {
  const random = createRandom(`costs:${i}`);
  const company = withSeededRandom(`costs:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = pinned(
    startCampaign(company, `costs:seed:${i}`),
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

const LASTING = new Set([
  'wound',
  'ailment',
  'dire',
  'loseItem',
  'lost',
  'debt',
  'injury',
  'death',
  'left',
]);

/** Whether an entry (and the toll that may follow it) left something the company carries on. */
export const lasting = (entry: Entry, next?: Entry) =>
  [...entry.effects, ...(next?.kind === 'toll' ? next.effects : [])].some(
    (e) =>
      LASTING.has(e.kind) ||
      (e.kind === 'attitude' && e.by < 0) ||
      (e.kind === 'standing' && e.by < 0) ||
      ((e.kind === 'gold' ||
        e.kind === 'supplies' ||
        e.kind === 'reputation') &&
        e.value < 0),
  ) || !!(entry.cost || next?.cost);

const measure = (rules: number) => {
  const tally = {
    failures: 0,
    lastingFailures: 0,
    criticals: 0,
    lastingCriticals: 0,
  };
  for (let i = 0; i < CAMPAIGNS; i++) {
    const { history } = play(i, rules).state;
    history.forEach((entry, at) => {
      if (entry.kind !== 'situation' || entry.duel) return;
      const next = history[at + 1];
      if (entry.outcome === 'failure') {
        tally.failures += 1;
        if (lasting(entry, next)) tally.lastingFailures += 1;
      } else if (entry.outcome === 'critical-failure') {
        tally.criticals += 1;
        if (lasting(entry, next)) tally.lastingCriticals += 1;
      }
    });
  }
  return {
    ...tally,
    failureShare: tally.lastingFailures / tally.failures,
    criticalShare: tally.lastingCriticals / tally.criticals,
  };
};

describe('costs of failure (spec 021 stage 3)', () => {
  const baseline = measure(7);
  const current = measure(PLOT_RULES);

  it('reports the measured shares', () => {
    const pct = (n: number) => Math.round(n * 100);
    console.info(
      JSON.stringify({
        baseline: {
          ...baseline,
          failureShare: pct(baseline.failureShare),
          criticalShare: pct(baseline.criticalShare),
        },
        current: {
          ...current,
          failureShare: pct(current.failureShare),
          criticalShare: pct(current.criticalShare),
        },
      }),
    );
    expect(baseline.failures).toBeGreaterThan(500);
  });
});
