/**
 * Campaign simulations (spec 018, stage 1): 1,000 arcs played with random choices.
 */
import type { Campaign, CampaignState, ArcEnding } from '../types/campaign';
import { choose, replay, startCampaign, startState } from './campaign';
import { narratorLine, renderDecision, renderEntry } from './campaignText';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

type Played = { campaign: Campaign; state: CampaignState; texts: string[] };

const LEFTOVER = /\{[^{}]*\}|\{\{|\}\}/;

/** One campaign of up to `arcs` arcs, random choices, every text rendered. */
const play = (i: number, arcs: number): Played => {
  const random = createRandom(`sim:${i}`);
  const company = withSeededRandom(`sim:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign = startCampaign(company, `sim:seed:${i}`);
  let state = startState(campaign);
  const texts: string[] = [];
  for (let guard = 0; guard < 400 && !state.ending; guard++) {
    const locale = guard % 2 ? 'fr' : 'en';
    const decision = renderDecision(state, campaign, locale)!;
    texts.push(decision.text, ...decision.options.map((o) => o.label));
    if (decision.kind === 'arcEnd') {
      texts.push(
        narratorLine(
          `end-${state.endings[state.arc]}`,
          'epic',
          locale,
          campaign,
          state.arc,
          `${i}`,
        ),
      );
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const options = decision.options.filter((o) => o.available);
    ({ campaign, state } = choose(campaign, state, random.pick(options).index));
    const entry = state.history.at(-1)!;
    texts.push(renderEntry(entry, state, campaign, locale));
  }
  return { campaign, state, texts };
};

describe('campaign simulations (spec 018)', () => {
  // 1,000 arcs: 500 campaigns of two arcs (or fewer, when the company falls).
  const runs = Array.from({ length: 500 }, (_, i) => play(i, 2));

  it('reaches every climax or a game over within 12 situations', () => {
    for (const { state } of runs) {
      const arcs = new Map<number, Set<string>>();
      let arc = 0;
      for (const e of state.history) {
        if (e.kind === 'arcEnd') {
          arc++;
          continue;
        }
        if (!arcs.has(arc)) arcs.set(arc, new Set());
        arcs.get(arc)!.add(`${e.situationId}`);
      }
      for (const told of arcs.values())
        expect(told.size).toBeLessThanOrEqual(12);
      expect(
        state.pending?.kind === 'arcEnd' || state.ending === 'gameover',
      ).toBe(true);
    }
  });

  it('ends arcs in all three ways, none above 60%', () => {
    const endings: Record<ArcEnding, number> = {
      victory: 0,
      bittersweet: 0,
      defeat: 0,
    };
    for (const { state } of runs) for (const e of state.endings) endings[e]++;
    const total = endings.victory + endings.bittersweet + endings.defeat;
    expect(total).toBeGreaterThan(900);
    for (const count of Object.values(endings)) {
      expect(count).toBeGreaterThan(0);
      expect(count / total).toBeLessThanOrEqual(0.6);
    }
  });

  it('varies the situations: none told in more than 30% of arcs', () => {
    const counts = new Map<string, number>();
    let arcs = 0;
    for (const { state } of runs) {
      arcs += Math.max(1, state.arc + 1);
      const begun = state.history.filter(
        (e) => e.kind === 'situation' && e.node === 'start',
      );
      for (const e of begun)
        counts.set(e.situationId!, (counts.get(e.situationId!) ?? 0) + 1);
    }
    for (const [id, count] of counts)
      expect(count / arcs, id).toBeLessThanOrEqual(0.3);
  });

  it('leaves no placeholder in either language', () => {
    for (const { texts } of runs) {
      for (const text of texts) expect(text).not.toMatch(LEFTOVER);
    }
  });

  it('replays 1,000 decisions in under 100 ms', () => {
    const long = runs.reduce((a, b) => (b.state.index > a.state.index ? b : a));
    expect(replay(long.campaign)).toEqual(long.state);
    const campaigns: Campaign[] = [];
    let decisions = 0;
    for (const run of runs) {
      if (decisions >= 1000) break;
      campaigns.push(run.campaign);
      decisions += run.state.index;
    }
    // Best of three runs, so a busy machine does not fail the test.
    const times = [0, 1, 2].map(() => {
      const start = performance.now();
      for (const c of campaigns) replay(c);
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(100);
  });
});
