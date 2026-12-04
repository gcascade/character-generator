import { onward } from '../../test/stubs/Campaign.stubs';
import { korvusBlackiron } from '@Test/stubs/Character.stubs';
import { generateRandomCharacter } from './generate';
import { withSeededRandom } from './random';
import { choose, replay, startCampaign, startState } from './campaign';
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
    expect(repaired.arcs[0]).toEqual(
      startCampaign([korvusBlackiron], campaign.seed).arcs[0],
    );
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
