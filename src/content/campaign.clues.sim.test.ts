/**
 * Clue simulations (spec 020 stage 2, SC-002 and SC-011): 1,000 arcs played with random choices.
 */
import { describe, expect, it } from 'vitest';
import { knowing } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  beginSituation,
  choose,
  isClimax,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { cluesFor, shownOptions } from './campaignClues';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 3;
// Over 2,700 campaigns: 82.4% of arcs find a clue on rules 38, 81.8% on rules 39 (80% to 84% from one sample of 334
// campaigns to the next, hence a larger one).
const CAMPAIGNS = 600;

const play = (i: number) => {
  const random = createRandom(`clues:${i}`);
  const company = withSeededRandom(`clues:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `clues:seed:${i}`);
  let state: CampaignState = startState(campaign);
  const confrontations: { campaign: Campaign; state: CampaignState }[] = [];
  for (let guard = 0; guard < 900 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    if (
      state.pending.kind === 'situation' &&
      state.situation?.node === 'start' &&
      // Rules 20: later exchanges can come back to the first node; only the opening counts.
      !state.duel &&
      isClimax(situationById(state.situation.id)!)
    ) {
      confrontations.push({ campaign, state: structuredClone(state) });
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state, confrontations };
};

const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));

/** The mean chance of the cards shown at the start of a confrontation. */
const meanChance = (campaign: Campaign, state: CampaignState) => {
  const copy = structuredClone(state);
  beginSituation(copy, campaign, copy.situation!.id);
  const shown = shownOptions(copy.pending!.options);
  return {
    mean: shown.reduce((sum, o) => sum + (o.chance ?? 0), 0) / shown.length,
    count: shown.length,
  };
};

describe('clue simulations (spec 020 stage 2)', () => {
  it('finds a clue in most arcs, and every clue in some (SC-002)', () => {
    let arcs = 0;
    let some = 0;
    let all = 0;
    for (const { campaign, state } of runs) {
      for (let arc = 0; arc <= state.arc; arc++) {
        const ended =
          arc < state.arc || state.pending?.kind === 'arcEnd' || state.ending;
        if (!ended) continue;
        const clues = cluesFor(campaign, arc);
        expect(clues.length).toBeGreaterThanOrEqual(3);
        expect(clues[0].kind).toBe('weakness');
        const found = state.cluesFound[arc] ?? [];
        arcs++;
        if (found.length) some++;
        if (found.length === clues.length) all++;
      }
    }
    expect(arcs).toBeGreaterThanOrEqual(900);
    expect(some / arcs).toBeGreaterThanOrEqual(0.8);
    // Harsher failures (spec 021 stage 3) bring recovery scenes that take a few clue scenes' turns. Measured over
    // these ~1,000 arcs (sampling noise about ±1%): 13.5% on rules 16, 12.4% on rules 17 (town conversations, which
    // raise the share of arcs with some clue from 80.6% to 82.8%).
    expect(all / arcs).toBeGreaterThanOrEqual(0.11);
  });

  it('helps the confrontation, unseen: same cards, better chances (SC-002, SC-011)', () => {
    let none = 0;
    let known = 0;
    let n = 0;
    for (const { confrontations } of runs) {
      for (const { campaign, state } of confrontations) {
        const blind = structuredClone(state);
        blind.clues = [];
        const wise = knowing(campaign, structuredClone(blind));
        const a = meanChance(campaign, blind);
        const b = meanChance(campaign, wise);
        expect(b.count).toBe(a.count);
        none += a.mean;
        known += b.mean;
        n++;
      }
    }
    expect(n).toBeGreaterThan(500);
    expect(known / n - none / n).toBeGreaterThanOrEqual(15);
  });
});
