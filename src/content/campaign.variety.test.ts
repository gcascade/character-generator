/**
 * Spec 025 (rules 32): varied quests and camp talks, a gentler first arc, traitors unmasked once known. Engine tests;
 * the measured effects are in `campaign.variety.sim.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import type { Campaign, CampaignState, Pace } from '../types/campaign';
import {
  castFor,
  castOf,
  inRules,
  situationFits,
  startCampaign,
  startState,
} from './campaign';
import { pairFits, type CampEvent } from './campaignCamp';
import { firstArcEase } from './campaignPace';
import { hasVariety, PLOT_RULES } from './campaignPlot';
import { CAMPAIGN } from './data';

const V = CAMPAIGN.tuning.variety!;
const company = [korvusBlackiron, eryndorThorne, eiraKragnir];

const started = (seed: string, rules = PLOT_RULES) => {
  const campaign = startCampaign(company, seed);
  campaign.arcs[0].rules = rules;
  return { campaign, state: startState(campaign) };
};

const pace = (knowledge: number): Pace =>
  ({ ...startState(startCampaign(company, 'pace')).pace!, knowledge }) as Pace;

describe('spec 025: rules gate', () => {
  it('is on from rules 32 only', () => {
    expect(PLOT_RULES).toBeGreaterThanOrEqual(32);
    const { campaign } = started('gate', 31);
    expect(hasVariety(campaign, 0)).toBe(false);
    campaign.arcs[0].rules = 32;
    expect(hasVariety(campaign, 0)).toBe(true);
  });

  it('keeps every new quest scene and camp talk out of older arcs', () => {
    const fresh = CAMPAIGN.situations.filter((s) => s.since === 32);
    expect(fresh.length).toBeGreaterThanOrEqual(39 + 15);
    for (const s of fresh) {
      expect(inRules(s, 31), s.id).toBe(false);
      expect(inRules(s, 32), s.id).toBe(true);
    }
  });
});

describe('spec 025: quest scenes made for someone', () => {
  it('reserves about a third of the new quest scenes to some members', () => {
    const fresh = CAMPAIGN.situations.filter(
      (s) => s.since === 32 && s.when?.thread,
    );
    const reserved = fresh.filter(
      (s) =>
        s.when?.classes ||
        s.when?.alignments ||
        s.when?.trait ||
        s.when?.weakness,
    );
    expect(reserved.length / fresh.length).toBeGreaterThan(0.25);
    expect(reserved.length / fresh.length).toBeLessThan(0.5);
  });

  it('weighs a scene made for the member more, one already lived much less', () => {
    expect(V.fitWeight).toBeGreaterThan(1);
    expect(V.livedWeight).toBeLessThan(0.3);
  });
});

describe('spec 025: camp talks that suit the pair', () => {
  const warrior = { cls: 'Warrior', parts: ['lawful', 'good'] as const };
  const mage = { cls: 'Mage', parts: ['chaotic', 'evil'] as const };
  const none: CampEvent[] = [];

  it('lets any pair have a talk without conditions', () => {
    expect(pairFits(undefined, warrior, mage, 0, none)).toBe(true);
  });

  it('asks one of the two for a class or an alignment part', () => {
    expect(pairFits({ classes: ['Mage'] }, warrior, mage, 0, none)).toBe(true);
    expect(pairFits({ classes: ['Druid'] }, warrior, mage, 0, none)).toBe(
      false,
    );
    expect(pairFits({ alignments: ['evil'] }, warrior, mage, 0, none)).toBe(
      true,
    );
    expect(
      pairFits(
        { alignments: ['evil'] },
        warrior,
        { cls: 'Cleric', parts: ['good'] },
        0,
        none,
      ),
    ).toBe(false);
  });

  it('reads the bond and the events between them', () => {
    expect(pairFits({ bond: 'close' }, warrior, mage, 1, none)).toBe(true);
    expect(pairFits({ bond: 'close' }, warrior, mage, 0, none)).toBe(false);
    expect(pairFits({ bond: 'strained' }, warrior, mage, -1, none)).toBe(true);
    expect(pairFits({ bond: 'strained' }, warrior, mage, 0, none)).toBe(false);
    expect(pairFits({ event: 'grief' }, warrior, mage, 0, ['grief'])).toBe(
      true,
    );
    expect(
      pairFits({ event: 'grief' }, warrior, mage, 0, ['quarrel', 'silence']),
    ).toBe(false);
  });

  it('never starts a talk asking for a class neither of them has', () => {
    const talks = CAMPAIGN.situations.filter((s) => s.pair?.classes);
    expect(talks.length).toBeGreaterThan(0);
    for (const s of talks) {
      const other = (
        [
          'Warrior',
          'Mage',
          'Rogue',
          'Cleric',
          'Ranger',
          'Paladin',
          'Bard',
          'Druid',
          'Barbarian',
        ] as const
      ).find((c) => !s.pair!.classes!.includes(c))!;
      const person = { cls: other, parts: [] };
      expect(pairFits(s.pair, person, person, 0, none), s.id).toBe(false);
    }
  });
});

describe('spec 025: a gentler first arc', () => {
  const state = (arc: number, knowledge: number) =>
    ({ arc, pace: pace(knowledge) }) as CampaignState;

  it('makes the trail grow cold less readily in the first arc while little is known', () => {
    const { campaign } = started('first');
    expect(firstArcEase(campaign, state(0, 0))).toBeCloseTo(V.firstArc.base);
    expect(firstArcEase(campaign, state(0, 1))).toBeCloseTo(
      V.firstArc.base + V.firstArc.step,
    );
    expect(firstArcEase(campaign, state(0, 1))).toBeGreaterThan(
      firstArcEase(campaign, state(0, 0)),
    );
    expect(firstArcEase(campaign, state(0, 20))).toBe(1);
  });

  it('leaves later arcs and older rules as they were', () => {
    const { campaign } = started('later');
    campaign.arcs[1] = { ...campaign.arcs[0], rules: PLOT_RULES };
    expect(firstArcEase(campaign, state(1, 0))).toBe(1);
    const older = started('older-first', 31).campaign;
    expect(firstArcEase(older, state(0, 0))).toBe(1);
  });
});

describe('spec 025: a traitor is someone the company knows', () => {
  const traitorSeed = () => {
    for (let i = 0; i < 300; i++) {
      if (castFor(`known-${i}`, 0).some((c) => c.role === 'traitor'))
        return `known-${i}`;
    }
    throw new Error('no traitor');
  };

  const traitorOf = (campaign: Campaign, state: CampaignState) =>
    castOf(campaign, state.arc).find((c) => c.role === 'traitor')!;

  it('never unmasks a traitor the company has not met', () => {
    const { campaign, state } = started(traitorSeed());
    // The first scene may already name them (a traitor seeks the company out): forget it.
    delete state.acquainted;
    expect(situationFits(state, campaign, 'cast-traitor-letter')).toBe(false);
    expect(situationFits(state, campaign, 'cast-traitor-ambush')).toBe(false);
  });

  it('may unmask one the company has met', () => {
    const { campaign, state } = started(traitorSeed());
    state.acquainted = { [traitorOf(campaign, state).id]: 2 };
    expect(situationFits(state, campaign, 'cast-traitor-letter')).toBe(true);
  });

  it('keeps the older rule in older arcs', () => {
    const { campaign, state } = started(traitorSeed(), 31);
    expect(situationFits(state, campaign, 'cast-traitor-letter')).toBe(true);
  });

  it('makes the unmasking likelier the better the traitor is known, never certain', () => {
    expect(V.unmask.ceiling).toBeLessThan(1);
    expect(V.unmask.step).toBeGreaterThan(0);
  });
});
