/**
 * The duel through the engine (spec 021 stage 2): the confrontation's rolls are exchanges, the adversary acts between
 * them, and every ending names the adversary's fate. Dice are forced through `campaignDice.stream`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bargainCampaign,
  climaxCampaign,
  duelCampaign,
  surrenderCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { campaignDice, characterOf, choose, freeMembers } from './campaign';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

const villainOf = (campaign: Campaign, state: CampaignState) =>
  CAMPAIGN.villains.find((v) => v.id === campaign.arcs[state.arc].villainId)!;

/** Plays the fight to its end: the first option of each exchange, refusing bargains and sparing the surrendered. */
const fight = (start: { campaign: Campaign; state: CampaignState }) => {
  let { campaign, state } = start;
  const arc = state.arc;
  for (let i = 0; i < 40 && state.arc === arc && !state.ending; i++) {
    const pending = state.pending;
    if (!pending || pending.kind === 'arcEnd') break;
    const pick =
      pending.kind === 'bargain' || pending.kind === 'surrender'
        ? pending.options.find((o) => o.id === 'refuse' || o.id === 'spare')!
        : pending.options.find((o) => o.available)!;
    ({ campaign, state } = choose(campaign, state, pick.index));
  }
  return { campaign, state, end: state.arcEnds.find((e) => e.arc === arc) };
};

describe('the duel in the engine (spec 021 stage 2)', () => {
  const climax = climaxCampaign();
  // Spec 027: an adversary who fights to the end, and does not run from a fight still even.
  const fighter = climaxCampaign('own-thorn-margrave');

  it('makes the climax’s first roll the first exchange', () => {
    forceRoll(40);
    const pick = climax.state.pending!.options.find((o) => o.available)!;
    const { state } = choose(climax.campaign, climax.state, pick.index);
    const entry = state.log.findLast((e) => e.kind === 'situation');
    expect(entry?.duel?.words).toBeDefined();
    if (state.pending?.kind === 'situation') {
      expect(state.duel?.exchanges).toBe(1);
      expect(state.pending.duel).toBeDefined();
    } else {
      expect(['bargain', 'surrender', 'arcEnd']).toContain(state.pending?.kind);
    }
  });

  it('breaks the adversary with good rolls: a victory with a named fate', () => {
    forceRoll(5);
    const { campaign, state, end } = fight(climax);
    expect(end).toBeDefined();
    expect(['victory', 'bittersweet']).toContain(end!.ending);
    expect(end!.fate).toBeDefined();
    expect(end!.fate).not.toBe('escaped');
    if (end!.fate !== 'surrendered' && end!.fate !== 'bargained')
      expect(villainOf(campaign, climax.state).fates).toContain(end!.fate);
    expect(state.duel).toBeUndefined();
    // More than the one roll the old climax needed.
    expect(state.log.filter((e) => e.duel).length).toBeGreaterThanOrEqual(2);
  });

  it('breaks the company with bad rolls: a defeat', () => {
    forceRoll(89);
    const { state, end } = fight(fighter);
    if (state.ending === 'gameover') return;
    expect(end?.ending).toBe('defeat');
    expect(['holds', 'escaped']).toContain(end?.fate);
  });

  it('lets a fleeing adversary go when the chase is lost', () => {
    const fleeing = duelCampaign('flee');
    expect(
      fleeing.state.pending?.kind === 'situation' &&
        fleeing.state.pending.duel?.chase,
    ).toBe(true);
    forceRoll(89);
    const pick = fleeing.state.pending!.options.find((o) => o.available)!;
    const { state } = choose(fleeing.campaign, fleeing.state, pick.index);
    if (state.ending === 'gameover') return;
    expect(state.pending?.kind).toBe('arcEnd');
    expect(state.arcEnds.at(-1)).toMatchObject({
      ending: 'escape',
      fate: 'escaped',
    });
  });

  describe('a bargain', () => {
    const offered = bargainCampaign();

    it('ends bitter when accepted, and leaves the adversary’s mark', () => {
      const { campaign, state: before } = offered;
      const accept = before.pending!.options.find((o) => o.id === 'accept')!;
      const { state } = choose(campaign, before, accept.index);
      expect(state.arcEnds.at(-1)).toMatchObject({
        ending: 'bittersweet',
        fate: 'bargained',
      });
      const villain = villainOf(campaign, before);
      const creditor = `villain:${villain.id}`;
      const mark = villain.bargain?.mark ?? 'debt';
      if (mark === 'debt')
        expect(state.marks.debts.map((d) => d.creditor)).toContain(creditor);
      if (mark === 'vow')
        expect(state.marks.favours).toContainEqual(
          expect.objectContaining({ who: creditor, way: 'owing' }),
        );
      if (mark === 'curse')
        expect(
          state.order.some((id) =>
            state.members[id].dire.some((d) => d.id === 'cursed'),
          ),
        ).toBe(true);
      expect(state.foes[villain.id]).toBe('escaped');
    });

    it('goes on with the fight when refused', () => {
      const { campaign, state: before } = offered;
      const refuse = before.pending!.options.find((o) => o.id === 'refuse')!;
      const { state } = choose(campaign, before, refuse.index);
      expect(state.pending?.kind).toBe('situation');
      expect(
        state.pending?.kind === 'situation' && state.pending.duel,
      ).toBeTruthy();
    });
  });

  describe('a surrender', () => {
    const [offered] = [surrenderCampaign()];

    it('takes the adversary alive when spared', () => {
      const { campaign, state: before } = offered;
      const spare = before.pending!.options.find((o) => o.id === 'spare')!;
      const { state } = choose(campaign, before, spare.index);
      expect(state.arcEnds.at(-1)?.fate).toBe('surrendered');
      expect(['victory', 'bittersweet']).toContain(
        state.arcEnds.at(-1)?.ending,
      );
    });

    it('slays the adversary when struck, and good members disapprove', () => {
      const { campaign, state: before } = offered;
      const strike = before.pending!.options.find((o) => o.id === 'strike')!;
      const { state } = choose(campaign, before, strike.index);
      expect(state.arcEnds.at(-1)?.fate).toBe('slain');
      const entry = state.history.findLast((e) => e.kind === 'surrender')!;
      const good = freeMembers(before).filter(
        (id) =>
          id !== entry.actor &&
          characterOf(campaign, id)?.alignment.toLowerCase().includes('good'),
      );
      expect(entry.effects.some((e) => e.kind === 'offended')).toBe(
        good.length > 0,
      );
    });
  });

  it('keeps the old climax for an arc of rules 6', () => {
    forceRoll(5);
    const campaign: Campaign = {
      ...climax.campaign,
      arcs: climax.campaign.arcs.map((a, i) =>
        i === climax.state.arc ? { ...a, rules: 6 } : a,
      ),
    };
    let state = climax.state;
    let played = campaign;
    for (let i = 0; i < 12 && state.pending?.kind === 'situation'; i++) {
      const pick = state.pending.options.find((o) => o.available)!;
      ({ campaign: played, state } = choose(played, state, pick.index));
    }
    expect(state.duel).toBeUndefined();
    expect(state.log.some((e) => e.duel)).toBe(false);
    expect(state.pending?.kind).toBe('arcEnd');
  });
});
