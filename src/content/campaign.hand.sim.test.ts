/**
 * Hidden hand simulations (spec 023 stage 3, SC-003): campaigns of up to six arcs on the current rules, random choices.
 * Traces come from beaten villains and lieutenants, clues and warm talks; the hand is often named, sometimes faced,
 * never named without a trace, and the last arc against it ends the campaign.
 */
import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { handFateOf, isFinalArc } from './campaignHand';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 6;
const CAMPAIGNS = 80;

const play = (i: number) => {
  const random = createRandom(`hand:${i}`);
  const company = withSeededRandom(`hand:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `hand:seed:${i}`);
  let state: CampaignState = startState(campaign);
  let namedBeforeHint = false;
  for (let guard = 0; guard < 2500 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS && !isFinalArc(campaign, state.arc)) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
    if (state.hand?.named && !state.hand.hints.length) namedBeforeHint = true;
  }
  const faced = campaign.arcs.some((_, n) => isFinalArc(campaign, n));
  return { campaign, state, namedBeforeHint, faced };
};

describe('the hidden hand over whole campaigns (SC-003)', () => {
  const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));

  it('leaves traces, names the hand often, faces it sometimes, never names it without a trace', () => {
    const traced = runs.filter((r) => r.state.hand?.hints.length).length;
    const named = runs.filter((r) => r.state.hand?.named).length;
    const faced = runs.filter((r) => r.faced).length;
    const moved = runs.filter((r) =>
      r.state.history.some(
        (e) =>
          e.announce?.startsWith('hand-') &&
          e.announce !== 'hand-named' &&
          e.announce !== 'hand-final',
      ),
    ).length;
    process.stdout.write(
      `hand: traced ${traced}, named ${named}, faced ${faced}, moved ${moved} of ${CAMPAIGNS}\n`,
    );
    expect(runs.some((r) => r.namedBeforeHint)).toBe(false);
    expect(traced).toBeGreaterThan(CAMPAIGNS * 0.75);
    expect(named).toBeGreaterThanOrEqual(CAMPAIGNS * 0.5);
    expect(faced).toBeGreaterThanOrEqual(CAMPAIGNS * 0.25);
    expect(faced).toBeLessThan(named);
  });

  it('ends the campaign after the last arc, with the hand overthrown, escaped or triumphant', () => {
    for (const r of runs.filter((x) => x.faced && x.state.ending)) {
      const last = r.campaign.arcs.length - 1;
      expect(isFinalArc(r.campaign, last)).toBe(true);
      expect(['overthrown', 'escaped', 'triumphant']).toContain(
        handFateOf(r.campaign, r.state),
      );
    }
  });
});
