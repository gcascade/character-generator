/** The hidden hand (spec 023 stage 3, rules 25): traces, naming, moves, the last arc and how the story ends. */
import { retireThrough } from '../../test/stubs/Campaign.stubs';
import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState } from '../types/campaign';
import { HAND_HINTS } from '../types/campaign';
import { choose, drawArc, startCampaign, startState } from './campaign';
import { handEpilogue } from './campaignEpilogue';
import {
  HANDS,
  handFateOf,
  handName,
  handOf,
  hintDrawn,
  hintText,
  isFinalArc,
} from './campaignHand';
import { questOf } from './campaignQuest';
import { renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

/** Plays random choices until `stop` holds (or the campaign ends). */
const playUntil = (
  i: number,
  stop: (campaign: Campaign, state: CampaignState) => boolean,
) => {
  const random = createRandom(`hand-unit:${i}`);
  const company = withSeededRandom(`hand-unit:company:${i}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  let campaign = startCampaign(company, `hand-unit:seed:${i}`);
  let state = startState(campaign);
  for (let guard = 0; guard < 3000 && !state.ending && state.pending; guard++) {
    if (stop(campaign, state)) return { campaign, state };
    if (state.pending.kind === 'arcEnd') {
      if (state.arc >= 7) break;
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
  return stop(campaign, state) ? { campaign, state } : undefined;
};

const find = (stop: (campaign: Campaign, state: CampaignState) => boolean) => {
  for (let i = 0; i < 60; i++) {
    const found = playUntil(i, stop);
    if (found) return found;
  }
  throw new Error('no campaign found');
};

describe('the hidden hand (rules 25)', () => {
  it('has three masterminds, each with a last goal, never drawn for an ordinary arc', () => {
    expect(HANDS).toHaveLength(3);
    for (const hand of HANDS) {
      expect(hand.since).toBe(25);
      expect(CAMPAIGN.goals.some((g) => g.hand === hand.id)).toBe(true);
    }
    for (let i = 0; i < 300; i++) {
      const arc = drawArc(`draw:${i}`, 1 + (i % 5), [], {});
      expect(HANDS.some((h) => h.id === arc.villainId)).toBe(false);
      expect(
        CAMPAIGN.goals.find((g) => g.id === arc.goalId)?.hand,
      ).toBeUndefined();
      const old = drawArc(`draw:${i}`, 1 + (i % 5), []);
      expect(HANDS.some((h) => h.id === old.villainId)).toBe(false);
    }
  });

  it('draws one mastermind per campaign from its seed', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const campaign = { seed: `who:${i}` } as Campaign;
      expect(handOf(campaign).id).toBe(handOf(campaign).id);
      seen.add(handOf(campaign).id);
    }
    expect(seen.size).toBe(3);
  });

  it('finds traces by graded draws that fade with what is known, never certain', () => {
    const rate = (known: number) =>
      Array.from({ length: 2000 }, (_, i) =>
        hintDrawn('fade', i, 'villain', known),
      ).filter(Boolean).length;
    expect(rate(0)).toBeGreaterThan(rate(3));
    expect(rate(0)).toBeLessThan(2000);
    expect(rate(6)).toBeGreaterThan(0);
    const talk = Array.from({ length: 2000 }, (_, i) =>
      hintDrawn('fade', i, 'talk', 0),
    ).filter(Boolean).length;
    expect(talk).toBeLessThan(rate(0));
  });

  it('tells every trace in words, with the sign and no digits, in both languages', () => {
    for (let i = 0; i < 6; i++) {
      const campaign = { seed: `words:${i}` } as Campaign;
      for (const locale of ['en', 'fr'] as const) {
        expect(handName(campaign, locale)).toMatch(/, /);
        for (const hint of HAND_HINTS)
          for (const variant of [0, 1]) {
            const text = hintText(campaign, hint, variant, locale);
            expect(text, `${hint}:${variant}`).toBeTruthy();
            expect(text).not.toMatch(/[{}\d]/);
          }
      }
    }
  });

  it('never names the hand before a trace, and names it in the narrator’s words', () => {
    const { campaign, state } = find((_, s) => !!s.hand?.named);
    expect(state.hand!.hints.length).toBeGreaterThan(0);
    const named = state.history.find((e) => e.announce === 'hand-named')!;
    expect(named).toBeTruthy();
    for (const locale of ['en', 'fr'] as const) {
      const text = String(renderEntry(named, state, campaign, locale));
      expect(text).toContain(handName(campaign, locale).split(',')[0]);
      expect(text).not.toMatch(/[{}\d]/);
    }
    const quest = questOf(campaign, state, 'en');
    expect(quest.hand?.name).toContain(handName(campaign, 'en').split(',')[0]);
    expect(quest.hand?.traces.length).toBe(state.hand!.hints.length);
  });

  it('tells the hand’s moves in every voice, with names and places filled', () => {
    const { campaign, state } = find((_, s) =>
      s.history.some(
        (e) => e.announce?.startsWith('hand-') && e.announce !== 'hand-named',
      ),
    );
    const move = state.history.find(
      (e) => e.announce?.startsWith('hand-') && e.announce !== 'hand-named',
    )!;
    for (const locale of ['en', 'fr'] as const)
      for (const voice of ['classic', 'epic', 'sarcastic'] as const) {
        const text = String(
          renderEntry(move, state, campaign, locale, state.arc, voice),
        );
        expect(text, `${move.announce} ${voice}`).toBeTruthy();
        expect(text).not.toMatch(/[{}\d]/);
      }
  });

  it('opens a last arc against the hand, which ends the campaign', () => {
    const { campaign, state } = find(
      (c, s) => isFinalArc(c, s.arc) && s.pending?.kind === 'arcEnd',
    );
    expect(state.history.some((e) => e.announce === 'hand-final')).toBe(true);
    expect(state.pending!.options.map((o) => o.id)).toEqual(['end']);
    // Spec 026: the last evening comes first.
    const after = retireThrough(campaign, state);
    expect(after.state.ending).toBe('retired');
    expect(after.campaign.arcs).toHaveLength(campaign.arcs.length);
    const fate = handFateOf(after.campaign, after.state);
    expect(['overthrown', 'escaped', 'triumphant']).toContain(fate);
    for (const locale of ['en', 'fr'] as const) {
      const epilogue = handEpilogue(after.campaign, after.state, locale);
      expect(epilogue).toBeTruthy();
      expect(epilogue).not.toMatch(/[{}\d]/);
    }
  });

  it('leaves the hand at large or unknown when the campaign ends without facing it', () => {
    const { campaign, state } = find(
      (c, s) =>
        !!s.hand?.hints.length &&
        s.pending?.kind === 'arcEnd' &&
        !isFinalArc(c, s.arc),
    );
    const retired = retireThrough(campaign, state);
    expect(retired.state.ending).toBe('retired');
    expect(handFateOf(retired.campaign, retired.state)).toBe(
      state.hand!.named ? 'atLarge' : 'unknown',
    );
    expect(handFateOf(campaign, state)).toBeUndefined();
  });

  it('keeps older rules free of the hand', () => {
    const campaign = {
      seed: 'old',
      arcs: [{ villainId: 'x', goalId: 'y', rules: 24 }],
    } as unknown as Campaign;
    expect(
      handFateOf(campaign, {
        ending: 'retired',
        arcEnds: [],
      } as unknown as CampaignState),
    ).toBeUndefined();
  });
});
