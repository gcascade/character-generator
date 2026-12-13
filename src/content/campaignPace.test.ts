import { describe, expect, it } from 'vitest';
import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import type { CampaignState, Entry, Outcome, Pace } from '@Types/campaign';
import { cluesFor } from './campaignClues';
import {
  canStrike,
  knowledgeOf,
  notePace,
  paceStep,
  raiseScheme,
  runRaisesDanger,
  schemeClock,
  schemeStage,
  startPace,
} from './campaignPace';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const P = CAMPAIGN.tuning.pace;

const entry = (outcome: Outcome, extra: Partial<Entry> = {}): Entry => ({
  kind: 'situation',
  chosen: 0,
  outcome,
  effects: [],
  index: 0,
  ...extra,
});

const fresh = () => {
  const { campaign, state } = playedCampaign(0);
  const copy: CampaignState = structuredClone(state);
  // The fixed thresholds of rules 6–11; graded rules are tested in campaignGrades.test.ts.
  delete copy.graded;
  copy.pace = startPace();
  copy.clues = [];
  copy.studied = [];
  copy.attitudes = {};
  return { campaign, state: copy, pace: copy.pace };
};

const withPace = (state: CampaignState, values: Partial<Pace>) => {
  state.pace = { ...startPace(), ...values };
  return state;
};

/** The draw `paceStep` makes for `what` at the state's arc and turn. */
const drawOf = (seed: string, what: string, state: CampaignState) =>
  createRandom(`${seed}:${what}:${state.arc}:${state.turn}`).next();

describe('campaign pace (spec 021 stage 1)', () => {
  it('starts with nothing counted', () => {
    expect(startPace()).toEqual({
      scheme: 0,
      clock: 0,
      knowledge: 0,
      run: 0,
      stale: 0,
      scenes: 0,
      offered: -1,
    });
  });

  it('follows the scheme thresholds', () => {
    const [a, b, c] = P.schemeAt;
    expect(schemeStage(0)).toBe(0);
    expect(schemeStage(a - 1)).toBe(0);
    expect(schemeStage(a)).toBe(1);
    expect(schemeStage(b)).toBe(2);
    expect(schemeStage(c)).toBe(3);
    expect(schemeStage(c + 50)).toBe(3);
  });

  it('counts the days spent in the arc on the scheme’s clock, and tells each stage once', () => {
    const { state, pace } = fresh();
    state.day = state.arcDay + P.schemeAt[1];
    expect(schemeClock(pace, state)).toBe(P.schemeAt[1]);
    expect(raiseScheme(pace, state)).toBe(2);
    expect(pace.scheme).toBe(2);
    expect(raiseScheme(pace, state)).toBe(0);
  });

  it('counts scenes, failures and successes', () => {
    const { campaign, state, pace } = fresh();
    notePace(pace, campaign, state, entry('failure'));
    expect(pace.scenes).toBe(1);
    expect(pace.run).toBe(1);
    expect(pace.clock).toBe(P.schemeScene + P.schemeFailure);
    notePace(pace, campaign, state, entry('critical-failure'));
    expect(pace.run).toBe(2);
    expect(runRaisesDanger(pace)).toBe(pace.run >= P.runDanger);
    notePace(pace, campaign, state, entry('success'));
    expect(pace.run).toBe(0);
    expect(pace.scenes).toBe(3);
    expect(pace.clock).toBe(3 * P.schemeScene + 2 * P.schemeFailure);
    // Automatic outcomes neither break nor extend a run.
    pace.run = 1;
    notePace(pace, campaign, state, entry('auto'));
    expect(pace.run).toBe(1);
  });

  it('calls a scene stale unless it moved the hunt forward', () => {
    const { campaign, state, pace } = fresh();
    notePace(pace, campaign, state, entry('success'));
    notePace(pace, campaign, state, entry('failure'));
    expect(pace.stale).toBe(2);
    const progress: Entry[] = [
      entry('success', { effects: [{ kind: 'clue', clue: 'x' }] }),
      entry('success', {
        effects: [
          { kind: 'progress', member: 'korvus', skill: 'melee', value: 1 },
        ],
      }),
      entry('auto', { lieutenant: 'lt-x-0' }),
      entry('critical-success'),
    ];
    for (const e of progress) {
      pace.stale = 4;
      notePace(pace, campaign, state, e);
      expect(pace.stale).toBe(0);
    }
  });

  it('weighs what the company knows', () => {
    const { campaign, state } = fresh();
    expect(knowledgeOf(campaign, state)).toBe(0);
    const clues = cluesFor(campaign, state.arc);
    expect(clues.length).toBeGreaterThan(0);
    let expected = 0;
    for (const clue of clues) {
      state.clues.push(clue.id);
      expected += ['weakness', 'wayIn'].includes(clue.kind) ? 2 : 1;
      expect(knowledgeOf(campaign, state)).toBe(expected);
    }
    state.studied.push(clues[0].id);
    expect(knowledgeOf(campaign, state)).toBe(expected + 1);
    const cast = campaign.arcs[state.arc].cast ?? [];
    const advisers = cast.filter(
      (c) => c.role === 'ally' || c.role === 'informant',
    );
    for (const c of cast) state.attitudes[c.id] = 2;
    expect(knowledgeOf(campaign, state)).toBe(expected + 1 + advisers.length);
  });

  it('opens the point of no return on knowledge, and not at every scene', () => {
    expect(
      canStrike({ ...startPace(), knowledge: P.strikeKnowledge - 1 }),
    ).toBe(false);
    expect(canStrike({ ...startPace(), knowledge: P.strikeKnowledge })).toBe(
      true,
    );
    const offered = { ...startPace(), knowledge: 99, scenes: 5, offered: 5 };
    expect(canStrike(offered)).toBe(false);
    expect(
      canStrike({ ...offered, scenes: offered.offered + P.strikeEvery }),
    ).toBe(true);
  });

  describe('after a scene', () => {
    it('forces the confrontation when the scheme is complete or the hidden ceiling is reached', () => {
      const { campaign, state } = fresh();
      state.act = 'hunt';
      expect(paceStep(campaign, withPace(state, { scheme: 3 }))).toBe('forced');
      expect(
        paceStep(campaign, withPace(state, { scenes: P.paceCeiling })),
      ).toBe('forced');
      // From the lead, the hunt comes first.
      state.act = 'lead';
      expect(paceStep(campaign, withPace(state, { scheme: 3 }))).toBe('hunt');
    });

    it('offers to strike in the hunt once the company knows enough', () => {
      const { campaign, state } = fresh();
      state.act = 'hunt';
      expect(
        paceStep(
          campaign,
          withPace(state, { knowledge: P.strikeKnowledge, scenes: 4 }),
        ),
      ).toBe('strikeOffer');
      // Never in the lead.
      state.act = 'lead';
      state.clues = [];
      const step = paceStep(
        campaign,
        withPace(state, { knowledge: P.strikeKnowledge, scenes: 0 }),
      );
      expect(step).not.toBe('strikeOffer');
    });

    it('leaves the lead on the first clue, or on a draw, from a few scenes on', () => {
      const { campaign, state } = fresh();
      state.act = 'lead';
      const clue = cluesFor(campaign, state.arc)[0];
      state.clues = [clue.id];
      expect(
        paceStep(campaign, withPace(state, { scenes: P.leadMin - 1 })),
      ).toBe('go');
      expect(paceStep(campaign, withPace(state, { scenes: P.leadMin }))).toBe(
        'hunt',
      );
      state.clues = [];
      withPace(state, { scenes: P.leadMin });
      for (let turn = 0; turn < 30; turn++) {
        state.turn = turn;
        const won = drawOf(campaign.seed, 'lead', state) < P.leadEndChance;
        expect(paceStep(campaign, state)).toBe(won ? 'hunt' : 'go');
      }
    });

    it('lets the trail go cold only after stale scenes, on a draw that grows with them', () => {
      const { campaign, state } = fresh();
      state.act = 'hunt';
      withPace(state, { stale: P.coldAfter - 1 });
      for (let turn = 0; turn < 30; turn++) {
        state.turn = turn;
        expect(paceStep(campaign, state)).toBe('go');
      }
      for (const stale of [P.coldAfter, P.coldAfter + 2]) {
        withPace(state, { stale });
        const chance = P.coldChance + P.coldStep * (stale - P.coldAfter);
        let cold = 0;
        for (let turn = 0; turn < 40; turn++) {
          state.turn = turn;
          const expected =
            drawOf(campaign.seed, 'cold', state) < chance ? 'cold' : 'go';
          expect(paceStep(campaign, state)).toBe(expected);
          if (expected === 'cold') cold++;
        }
        expect(cold).toBeGreaterThan(0);
      }
    });

    it('does nothing outside a paced arc or in the confrontation', () => {
      const { campaign, state } = fresh();
      state.act = 'confrontation';
      expect(paceStep(campaign, withPace(state, { scheme: 3 }))).toBe('go');
      state.act = 'hunt';
      delete state.pace;
      expect(paceStep(campaign, state)).toBe('go');
    });
  });
});
