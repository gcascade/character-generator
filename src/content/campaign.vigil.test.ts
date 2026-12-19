/**
 * The vigil between two acts (spec 020, US8): a talk by the fire, a watch, a camp action.
 */
import { vi } from 'vitest';
import { vigilCampaign } from '../../test/stubs/Campaign.stubs';
import type { CampaignState } from '../types/campaign';
import { korvusBlackiron } from '../../test/stubs/Character.stubs';
import {
  campaignDice,
  choose,
  freeMembers,
  replay,
  startCampaign,
  startState,
} from './campaign';
import { createRandom } from './random';

/** Dice that always roll the given numbers. */
const loaded = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => {
    const random = createRandom(seed);
    return { ...random, roll: () => value };
  });

const lastOf = (state: CampaignState, kind: string) =>
  state.history.findLast((e) => e.kind === kind)!;

afterEach(() => vi.restoreAllMocks());

describe('the vigil (spec 020)', () => {
  it('comes when the lead is over, after a talk between two present members', () => {
    const { state } = vigilCampaign('watch');
    expect(state.pending?.kind).toBe('watch');
    expect(state.act).toBe('lead');
    const talk = lastOf(state, 'vigil');
    expect(talk.act).toBe('hunt');
    expect(talk.actor).toBeTruthy();
    expect(talk.other).toBeTruthy();
    expect(talk.actor).not.toBe(talk.other);
    for (const id of [talk.actor!, talk.other!]) {
      expect(freeMembers(state)).toContain(id);
    }
    // A bond grows or sours, or a secret comes out: never a hidden gauge. Spec 023: or a talk by the fire is told
    // instead, and the watch follows it.
    if (talk.campTalk)
      expect(
        state.history.some(
          (e) => e.index >= talk.index && e.situationId?.startsWith('camp-'),
        ),
      ).toBe(true);
    else
      expect(
        talk.effects.some((e) => e.kind === 'bond' || e.kind === 'reveal'),
      ).toBe(true);
    expect(JSON.stringify(talk)).not.toMatch(/discontent|tolerance/);
    // One watch option per free member.
    expect(state.pending!.options.map((o) => o.actor)).toEqual(
      freeMembers(state),
    );
  });

  it('lets the watch spot nothing, lose rations or let something in, by the roll', () => {
    const { campaign, state } = vigilCampaign('watch');
    loaded(50);
    const supplies = state.supplies;
    const quiet = choose(campaign, state, 0).state;
    // 50 against a watcher's chance: success or failure, told either way.
    const watch = lastOf(quiet, 'watch');
    expect(watch.actor).toBe(state.pending!.options[0].actor);
    expect(watch.roll).toBe(50);
    if (watch.outcome === 'failure' && supplies > 0) {
      expect(quiet.supplies).toBeLessThan(supplies);
    }
    vi.restoreAllMocks();
    loaded(100);
    const hurt = choose(campaign, state, 0).state;
    const bad = lastOf(hurt, 'watch');
    expect(bad.outcome).toBe('critical-failure');
    expect(bad.effects.some((e) => e.kind === 'wound')).toBe(true);
    expect(hurt.pending?.kind).toBe('camp');
  });

  it('ends with a camp action, then the narrator opens the hunt', () => {
    const { campaign, state } = vigilCampaign('camp');
    // Spec 020 stage 2: `study` comes last, only with a clue found and not yet studied.
    const ids = state.pending!.options.map((o) => o.id);
    expect(ids.slice(0, 2)).toEqual(['tend', 'mend']);
    expect(ids.length === 2 || ids[2] === 'study').toBe(true);
    const supplies = state.supplies;
    const next = choose(campaign, state, 1).state;
    expect(lastOf(next, 'camp').option).toBe('mend');
    expect(next.supplies).toBeGreaterThanOrEqual(supplies);
    expect(next.act).toBe('hunt');
    expect(next.vigil).toBeUndefined();
    const opened = next.history.findLast((e) => e.kind === 'announcement');
    expect(opened?.announce).toBe('act-hunt');
    expect(next.pending?.kind).toBe('situation');
    for (const id of freeMembers(next)) {
      expect(next.members[id].fatigue).toBe(0);
    }
  });

  it('keeps the arc length: vigils are not situations', () => {
    const { state } = vigilCampaign('camp');
    const turn = state.turn;
    const { campaign } = vigilCampaign('camp');
    const next = choose(campaign, state, 0).state;
    expect(next.turn).toBe(turn);
  });

  it('is a solitary night for a company of one', () => {
    const lone = startCampaign([{ ...korvusBlackiron, id: 'korvus' }], 'alone');
    let campaign = lone;
    let state = startState(lone);
    const random = createRandom('alone:choices');
    for (let n = 0; n < 500 && state.pending?.kind !== 'camp'; n++) {
      if (!state.pending || state.ending) break;
      const open = state.pending.options.filter((o) => o.available);
      // Newcomers are turned away: the company stays one.
      const pick =
        state.pending.kind === 'recruit'
          ? open[1]
          : (open.find((o) => o.service === 'leave' || o.service === 'back') ??
            random.pick(open));
      ({ campaign, state } = choose(campaign, state, pick.index));
    }
    expect(state.pending?.kind).toBe('camp');
    expect(lastOf(state, 'vigil').other).toBeUndefined();
    // The watch was theirs without a choice.
    expect(lastOf(state, 'watch').chosen).toBe(-1);
    expect(replay(campaign)).toEqual(state);
  });

  it('replays the same vigil from the same choices', () => {
    const { campaign, state } = vigilCampaign('camp');
    expect(replay(campaign)).toEqual(state);
  });
});
