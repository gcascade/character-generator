/**
 * Camp conversation simulations (spec 023 stage 2, SC-002): campaigns of four arcs on the current rules played with
 * random choices. At a vigil with two members or more, a talk by the fire is likely after something happened between
 * two of them, and rarer when nothing did; never certain either way.
 */
import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  bondOf,
  choose,
  freeMembers,
  startCampaign,
  startState,
} from './campaign';
import { campPair, notable } from './campaignCamp';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 4;
const CAMPAIGNS = 120;

type Vigil = {
  notable: boolean;
  offered: boolean;
  stale: number;
  council: boolean;
};

const play = (i: number) => {
  const random = createRandom(`camp:${i}`);
  const company = withSeededRandom(`camp:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `camp:seed:${i}`);
  let state: CampaignState = startState(campaign);
  const vigils: Vigil[] = [];
  let reveals = 0;

  for (let guard = 0; guard < 1500 && !state.ending && state.pending; guard++) {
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
    const before = state;
    const seen = state.history.length;
    ({ campaign, state } = choose(campaign, state, picked.index));
    const vigil = state.history
      .slice(seen)
      .find((e) => e.kind === 'vigil' && (e.other || e.campTalk));
    if (vigil) {
      // What had happened between members since the last camp, as the engine counts it.
      const from = before.campAt ?? 0;
      const entries = state.history.filter(
        (e) => e.index >= from && e.index < vigil.index,
      );
      const found = campPair(
        freeMembers(before),
        entries,
        (a, b) => bondOf(before, a, b),
        (id) => before.members[id].lastFeatured,
        createRandom('measure'),
      );
      if (found)
        vigils.push({
          notable: notable(found.events),
          offered: !!vigil.campTalk,
          stale: before.pace?.stale ?? 0,
          council: vigil.campTalk === 'council',
        });
    }
    reveals += state.history
      .slice(seen)
      .filter(
        (e) =>
          e.situationId?.startsWith('camp-') &&
          e.effects.some((x) => x.kind === 'reveal'),
      ).length;
  }
  const hints = state.history.filter((e) =>
    e.effects.some((x) => x.kind === 'hint'),
  ).length;
  return { campaign, state, vigils, reveals, hints };
};

const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));

describe('camp conversation simulations (spec 023 stage 2)', () => {
  it('offers a talk by the fire after something happened between two members, rarely otherwise (SC-002)', () => {
    // Measured over these campaigns: see research R10.
    const all = runs.flatMap((r) => r.vigils);
    const after = all.filter((v) => v.notable);
    const quiet = all.filter((v) => !v.notable);
    // Rules 24: a council answers a stalled hunt, not what happened between two members (measured below).
    // Measured: personal talks 68% after an event, 36% without; councils 27% of talks on a stalled hunt, 11% fresh.
    const rate = (list: Vigil[]) =>
      list.filter((v) => v.offered && !v.council).length / list.length;
    expect(after.length).toBeGreaterThanOrEqual(50);
    expect(quiet.length).toBeGreaterThanOrEqual(50);
    expect(rate(after)).toBeGreaterThanOrEqual(0.6);
    expect(rate(quiet)).toBeLessThan(0.4);
    // Never certain: some quiet vigils still talk, some eventful ones do not.
    expect(rate(quiet)).toBeGreaterThan(0);
    expect(rate(after)).toBeLessThan(1);
  });

  it('plays every kind of talk, and some secrets come out by the fire', () => {
    const kinds = new Set(
      runs.flatMap((r) =>
        r.state.history
          .filter((e) => e.kind === 'vigil' && e.campTalk)
          .map((e) => e.campTalk),
      ),
    );
    expect(kinds.size).toBe(5);
    expect(runs.reduce((n, r) => n + r.reveals, 0)).toBeGreaterThan(0);
  });

  it('holds councils more often as the hunt stalls, and they give ideas (rules 24)', () => {
    const all = runs.flatMap((r) => r.vigils).filter((v) => v.offered);
    const share = (list: Vigil[]) =>
      list.filter((v) => v.council).length / list.length;
    const stalled = all.filter((v) => v.stale >= 2);
    const fresh = all.filter((v) => v.stale === 0);
    expect(stalled.length).toBeGreaterThanOrEqual(30);
    expect(fresh.length).toBeGreaterThanOrEqual(30);
    expect(share(stalled)).toBeGreaterThan(share(fresh));
    expect(share(stalled)).toBeLessThan(1);
    expect(runs.reduce((n, r) => n + r.hints, 0)).toBeGreaterThan(0);
  });
});
