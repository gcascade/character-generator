import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import type { CampaignState } from '../types/campaign';
import { arcOf, startCampaign, startState } from './campaign';
import {
  CAMPAIGN_RECORDS_KEY,
  addCampaign,
  emptyCampaignRecords,
  parseCampaignRecords,
  saveCampaignRecords,
} from './storedCampaignRecords';

// Korvus and Eryndor are saved; Eira is not.
const campaign = startCampaign(
  [
    { ...korvusBlackiron, id: 'saved-korvus' },
    { ...eryndorThorne, id: 'saved-eryndor' },
    eiraKragnir,
  ],
  'records',
);

const withEnds = (
  ends: CampaignState['arcEnds'],
  change: Partial<CampaignState> = {},
): CampaignState => ({ ...startState(campaign), arcEnds: ends, ...change });

const victory = (arc: number, free = ['m1', 'm2', 'm3']) => ({
  arc,
  ending: 'victory' as const,
  free,
  present: ['m1', 'm2', 'm3'],
  wounds: { m1: ['leg' as const] },
});

describe('campaign records (spec 018 FR-018)', () => {
  it('counts each arc end once, for saved characters only', () => {
    const state = withEnds([victory(0)]);
    const once = addCampaign(emptyCampaignRecords(), campaign, state);
    const bane = `bane:${arcOf(campaign, 0).villainId}`;
    expect(once.records['saved-korvus']).toEqual({
      arcs: 1,
      won: 1,
      titles: [bane],
      scars: ['leg'],
    });
    expect(once.records['saved-eryndor'].scars).toEqual([]);
    expect(Object.keys(once.records)).toHaveLength(2);
    // The same state again (a reload, a replay) changes nothing.
    expect(addCampaign(once, campaign, state)).toBe(once);
    // A second arc counts.
    const twice = addCampaign(
      once,
      campaign,
      withEnds([victory(0), victory(1)]),
    );
    expect(twice.records['saved-korvus'].arcs).toBe(2);
    expect(twice.records['saved-korvus'].titles).toHaveLength(
      arcOf(campaign, 1).villainId === arcOf(campaign, 0).villainId ? 1 : 2,
    );
  });

  it('gives lastStanding to the only free member of a victory, and veteran at five arcs', () => {
    const ends = [0, 1, 2, 3, 4].map((arc) =>
      arc === 4
        ? victory(arc, ['m2'])
        : { ...victory(arc), ending: 'defeat' as const },
    );
    const next = addCampaign(emptyCampaignRecords(), campaign, withEnds(ends));
    expect(next.records['saved-eryndor'].titles).toContain('lastStanding');
    expect(next.records['saved-eryndor'].titles).toContain('veteran');
    expect(next.records['saved-korvus'].titles).toEqual(['veteran']);
    expect(next.records['saved-korvus'].won).toBe(0);
  });

  it('remembers where a saved character fell', () => {
    const place = { kind: 'forest' as const, name: 2 };
    const next = addCampaign(
      emptyCampaignRecords(),
      campaign,
      withEnds([], {
        fallen: { m1: { arc: 0, place }, m3: { arc: 0, place } },
      }),
    );
    expect(next.records['saved-korvus'].fell).toEqual({
      name: campaign.name,
      goalId: arcOf(campaign, 0).goalId,
      place,
    });
    expect(next.records['saved-korvus'].arcs).toBe(0);
    expect(Object.keys(next.records)).toEqual(['saved-korvus']);
  });

  it('counts the last arc of a campaign that ends mid-arc', () => {
    const base = startState(campaign);
    const next = addCampaign(emptyCampaignRecords(), campaign, {
      ...base,
      ending: 'retired',
    });
    expect(next.records['saved-korvus'].arcs).toBe(1);
  });

  it('saves and parses, dropping broken records and unknown scars', () => {
    const records = addCampaign(
      emptyCampaignRecords(),
      campaign,
      withEnds([victory(0)]),
    );
    saveCampaignRecords(records);
    expect(
      parseCampaignRecords(localStorage.getItem(CAMPAIGN_RECORDS_KEY)),
    ).toEqual(records);
    const raw = JSON.stringify({
      version: 1,
      counted: ['x:0'],
      records: {
        good: {
          arcs: 2,
          won: 1,
          titles: ['veteran', 'veteran'],
          scars: ['leg', 'tail'],
        },
        broken: 'nope',
        partial: { arcs: -3, won: 1, titles: 'no', scars: [] },
      },
    });
    const parsed = parseCampaignRecords(raw);
    expect(parsed.records.good).toEqual({
      arcs: 2,
      won: 1,
      titles: ['veteran'],
      scars: ['leg'],
    });
    expect(parsed.records.broken).toBeUndefined();
    expect(parsed.records.partial).toEqual({
      arcs: 0,
      won: 1,
      titles: [],
      scars: [],
    });
    expect(parsed.counted).toEqual(['x:0']);
    expect(parseCampaignRecords('{oops')).toEqual(emptyCampaignRecords());
    expect(parseCampaignRecords(null)).toEqual(emptyCampaignRecords());
  });
});
