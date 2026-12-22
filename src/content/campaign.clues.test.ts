/**
 * Clues and the point of no return in the engine (spec 020 stage 2, US3), with loaded dice.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clueCampaign,
  noReturnCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState } from '../types/campaign';
import {
  beginSituation,
  campaignDice,
  choose,
  situationById,
  villainClock,
} from './campaign';
import { cluesFor, shownOptions } from './campaignClues';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const T = CAMPAIGN.tuning;

const loaded = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => {
    const random = createRandom(seed);
    return { ...random, roll: () => value };
  });

const lastOf = (state: CampaignState, kind: string) =>
  state.history.findLast((e) => e.kind === kind)!;

afterEach(() => vi.restoreAllMocks());

describe('clues in the engine (spec 020 stage 2)', () => {
  it('reveals a clue on a clue scene success and tells it; a failure finds nothing', () => {
    const { campaign, state } = noReturnCampaign();
    const copy = structuredClone(state);
    copy.clues = [];
    copy.cluesFound[copy.arc] = [];
    copy.pending = undefined;
    const kind = cluesFor(campaign, copy.arc)[0].kind;
    const scene = CAMPAIGN.situations.find((s) => s.when?.clue === kind)!;
    beginSituation(copy, campaign, scene.id);
    loaded(5);
    const found = choose(campaign, copy, 0).state;
    const entry = found.history.findLast((e) => e.kind === 'situation')!;
    expect(entry.effects.some((e) => e.kind === 'clue')).toBe(true);
    expect(found.clues).toHaveLength(1);
    expect(found.cluesFound[found.arc]).toEqual(found.clues);
    expect(
      found.history.some(
        (e) => e.kind === 'announcement' && e.announce === 'clue',
      ),
    ).toBe(true);
    vi.restoreAllMocks();
    loaded(80);
    const missed = choose(campaign, copy, 0).state;
    expect(missed.clues).toEqual([]);
  });

  it('asks before the confrontation: prepare passes days, moves the clock, plays one more scene, then asks again', () => {
    const { campaign, state } = noReturnCampaign();
    expect(state.pending?.kind).toBe('noReturn');
    expect(state.act).toBe('hunt');
    expect(state.pending!.options.map((o) => o.id)).toEqual([
      'strike',
      'prepare',
    ]);
    const turn = state.turn;
    const prepared = choose(campaign, state, 1).state;
    expect(prepared.day).toBeGreaterThanOrEqual(state.day + T.prepareDays);
    expect(villainClock(prepared)).toBeGreaterThanOrEqual(
      villainClock(state) + T.prepareVillain,
    );
    expect(prepared.prepared).toBe(1);
    expect(prepared.turn).toBe(turn);
    expect(prepared.pending?.kind).toBe('situation');
    expect(lastOf(prepared, 'noReturn').option).toBe('prepare');
    expect(
      prepared.history.some(
        (e) => e.kind === 'announcement' && e.announce === 'prepare',
      ),
    ).toBe(true);
    expect(prepared.act).toBe('hunt');
  });

  it('lets the company of a rules-5 arc prepare twice at most', () => {
    const { state } = noReturnCampaign(T.prepareMax, 5);
    expect(state.pending?.kind).toBe('noReturn');
    expect(state.prepared).toBe(T.prepareMax);
    const prepare = state.pending!.options[1];
    expect(prepare.available).toBe(false);
    expect(prepare.reason).toBe('noReturn');
  });

  it('lets a paced arc prepare while the scheme is not complete (spec 021)', () => {
    const { state } = noReturnCampaign(T.prepareMax);
    expect(state.pending?.kind).toBe('noReturn');
    expect(state.pace!.scheme).toBeLessThan(3);
    expect(state.pending!.options[1].available).toBe(true);
  });

  it('strikes: the vigil, then the confrontation', () => {
    const { campaign, state } = noReturnCampaign();
    let next = choose(campaign, state, 0).state;
    expect(lastOf(next, 'noReturn').option).toBe('strike');
    // Alone, the last one standing keeps watch without being asked.
    if (next.pending?.kind === 'watch') next = choose(campaign, next, 0).state;
    expect(lastOf(next, 'watch')).toBeDefined();
    // A watch night may ask something first (spec 021 stage 3).
    if (next.pending?.kind === 'night') next = choose(campaign, next, 0).state;
    expect(next.pending?.kind).toBe('camp');
    next = choose(campaign, next, 0).state;
    expect(next.act).toBe('confrontation');
    expect(
      next.history.some(
        (e) => e.kind === 'announcement' && e.announce === 'act-confrontation',
      ),
    ).toBe(true);
    expect(situationById(next.situation!.id)!.stages).toContain('climax');
  });

  it('opens an option in its partner place when a clue is known, and changes the chances only', () => {
    const blind = clueCampaign('none');
    const wise = clueCampaign('all');
    const a = shownOptions(blind.state.pending!.options);
    const b = shownOptions(wise.state.pending!.options);
    expect(b.length).toBe(a.length);
    const sum = (views: typeof a) =>
      views.reduce((s, v) => s + (v.chance ?? 0), 0);
    expect(sum(b)).toBeGreaterThan(sum(a));
    const situation = situationById(wise.state.situation!.id)!;
    const node = situation.nodes[wise.state.situation!.node];
    for (const [i, view] of b.entries()) {
      const option = node.options[view.index];
      if (!option.needs?.clue) continue;
      // The opener stands where its partner stood.
      expect(node.options[a[i].index].id).toBe(option.replaces);
    }
  });

  it('ends a confrontation won outright with every clue as a victory, and with none as bittersweet', () => {
    loaded(5);
    for (const [found, ending] of [
      ['all', 'victory'],
      ['none', 'bittersweet'],
    ] as const) {
      let { campaign, state } = clueCampaign(found);
      for (
        let i = 0;
        i < 12 && state.pending && state.pending.kind !== 'arcEnd';
        i++
      ) {
        // The adversary may offer a bargain, or their blade, on the way: the fight is won outright all the same.
        const { kind, options } = state.pending;
        const first =
          kind === 'situation'
            ? shownOptions(options)[0]
            : options.find((o) => o.id === 'refuse' || o.id === 'strike')!;
        ({ campaign, state } = choose(campaign, state, first.index));
      }
      expect(state.endings[state.arc], found).toBe(ending);
    }
  });
});
