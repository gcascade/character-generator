/**
 * Watch nights (spec 021 stage 3, FR-067): each watch brings a night of its own (noise, visitor, thief, beast, weather,
 * a sleepless companion, a sign), told in more than one way; some ask the watcher a choice without a roll.
 */
import { describe, expect, it } from 'vitest';
import { nightCampaign } from '../../test/stubs/Campaign.stubs';
import type { Entry } from '../types/campaign';
import { choose, replay, startCampaign, startState } from './campaign';
import { NIGHT_KINDS, nightAsks } from './campaignCosts';
import { rulesOf } from './campaignPlot';
import { renderDecision, renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

/** Campaigns of their own seeds (a night is drawn per campaign, arc and act), played at random over three arcs. */
const play = (n: number) => {
  const company = withSeededRandom(`nights-company-${n}`, () =>
    Array.from({ length: 3 }, () => generateRandomCharacter()),
  );
  let campaign = startCampaign(company, `nights-${n}`);
  let state = startState(campaign);
  const random = createRandom(`nights-${n}:choices`);
  for (let i = 0; i < 3000 && !state.ending && state.pending; i++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc >= 2) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find((o) => o.service === 'leave');
    ({ campaign, state } = choose(
      campaign,
      state,
      (leave ?? random.pick(open)).index,
    ));
  }
  return { campaign, state };
};

const runs = Array.from({ length: 30 }, (_, n) => play(n));

const arcOf = (history: Entry[], i: number) =>
  history.slice(0, i).filter((x) => x.kind === 'arcEnd').length;

describe('watch nights (spec 021 stage 3)', () => {
  it('gives every new watch a night, and asks only on choice nights', () => {
    const kinds = new Set<string>();
    let watches = 0;
    for (const { campaign, state } of runs) {
      state.history.forEach((e, i) => {
        if (e.kind !== 'watch') return;
        const rules = rulesOf(campaign, arcOf(state.history, i));
        if (rules < 8) {
          expect(e.night).toBeUndefined();
          return;
        }
        watches++;
        expect(e.night).toBeDefined();
        kinds.add(e.night!.kind);
        const next = state.history[i + 1];
        if (next?.kind === 'night') {
          expect(nightAsks(e.night!.kind)).toBe(true);
          expect(next.night?.kind).toBe(e.night!.kind);
          expect(next.roll).toBeUndefined();
        }
        // A thief on a failed watch takes something.
        if (
          e.night!.kind === 'thief' &&
          (e.outcome === 'failure' || e.outcome === 'critical-failure')
        ) {
          expect(e.cost?.kind).toBe('theft');
        }
      });
    }
    expect(watches).toBeGreaterThan(20);
    // Spec 021 stage 4: a watcher with nightmares may spend the night with them (rules ≥ 10).
    kinds.delete('nightmare');
    expect(kinds.size).toBe(NIGHT_KINDS.length);
    for (const kind of kinds) expect(NIGHT_KINDS).toContain(kind);
  });

  it('tells the watch in many ways', () => {
    for (const locale of ['en', 'fr'] as const) {
      const lines = new Set<string>();
      for (const { campaign, state } of runs) {
        state.history.forEach((e, i) => {
          if (e.kind !== 'watch' || !e.night) return;
          lines.add(
            renderEntry(e, state, campaign, locale, arcOf(state.history, i)),
          );
        });
      }
      expect(lines.size).toBeGreaterThanOrEqual(10);
      for (const line of lines) expect(line).not.toMatch(/\{|\d/);
    }
  });

  it('asks a choice without a roll, then sets the camp', () => {
    const { campaign, state } = nightCampaign();
    const pending = state.pending!;
    if (pending.kind !== 'night') throw new Error('no night');
    expect(CAMPAIGN.tuning.nights.choices).toContain(pending.night);
    expect(pending.options).toHaveLength(2);
    for (const o of pending.options) expect(o.chance).toBeUndefined();
    for (const locale of ['en', 'fr'] as const) {
      const rendered = renderDecision(state, campaign, locale)!;
      expect(rendered.text).toMatch(/\S/);
      for (const o of rendered.options) expect(o.label).not.toMatch(/\{|\d/);
    }
    for (const option of pending.options) {
      const after = choose(campaign, state, option.index);
      const entry = after.state.log.findLast((e) => e.kind === 'night')!;
      expect(entry.kind).toBe('night');
      expect(entry.night?.choice).toBe(option.id);
      expect(after.state.pending?.kind).toBe('camp');
      expect(replay(after.campaign)).toEqual(after.state);
      for (const locale of ['en', 'fr'] as const) {
        expect(
          renderEntry(entry, after.state, after.campaign, locale),
        ).not.toMatch(/\{|\d/);
      }
    }
  });
});
