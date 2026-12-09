import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import {
  bossCampaign,
  knowing,
  onward,
  playedCampaign,
  recruitCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState, Member } from '../types/campaign';
import {
  applyEffects,
  beginSituation,
  campaignDice,
  choose,
  crossroadsFor,
  generatedRecruit,
  recruitsFor,
  startCampaign,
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

const company = [
  { ...korvusBlackiron, id: 'korvus' },
  { ...eryndorThorne, id: 'eryndor' },
];

describe('campaign recruits (spec 018 US2c)', () => {
  it('meets a generated newcomer and one from My collection, never a member', () => {
    const outside = { ...eiraKragnir, id: 'eira' };
    const campaign = startCampaign(company, 'growth', undefined, undefined, [
      ...company,
      outside,
    ]);
    const recruits = campaign.arcs[0].recruits!;
    expect(recruits.map((m) => m.id)).toEqual(['m3', 'm4']);
    expect(recruits[0]).toEqual(generatedRecruit('growth', 0, 'm3'));
    expect(recruits[1]).toMatchObject({
      origin: 'collection',
      character: outside,
    });
    // The same for a seed; ids go on after earlier arcs' recruits.
    const members: Member[] = campaign.company;
    const next = recruitsFor('growth', 1, members, campaign.arcs, [outside]);
    expect(next.map((m) => m.id)).toEqual(['m5']);
    expect(recruitsFor('growth', 1, members, campaign.arcs, [])).toEqual(next);
  });

  it('draws the next arc with its recruits once the company sets out again', () => {
    const { campaign, state } = playedCampaign(0);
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
    const outside = { ...eiraKragnir, id: 'outsider', firstName: 'Ysolde' };
    const next = choose(campaign, atEnd, 0, [outside]);
    expect(next.state.arc).toBe(1);
    expect(next.campaign.arcs[1].recruits!.map((m) => m.origin)).toEqual([
      'generated',
      'collection',
    ]);
  });

  it('welcomes a newcomer into the company, or goes on without them', () => {
    const { campaign, state } = recruitCampaign();
    const recruit = state.offer!.member;
    expect(renderDecision(state, campaign, 'en')).toMatchObject({
      kind: 'recruit',
      newcomer: { collection: false },
    });
    const welcomed = choose(campaign, state, 0).state;
    expect(welcomed.order).toContain(recruit);
    expect(welcomed.members[recruit].status).toBe('free');
    expect(welcomed.recruitedArc).toBe(0);
    const entry = welcomed.log.find((e) => e.kind === 'recruit')!;
    expect(entry).toMatchObject({ accepted: true, member: recruit });
    expect(entry.effects).toContainEqual({ kind: 'joined', member: recruit });
    const told = welcomed.log.find((e) => e.announce === 'recruit')!;
    expect(told.member).toBe(recruit);
    expect(renderEntry(told, welcomed, campaign, 'fr')).toContain(
      campaign.arcs[0].recruits![0].character.firstName,
    );

    const declined = choose(campaign, state, 1).state;
    expect(declined.order).not.toContain(recruit);
    const refusal = declined.log.find((e) => e.kind === 'recruit')!;
    expect(refusal.accepted).toBe(false);
    for (const locale of ['en', 'fr'] as const) {
      expect(renderEntry(refusal, declined, campaign, locale)).toContain(
        campaign.arcs[0].recruits![0].character.firstName,
      );
    }
  });

  it('never makes room for a seventh member', () => {
    expect(T.recruitWeights.at(-1)).toBe(0);
    expect(T.recruitWeights).toHaveLength(7);
  });
});

describe('campaign progress (spec 018 US2c)', () => {
  /** The wolves, with the notable option first; the given roll for every die. */
  const notable = (roll: number, prepare?: (s: CampaignState) => void) => {
    const { campaign, state } = playedCampaign(0);
    const copy = structuredClone(state);
    prepare?.(copy);
    beginSituation(copy, campaign, 'wolves');
    const view = copy.pending!.options[0];
    forceRoll(roll);
    const after = choose(campaign, copy, 0).state;
    // Spec 020 stage 2: a clue found adds the narrator's line after the scene.
    const progress = after.log
      .findLast((e) => e.kind === 'situation')!
      .effects.filter((e) => e.kind === 'progress');
    return { before: copy, after, view, progress };
  };

  it('raises the skill of a notable success by 2–5', () => {
    const { before, after, view, progress } = notable(15);
    expect(progress).toHaveLength(1);
    const [grown] = progress as Extract<
      (typeof progress)[number],
      { kind: 'progress' }
    >[];
    expect(grown.member).toBe(view.actor);
    expect(grown.skill).toBe(view.skill);
    expect(grown.value).toBeGreaterThanOrEqual(T.progressMin);
    expect(grown.value).toBeLessThanOrEqual(T.progressMax);
    expect(after.members[view.actor!].skills.values[view.skill!]).toBe(
      before.members[view.actor!].skills.values[view.skill!] + grown.value,
    );
    expect(after.used[view.actor!][view.skill!]).toBe(1);
  });

  it('never raises a skill past its base + 20, nor past 95', () => {
    const atCeiling = notable(15, (s) => {
      for (const id of s.order) {
        const m = s.members[id];
        for (const skill of Object.keys(m.base) as (keyof typeof m.base)[]) {
          m.skills.values[skill] = m.base[skill] + T.progressCeiling;
        }
      }
    });
    expect(atCeiling.progress).toEqual([]);
    const high = notable(15, (s) => {
      for (const id of s.order) {
        const m = s.members[id];
        for (const skill of Object.keys(m.base) as (keyof typeof m.base)[]) {
          m.base[skill] = 94;
          m.skills.values[skill] = 94;
        }
      }
    });
    expect(
      high.after.members[high.view.actor!].skills.values[high.view.skill!],
    ).toBe(T.skillMax);
  });

  it('raises nothing on a failure', () => {
    expect(notable(95).progress).toEqual([]);
  });

  it("raises everyone's most used skill after a victory", () => {
    forceRoll(1);
    let { campaign, state } = bossCampaign('boss-ledger-golem');
    knowing(campaign, state);
    for (let i = 0; i < 10 && state.pending?.kind === 'situation'; i++) {
      ({ campaign, state } = choose(
        campaign,
        state,
        onward(state.pending.options).index,
      ));
    }
    expect(state.endings[0]).toBe('victory');
    const grown = state.log
      .at(-1)!
      .effects.filter((e) => e.kind === 'progress');
    expect(grown.length).toBeGreaterThan(0);
  });
});

describe('campaign passives (spec 018 US2c)', () => {
  const nesting = (items: string[]) => {
    const { campaign, state } = playedCampaign(0);
    const copy = structuredClone(state);
    for (const id of copy.order) {
      copy.members[id].items = copy.members[id].items.filter(
        (i) => !CAMPAIGN.passives[i]?.includes('climber'),
      );
    }
    copy.members[copy.order[0]].items.push(...items);
    beginSituation(copy, campaign, 'nesting-season');
    return copy.pending!.options[0];
  };

  it('needs climbing gear for the eggs, and counts it in the chance', () => {
    const without = nesting([]);
    expect(without.available).toBe(false);
    expect(without.reason).toBe('passive');
    const rope = nesting(['item-rope']);
    expect(rope.available).toBe(true);
    expect(rope.modifiers).toContainEqual({
      source: 'passive.climber',
      value: 10,
    });
  });

  it('shortens wild roads with a map', () => {
    const { campaign, state } = playedCampaign(0);
    const plain = structuredClone(state);
    for (const id of plain.order) {
      plain.members[id].items = plain.members[id].items.filter(
        (i) => !CAMPAIGN.passives[i]?.includes('pathfinder'),
      );
    }
    const mapped = structuredClone(plain);
    mapped.members[mapped.order[0]].items.push('item-map');
    let shorter = 0;
    for (let turn = 1; turn < 40; turn++) {
      plain.turn = turn;
      mapped.turn = turn;
      const a = crossroadsFor(plain, campaign);
      const b = crossroadsFor(mapped, campaign);
      a.options.forEach((o, i) => {
        const kind = o.destination?.place.kind;
        if (!kind) return;
        const days = b.options[i].cost!.days!;
        if (['forest', 'mountain', 'marsh'].includes(kind)) {
          expect(days).toBe(Math.max(1, o.cost!.days! - 1));
          if (days < o.cost!.days!) shorter++;
        } else {
          expect(days).toBe(o.cost!.days);
        }
      });
    }
    expect(shorter).toBeGreaterThan(0);
  });

  it('keeps poison away from whoever carries an antidote', () => {
    const { campaign, state } = playedCampaign(0);
    const copy = structuredClone(state);
    const [first] = copy.order;
    copy.members[first].items.push('item-antidote');
    const applied = applyEffects(copy, campaign, [{ ailment: 'poisoned' }], {
      actor: first,
    });
    expect(applied).toEqual([
      { kind: 'resisted', member: first, ailment: 'poisoned' },
    ]);
    expect(copy.members[first].ailments).toEqual([]);
  });
});
