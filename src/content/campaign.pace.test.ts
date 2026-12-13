/**
 * Paced arcs in the engine (spec 021 stage 1, US1), with loaded dice: the company strikes when it knows enough, the
 * scheme forces the confrontation, the trail goes cold, and older arcs keep their drawn length.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  actCampaign,
  coldCampaign,
  playedCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { campaignDice, choose } from './campaign';
import { cluesFor } from './campaignClues';
import { renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const P = CAMPAIGN.tuning.pace;

const loaded = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

afterEach(() => vi.restoreAllMocks());

/** Plays the current scene to its end with the first available option. */
const finishScene = (campaign: Campaign, state: CampaignState) => {
  let current = { campaign, state };
  const id = state.situation!.id;
  for (let i = 0; i < 20; i++) {
    const pending = current.state.pending;
    if (pending?.kind !== 'situation' || current.state.situation?.id !== id)
      break;
    const option = pending.options.find((o) => o.available)!;
    current = choose(current.campaign, current.state, option.index);
  }
  return current;
};

/** A hunt scene's decision, its state copied so it can be changed. */
const hunting = () => {
  const { campaign, state } = actCampaign('hunt');
  return { campaign, state: structuredClone(state) };
};

const told = (state: CampaignState, announce: string) =>
  state.log.filter((e) => e.announce === announce);

describe('paced arcs (spec 021 stage 1)', () => {
  it('starts every new arc paced, without a drawn length', () => {
    const { state } = playedCampaign(0);
    expect(state.pace).toBeDefined();
    expect(state.pace!.scheme).toBe(0);
  });

  it('offers the point of no return as soon as the company knows enough', () => {
    const { campaign, state } = hunting();
    state.clues = cluesFor(campaign, state.arc).map((c) => c.id);
    state.pace!.offered = -1;
    state.pace!.scheme = 0;
    state.pace!.clock = 0;
    state.day = state.arcDay;
    loaded(5);
    const done = finishScene(campaign, state).state;
    expect(done.pace!.knowledge).toBeGreaterThanOrEqual(P.strikeKnowledge);
    expect(done.pending?.kind).toBe('noReturn');
    expect(done.pending!.options.map((o) => o.id)).toEqual([
      'strike',
      'prepare',
    ]);
    expect(done.pace!.offered).toBe(done.pace!.scenes);
    expect(told(done, 'scheme-complete')).toHaveLength(0);
  });

  it('forces the confrontation when the scheme is complete, without asking', () => {
    const { campaign, state } = hunting();
    state.clues = [];
    state.day = state.arcDay;
    state.pace!.knowledge = 0;
    state.pace!.stale = 0;
    state.pace!.scheme = 2;
    // One failed scene completes the scheme.
    state.pace!.clock =
      (state.pace!.at ?? P.schemeAt)[2] - P.schemeScene - P.schemeFailure;
    loaded(95);
    const done = finishScene(campaign, state).state;
    expect(done.pace!.scheme).toBe(3);
    expect(told(done, 'scheme-complete')).toHaveLength(1);
    expect(done.pending?.kind).not.toBe('noReturn');
    expect(done.pending?.kind).not.toBe('situation');
    for (const locale of ['en', 'fr'] as const) {
      const [line] = [
        renderEntry(told(done, 'scheme-complete')[0], done, campaign, locale),
      ];
      expect(line).not.toBe('');
      expect(line).not.toMatch(/\d|\{/);
    }
    // The vigil leads to the confrontation, never to the point of no return.
    let current = { campaign, state: done };
    for (let i = 0; i < 10 && current.state.act !== 'confrontation'; i++) {
      const pending = current.state.pending!;
      expect(pending.kind).not.toBe('noReturn');
      current = choose(
        current.campaign,
        current.state,
        pending.options.find((o) => o.available)!.index,
      );
    }
    expect(current.state.act).toBe('confrontation');
  });

  it('lets the trail go cold: the adversary escapes and can come back', () => {
    const { campaign, state } = coldCampaign();
    expect(state.pending).toMatchObject({ kind: 'arcEnd', ending: 'cold' });
    expect(state.arcEnds.at(-1)).toMatchObject({
      ending: 'cold',
      fate: 'escaped',
    });
    const line = told(state, 'trail-cold');
    expect(line).toHaveLength(1);
    for (const locale of ['en', 'fr'] as const) {
      expect(renderEntry(line[0], state, campaign, locale)).not.toMatch(
        /\d|\{/,
      );
    }
    expect(state.act).not.toBe('confrontation');
  });

  it('keeps the drawn length of older arcs', () => {
    let { campaign, state } = playedCampaign(0, 5);
    expect(state.pace).toBeUndefined();
    expect(state.length).toBeGreaterThanOrEqual(6);
    expect(state.length).toBeLessThanOrEqual(12);
    const random = createRandom('older:choices');
    for (let n = 0; n < 400 && state.pending?.kind !== 'arcEnd'; n++) {
      if (!state.pending || state.ending) break;
      const open = state.pending.options.filter((o) => o.available);
      const leave = open.find(
        (o) => o.service === 'leave' || o.service === 'back',
      );
      ({ campaign, state } = choose(
        campaign,
        state,
        (leave ?? random.pick(open)).index,
      ));
    }
    expect(state.pace).toBeUndefined();
    expect(told(state, 'scheme-complete')).toHaveLength(0);
    expect(told(state, 'trail-cold')).toHaveLength(0);
    if (state.pending?.kind === 'arcEnd')
      expect(state.pending.ending).not.toBe('cold');
  });
});
