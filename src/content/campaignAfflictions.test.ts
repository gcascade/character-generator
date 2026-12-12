/**
 * Spec 021 stage 4 (research R5): afflictions as pure functions: tags an option asks for, how an affliction weighs
 * on them, gaining (or deepening), easing and lifting, breaking a vow.
 */
import { describe, expect, it } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { CampaignState, SceneOption } from '../types/campaign';
import {
  AFFLICTIONS,
  afflictionsOf,
  breakVow,
  easeAffliction,
  everyAffliction,
  fearsOf,
  gainAffliction,
  sceneAffliction,
  tagsOf,
  tierOf,
  weightOn,
} from './campaignAfflictions';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const option = (o: Partial<SceneOption>): SceneOption => ({
  id: 'x',
  approach: 'force',
  difficulty: 0,
  outcomes: {},
  ...o,
});

const fresh = (): { state: CampaignState; member: string } => {
  const { state } = playedCampaign();
  const copy = structuredClone(state);
  return { state: copy, member: copy.order[0] };
};

describe('afflictions (spec 021 stage 4)', () => {
  it('has phobias, handicaps, vows, the blood curse and nightmares, with known tags', () => {
    const families = new Set(AFFLICTIONS.map((k) => k.family));
    expect([...families].sort()).toEqual(
      ['curse', 'handicap', 'nightmares', 'phobia', 'vow'].sort(),
    );
    for (const kind of AFFLICTIONS) {
      // Every affliction changes something (FR-041), and handicaps never go.
      expect(
        kind.blocks.length + kind.burdens.length + (kind.breaks?.length ?? 0),
        kind.id,
      ).toBeGreaterThan(0);
      if (kind.family === 'handicap') expect(kind.overcome).toBe(false);
      if (kind.family === 'vow') expect(kind.breaks?.length).toBeGreaterThan(0);
    }
  });

  it('reads the tags an option asks for, its own and those its skill implies', () => {
    expect(tagsOf(option({ tags: ['fire'] }))).toContain('fire');
    expect(tagsOf(option({ skill: 'deception' }))).toEqual(
      expect.arrayContaining(['speak', 'lie']),
    );
    expect(tagsOf(option({ skill: 'ranged' }))).toEqual(
      expect.arrayContaining(['twoHands', 'sight']),
    );
    expect(tagsOf(option({ skill: 'melee', approach: 'force' }))).toContain(
      'kill',
    );
    expect(
      tagsOf(option({ skill: 'melee', approach: 'finesse' })),
    ).not.toContain('kill');
    expect(
      tagsOf(
        option({
          skill: 'stealth',
          outcomes: { success: { effects: [{ gold: 10 }] } },
        }),
      ),
    ).toContain('gold');
    expect(fearsOf(option({ tags: ['fire', 'heights'] }))).toEqual([
      'phobia-fire',
      'phobia-heights',
    ]);
    // Some content options show a fear.
    const tagged = CAMPAIGN.situations.flatMap((s) =>
      Object.values(s.nodes).flatMap((n) => n.options.filter((o) => o.tags)),
    );
    expect(tagged.length).toBeGreaterThan(30);
  });

  it('blocks, burdens or breaks as the affliction says', () => {
    const { state, member } = fresh();
    const random = createRandom('t');
    gainAffliction(state, member, 'phobia-fire', 1, random);
    gainAffliction(state, member, 'handicap-eye', 2, random);
    gainAffliction(state, member, 'vow-truth', 3, random);
    expect(weightOn(state, member, ['fire'])).toEqual({
      blocks: 'phobia-fire',
    });
    expect(weightOn(state, member, ['sight'])).toEqual({
      burdens: 'handicap-eye',
    });
    expect(weightOn(state, member, ['lie', 'speak'])).toEqual({
      breaks: 'vow-truth',
    });
    expect(tierOf({})).toBe(0);
    expect(tierOf({ burdens: 'x' })).toBe(0);
    expect(tierOf({ blocks: 'x' })).toBe(1);
    expect(tierOf({ breaks: 'x', blocks: 'y' })).toBe(2);
    expect(weightOn(state, state.order[1], ['fire'])).toEqual({});
  });

  it('never gives the same kind twice: a kind carried deepens once', () => {
    const { state, member } = fresh();
    const random = createRandom('deep');
    expect(gainAffliction(state, member, 'phobia-water', 5, random)).toEqual({
      kind: 'affliction',
      member,
      affliction: 'phobia-water',
      how: 'gained',
    });
    expect(gainAffliction(state, member, 'phobia-water', 6, random)?.how).toBe(
      'deepened',
    );
    expect(gainAffliction(state, member, 'phobia-water', 7, random)).toBe(
      undefined,
    );
    expect(afflictionsOf(state, member)).toHaveLength(1);
    expect(afflictionsOf(state, member)[0]).toMatchObject({
      kind: 'phobia-water',
      since: 5,
      deep: true,
    });
  });

  it('draws a kind of a family never carried, then deepens one when all are carried', () => {
    const { state, member } = fresh();
    const random = createRandom('family');
    const handicaps = AFFLICTIONS.filter((k) => k.family === 'handicap');
    const got = handicaps.map((_, i) =>
      gainAffliction(state, member, 'handicap', i, random)!,
    );
    expect(new Set(got.map((g) => g.affliction)).size).toBe(handicaps.length);
    expect(got.every((g) => g.how === 'gained')).toBe(true);
    expect(gainAffliction(state, member, 'handicap', 9, random)?.how).toBe(
      'deepened',
    );
  });

  it('eases a deep affliction before lifting it, and never lifts a handicap', () => {
    const { state, member } = fresh();
    const random = createRandom('ease');
    gainAffliction(state, member, 'nightmares', 1, random);
    gainAffliction(state, member, 'nightmares', 2, random);
    expect(easeAffliction(state, member, 'nightmares', 3)?.how).toBe('eased');
    expect(easeAffliction(state, member, 'nightmares', 4)?.how).toBe(
      'overcome',
    );
    expect(afflictionsOf(state, member)).toEqual([]);
    expect(everyAffliction(state, member)[0].overcome).toBe(4);
    // A kind once lifted never comes back.
    expect(gainAffliction(state, member, 'nightmares', 5, random)).toBe(
      undefined,
    );
    gainAffliction(state, member, 'handicap-mute', 6, random);
    expect(easeAffliction(state, member, 'handicap-mute', 7)).toBe(undefined);
    expect(afflictionsOf(state, member).map((a) => a.kind)).toEqual([
      'handicap-mute',
    ]);
  });

  it('breaks a vow for good', () => {
    const { state, member } = fresh();
    gainAffliction(state, member, 'vow-mercy', 1, createRandom('vow'));
    expect(breakVow(state, member, 'vow-mercy', 2)?.how).toBe('broke');
    expect(afflictionsOf(state, member)).toEqual([]);
    expect(weightOn(state, member, ['kill'])).toEqual({});
  });

  it('finds the affliction a scene is about, by kind or family, only when it can be lifted', () => {
    const { state, member } = fresh();
    const random = createRandom('scene');
    gainAffliction(state, member, 'phobia-heights', 1, random);
    gainAffliction(state, member, 'handicap-hand', 2, random);
    expect(sceneAffliction(state, member, 'phobia-heights')).toBe(
      'phobia-heights',
    );
    expect(sceneAffliction(state, member, 'phobia')).toBe('phobia-heights');
    expect(sceneAffliction(state, member, 'handicap-hand')).toBe(undefined);
    expect(sceneAffliction(state, state.order[1], 'phobia')).toBe(undefined);
  });
});
