/**
 * Pace simulations (spec 021 stage 1, SC-001): arcs begun with rules ≥ 6 have no drawn length. Played with random
 * choices, they end when the story brings them there: a strike, a forced confrontation, a cold trail or the ceiling.
 */
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { choose, situationById, startCampaign, startState } from './campaign';
import { cluesFor } from './campaignClues';
import { PLOT_RULES } from './campaignPlot';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const P = CAMPAIGN.tuning.pace;
const ARCS = 3;
// A few campaigns end early (the whole company falls), so a few more than 1,000 / 3 are played.
const CAMPAIGNS = 340;

const play = (i: number) => {
  const random = createRandom(`pace:${i}`);
  const company = withSeededRandom(`pace:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `pace:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 900 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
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

type Arc = {
  scenes: number;
  how: 'strike' | 'forced' | 'cold' | 'none';
  clues: number;
  of: number;
};

/** Each finished arc: scenes begun on the road, how it reached its end, clues found. */
const arcsOf = (campaign: Campaign, state: CampaignState): Arc[] => {
  const chunks: Entry[][] = [[]];
  for (const e of state.history) {
    chunks.at(-1)!.push(e);
    if (e.kind === 'arcEnd') chunks.push([]);
  }
  if (state.pending?.kind === 'arcEnd') chunks.push([]);
  return chunks.slice(0, -1).map((entries, arc) => {
    const scenes = entries.filter((e) => {
      if (e.kind !== 'situation' || e.node !== 'start' || e.inTown)
        return false;
      // Rules 20: a duel exchange can come back to the climax's first node; it does not begin a scene.
      if (e.duel?.text === 'exchange') return false;
      // Errands, personal quest scenes and camp talks (spec 023) are told outside the arc's pace.
      const situation = situationById(e.situationId!)!;
      return (
        situation.kind !== 'errand' &&
        !situation.when?.thread &&
        !situation.camp
      );
    }).length;
    const how = entries.some((e) => e.announce === 'trail-cold')
      ? 'cold'
      : entries.some((e) => e.announce === 'scheme-complete')
        ? 'forced'
        : entries.some((e) => e.kind === 'noReturn' && e.option === 'strike')
          ? 'strike'
          : 'none';
    return {
      scenes,
      how,
      clues: state.cluesFound[arc]?.length ?? 0,
      of: cluesFor(campaign, arc).length,
    };
  });
};

describe('pace simulations (spec 021 stage 1)', () => {
  const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));
  const arcs = runs.flatMap(({ campaign, state }) => arcsOf(campaign, state));

  it('plays rules-6 arcs to an end the story brings (SC-001)', () => {
    expect(
      runs.every((r) => r.campaign.arcs.every((a) => a.rules === PLOT_RULES)),
    ).toBe(true);
    expect(arcs.length).toBeGreaterThanOrEqual(900);
    const counts = new Map<number, number>();
    for (const a of arcs) counts.set(a.scenes, (counts.get(a.scenes) ?? 0) + 1);
    const sorted = arcs.map((a) => a.scenes).sort((x, y) => x - y);
    const hows = Object.fromEntries(
      ['strike', 'forced', 'cold', 'none'].map((h) => [
        h,
        arcs.filter((a) => a.how === h).length / arcs.length,
      ]),
    );
    // No single length holds more than a fifth of the arcs.
    expect(Math.max(...counts.values()) / arcs.length).toBeLessThanOrEqual(0.2);
    // Every arc ends within the ceiling (the confrontation itself is one more scene).
    expect(sorted.at(-1)!).toBeLessThanOrEqual(P.paceCeiling + 1);
    // Every arc came to its end through the story: a strike, the scheme, or a cold trail.
    expect(hows.none).toBe(0);
    for (const how of ['strike', 'forced', 'cold']) {
      expect(hows[how], how).toBeGreaterThan(0.02);
    }
  });

  it('ends sooner for a company that finds every clue than for one that finds none', () => {
    const mean = (list: Arc[]) =>
      list.reduce((s, a) => s + a.scenes, 0) / Math.max(1, list.length);
    const all = arcs.filter((a) => a.of > 0 && a.clues === a.of);
    const none = arcs.filter((a) => a.clues === 0 && a.how !== 'cold');
    expect(all.length).toBeGreaterThan(30);
    expect(none.length).toBeGreaterThan(30);
    expect(mean(all)).toBeLessThan(mean(none));
  });
});
