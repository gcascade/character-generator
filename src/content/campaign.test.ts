/**
 * Campaign engine (spec 018, stage 1): rolls, branches, who acts, chances and
 * their sources, dire states, arc ends and replay.
 */
import { onward, retireThrough } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import type { Character } from '../types/character';
import {
  applyEffects,
  beginSituation,
  bestActor,
  campaignDice,
  campaignStatus,
  choose,
  isClimax,
  outcomeOf,
  replay,
  retire,
  shownChance,
  situationById,
  skillBreakdown,
  startCampaign,
  startState,
  step,
} from './campaign';
import { renderDecision } from './campaignText';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const company = (size: number, seed = 'company'): Character[] =>
  withSeededRandom(seed, () =>
    Array.from({ length: size }, () => generateRandomCharacter()),
  );

const setup = (size = 3, seed = 'seed') => {
  const campaign = startCampaign(company(size), seed);
  return { campaign, state: startState(campaign) };
};

/** Every roll of the next decisions comes out as `value`. */
const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

const optionIndex = (situationId: string, node: string, id: string) =>
  situationById(situationId)!.nodes[node].options.findIndex((o) => o.id === id);

/** Plays the first available option until the predicate holds. */
const playUntil = (
  campaign: Campaign,
  state: CampaignState,
  done: (s: CampaignState) => boolean,
  limit = 200,
) => {
  let current = { campaign, state };
  for (let i = 0; i < limit && !done(current.state); i++) {
    const option = onward(current.state.pending!.options);
    current = choose(current.campaign, current.state, option.index);
  }
  return current;
};

afterEach(() => vi.restoreAllMocks());

describe('campaign engine (spec 018)', () => {
  it('replays the same choices into the same state', () => {
    const { campaign, state } = setup(4);
    const played = playUntil(campaign, state, (s) => s.index >= 15);
    expect(replay(played.campaign)).toEqual(played.state);
    const again = playUntil(
      campaign,
      startState(campaign),
      (s) => s.index >= 15,
    );
    expect(again.state).toEqual(played.state);
    expect(again.campaign.choices).toEqual(played.campaign.choices);
  });

  it.each([
    [1, 'critical-success'],
    [10, 'critical-success'],
    [11, 'success'],
    [50, 'success'],
    [51, 'failure'],
    [90, 'failure'],
    [91, 'critical-failure'],
    [100, 'critical-failure'],
  ] as const)('reads a roll of %i against 50 as %s', (roll, outcome) => {
    expect(outcomeOf(roll, 50)).toBe(outcome);
  });

  it('keeps success possible and failure possible: chances shown within 10–90', () => {
    expect(shownChance(-40)).toBe(10);
    expect(shownChance(55.4)).toBe(55);
    expect(shownChance(140)).toBe(90);
    expect(outcomeOf(11, 10)).toBe('failure');
    expect(outcomeOf(90, 90)).toBe('success');
  });

  it('follows a result to its follow-up decision, then to the next situation', () => {
    const { campaign, state } = setup(3);
    beginSituation(state, campaign, 'collapsed-mine');
    const dig = optionIndex('collapsed-mine', 'start', 'dig');
    forceRoll(11);
    const after = step(state, campaign, dig);
    expect(after.situation).toMatchObject({
      id: 'collapsed-mine',
      node: 'inside',
    });
    expect(after.pending).toMatchObject({ kind: 'situation', node: 'inside' });
    expect(after.log.findLast((e) => e.kind === 'situation')).toMatchObject({
      outcome: 'success',
      roll: 11,
    });
    const done = step(after, campaign, 0);
    expect(done.situation?.id).not.toBe('collapsed-mine');
    expect(done.turn).toBe(state.turn + 1);
  });

  it('lets the best free member act on a party option, and leaves the state untouched', () => {
    const { campaign, state } = setup(4);
    beginSituation(state, campaign, 'wolves');
    const option = situationById('wolves')!.nodes.start.options[0];
    const actor = bestActor(state, campaign, option)!;
    const value = (id: string) => {
      const { base, modifiers } = skillBreakdown(state, id, option.skill!);
      return base + modifiers.reduce((s, m) => s + m.value, 0);
    };
    for (const id of state.order)
      expect(value(actor)).toBeGreaterThanOrEqual(value(id));
    expect(
      state.pending?.kind === 'situation' && state.pending.options[0].actor,
    ).toBe(actor);
    const copy = structuredClone(state);
    step(state, campaign, 0);
    expect(state).toEqual(copy);
  });

  it('lists every source of a chance', () => {
    const { campaign, state } = setup(1);
    const id = state.order[0];
    const m = state.members[id];
    m.items = ['item-sword'];
    applyEffects(
      state,
      campaign,
      [
        { wound: 'arm' },
        { ailment: 'frightened' },
        { dire: 'gravelyIll' },
        { dire: 'outlawed' },
        { fatigue: 2 },
      ],
      { actor: id },
    );
    const sources = skillBreakdown(state, id, 'melee').modifiers.map(
      (x) => x.source,
    );
    expect(sources).toEqual(
      expect.arrayContaining([
        'wound.arm',
        'ailment.frightened',
        'dire.gravelyIll',
        'fatigue',
      ]),
    );
    // Standing weighs on social skills only.
    expect(sources).not.toContain('dire.outlawed');
    expect(
      skillBreakdown(state, id, 'persuasion').modifiers.map((x) => x.source),
    ).toContain('dire.outlawed');
  });

  it('escalates each dire family, and a healing draught saves once', () => {
    const { campaign, state } = setup(2);
    const [a, b] = state.order;
    state.members[a].items = ['item-healing-potion'];
    state.members[b].items = [];
    applyEffects(state, campaign, [{ dire: 'deathsDoor' }], { actor: a });
    expect(state.members[a].dire.map((d) => d.id)).toEqual(['deathsDoor']);
    const saved = applyEffects(state, campaign, [{ dire: 'gravelyIll' }], {
      actor: a,
    });
    expect(saved).toEqual([
      { kind: 'saved', member: a, item: 'item-healing-potion' },
    ]);
    expect(state.members[a].status).toBe('free');
    applyEffects(state, campaign, [{ dire: 'deathsDoor' }], { actor: a });
    expect(state.members[a].status).toBe('dead');

    applyEffects(state, campaign, [{ dire: 'outlawed' }]);
    applyEffects(state, campaign, [{ dire: 'swornEnemy' }]);
    expect(state.companyStates.map((d) => d.id)).toEqual([
      'outlawed',
      'hunted',
    ]);

    applyEffects(state, campaign, [{ dire: 'cursed' }], { actor: b });
    expect(state.members[b].dire[0].held).toBeUndefined();
    applyEffects(state, campaign, [{ dire: 'cursed' }], { actor: b });
    expect(state.members[b].dire[0].held).toBe(true);
    expect(skillBreakdown(state, b, 'lore').modifiers).toContainEqual({
      source: 'dire.cursed',
      value: -10,
    });
  });

  it('cures dire states with remedies', () => {
    const { campaign, state } = setup(1);
    const [a] = state.order;
    applyEffects(
      state,
      campaign,
      [{ dire: 'gravelyIll' }, { wound: 'leg' }, { dire: 'outlawed' }],
      { actor: a },
    );
    applyEffects(state, campaign, [{ cure: 'body' }], { actor: a });
    expect(state.members[a].dire).toEqual([]);
    expect(state.members[a].wounds).toEqual([]);
    expect(state.companyStates).toHaveLength(1);
    applyEffects(state, campaign, [{ cure: 'outlawed' }], { actor: a });
    expect(state.companyStates).toEqual([]);
  });

  it("keeps a member at death's door acting, and rolls twice for the cursed", () => {
    const { campaign, state } = setup(1);
    const [a] = state.order;
    applyEffects(
      state,
      campaign,
      [{ dire: 'deathsDoor' }, { dire: 'cursed' }],
      { actor: a },
    );
    beginSituation(state, campaign, 'wolves');
    const view = state.pending!.options[0];
    expect(view).toMatchObject({ actor: a, available: true, worseOfTwo: true });
    expect(view.modifiers).toContainEqual({
      source: 'dire.deathsDoor',
      value: -15,
    });
    const after = step(state, campaign, 0);
    const entry = after.log.at(-1)!;
    expect(entry.rolls).toHaveLength(2);
    expect(entry.roll).toBe(Math.max(...entry.rolls!));
  });

  it('ends the campaign when nobody is left free', () => {
    const { campaign, state } = setup(1);
    const [a] = state.order;
    state.members[a].items = [];
    applyEffects(state, campaign, [{ dire: 'deathsDoor' }], { actor: a });
    beginSituation(state, campaign, 'wolves');
    forceRoll(100);
    const after = step(
      state,
      campaign,
      optionIndex('wolves', 'start', 'fight'),
    );
    expect(after.members[a].status).toBe('dead');
    expect(after.ending).toBe('gameover');
    expect(after.pending).toBeUndefined();
    expect(campaignStatus(after)).toBe('gameover');
    expect(step(after, campaign, 0)).toBe(after);
  });

  it('closes an arc on its climax, then starts the next or retires', () => {
    const { campaign, state } = setup(4, 'arc');
    forceRoll(5);
    const ended = playUntil(
      campaign,
      state,
      (s) => s.pending?.kind === 'arcEnd',
    );
    // Personal quests (spec 023) and relics (spec 027) are told beside the hunt.
    const situations = ended.state.log
      .filter((e) => e.situationId && !e.quest && !e.relic)
      .map((e) => e.situationId);
    expect(new Set(situations).size).toBeLessThanOrEqual(12);
    expect(isClimax(situationById(situations.at(-1)!)!)).toBe(true);
    expect(ended.state.endings).toEqual(['victory']);
    expect(renderDecision(ended.state, ended.campaign, 'en')?.kind).toBe(
      'arcEnd',
    );

    const next = choose(ended.campaign, ended.state, 0);
    expect(next.state.arc).toBe(1);
    expect(next.state.pending?.kind).toBe('situation');
    expect(next.campaign.arcs).toHaveLength(2);
    expect(next.campaign.arcs[1].villainId).not.toBe(
      next.campaign.arcs[0].villainId,
    );
    expect(next.campaign.choices).toHaveLength(2);
    expect(replay(next.campaign)).toEqual(next.state);

    // Spec 026: ending here opens the last act first.
    const retired = retireThrough(ended.campaign, ended.state);
    expect(retired.state.ending).toBe('retired');
    expect(retired.campaign.retired).toBe(true);
    expect(campaignStatus(retired.state)).toBe('retired');
  });

  it('retires in the middle of an arc, and stays retired after a reload', () => {
    const { campaign, state } = setup(2);
    const retired = retireThrough(campaign, state);
    expect(retired.state.ending).toBe('retired');
    expect(retired.state.pending).toBeUndefined();
    expect(replay(retired.campaign)).toEqual(retired.state);
    expect(retire(retired.campaign, retired.state)).toEqual(retired);
  });

  it('skips choices and ids it does not know', () => {
    const { campaign, state } = setup(2);
    expect(step(state, campaign, 98)).toBe(state);
    expect(choose(campaign, state, 98).campaign).toBe(campaign);
    const odd: Campaign = {
      ...campaign,
      arcs: [{ villainId: 'gone', goalId: 'gone' }],
      choices: [[99, 0, 99]],
    };
    const replayed = replay(odd);
    expect(replayed.index).toBe(1);
    expect(() => renderDecision(replayed, odd, 'fr')).not.toThrow();
    beginSituation(replayed, odd, 'no-such-situation');
    expect(replayed.situation?.id).not.toBe('no-such-situation');
  });
});
