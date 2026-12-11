import { describe, expect, it } from 'vitest';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import { brennaThistledown } from '../../test/stubs/Npc.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, replay, startCampaign, startState } from './campaign';
import { CAMPAIGN } from './data';
import { PLOT_RULES } from './campaignPlot';
import fixtures from './__fixtures__/campaigns-pre-020.json';
import { createRandom } from './random';
import {
  CAMPAIGN_PREFIX,
  campaignArcUrl,
  decodeCampaignArc,
  encodeCampaignArc,
} from './share';

/** A campaign played for a number of arcs, choices drawn from a seed. */
const played = (arcs: number, seed = 'link') => {
  let campaign = startCampaign(
    [
      { ...korvusBlackiron, id: 'korvus', portraitId: 'p1' },
      { ...eryndorThorne, id: 'eryndor' },
      { ...eiraKragnir, id: 'eira' },
    ],
    seed,
    undefined,
    undefined,
    [],
    [{ ...brennaThistledown, id: 'npc-brenna' }],
  );
  campaign = { ...campaign, name: 'The long road' };
  let state: CampaignState = startState(campaign);
  const random = createRandom(`${seed}:choices`);
  for (let n = 0; n < 4000 && state.pending && !state.ending; n++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    ({ campaign, state } = choose(campaign, state, random.pick(open).index));
  }
  return { campaign, state };
};

const sameStory = (a: CampaignState, b: CampaignState) => {
  expect(a.history).toEqual(b.history);
  expect(a.members).toEqual(b.members);
  expect(a.attitudes).toEqual(b.attitudes);
  expect(a.pending).toEqual(b.pending);
  expect(a.ending).toEqual(b.ending);
  // Spec 020 stage 5: injuries, debts, favours, standing, rivals and omens come back the same.
  expect(a.marks).toEqual(b.marks);
};

describe('campaign arc links (spec 018 US4)', () => {
  it('replays a decoded arc exactly', async () => {
    const { campaign } = played(3);
    expect(campaign.arcs.length).toBeGreaterThanOrEqual(2);
    const last = campaign.arcs.length - 1;
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, last),
    );
    expect(shared?.arc).toBe(last);
    expect(shared!.campaign.name).toBe('The long road');
    sameStory(replay(shared!.campaign), replay(campaign));
  });

  it('stops at the shared arc', async () => {
    const { campaign } = played(3);
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, 0),
    );
    expect(shared?.arc).toBe(0);
    const state = replay(shared!.campaign);
    expect(state.arc).toBe(0);
    expect(state.pending?.kind).toBe('arcEnd');
    const original: Campaign = {
      ...campaign,
      arcs: campaign.arcs.slice(0, 1),
      choices: [campaign.choices[0].slice(0, -1)],
    };
    sameStory(state, replay(original));
  });

  it('carries the plot rules of each arc (spec 020)', async () => {
    const { campaign } = played(2);
    expect(campaign.arcs.every((a) => a.rules === PLOT_RULES)).toBe(true);
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, campaign.arcs.length - 1),
    );
    expect(shared!.campaign.arcs.map((a) => a.rules)).toEqual(
      campaign.arcs.map((a) => a.rules),
    );
  });

  it('replays the marks of a rules ≥ 5 arc exactly (spec 020 stage 5)', async () => {
    expect(PLOT_RULES).toBeGreaterThanOrEqual(5);
    const marked = (state: CampaignState) => {
      const { injuries, debts, favours, standing, rivals, omens } = state.marks;
      return (
        Object.keys(injuries).length +
        debts.length +
        favours.length +
        Object.keys(standing).length +
        rivals.length +
        omens.length
      );
    };
    // The first seeded campaign that left marks.
    const { campaign } = ['marks', 'marks-1', 'marks-2', 'marks-3', 'marks-4']
      .map((seed) => played(3, seed))
      .find((p) => marked(replay(p.campaign)) > 0)!;
    const state = replay(campaign);
    expect(marked(state)).toBeGreaterThan(0);
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, campaign.arcs.length - 1),
    );
    expect(shared!.campaign.arcs.at(-1)!.rules).toBe(PLOT_RULES);
    sameStory(replay(shared!.campaign), state);
  });

  it('replays arcs begun before the plot as they were told (spec 020)', async () => {
    const old = (fixtures as unknown as { campaign: Campaign }[])[2].campaign;
    expect(old.arcs.every((a) => a.rules === undefined)).toBe(true);
    const last = old.arcs.length - 1;
    const shared = await decodeCampaignArc(await encodeCampaignArc(old, last));
    expect(shared!.campaign.arcs.every((a) => a.rules === undefined)).toBe(
      true,
    );
    sameStory(replay(shared!.campaign), replay(old));
  });

  it('keeps the cast, recruits and saved side characters apart', async () => {
    const { campaign } = played(2);
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, 1),
    );
    const arcs = shared!.campaign.arcs;
    arcs.forEach((arc, i) => {
      const original = campaign.arcs[i];
      expect(arc.cast?.map((c) => [c.id, c.role, c.npc.firstName])).toEqual(
        original.cast?.map((c) => [c.id, c.role, c.npc.firstName]),
      );
      expect(arc.recruits?.map((m) => m.id)).toEqual(
        original.recruits?.map((m) => m.id),
      );
    });
    // Portraits and ids never travel.
    expect(shared!.campaign.company[0].character.portraitId).toBeUndefined();
    expect(shared!.campaign.company[0].character.id).toBeUndefined();
  });

  it('draws unknown villains and goals again from the seed', async () => {
    const { campaign } = played(1);
    const forged: Campaign = {
      ...campaign,
      arcs: [
        { ...campaign.arcs[0], villainId: 'villain-gone', goalId: 'goal-gone' },
      ],
    };
    const shared = await decodeCampaignArc(await encodeCampaignArc(forged, 0));
    const [arc] = shared!.campaign.arcs;
    expect(CAMPAIGN.villains.some((v) => v.id === arc.villainId)).toBe(true);
    expect(CAMPAIGN.goals.some((g) => g.id === arc.goalId)).toBe(true);
  });

  it('refuses truncated and forged links', async () => {
    const { campaign } = played(1);
    const data = await encodeCampaignArc(campaign, 0);
    expect(
      await decodeCampaignArc(data.slice(0, data.length / 2)),
    ).toBeUndefined();
    expect(await decodeCampaignArc('not-a-link')).toBeUndefined();
    expect(await decodeCampaignArc('')).toBeUndefined();
  });

  it('keeps a ten-arc campaign link to a few kilobytes', async () => {
    const { campaign } = played(10, 'ten');
    const url = await campaignArcUrl(
      campaign,
      campaign.arcs.length - 1,
      'https://example.org/app/',
    );
    expect(url).toContain(`campaign#${CAMPAIGN_PREFIX}`);
    expect(url.length).toBeLessThan(12000);
  });
});
