import { PLOT_RULES } from './campaignPlot';
import { onward } from '../../test/stubs/Campaign.stubs';
import { generateRandomCharacter } from './generate';
import { withSeededRandom } from './random';
import { choose, drawArc, replay, startCampaign, startState } from './campaign';
import {
  CAMPAIGNS_KEY,
  MAX_CAMPAIGNS,
  parseStoredCampaigns,
  saveCampaigns,
} from './storedCampaigns';

const played = () => {
  const company = withSeededRandom('stored', () => [
    generateRandomCharacter(),
    generateRandomCharacter(),
  ]);
  let campaign = startCampaign(company, 'stored');
  let state = startState(campaign);
  for (let i = 0; i < 6; i++) {
    const option = onward(state.pending!.options);
    ({ campaign, state } = choose(campaign, state, option.index));
  }
  return { campaign, state };
};

describe('stored campaigns (spec 018)', () => {
  afterEach(() => localStorage.clear());

  it('keeps campaigns through a save and a reload, at the same decision', () => {
    const { campaign, state } = played();
    saveCampaigns({ campaigns: [campaign], npcUse: { npc: [campaign.id] } });
    const loaded = parseStoredCampaigns(localStorage.getItem(CAMPAIGNS_KEY));
    expect(loaded.campaigns).toEqual([JSON.parse(JSON.stringify(campaign))]);
    expect(loaded.npcUse).toEqual({ npc: [campaign.id] });
    expect(replay(loaded.campaigns[0])).toEqual(state);
  });

  it('drops invalid campaigns and reads nothing from broken data', () => {
    const { campaign } = played();
    const raw = JSON.stringify({
      version: 1,
      campaigns: [
        campaign,
        { ...campaign, id: 'empty', company: [] },
        {
          ...campaign,
          id: 'twins',
          company: [campaign.company[0], campaign.company[0]],
        },
        { ...campaign, id: 'odd', choices: [[-1]] },
        'nonsense',
      ],
    });
    const loaded = parseStoredCampaigns(raw);
    expect(loaded.campaigns.map((c) => c.id)).toEqual([campaign.id]);
    expect(loaded.npcUse).toEqual({});
    expect(parseStoredCampaigns('{').campaigns).toEqual([]);
    expect(
      parseStoredCampaigns(JSON.stringify({ version: 2, campaigns: [] }))
        .campaigns,
    ).toEqual([]);
    expect(parseStoredCampaigns(null).campaigns).toEqual([]);
  });

  it('repairs unknown villains and goals from the seed', () => {
    const { campaign } = played();
    const raw = JSON.stringify({
      version: 1,
      campaigns: [
        { ...campaign, arcs: [{ villainId: 'gone', goalId: 'gone' }] },
      ],
    });
    const [repaired] = parseStoredCampaigns(raw).campaigns;
    // An arc stored without plot rules was begun before spec 020: it keeps none and gets the old draw.
    expect(repaired.arcs[0].rules).toBeUndefined();
    expect(repaired.arcs[0]).toMatchObject(drawArc(campaign.seed, 0, []));
    expect(
      startCampaign(
        campaign.company.map((m) => m.character),
        campaign.seed,
      ).arcs[0].rules,
    ).toBe(PLOT_RULES);
  });

  it('keeps plot rules, clamps newer ones and drops invalid ones (spec 020)', () => {
    const { campaign } = played();
    const withRules = (rules: unknown) =>
      parseStoredCampaigns(
        JSON.stringify({
          version: 1,
          campaigns: [{ ...campaign, arcs: [{ ...campaign.arcs[0], rules }] }],
        }),
      ).campaigns[0].arcs[0].rules;
    expect(withRules(1)).toBe(1);
    // Spec 020 stage 5: arcs with marks keep their rules.
    expect(withRules(5)).toBe(5);
    // Spec 021 stage 1: arcs with a pace keep their rules.
    expect(withRules(6)).toBe(6);
    expect(withRules(PLOT_RULES + 7)).toBe(PLOT_RULES);
    expect(withRules(0)).toBeUndefined();
    expect(withRules(-1)).toBeUndefined();
    expect(withRules(1.5)).toBeUndefined();
    expect(withRules('2')).toBeUndefined();
    expect(withRules(undefined)).toBeUndefined();
  });

  it(`keeps at most ${MAX_CAMPAIGNS} campaigns`, () => {
    const { campaign } = played();
    const many = Array.from({ length: MAX_CAMPAIGNS + 5 }, (_, i) => ({
      ...campaign,
      id: `c${i}`,
    }));
    saveCampaigns({ campaigns: many, npcUse: {} });
    expect(
      parseStoredCampaigns(localStorage.getItem(CAMPAIGNS_KEY)).campaigns,
    ).toHaveLength(MAX_CAMPAIGNS);
  });
});
