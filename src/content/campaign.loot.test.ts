/**
 * Spec 022 stage 1 (rules 15): chests, caches and searches give gold or an item on success; a critical success is
 * richer; full bags sell the find; older arcs find nothing more; a found clue is told in full.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { AppliedEffect, Campaign, CampaignState } from '../types/campaign';
import { beginSituation, campaignDice, step } from './campaign';
import { lootOf, lootSize } from './campaignLoot';
import { clueLines, lootLine, renderEntry } from './campaignText';
import { CAMPAIGN, STARTING_ITEMS } from './data';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

/** The burnt clerk's strongbox, opened by the first member. */
const strongbox = (rules?: number) => {
  const { campaign, state } = playedCampaign(0, rules);
  if (rules !== undefined) {
    delete state.graded;
    delete state.rules;
  }
  beginSituation(state, campaign, 'clue-ledger-burnt', state.order[0]);
  const pick = state.pending!.options.findIndex((o) => o.id === 'pick');
  return { campaign, state, pick };
};

/** The scene just played (announcements may follow it). */
const played = (state: CampaignState) =>
  state.history.findLast((e) => e.kind === 'situation')!;

const lootOfEntry = (state: CampaignState) =>
  played(state).effects.find(
    (e): e is Extract<AppliedEffect, { kind: 'loot' }> => e.kind === 'loot',
  );

describe('loot draws', () => {
  it('always gives gold or an item, within the bands', () => {
    for (const size of ['small', 'good', 'rich'] as const) {
      const band = CAMPAIGN.tuning.loot[size].gold;
      for (let i = 0; i < 300; i++) {
        const loot = lootOf('seed', i, size, 'success');
        expect(!!loot.item !== (loot.gold !== undefined)).toBe(true);
        if (loot.gold !== undefined) {
          expect(loot.gold).toBeGreaterThanOrEqual(band[0]);
          expect(loot.gold).toBeLessThanOrEqual(band[1]);
        }
      }
    }
  });

  it('finds richer on a critical success, and rare items only now and then', () => {
    expect(lootSize('small', 'critical-success')).toBe('good');
    expect(lootSize('rich', 'critical-success')).toBe('rich');
    const plain = new Set(STARTING_ITEMS.map((i) => i.id));
    let rare = 0;
    let items = 0;
    for (let i = 0; i < 2000; i++) {
      const loot = lootOf('seed', i, 'rich', 'success');
      if (!loot.item) continue;
      items++;
      if (!plain.has(loot.item)) rare++;
    }
    expect(rare).toBeGreaterThan(0);
    expect(rare).toBeLessThan(items);
  });
});

describe('looting in play (rules 15)', () => {
  it('gives gold or an item on every success, and tells it in words', () => {
    forceRoll(5);
    for (let n = 0; n < 5; n++) {
      const { campaign, state, pick } = strongbox();
      state.index += n * 7;
      const gold = state.gold;
      const after = step(state, campaign, pick);
      const loot = lootOfEntry(after);
      // Spec 027 stage 3: a chest may hold a relic instead of its ordinary find.
      const relic = played(after).effects.find((e) => e.kind === 'relic');
      expect(loot ?? relic).toBeDefined();
      if (relic) {
        expect(after.members[relic.member!].items).toContain(relic.relic);
        continue;
      }
      if (loot!.item && !loot!.sold) {
        expect(after.members[loot!.member!].items).toContain(loot!.item);
      } else {
        expect(after.gold).toBeGreaterThan(gold);
      }
      const told = lootLine(played(after), campaign, 'en');
      expect(told).not.toBe('');
      expect(told).not.toMatch(/\d/);
    }
  });

  it('sells the find when every bag is full', () => {
    forceRoll(5);
    for (let n = 0; n < 40; n++) {
      const { campaign, state, pick } = strongbox();
      state.index += n;
      for (const id of state.order) {
        state.members[id].items = Array(CAMPAIGN.tuning.maxItems).fill('rope');
      }
      const after = step(state, campaign, pick);
      const loot = lootOfEntry(after)!;
      if (!loot.item) continue;
      expect(loot.sold).toBe(true);
      expect(loot.gold).toBeGreaterThan(0);
      return;
    }
    throw new Error('no item drawn');
  });

  it('finds nothing more on a failure, or in an older arc', () => {
    forceRoll(99);
    const failed = strongbox();
    expect(
      lootOfEntry(step(failed.state, failed.campaign, failed.pick)),
    ).toBeUndefined();
    forceRoll(5);
    const older = strongbox(14);
    expect(
      lootOfEntry(step(older.state, older.campaign, older.pick)),
    ).toBeUndefined();
  });

  it('tells a clue found in full, at once', () => {
    forceRoll(5);
    const { campaign, state, pick } = strongbox();
    const after = step(state, campaign, pick);
    const entry = played(after);
    const lines = clueLines(entry, campaign, 'en');
    expect(entry.effects.some((e) => e.kind === 'clue')).toBe(true);
    expect(lines.length).toBeGreaterThan(0);
    expect(renderEntry(entry, after, campaign as Campaign, 'en')).toContain(
      lines[0],
    );
  });
});

describe('more loot (spec 022 content pass, rules 19)', () => {
  const vault = (rules?: number) => {
    const { campaign, state } = playedCampaign(0, rules);
    if (rules !== undefined) {
      delete state.graded;
      delete state.rules;
    }
    beginSituation(state, campaign, 'buried-vault', state.order[0]);
    const lock = state.pending!.options.findIndex((o) => o.id === 'lock');
    return { campaign, state, lock };
  };

  it('marks the new finds for newer arcs, and keeps about forty options that find something', () => {
    const options = CAMPAIGN.situations.flatMap((s) =>
      Object.values(s.nodes).flatMap((n) => n.options),
    );
    const finds = options.filter((o) => o.loot);
    expect(finds.length).toBeGreaterThanOrEqual(36);
    expect(finds.filter((o) => o.lootSince === 19).length).toBeGreaterThan(20);
    for (const o of finds) expect([undefined, 19], o.id).toContain(o.lootSince);
  });

  it('finds something in the vault on the new rules only', () => {
    forceRoll(5);
    const newer = vault();
    expect(
      lootOfEntry(step(newer.state, newer.campaign, newer.lock)),
    ).toBeDefined();
    const older = vault(18);
    expect(
      lootOfEntry(step(older.state, older.campaign, older.lock)),
    ).toBeUndefined();
  });
});
