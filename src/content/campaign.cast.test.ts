import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import { brennaThistledown } from '../../test/stubs/Npc.stubs';
import { shopCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState, CastRole } from '../types/campaign';
import type { Npc } from '../types/npc';
import {
  attitudeWord,
  beginSituation,
  campaignDice,
  castFor,
  castOf,
  choose,
  isRevealed,
  replay,
  serviceDecision,
  situationFits,
  startCampaign,
  startState,
  step,
} from './campaign';
import { renderDecision, renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const T = CAMPAIGN.tuning;

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

const saved = (n: number): Npc[] =>
  Array.from({ length: n }, (_, i) => ({
    ...brennaThistledown,
    id: `npc-${i}`,
    firstName: `Saved${i}`,
  }));

const company = [korvusBlackiron, eryndorThorne, eiraKragnir];

const started = (seed = 'cast', npcs: Npc[] = []) => {
  const campaign = startCampaign(company, seed, undefined, undefined, [], npcs);
  return { campaign, state: startState(campaign) };
};

/** The arc's first side character in a role. */
const castIn = (campaign: Campaign, state: CampaignState, role: CastRole) =>
  castOf(campaign, state.arc).find((c) => c.role === role)!;

/** A seed whose first arc has a traitor. */
const traitorSeed = () => {
  for (let i = 0; i < 200; i++) {
    if (castFor(`traitor-${i}`, 0).some((c) => c.role === 'traitor')) {
      return `traitor-${i}`;
    }
  }
  throw new Error('no traitor');
};

const optionIndex = (state: CampaignState, id: string) =>
  state.pending!.options.findIndex((o) => o.id === id);

describe('campaign cast (spec 018 US3)', () => {
  it('draws 4–6 side characters, one per base role, the same for a seed', () => {
    for (let i = 0; i < 100; i++) {
      const cast = castFor(`size-${i}`, i % 3);
      expect(cast.length).toBeGreaterThanOrEqual(T.castMin);
      expect(cast.length).toBeLessThanOrEqual(T.castMax);
      for (const role of ['ally', 'merchant', 'informant', 'rival'] as const) {
        expect(cast.some((c) => c.role === role)).toBe(true);
      }
      expect(
        cast.filter((c) => c.role === 'traitor').length,
      ).toBeLessThanOrEqual(1);
      expect(new Set(cast.map((c) => c.id)).size).toBe(cast.length);
      expect(cast.every((c) => !c.sourceId)).toBe(true);
    }
    expect(castFor('same', 2)).toEqual(castFor('same', 2));
  });

  it('has a traitor in about one arc in three', () => {
    const arcs = 600;
    let traitors = 0;
    for (let i = 0; i < arcs; i++) {
      if (castFor(`odds-${i}`, 0).some((c) => c.role === 'traitor')) traitors++;
    }
    expect(traitors / arcs).toBeGreaterThan(0.25);
    expect(traitors / arcs).toBeLessThan(0.42);
  });

  it('takes at most half of the cast from saved side characters', () => {
    for (const count of [1, 2, 10]) {
      for (let i = 0; i < 40; i++) {
        const cast = castFor(`mix-${i}`, 0, saved(count));
        const fromSaved = cast.filter((c) => c.sourceId);
        expect(fromSaved.length).toBe(
          Math.min(count, Math.floor(cast.length / 2)),
        );
        expect(new Set(fromSaved.map((c) => c.sourceId)).size).toBe(
          fromSaved.length,
        );
        for (const c of fromSaved) {
          expect(c.npc.firstName).toBe(`Saved${c.sourceId!.slice(4)}`);
        }
      }
    }
  });

  it('prefers the saved side characters used least', () => {
    const npcs = saved(6);
    let worn = 0;
    let fresh = 0;
    for (let i = 0; i < 300; i++) {
      const cast = castFor(`use-${i}`, 0, npcs, { 'npc-0': 20 });
      if (cast.some((c) => c.sourceId === 'npc-0')) worn++;
      if (cast.some((c) => c.sourceId === 'npc-1')) fresh++;
    }
    expect(worn).toBeLessThan(fresh / 3);
  });

  it('stores the cast in each arc, drawn again when the next arc begins', () => {
    const { campaign } = started('arcs', saved(3));
    expect(campaign.arcs[0].cast!.some((c) => c.sourceId)).toBe(true);
    const cast = castFor('arcs', 1, saved(3));
    expect(cast.map((c) => c.id)[0]).toBe('c1-1');
  });

  it('starts allies (and hidden traitors) friendly, rivals wary', () => {
    const { campaign, state } = started(traitorSeed());
    // From rules 27 (spec 024) a stored rival is hidden and starts neutral.
    for (const c of castOf(campaign, 0)) {
      const expected =
        c.role === 'rival'
          ? 0
          : c.role === 'ally' || c.role === 'traitor'
            ? 1
            : 0;
      expect(state.attitudes[c.id]).toBe(expected);
    }
    const older = structuredClone(campaign);
    older.arcs[0].rules = 26;
    older.arcs[0].cast = castFor(older.seed, 0);
    const before = startState(older);
    for (const c of castOf(older, 0)) {
      if (c.role === 'rival') expect(before.attitudes[c.id]).toBe(-1);
    }
    expect(attitudeWord(-3)).toBe('hostile');
    expect(attitudeWord(-1)).toBe('wary');
    expect(attitudeWord(0)).toBe('neutral');
    expect(attitudeWord(2)).toBe('friendly');
    expect(attitudeWord(3)).toBe('loyal');
  });

  it('names the side character in a cast scene and moves their attitude', () => {
    const { campaign, state } = started();
    const merchant = castIn(campaign, state, 'merchant');
    const copy = structuredClone(state);
    beginSituation(copy, campaign, 'cast-merchant-bargain');
    expect(copy.situation?.cast).toBe(merchant.id);
    const shown = renderDecision(copy, campaign, 'en')!;
    expect(shown.text).toContain(merchant.npc.firstName);
    expect(shown.text).not.toMatch(/\{npc/);
    forceRoll(5);
    const next = choose(campaign, copy, optionIndex(copy, 'haggle')).state;
    const entry = next.history.findLast((e) => e.kind === 'situation')!;
    expect(entry.cast).toBe(merchant.id);
    expect(next.attitudes[merchant.id]).toBe(1);
    expect(entry.effects).toContainEqual({
      kind: 'attitude',
      cast: merchant.id,
      value: 1,
      by: 1,
    });
    expect(renderEntry(entry, next, campaign, 'fr')).not.toMatch(/\{npc/);
  });

  it('lowers the attitude once more on a critical failure, never below −3', () => {
    const { campaign, state } = started();
    const merchant = castIn(campaign, state, 'merchant');
    const copy = structuredClone(state);
    // Older rules: a merchant offended this far never turns rival (spec 024).
    copy.rules = 26;
    beginSituation(copy, campaign, 'cast-merchant-bargain');
    forceRoll(99);
    const next = choose(campaign, copy, optionIndex(copy, 'haggle')).state;
    // −2 from the text, −1 for the blunder.
    expect(next.attitudes[merchant.id]).toBe(-3);
    const again = structuredClone(next);
    beginSituation(again, campaign, 'cast-merchant-bargain');
    expect(again.situation?.cast).toBe(merchant.id);
    const after = choose(campaign, again, optionIndex(again, 'haggle')).state;
    expect(after.attitudes[merchant.id]).toBe(-3);
  });

  it('only draws hostile and friendly variants once the attitude has gone that far', () => {
    const { campaign, state } = started();
    const merchant = castIn(campaign, state, 'merchant');
    expect(situationFits(state, campaign, 'cast-merchant-bargain')).toBe(true);
    expect(situationFits(state, campaign, 'cast-merchant-slander')).toBe(false);
    expect(situationFits(state, campaign, 'cast-merchant-credit')).toBe(false);
    const hostile = structuredClone(state);
    hostile.attitudes[merchant.id] = -2;
    expect(situationFits(hostile, campaign, 'cast-merchant-slander')).toBe(
      true,
    );
    const friendly = structuredClone(state);
    friendly.attitudes[merchant.id] = 2;
    expect(situationFits(friendly, campaign, 'cast-merchant-credit')).toBe(
      true,
    );
    expect(situationFits(friendly, campaign, 'cast-merchant-slander')).toBe(
      false,
    );
  });

  it('unmasks the traitor at most once, with the narrator', () => {
    const seed = traitorSeed();
    const { campaign, state } = started(seed);
    const traitor = castIn(campaign, state, 'traitor');
    // Spec 025 (rules 32): only a traitor the company has met can be unmasked.
    expect(situationFits(state, campaign, 'cast-traitor-letter')).toBe(false);
    state.acquainted = { [traitor.id]: 1 };
    expect(situationFits(state, campaign, 'cast-traitor-letter')).toBe(true);
    const copy = structuredClone(state);
    beginSituation(copy, campaign, 'cast-traitor-letter');
    expect(copy.situation?.cast).toBe(traitor.id);
    const next = choose(campaign, copy, optionIndex(copy, 'leave')).state;
    expect(isRevealed(next, traitor.id)).toBe(true);
    const line = next.history.find(
      (e) => e.kind === 'announcement' && e.announce === 'traitor',
    );
    expect(line?.cast).toBe(traitor.id);
    expect(renderEntry(line!, next, campaign, 'en')).toContain(
      traitor.npc.firstName,
    );
    expect(situationFits(next, campaign, 'cast-traitor-letter')).toBe(false);
    expect(situationFits(next, campaign, 'cast-traitor-ambush')).toBe(false);
    // Unmasked, the traitor no longer plays the ally.
    const ally = structuredClone(next);
    beginSituation(ally, campaign, 'cast-ally-shelter');
    expect(ally.situation?.cast).not.toBe(traitor.id);
  });

  it('lowers prices with a friendly merchant and closes the shop with a hostile one (rules < 12)', () => {
    const { campaign, state } = shopCampaign('merchant');
    delete state.graded;
    const merchant = castIn(campaign, state, 'merchant');
    const priced = (s: CampaignState) =>
      serviceDecision(s, campaign, 'merchant').options.filter(
        (o) => o.service === 'buy' || o.service === 'supplies',
      );
    const neutral = structuredClone(state);
    neutral.attitudes[merchant.id] = 0;
    const friendly = structuredClone(state);
    friendly.attitudes[merchant.id] = 2;
    const before = priced(neutral);
    const after = priced(friendly);
    expect(before.length).toBeGreaterThan(0);
    after.forEach((o, i) => {
      expect(o.price!).toBeLessThanOrEqual(before[i].price!);
      expect(o.price!).toBe(
        Math.max(1, Math.round(before[i].price! * (1 - T.friendlyDiscount))),
      );
    });
    const hostile = structuredClone(state);
    hostile.attitudes[merchant.id] = -2;
    for (const o of priced(hostile)) {
      expect(o.available).toBe(false);
      expect(o.reason).toBe('hostile');
    }
    // Selling still works.
    expect(
      serviceDecision(hostile, campaign, 'merchant').options.some(
        (o) => o.service === 'sell' && o.available,
      ),
    ).toBe(true);
  });

  it('lets a friendly informant tell one rumour per arc for nothing (rules < 12)', () => {
    const { campaign, state } = shopCampaign('tavern');
    delete state.graded;
    const informant = castIn(campaign, state, 'informant');
    const copy = structuredClone(state);
    copy.attitudes[informant.id] = 2;
    copy.pending = serviceDecision(copy, campaign, 'tavern');
    const rumour = copy.pending.options.find((o) => o.service === 'rumour')!;
    expect(rumour.price).toBe(0);
    const gold = copy.gold;
    const next = step(copy, campaign, rumour.index);
    expect(next.gold).toBe(gold);
    expect(next.informed).toContain(next.arc);
    const again = serviceDecision(next, campaign, 'tavern').options.find(
      (o) => o.service === 'rumour',
    )!;
    expect(again.price).toBeGreaterThan(0);
  });

  it('replays a campaign with cast scenes exactly', () => {
    const { campaign, state } = started('replay-cast', saved(2));
    let c = campaign;
    let s = state;
    for (let n = 0; n < 60 && s.pending && !s.ending; n++) {
      const open = s.pending.options.filter((o) => o.available);
      ({ campaign: c, state: s } = choose(c, s, open[n % open.length].index));
    }
    const again = replay(c);
    expect(again.attitudes).toEqual(s.attitudes);
    expect(again.lastSeen).toEqual(s.lastSeen);
    expect(again.history).toEqual(s.history);
  });
});
