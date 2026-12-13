import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import { knowing } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import type { CharacterAlignment } from '../types/character';
import {
  beginSituation,
  bondOf,
  campaignDice,
  characterOf,
  choose,
  startCampaign,
  startState,
} from './campaign';
import { renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const T = CAMPAIGN.tuning;

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

/** A mixed company: chaotic, lawful and good, lawful and evil. */
const mixed = (seed = 'tension', swap = false) => {
  const alignments: CharacterAlignment[] = [
    'Chaotic Neutral',
    'Lawful Good',
    'Lawful Evil',
  ];
  if (swap) alignments.reverse();
  const campaign = startCampaign(
    [korvusBlackiron, eryndorThorne, eiraKragnir].map((c, i) => ({
      ...c,
      id: `c${i}`,
      alignment: alignments[i],
    })),
    seed,
  );
  return { campaign, state: startState(campaign) };
};

const lawful = (campaign: Campaign, id: string) =>
  characterOf(campaign, id)!.alignment.startsWith('Lawful');

/** Bluffing the toll knights offends the lawful (never told before the choice). */
const bluff = (campaign: Campaign, state: CampaignState) => {
  const copy = structuredClone(state);
  beginSituation(copy, campaign, 'toll-knights');
  const view = copy.pending!.options[1];
  expect(view.id).toBe('bluff');
  return { before: copy, after: choose(campaign, copy, 1).state, view };
};

describe('campaign tensions (spec 018 US1f)', () => {
  it('draws a hidden tolerance per member within its range', () => {
    const { state } = mixed();
    for (const id of state.order) {
      const m = state.members[id];
      expect(m.discontent).toBe(0);
      expect(m.tolerance).toBeGreaterThanOrEqual(T.toleranceMin);
      expect(m.tolerance).toBeLessThanOrEqual(T.toleranceMax);
    }
  });

  it('offends those with the part an option clashes with, and strains bonds', () => {
    forceRoll(30);
    const { campaign, state } = mixed();
    const { before, after, view } = bluff(campaign, state);
    const offended = before.order.filter(
      (id) => id !== view.actor && lawful(campaign, id),
    );
    expect(offended.length).toBeGreaterThan(0);
    const entry = after.log.findLast((e) => e.kind === 'situation')!;
    expect(
      entry.effects
        .filter((e) => e.kind === 'offended')
        .map((e) => 'member' in e && e.member),
    ).toEqual(offended);
    for (const id of offended) {
      const gained =
        after.members[id].discontent - before.members[id].discontent;
      expect(gained).toBeGreaterThanOrEqual(T.clashMin);
      expect(gained).toBeLessThanOrEqual(T.clashMax);
      expect(bondOf(after, view.actor!, id)).toBe(-1);
    }
  });

  it('never breaks anyone below their tolerance', () => {
    forceRoll(30);
    const { campaign, state } = mixed();
    for (const id of state.order) state.members[id].tolerance = 99;
    const { after } = bluff(campaign, state);
    for (const id of after.order) expect(after.members[id].status).toBe('free');
    expect(after.betrayer).toBeUndefined();
  });

  it('breaks by chance above it: the evil plan a betrayal, the others leave', () => {
    forceRoll(30);
    let left = 0;
    let kept = 0;
    let betrayers = 0;
    for (let n = 0; n < 40; n++) {
      const { campaign, state } = mixed(`break-${n}`, n % 2 === 1);
      for (const id of state.order) state.members[id].tolerance = 0;
      const { after, view } = bluff(campaign, state);
      // The same campaign always breaks at the same clash.
      expect(bluff(campaign, state).after).toEqual(after);
      for (const id of after.order) {
        if (id === view.actor || !lawful(campaign, id)) continue;
        const evil = characterOf(campaign, id)!.alignment.endsWith('Evil');
        if (after.members[id].status === 'gone') {
          expect(evil).toBe(false);
          left++;
          const entry = after.log.findLast((e) => e.kind === 'situation')!;
          expect(entry.effects).toContainEqual({ kind: 'left', member: id });
          const told = after.log.find((e) => e.announce === 'departure')!;
          expect(told.member).toBe(id);
          expect(renderEntry(told, after, campaign, 'fr')).toContain(
            characterOf(campaign, id)!.firstName,
          );
        } else if (after.betrayer === id) {
          expect(evil).toBe(true);
          expect(after.members[id].status).toBe('free');
          betrayers++;
        } else kept++;
      }
    }
    expect(left).toBeGreaterThan(0);
    expect(kept).toBeGreaterThan(0);
    expect(betrayers).toBeGreaterThan(0);
  });

  it("plays the betrayer's scene: they leave, the company is told", () => {
    forceRoll(50);
    const { campaign, state } = mixed();
    const traitor = state.order[2];
    state.betrayer = traitor;
    beginSituation(state, campaign, 'betrayal-purse', traitor);
    const after = choose(campaign, state, 0).state;
    expect(after.members[traitor].status).toBe('gone');
    expect(after.betrayer).toBeUndefined();
    const entry = after.log.findLast((e) => e.kind === 'situation')!;
    expect(entry.effects).toContainEqual({ kind: 'betrayed', member: traitor });
    expect(after.log.some((e) => e.announce === 'betrayal')).toBe(true);
  });

  it('lets close companions help each other, and rivals hinder (rules < 12)', () => {
    const { campaign, state } = mixed();
    delete state.graded;
    const scene = (bond: number) => {
      const copy = structuredClone(state);
      beginSituation(copy, campaign, 'bull');
      const other = copy.situation!.other!;
      for (const id of copy.order) {
        if (id !== other) copy.bonds[[id, other].sort().join('|')] = bond;
      }
      beginSituation(copy, campaign, 'bull');
      return copy.pending!.options.filter(
        (o) => o.actor && o.actor !== other && o.chance !== undefined,
      );
    };
    expect(scene(T.bondAt).length).toBeGreaterThan(0);
    for (const o of scene(T.bondAt)) {
      expect(o.modifiers).toContainEqual({
        source: 'bond',
        value: T.bondModifier,
      });
    }
    for (const o of scene(-T.bondAt)) {
      expect(o.modifiers).toContainEqual({
        source: 'bond',
        value: -T.bondModifier,
      });
    }
    for (const o of scene(T.bondAt - 1)) {
      expect(o.modifiers.some((m) => m.source === 'bond')).toBe(false);
    }
  });

  it('soothes the hidden gauges at the end of an arc', () => {
    forceRoll(1);
    const { campaign, state } = mixed();
    for (const id of state.order) state.members[id].discontent = 5;
    knowing(campaign, state);
    beginSituation(state, campaign, 'boss-ledger-golem');
    let played = { campaign, state };
    for (let i = 0; i < 10 && played.state.pending?.kind === 'situation'; i++) {
      played = choose(played.campaign, played.state, 0);
    }
    expect(played.state.endings[0]).toBe('victory');
    for (const id of state.order) {
      const m = played.state.members[id];
      if (m.status !== 'free') continue;
      expect(m.discontent).toBeLessThanOrEqual(4);
      expect(m.discontent).toBeGreaterThanOrEqual(5 - 1 - T.sootheMax);
    }
  });
});
