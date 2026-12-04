/**
 * Campaign simulations (spec 018, stages 1 and 2): 1,000 arcs played with random choices.
 */
import type {
  Campaign,
  CampaignState,
  ArcEnding,
  Entry,
} from '../types/campaign';
import {
  choose,
  replay,
  seasonOf,
  situationById,
  startCampaign,
  startState,
} from './campaign';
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
    const before = state.history.length;
    ({ campaign, state } = choose(campaign, state, random.pick(options).index));
    for (const entry of state.history.slice(before)) {
      texts.push(
        renderEntry(entry, state, campaign, locale, state.arc, 'epic'),
      );
    }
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
        if (e.kind !== 'situation') continue;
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

  /** Each arc's entries, with its number. */
  const arcsOf = (state: CampaignState) => {
    const arcs: Entry[][] = [[]];
    for (const e of state.history) {
      if (e.kind === 'arcEnd') arcs.push([]);
      else arcs.at(-1)!.push(e);
    }
    return arcs.filter((a) => a.length);
  };
  const share = (count: number, total: number) => count / total;

  it('passes time: days go by, rations never go negative, every season is played', () => {
    const seasons = new Set<string>();
    for (const { campaign, state } of runs) {
      expect(state.day).toBeGreaterThan(1);
      expect(state.supplies).toBeGreaterThanOrEqual(0);
      for (const e of state.history) {
        if (e.day !== undefined) seasons.add(seasonOf(campaign, e.day));
        // Seasonal situations only come in their season.
        if (e.kind === 'situation' && e.node === 'start') {
          const seasonal = situationById(e.situationId!)!.seasons;
          if (seasonal) expect(seasonal).toContain(seasonOf(campaign, e.day!));
        }
      }
    }
    expect(seasons.size).toBe(4);
  });

  it('makes hunger and the villain matter, without ruling every arc', () => {
    let arcs = 0;
    let hungry = 0;
    let first = 0;
    let last = 0;
    let swift = 0;
    for (const { state } of runs) {
      for (const arc of arcsOf(state)) {
        arcs++;
        const told = new Set(arc.map((e) => e.announce));
        if (told.has('hungry')) hungry++;
        if (told.has('villain-1')) first++;
        if (told.has('villain-3')) last++;
        if (told.has('swift')) swift++;
      }
    }
    expect(share(hungry, arcs)).toBeGreaterThan(0.01);
    expect(share(hungry, arcs)).toBeLessThan(0.5);
    expect(share(first, arcs)).toBeGreaterThan(0.05);
    expect(share(last, arcs)).toBeLessThanOrEqual(0.5);
    expect(swift).toBeGreaterThan(0);
    expect(share(swift, arcs)).toBeLessThan(0.4);
  });

  it('meets crossroads between situations, and every kind of place is visited', () => {
    let arcs = 0;
    let withRoads = 0;
    let fitting = 0;
    let after = 0;
    const kinds = new Set<string>();
    for (const { state } of runs) {
      for (const arc of arcsOf(state)) {
        arcs++;
        const decisions = arc.filter((e) => e.kind !== 'announcement');
        if (decisions.some((e) => e.kind === 'crossroads')) withRoads++;
        decisions.forEach((e, i) => {
          if (e.kind !== 'crossroads') return;
          // Never first, never twice in a row, never right before the climax.
          expect(i).toBeGreaterThan(0);
          expect(decisions[i - 1].kind).toBe('situation');
          const next = decisions[i + 1];
          if (!next) return;
          expect(next.kind).toBe('situation');
          const situation = situationById(next.situationId!)!;
          expect(situation.kind).not.toBe('climax');
          if (e.place) {
            kinds.add(e.place.kind);
            after++;
            if (!situation.places || situation.places.includes(e.place.kind))
              fitting++;
          }
        });
      }
    }
    expect(share(withRoads, arcs)).toBeGreaterThanOrEqual(0.8);
    expect(kinds.size).toBe(8);
    // The road taken decides what comes next (the rest: a fallback when nothing fits).
    expect(share(fitting, after)).toBeGreaterThan(0.95);
  });
});
