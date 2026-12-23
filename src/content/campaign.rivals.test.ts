/** Spec 024 stage 1 (rules 27): rivals that grow out of the story. */
import { describe, expect, it } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  CastMember,
} from '../types/campaign';
import { castFor, castOf, choose, startCampaign, startState } from './campaign';
import { activeRival, markFits } from './campaignMarks';
import {
  noteRivals,
  roleOf,
  rivalryOf,
  startAttitudeOf,
  unmask,
} from './campaignRivals';
import { renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const scene = (id: string) => CAMPAIGN.situations.find((s) => s.id === id)!;
const fits = (state: CampaignState, id: string) =>
  markFits(state, scene(id), scene(id).when ?? {});

describe('the cast of a new arc (rules 27)', () => {
  it('draws the same people as before, with rival slots turned strangers or hidden rivals', () => {
    let hidden = 0;
    let strangers = 0;
    for (let i = 0; i < 60; i++) {
      const old = castFor(`cast:${i}`, 1, [], {}, 26);
      const story = castFor(`cast:${i}`, 1, [], {}, 27);
      expect(story.map((c) => c.npc)).toEqual(old.map((c) => c.npc));
      story.forEach((c, j) => {
        if (old[j].role !== 'rival') expect(c.role).toBe(old[j].role);
        else if (c.role === 'rival') hidden++;
        else {
          expect(c.role).toBe('stranger');
          strangers++;
        }
      });
    }
    expect(hidden).toBeGreaterThan(0);
    expect(strangers).toBeGreaterThan(0);
  });

  it('shows a hidden rival as a stranger, liked like anyone, until unmasked', () => {
    const { state } = playedCampaign(0);
    const c: CastMember = {
      id: 'c0-9',
      role: 'rival',
      npc: castOf(playedCampaign(0).campaign, 0)[0].npc,
    };
    expect(roleOf(state, c)).toBe('stranger');
    expect(startAttitudeOf('rival', 27)).toBe(0);
    expect(startAttitudeOf('rival', 26)).toBe(-1);
    const copy = structuredClone(state);
    expect(unmask(copy, c.id)).toBe(true);
    expect(roleOf(copy, c)).toBe('rival');
    expect(rivalryOf(copy, c.id)?.why).toBe('hidden');
    expect(unmask(copy, c.id)).toBe(false);
  });

  it('keeps older arcs’ roles as they were', () => {
    const { state } = playedCampaign(0, 26);
    const c: CastMember = {
      id: 'c0-9',
      role: 'rival',
      npc: castOf(playedCampaign(0).campaign, 0)[0].npc,
    };
    expect(roleOf(state, c)).toBe('rival');
  });
});

describe('grievances (rules 27)', () => {
  const base = () => {
    const { campaign, state } = playedCampaign(0);
    const member = castOf(campaign, 0).find((c) => c.role !== 'traitor')!;
    return { campaign, state: structuredClone(state), member };
  };
  const drop = (cast: string, by: number): AppliedEffect => ({
    kind: 'attitude',
    cast,
    value: -by,
    by: -by,
  });

  it('may turn a wronged side character into a rival, never one treated well', () => {
    let turned = 0;
    let kind = 0;
    for (let i = 0; i < 200; i++) {
      const wronged = base();
      wronged.state.index = i;
      const done = noteRivals(
        wronged.state,
        wronged.campaign,
        [wronged.member],
        [drop(wronged.member.id, 2)],
        { cast: wronged.member.id, grievances: [{ why: 'affront', by: 2 }] },
      );
      if (done.turned.length) {
        turned++;
        expect(roleOf(wronged.state, wronged.member)).toBe('rival');
      }
      const kept = base();
      kept.state.index = i;
      const none = noteRivals(
        kept.state,
        kept.campaign,
        [kept.member],
        [{ kind: 'attitude', cast: kept.member.id, value: 1, by: 1 }],
        { cast: kept.member.id, grievances: [] },
      );
      kind += none.turned.length;
    }
    expect(turned).toBeGreaterThan(20);
    expect(turned).toBeLessThan(200);
    expect(kind).toBe(0);
  });

  it('never turns a traitor, and tells nothing under older rules', () => {
    const { campaign, state } = playedCampaign(0);
    const traitor: CastMember = {
      ...castOf(campaign, 0)[0],
      id: 'c0-8',
      role: 'traitor',
    };
    for (let i = 0; i < 50; i++) {
      const copy = structuredClone(state);
      copy.index = i;
      expect(
        noteRivals(copy, campaign, [traitor], [drop(traitor.id, 3)], {
          cast: traitor.id,
          grievances: [{ why: 'affront', by: 3 }],
        }).turned,
      ).toEqual([]);
    }
    const older = playedCampaign(0, 26);
    const member = castOf(older.campaign, 0)[0];
    const copy = structuredClone(older.state);
    expect(
      noteRivals(copy, older.campaign, [member], [drop(member.id, 3)], {
        cast: member.id,
        grievances: [{ why: 'affront', by: 9 }],
      }).turned,
    ).toEqual([]);
    expect(copy.rivals).toBeUndefined();
  });
});

describe('the rival company’s entrance (rules 27)', () => {
  it('needs a company glimpsed before a first meeting, and none for an entrance', () => {
    const { state } = playedCampaign(0);
    const fresh = structuredClone(state);
    fresh.marks.rivals = [];
    expect(fits(fresh, 'rv-glimpse-dust')).toBe(true);
    expect(fits(fresh, 'rv-meet-27')).toBe(false);
    expect(fits(fresh, 'rv-race')).toBe(false);
    const glimpsed = structuredClone(fresh);
    glimpsed.marks.rivals = [
      { id: CAMPAIGN.rivals[0], fortune: 'glimpsed', arc: 0 },
    ];
    expect(fits(glimpsed, 'rv-glimpse-dust')).toBe(false);
    expect(fits(glimpsed, 'rv-meet-27')).toBe(true);
    expect(fits(glimpsed, 'rv-race')).toBe(false);
    expect(activeRival(glimpsed)?.fortune).toBe('glimpsed');
  });
});

/** Random play over four arcs on the current rules. */
const play = (i: number) => {
  const random = createRandom(`rivals:${i}`);
  const company = withSeededRandom(`rivals:company:${i}`, () =>
    Array.from({ length: 3 }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `rivals:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 3000 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc >= 3) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    if (!open.length) break;
    ({ campaign, state } = choose(campaign, state, random.pick(open).index));
  }
  return { campaign, state };
};

describe('rivals over whole campaigns (rules 27)', () => {
  it('grows rivals out of what happened, unmasks hidden ones and glimpses the rival company first', () => {
    let grown = 0;
    let unmasked = 0;
    let campaigns = 0;
    let withGrown = 0;
    let meetings = 0;
    // Enough campaigns to measure the share rather than a few seeds' luck: 48% over 200 campaigns on rules 30, 44.5%
    // on rules 31 (costs follow what the company tried, so fewer side characters are offended by chance). Over 800:
    // 44.8% on rules 38, 47.6% on rules 39 (38% to 55% from one hundred to the next, hence 400 here).
    for (let i = 0; i < 400; i++) {
      const { campaign, state } = play(i);
      campaigns++;
      const lines = state.history.filter((e) => e.kind === 'announcement');
      const turned = lines.filter((e) => e.announce === 'rivalry').length;
      grown += turned;
      if (turned) withGrown++;
      unmasked += lines.filter((e) => e.announce === 'rival-revealed').length;
      // Every first meeting of a rival company follows its glimpse.
      const meet = state.history.find((e) => e.situationId === 'rv-meet-27');
      if (meet) {
        meetings++;
        expect(
          state.history.some(
            (e) =>
              e.index < meet.index && e.situationId?.startsWith('rv-glimpse-'),
          ),
        ).toBe(true);
      }
      expect(
        state.history.some((e) => e.situationId === 'rv-meet'),
        'older first meeting',
      ).toBe(false);
      // Told in words, with a name and no number.
      for (const e of lines.filter((l) =>
        ['rivalry', 'rival-revealed', 'rival-won', 'rival-behind'].includes(
          l.announce ?? '',
        ),
      )) {
        for (const locale of ['en', 'fr'] as const) {
          const text = String(renderEntry(e, state, campaign, locale));
          expect(text).not.toMatch(/[{}\d]/);
          expect(text.length).toBeGreaterThan(20);
        }
      }
    }
    process.stdout.write(
      `rivals: grown ${grown} in ${withGrown} of ${campaigns} campaigns, unmasked ${unmasked}, met ${meetings}\n`,
    );
    expect(grown).toBeGreaterThan(0);
    expect(withGrown).toBeGreaterThan(campaigns * 0.4);
    expect(unmasked).toBeGreaterThan(0);
    expect(meetings).toBeGreaterThan(0);
  }, 240_000);
});
