import type { CampaignState, Duel } from '../types/campaign';
import { duelCampaign } from '../../test/stubs/Campaign.stubs';
import { lieutenantOrder } from './campaignAdversary';
import { cluesFor } from './campaignClues';
import {
  actionPossible,
  adversaryAction,
  duelEnd,
  fightBalance,
  fightWords,
  startDuel,
  wear,
} from './campaignDuel';
import { CAMPAIGN } from './data';

const D = CAMPAIGN.tuning.duel;
const { campaign, state: played } = duelCampaign();

const duelOf = (over: Partial<Duel> = {}): Duel => ({
  foe: 6,
  foeStart: 6,
  company: 6,
  companyStart: 6,
  exchanges: 1,
  actions: [],
  reinforced: 0,
  fleeing: false,
  ...over,
});

/** The played state, on the set resolves of rules < 13 (drawn resolves are tested in campaignGrades.test.ts). */
const withState = (over: Partial<CampaignState>): CampaignState => {
  const state: CampaignState = { ...structuredClone(played), ...over };
  delete state.rules;
  return state;
};

const clueOf = (kind: string) =>
  cluesFor(campaign, played.arc).find((c) => c.kind === kind)?.id;

describe('the duel (spec 021 stage 2)', () => {
  describe('startDuel', () => {
    it('adds the boss, unbeaten lieutenants and members, and takes off for death’s door', () => {
      const state = withState({ lieutenants: {} });
      // Nobody at death's door to begin with, whatever the seeded play left.
      for (const m of Object.values(state.members)) {
        m.dire = m.dire.filter((d) => d.id !== 'deathsDoor');
      }
      const duel = startDuel(campaign, state);
      const free = state.order.filter(
        (id) => state.members[id].status === 'free',
      );
      const villain = CAMPAIGN.villains.find(
        (v) => v.id === campaign.arcs[state.arc].villainId,
      );
      const lieutenants = lieutenantOrder(campaign, state.arc).length;
      expect(duel.foe).toBe(
        D.foe +
          (villain?.bossId ? D.bossResolve : 0) +
          lieutenants * D.lieutenantResolve,
      );
      expect(duel.company).toBe(
        D.company +
          Math.min(D.memberResolveMax, (free.length - 1) * D.memberResolve),
      );
      expect(duel.foeStart).toBe(duel.foe);
      const dying = structuredClone(state);
      dying.members[free[0]].dire.push({ id: 'deathsDoor', family: 'body' });
      expect(startDuel(campaign, dying).company).toBe(
        duel.company - D.deathsDoorResolve,
      );
      const beaten = withState({
        lieutenants: Object.fromEntries(
          lieutenantOrder(campaign, state.arc).map((id) => [id, 'beaten']),
        ),
      });
      expect(startDuel(campaign, beaten).foe).toBe(
        duel.foe - lieutenants * D.lieutenantResolve,
      );
    });
  });

  describe('wear', () => {
    const state = withState({ clues: [], moves: [] });

    it('follows the tuning by outcome', () => {
      const start = duelOf();
      expect(wear(campaign, state, start, 'critical-success').foe).toBe(
        6 - D.wear['critical-success'].foe,
      );
      expect(wear(campaign, state, start, 'success').foe).toBe(
        6 - D.wear.success.foe,
      );
      expect(wear(campaign, state, start, 'critical-failure').company).toBe(
        6 - D.wear['critical-failure'].company,
      );
      const failed = wear(campaign, state, start, 'failure');
      expect(failed.company).toBe(6 - D.wear.failure.company);
      expect(6 - failed.foe).toBeLessThanOrEqual(D.failureFoeWear);
      expect(failed.exchanges).toBe(2);
      // The same exchange always wears the same.
      expect(wear(campaign, state, start, 'failure')).toEqual(failed);
    });

    it('wears more with the weakness known, less behind a ward', () => {
      const weakness = clueOf('weakness');
      if (!weakness) return;
      const known = withState({ clues: [weakness], moves: [] });
      expect(wear(campaign, known, duelOf(), 'success').foe).toBe(
        6 - D.wear.success.foe - D.weaknessWear,
      );
      const warded = withState({ clues: [], moves: ['ward'] });
      expect(wear(campaign, warded, duelOf(), 'success').foe).toBe(
        6 - Math.max(1, D.wear.success.foe - D.wardWear),
      );
      // The weakness found, the ward no longer holds.
      const both = withState({ clues: [weakness], moves: ['ward'] });
      expect(wear(campaign, both, duelOf(), 'success').foe).toBe(
        6 - D.wear.success.foe - D.weaknessWear,
      );
    });

    it('adds reinforcements to the next failure only', () => {
      const after = wear(
        campaign,
        state,
        duelOf({ reinforced: D.reinforceWear }),
        'critical-failure',
      );
      expect(after.company).toBe(
        6 - D.wear['critical-failure'].company - D.reinforceWear,
      );
      expect(after.reinforced).toBe(0);
      const kept = wear(
        campaign,
        state,
        duelOf({ reinforced: D.reinforceWear }),
        'success',
      );
      expect(kept.reinforced).toBe(D.reinforceWear);
    });
  });

  describe('adversaryAction', () => {
    it('reads how the fight goes', () => {
      expect(fightBalance(duelOf({ foe: 1 }))).toBe('losing');
      expect(fightBalance(duelOf())).toBe('even');
      expect(fightBalance(duelOf({ company: 1 }))).toBe('winning');
    });

    it('keeps actions to what is possible', () => {
      const none = withState({
        lieutenants: Object.fromEntries(
          lieutenantOrder(campaign, played.arc).map((id) => [id, 'beaten']),
        ),
      });
      expect(actionPossible(campaign, none, duelOf(), 'sacrifice')).toBe(false);
      const alone = structuredClone(played);
      for (const id of alone.order.slice(1)) alone.members[id].status = 'dead';
      expect(actionPossible(campaign, alone, duelOf(), 'turn')).toBe(false);
      expect(
        actionPossible(campaign, played, duelOf({ fleeing: true }), 'flee'),
      ).toBe(false);
      expect(
        actionPossible(
          campaign,
          played,
          duelOf({ actions: ['bargain'] }),
          'bargain',
        ),
      ).toBe(false);
      const wayIn = clueOf('wayIn');
      if (wayIn) {
        const known = withState({ clues: [wayIn] });
        expect(actionPossible(campaign, known, duelOf(), 'reinforce')).toBe(
          false,
        );
      }
    });

    it('is seeded, and sometimes nothing happens', () => {
      const actions = Array.from({ length: 40 }, (_, n) =>
        adversaryAction(campaign, played, duelOf({ exchanges: n })),
      );
      expect(actions).toEqual(
        Array.from({ length: 40 }, (_, n) =>
          adversaryAction(campaign, played, duelOf({ exchanges: n })),
        ),
      );
      expect(actions).toContain(undefined);
      expect(actions.some(Boolean)).toBe(true);
      // A losing adversary never presses as often as a winning one.
      const count = (foe: number, company: number) =>
        Array.from({ length: 200 }, (_, n) =>
          adversaryAction(
            campaign,
            played,
            duelOf({ exchanges: n, foe, company }),
          ),
        ).filter((a) => a === 'flee' || a === 'bargain' || a === 'surrender')
          .length;
      expect(count(1, 6)).toBeGreaterThan(count(6, 1));
    });
  });

  describe('duelEnd', () => {
    it('ends only when a side breaks, a chase is lost or the fight drags on', () => {
      expect(duelEnd(campaign, played, duelOf())).toBeUndefined();
      const won = duelEnd(campaign, played, duelOf({ foe: 0 }), 'force');
      expect(won?.ending).toBe('victory');
      const villain = CAMPAIGN.villains.find(
        (v) => v.id === campaign.arcs[played.arc].villainId,
      );
      expect(villain?.fates).toContain(won?.fate);
      const lost = duelEnd(campaign, played, duelOf({ company: 0 }));
      expect(lost?.ending).toBe('defeat');
      expect(['holds', 'escaped']).toContain(lost?.fate);
      expect(duelEnd(campaign, played, duelOf(), undefined, true)).toEqual({
        ending: 'escape',
        fate: 'escaped',
      });
      expect(
        duelEnd(campaign, played, duelOf({ exchanges: D.duelCeiling })),
      ).toEqual({ ending: 'escape', fate: 'escaped' });
    });
  });

  describe('fightWords', () => {
    it('says how the fight goes in words only', () => {
      expect(fightWords(duelOf())).toEqual({ foe: 'holds', company: 'holds' });
      expect(fightWords(duelOf({ foe: 1 })).foe).toBe('falters');
      expect(fightWords(duelOf({ foe: 3 })).foe).toBe('wavers');
      expect(fightWords(duelOf({ company: 2 }))).toEqual({
        foe: 'presses',
        company: 'breaking',
      });
      expect(fightWords(duelOf({ company: 4 })).company).toBe('strained');
      // Two resolves within the same word give the same words.
      expect(fightWords(duelOf({ foe: 5 }))).toEqual(
        fightWords(duelOf({ foe: 6 })),
      );
      expect(JSON.stringify(fightWords(duelOf()))).not.toMatch(/\d/);
    });
  });
});
