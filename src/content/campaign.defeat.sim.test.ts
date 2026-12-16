/**
 * Defeat simulations (spec 022 stage 4, SC-005): arcs on the current rules played with random choices. Most lost
 * confrontations leave something lasting (a death, a captive, an injury, a lost item, an ally turned, a nightmare;
 * measured: 404 defeats, 96% marked), captives are rescued in later arcs now and then, and nothing is certain.
 */
import { describe, expect, it } from 'vitest';
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  Entry,
} from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 3;
const CAMPAIGNS = 420;

const play = (i: number) => {
  const random = createRandom(`defeat:${i}`);
  const company = withSeededRandom(`defeat:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `defeat:seed:${i}`);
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

const LASTING: AppliedEffect['kind'][] = [
  'death',
  'captured',
  'injury',
  'lost',
  'affliction',
];

const lasting = (e: AppliedEffect) =>
  LASTING.includes(e.kind) || (e.kind === 'attitude' && e.value < 0);

/** The effects told on each arc's last scene (where the arc's end lands), by arc. */
const endsOf = (state: CampaignState) => {
  const chunks: Entry[][] = [[]];
  for (const e of state.history) {
    if (e.kind === 'arcEnd') chunks.push([]);
    else chunks.at(-1)!.push(e);
  }
  return state.arcEnds.map((end) => {
    const entries = chunks[end.arc] ?? [];
    const from = entries.findLastIndex((e) => e.kind === 'situation');
    return {
      end,
      effects: entries.slice(Math.max(0, from)).flatMap((e) => e.effects),
    };
  });
};

describe('defeat simulations (spec 022 stage 4)', () => {
  const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));

  it('leaves a lasting mark after most defeats, and every kind of mark now and then (SC-005)', () => {
    let defeats = 0;
    let marked = 0;
    const kinds = new Set<string>();
    for (const { state } of runs) {
      for (const { end, effects } of endsOf(state)) {
        if (end.ending !== 'defeat') continue;
        defeats++;
        const marks = effects.filter(lasting);
        if (marks.length) marked++;
        for (const m of marks) kinds.add(m.kind);
      }
    }
    expect(defeats).toBeGreaterThanOrEqual(100);
    expect(marked / defeats).toBeGreaterThanOrEqual(0.8);
    // Never certain: some defeats leave nothing lasting.
    expect(marked).toBeLessThan(defeats);
    for (const kind of ['death', 'captured', 'injury', 'lost']) {
      expect(kinds, kind).toContain(kind);
    }
  });

  it('brings some captives back in later arcs', () => {
    let captured = 0;
    let rescued = 0;
    for (const { state } of runs) {
      for (const e of state.history) {
        for (const x of e.effects) {
          if (x.kind === 'captured') captured++;
          if (x.kind === 'rescued') rescued++;
        }
      }
    }
    expect(captured).toBeGreaterThan(0);
    expect(rescued).toBeGreaterThan(0);
    expect(rescued).toBeLessThanOrEqual(captured);
  });
});
