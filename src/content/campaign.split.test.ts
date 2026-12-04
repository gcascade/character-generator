import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  playedCampaign,
  splitCampaign,
  townCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState } from '../types/campaign';
import {
  applyEffects,
  beginSituation,
  campaignDice,
  choose,
  freeMembers,
  situationById,
} from './campaign';
import { renderEntry } from './campaignText';
import { createRandom } from './random';

afterEach(() => vi.restoreAllMocks());

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

describe('splitting the company (spec 018 FR-006n)', () => {
  it('sends a member away: they never act, nor eat, then come back', () => {
    forceRoll(40);
    const { campaign, state } = playedCampaign(0);
    const copy = structuredClone(state);
    const [first] = copy.order;
    const applied = applyEffects(
      copy,
      campaign,
      [{ away: 'actor', turns: 1 }],
      {
        actor: first,
      },
    );
    expect(applied).toEqual([{ kind: 'away', member: first }]);
    expect(copy.members[first].status).toBe('away');
    expect(freeMembers(copy)).not.toContain(first);
    // Rations are for those at the fire.
    const supplies = copy.supplies;
    applyEffects(copy, campaign, [{ days: 1 }]);
    expect(supplies - copy.supplies).toBe(freeMembers(copy).length);
    // Nobody away acts in a scene, then they rejoin after it.
    beginSituation(copy, campaign, 'wolves');
    for (const o of copy.pending!.options) expect(o.actor).not.toBe(first);
    let played = { campaign, state: copy };
    for (let i = 0; i < 6 && played.state.situation?.id === 'wolves'; i++) {
      played = choose(played.campaign, played.state, 0);
    }
    expect(played.state.members[first].status).toBe('free');
    const back = played.state.log.find((e) => e.announce === 'rejoin')!;
    expect(back.member).toBe(first);
    expect(renderEntry(back, played.state, campaign, 'en')).not.toBe('');
  });

  it('always keeps someone with the company', () => {
    const { campaign, state } = playedCampaign(0);
    const copy = structuredClone(state);
    const [first, second, third] = copy.order;
    applyEffects(copy, campaign, [{ away: 'actor', turns: 2 }], {
      actor: first,
    });
    applyEffects(copy, campaign, [{ away: 'actor', turns: 2 }], {
      actor: second,
    });
    expect(
      applyEffects(copy, campaign, [{ away: 'actor', turns: 2 }], {
        actor: third,
      }),
    ).toEqual([]);
    expect(freeMembers(copy)).toEqual([third]);
  });

  it('plays an errand when the company leaves town, then the member rejoins', () => {
    forceRoll(40);
    const { campaign, state } = townCampaign();
    const errands = state.pending!.options.filter(
      (o) => o.service === 'errand',
    );
    expect(errands.map((o) => o.member)).toEqual(freeMembers(state));
    const [errand] = errands;
    let played = choose(campaign, state, errand.index);
    const sent = errand.member!;
    expect(played.state.members[sent].status).toBe('away');
    expect(played.state.errand).toBe(sent);
    // One errand at a time.
    expect(
      played.state.pending!.options.some((o) => o.service === 'errand'),
    ).toBe(false);
    const leave = played.state.pending!.options.find(
      (o) => o.service === 'leave',
    )!;
    const turn = played.state.turn;
    played = choose(played.campaign, played.state, leave.index);
    const situation = situationById(played.state.situation!.id)!;
    expect(situation.kind).toBe('errand');
    expect(played.state.situation!.actor).toBe(sent);
    expect(played.state.members[sent].status).toBe('free');
    for (let i = 0; i < 6 && played.state.situation?.id === situation.id; i++) {
      played = choose(played.campaign, played.state, 0);
    }
    // Errands are outside the arc's count.
    expect(played.state.turn).toBe(turn);
  });

  it('brings everyone back when an arc begins', () => {
    const { campaign, state } = splitCampaign();
    const away = state.order.find((id) => state.members[id].status === 'away')!;
    const atEnd: CampaignState = structuredClone(state);
    atEnd.pending = {
      kind: 'arcEnd',
      ending: 'victory',
      options: ['next', 'retire'].map((id, index) => ({
        index,
        id,
        modifiers: [],
        available: true,
      })),
    };
    const next = choose(campaign, atEnd, 0).state;
    expect(next.arc).toBe(1);
    expect(next.members[away].status).toBe('free');
  });
});
