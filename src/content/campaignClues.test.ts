/**
 * Clue functions (spec 020 stage 2, contracts/plot-engine.md).
 */
import { describe, expect, it } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, OptionView, SceneOption } from '../types/campaign';
import {
  clueModifiers,
  cluesFor,
  clueWanted,
  endingWithClues,
  foundClues,
  revealClue,
  shownOptions,
  unknownClues,
  withClueSlots,
} from './campaignClues';
import { CAMPAIGN } from './data';

const T = CAMPAIGN.tuning;

const withRules = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

const base = playedCampaign(0);

const view = (index: number, extra: Partial<OptionView> = {}): OptionView =>
  ({
    index,
    id: `o${index}`,
    available: true,
    chance: 50,
    ...extra,
  }) as OptionView;

describe('clues (spec 020 stage 2)', () => {
  it('draws 3–4 clues per arc, one per kind at most, the weakness first', () => {
    for (let i = 0; i < 2000; i++) {
      const campaign = withRules({ ...base.campaign, seed: `clues:${i}` }, 2);
      const clues = cluesFor(campaign, 0);
      expect(clues.length).toBeGreaterThanOrEqual(T.clueCount[0]);
      expect(clues.length).toBeLessThanOrEqual(T.clueCount[1]);
      expect(clues[0].kind).toBe('weakness');
      expect(new Set(clues.map((c) => c.kind)).size).toBe(clues.length);
      expect(cluesFor(campaign, 0)).toEqual(clues);
    }
  });

  it('has no clue in arcs begun before stage 2', () => {
    for (const rules of [0, 1]) {
      expect(cluesFor(withRules(base.campaign, rules), 0)).toEqual([]);
    }
  });

  it('reveals a clue by kind, else the oldest unknown, else nothing', () => {
    const campaign = withRules(base.campaign, 2);
    const state = structuredClone(base.state);
    state.clues = [];
    const clues = cluesFor(campaign, 0);
    const last = clues.at(-1)!;
    expect(revealClue(campaign, state, last.kind)).toBe(last.id);
    expect(foundClues(campaign, state)).toEqual([last.id]);
    expect(revealClue(campaign, state, 'any')).toBe(clues[0].id);
    expect(state.cluesFound[0]).toEqual([last.id, clues[0].id]);
    while (unknownClues(campaign, state).length) {
      revealClue(campaign, state, 'any');
    }
    expect(clueWanted(campaign, state, 'any')).toBe(false);
    expect(revealClue(campaign, state, 'any')).toBeUndefined();
  });

  it('helps an option with what is known, and weighs what is not on a confrontation', () => {
    const campaign = withRules(base.campaign, 2);
    const state = structuredClone(base.state);
    state.clues = [];
    const clues = cluesFor(campaign, 0);
    const kind = clues[0].kind;
    const option = { id: 'x', clues: [kind] } as SceneOption;
    expect(clueModifiers(campaign, state, option, false)).toEqual([]);
    expect(clueModifiers(campaign, state, option, true)).toEqual([
      {
        source: 'clues',
        value:
          T.missingClue *
          clues.filter((c) => ['weakness', 'wayIn'].includes(c.kind)).length,
      },
    ]);
    revealClue(campaign, state, kind);
    expect(clueModifiers(campaign, state, option, false)).toEqual([
      { source: `clue:${kind}`, value: T.clueBonus },
    ]);
    state.studied.push(clues[0].id);
    expect(clueModifiers(campaign, state, option, false)[0].value).toBe(
      T.clueBonus + Math.floor(T.clueBonus / 2),
    );
  });

  it('relies on the clues that match what an option does from rules 21, on the older kinds before', () => {
    const state = structuredClone(base.state);
    state.clues = [];
    const older = withRules(base.campaign, 20);
    const newer = withRules(base.campaign, 21);
    const weakness = cluesFor(newer, 0)[0];
    revealClue(newer, state, weakness.kind);
    const option = {
      id: 'x',
      clues: ['wayIn'],
      relies: ['weakness'],
    } as SceneOption;
    const sources = (campaign: Campaign) =>
      clueModifiers(campaign, state, option, false).map((m) => m.source);
    expect(sources(older)).toEqual([]);
    expect(sources(newer)).toEqual(['clue:weakness']);
    const plain = { id: 'y', clues: ['weakness'] } as SceneOption;
    expect(
      clueModifiers(newer, state, plain, false).map((m) => m.source),
    ).toEqual(['clue:weakness']);
  });

  it('shows the same number of cards in the same places, known or not', () => {
    const campaign = withRules(base.campaign, 2);
    const state = structuredClone(base.state);
    state.clues = [];
    const options = [
      { id: 'a' },
      { id: 'b' },
      { id: 'c' },
      { id: 'open-b', needs: { clue: 'weakness' }, replaces: 'b' },
    ] as SceneOption[];
    const views = options.map((_, i) => view(i));
    const blind = shownOptions(withClueSlots(campaign, state, options, views));
    expect(blind.map((v) => v.index)).toEqual([0, 1, 2]);
    revealClue(campaign, state, 'weakness');
    const wise = shownOptions(withClueSlots(campaign, state, options, views));
    expect(wise.map((v) => v.index)).toEqual([0, 3, 2]);
    expect(wise.map((v) => v.chance)).toEqual(blind.map((v) => v.chance));
  });

  it('ends an arc with what the company knew', () => {
    const campaign = withRules(base.campaign, 2);
    const state = structuredClone(base.state);
    state.clues = [];
    expect(endingWithClues('victory', 'success', campaign, state)).toBe(
      'bittersweet',
    );
    expect(endingWithClues('defeat', 'failure', campaign, state)).toBe(
      'defeat',
    );
    revealClue(campaign, state, 'any');
    expect(endingWithClues('victory', 'success', campaign, state)).toBe(
      'victory',
    );
    expect(endingWithClues('bittersweet', 'success', campaign, state)).toBe(
      'bittersweet',
    );
    while (unknownClues(campaign, state).length) {
      revealClue(campaign, state, 'any');
    }
    expect(endingWithClues('bittersweet', 'success', campaign, state)).toBe(
      'victory',
    );
    expect(endingWithClues('bittersweet', 'failure', campaign, state)).toBe(
      'bittersweet',
    );
    expect(endingWithClues('defeat', 'critical-failure', campaign, state)).toBe(
      'defeat',
    );
    const old = withRules(base.campaign, 1);
    expect(endingWithClues('victory', 'success', old, state)).toBe('victory');
  });
});
