/** Rules 30 (maintainer feedback after spec 024): what comes after the rivals' endings. */
import { describe, expect, it } from 'vitest';
import {
  playedCampaign,
  rivalLairCampaign,
} from '../../test/stubs/Campaign.stubs';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  applyEffects,
  beginSituation,
  castOf,
  choose,
  replay,
  startCampaign,
  startState,
} from './campaign';
import { marksEpilogue } from './campaignEpilogue';
import { questOf } from './campaignQuest';
import {
  drawLair,
  gratefulRival,
  hasRivalSequels,
  heldAtLair,
  returningCast,
  rivalBack,
} from './campaignRivals';
import { renderDecision, renderEntry } from './campaignText';
import { createRandom } from './random';

const RIVAL = 'lantern-wolves';

const withRival = (
  state: CampaignState,
  rival: Partial<CampaignState['marks']['rivals'][number]>,
) => {
  const copy = structuredClone(state);
  copy.marks.rivals.push({ id: RIVAL, fortune: 'met', arc: 0, ...rival });
  return copy;
};

/** A played campaign in its second arc (random choices, seeded). */
const secondArc = (n = 0): { campaign: Campaign; state: CampaignState } => {
  const random = createRandom(`sequel:${n}`);
  let campaign = startCampaign(
    [
      { ...korvusBlackiron, id: 'korvus' },
      { ...eryndorThorne, id: 'eryndor' },
      { ...eiraKragnir, id: 'eira' },
    ],
    `sequel:seed:${n}`,
  );
  let state = startState(campaign);
  for (let guard = 0; guard < 3000 && state.arc < 1; guard++) {
    if (state.ending || !state.pending) break;
    if (state.pending.kind === 'arcEnd') {
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    ({ campaign, state } = choose(campaign, state, random.pick(open).index));
  }
  return { campaign, state };
};

describe('rival captives at the lair (rules 30)', () => {
  it('holds some of the broken rivals alive, never under older rules', () => {
    const { campaign, state } = playedCampaign();
    expect(hasRivalSequels(state)).toBe(true);
    const held = Array.from({ length: 200 }, (_, i) =>
      heldAtLair({ ...campaign, seed: `held:${i}` }, state),
    );
    expect(held.some(Boolean)).toBe(true);
    expect(held.every(Boolean)).toBe(false);
    const older = playedCampaign(3, 29).state;
    expect(hasRivalSequels(older)).toBe(false);
    expect(heldAtLair(campaign, older)).toBe(false);
  });

  it('frees the captives on a victory and leaves them in chains otherwise, told in words', () => {
    const { campaign, state } = rivalLairCampaign('held');
    const rival = state.marks.rivals.at(-1)!;
    expect(rival.fortune).toBe('fallen');
    let played = { campaign, state };
    for (
      let guard = 0;
      guard < 80 && played.state.pending?.kind !== 'arcEnd';
      guard++
    ) {
      if (played.state.ending || !played.state.pending) break;
      const open = played.state.pending.options.find((o) => o.available)!;
      played = choose(played.campaign, played.state, open.index);
    }
    const after = played.state;
    const ending = after.endings[state.arc];
    const mark = after.marks.rivals.find((r) => r.id === rival.id)!;
    expect(mark.held).toBeUndefined();
    const won = ending === 'victory' || ending === 'bittersweet';
    const line = after.history.findLast(
      (e) =>
        e.announce === 'rival-freed' || e.announce === 'rival-captives-lost',
    )!;
    expect(line.announce).toBe(won ? 'rival-freed' : 'rival-captives-lost');
    expect(won ? mark.freed : mark.lost).toBeDefined();
    for (const locale of ['en', 'fr'] as const)
      expect(
        String(renderEntry(line, after, played.campaign, locale)),
      ).not.toMatch(/[{}\d]/);
  }, 60_000);
});

describe('grateful rivals (rules 30)', () => {
  it('owes the company from the next arc, until the debt is paid', () => {
    const { state } = playedCampaign();
    const now = { ...state, arc: 1 };
    expect(
      gratefulRival(withRival(now, { fortune: 'fallen', freed: 0 })),
    ).toBeDefined();
    expect(
      gratefulRival(withRival(state, { fortune: 'fallen', freed: 0 })),
    ).toBeUndefined();
    expect(
      gratefulRival(
        withRival(now, { fortune: 'fallen', freed: 0, repaid: true }),
      ),
    ).toBeUndefined();
    expect(
      gratefulRival(
        withRival({ ...now, rules: 29 }, { fortune: 'fallen', freed: 0 }),
      ),
    ).toBeUndefined();
  });

  it('plays a grateful scene that names the rivals and settles the debt', () => {
    const played = playedCampaign();
    const { state } = played;
    // A second arc of the current rules, where the debt falls due.
    const campaign: Campaign = {
      ...played.campaign,
      arcs: [...played.campaign.arcs, { ...played.campaign.arcs[0] }],
    };
    for (const id of [
      'rv-grateful-warning',
      'rv-grateful-stores',
      'rv-grateful-ambush',
    ]) {
      const copy = withRival(
        { ...structuredClone(state), arc: 1 },
        {
          fortune: 'fallen',
          freed: 0,
        },
      );
      copy.arc = 1;
      beginSituation(copy, campaign, id);
      expect(copy.situation?.rival, id).toBe(RIVAL);
      for (const locale of ['en', 'fr'] as const) {
        const view = renderDecision(copy, campaign, locale);
        expect(JSON.stringify(view), id).not.toMatch(/\{[A-Za-z]+\}/);
      }
      // The lead stands in the journal until the debt is paid.
      const lead = questOf(campaign, copy, 'en').sideQuests.find(
        (q) => q.kind === 'rival',
      );
      expect(lead?.text).toMatch(/owe the company their lives/);
      applyEffects(copy, campaign, [{ rival: 'repaid' }]);
      expect(gratefulRival(copy)).toBeUndefined();
      expect(copy.marks.rivals.at(-1)!.repaid).toBe(true);
      for (const locale of ['en', 'fr'] as const)
        expect(marksEpilogue(campaign, copy, locale).join(' ')).not.toMatch(
          /[{}]/,
        );
    }
  });
});

describe('famous rivals (rules 30)', () => {
  it('may take the lead again at an arc start, more often the more famous, never without fame', () => {
    const { campaign, state } = playedCampaign();
    const now = { ...state, arc: 1 };
    const back = (fame: number) =>
      Array.from({ length: 300 }, (_, i) => {
        const copy = withRival(now, { fortune: 'behind', fame });
        return !!rivalBack(copy, { ...campaign, seed: `back:${i}` });
      }).filter(Boolean).length;
    expect(back(0)).toBe(0);
    const one = back(1);
    const three = back(3);
    expect(one).toBeGreaterThan(0);
    expect(three).toBeGreaterThan(one);
    // Never certain.
    expect(three).toBeLessThan(300);
    expect(
      rivalBack(
        withRival({ ...now, rules: 29 }, { fortune: 'behind', fame: 3 }),
        campaign,
      ),
    ).toBeUndefined();
  });

  it('wins or is gone more often at the lair when famous', () => {
    const { campaign, state } = playedCampaign();
    const count = (fame: number) => {
      let ahead = 0;
      for (let i = 0; i < 400; i++) {
        const lair = drawLair(
          { ...campaign, seed: `fame:${i}` },
          withRival(state, { fortune: 'ahead', fame }),
          false,
        )!;
        if (lair.outcome === 'won' || lair.outcome === 'late') ahead++;
      }
      return ahead;
    };
    expect(count(3)).toBeGreaterThan(count(0));
  });
});

describe('spared rivals come back (rules 30)', () => {
  const sparedRival = () => {
    const { campaign, state } = playedCampaign();
    const copy = structuredClone(state);
    const member = castOf(campaign, 0)[0];
    copy.revealed.push(`cast:${member.id}`);
    copy.rivals = {
      grievances: {},
      rivalries: { [member.id]: { why: 'hostile', since: 0 } },
      fates: { [member.id]: 'spared' },
    };
    return { campaign, state: copy, member };
  };

  it('may bring a spared rival into a later arc’s cast, keeping their id; never the dead', () => {
    const { campaign, state, member } = sparedRival();
    const back = Array.from({ length: 200 }, (_, i) =>
      returningCast({ ...campaign, seed: `return:${i}` }, state, 1),
    );
    const some = back.filter((c) => c.length);
    expect(some.length).toBeGreaterThan(0);
    expect(some.length).toBeLessThan(200);
    expect(some[0][0].id).toBe(member.id);
    const dead = structuredClone(state);
    dead.rivals!.fates![member.id] = 'dead';
    for (let i = 0; i < 50; i++)
      expect(
        returningCast({ ...campaign, seed: `return:${i}` }, dead, 1),
      ).toEqual([]);
  });

  it('announces a returning rival when the arc begins', () => {
    const { campaign } = secondArc();
    const old = castOf(campaign, 0)[0];
    const changed: Campaign = {
      ...campaign,
      arcs: campaign.arcs.map((a, i) =>
        i === 1 ? { ...a, cast: [...(a.cast ?? []), old] } : a,
      ),
    };
    const state = replay(changed);
    const line = state.history.find((e) => e.announce === 'rival-returns');
    expect(line?.cast).toBe(old.id);
    for (const locale of ['en', 'fr'] as const) {
      const text = String(renderEntry(line!, state, changed, locale));
      expect(text).toContain(old.npc.firstName);
      expect(text).not.toMatch(/[{}]/);
    }
  }, 60_000);
});
