import { act, renderHook } from '@testing-library/react';
import React, { ReactNode } from 'react';
import { generateRandomCharacter } from '../content/generate';
import { withSeededRandom } from '../content/random';
import {
  CAMPAIGNS_KEY,
  parseStoredCampaigns,
} from '../content/storedCampaigns';
import { CAMPAIGN_RECORDS_KEY } from '../content/storedCampaignRecords';
import { saveNpcs } from '../content/storedNpc';
import { brennaThistledown } from '../../test/stubs/Npc.stubs';
import useCampaign from '../hooks/useCampaign';
import { CampaignProvider } from './CampaignContext';
import { NpcProvider } from './NpcContext';

const wrapper = ({ children }: { children: ReactNode }) => (
  <CampaignProvider>{children}</CampaignProvider>
);

const company = () =>
  withSeededRandom('context', () => [
    generateRandomCharacter(),
    generateRandomCharacter(),
  ]);

/** Retires the company and plays its last act through (spec 026). */
const playOut = (result: { current: ReturnType<typeof useCampaign> }) => {
  act(() => result.current.retire());
  while (result.current.current!.state.pending)
    act(() => result.current.choose(0));
};

describe('CampaignProvider (spec 018)', () => {
  afterEach(() => localStorage.clear());

  it('starts, plays and keeps a campaign, resumed at the same decision', () => {
    const { result, unmount } = renderHook(useCampaign, { wrapper });
    let id = '';
    act(() => {
      id = result.current.start(company());
    });
    expect(result.current.current?.campaign.id).toBe(id);
    for (let i = 0; i < 3; i++) {
      const option = result.current.current!.state.pending!.options.find(
        (o) => o.available,
      )!;
      act(() => result.current.choose(option.index));
    }
    const { campaign, state } = result.current.current!;
    // The choices kept, not the state's index: a night alone passes without a choice (random seeds meet one).
    expect(campaign.choices.flat()).toHaveLength(3);
    unmount();

    expect(localStorage.getItem(CAMPAIGNS_KEY)).toContain(id);
    const reloaded = renderHook(useCampaign, { wrapper }).result;
    expect(reloaded.current.current).toBeUndefined();
    act(() => reloaded.current.open(id));
    expect(reloaded.current.current!.state).toEqual(state);
  });

  it('lets new campaigns meet what finished ones left, even deleted since (spec 026 stage 2)', () => {
    const { result } = renderHook(useCampaign, { wrapper });
    let first = '';
    act(() => {
      first = result.current.start(company());
    });
    // Nothing is left by a campaign still played.
    const legacyOf = () => {
      act(() => {
        result.current.start(
          withSeededRandom('others', () => [generateRandomCharacter()]),
        );
      });
      return result.current.current!.campaign.arcs[0].legacy ?? [];
    };
    for (let i = 0; i < 5; i++) expect(legacyOf()).toEqual([]);
    act(() => result.current.open(first));
    playOut(result);
    let kept = legacyOf();
    // Drawn by chance: some campaigns meet nothing.
    for (let i = 0; i < 12 && !kept.length; i++) kept = legacyOf();
    expect(kept[0].campaign).toBe(first);
    act(() => result.current.remove(first));
    expect(result.current.current!.campaign.arcs[0].legacy).toEqual(kept);
  });

  it('renames the company and keeps the name (maintainer feedback)', () => {
    const { result, unmount } = renderHook(useCampaign, { wrapper });
    let id = '';
    act(() => {
      id = result.current.start(company());
    });
    act(() => result.current.rename('  The Ashen Lanterns  '));
    expect(result.current.current!.campaign.name).toBe('The Ashen Lanterns');
    unmount();
    const reloaded = renderHook(useCampaign, { wrapper }).result;
    expect(reloaded.current.campaigns.find((c) => c.id === id)!.name).toBe(
      'The Ashen Lanterns',
    );
  });

  it("keeps a saved party's name as the company's", () => {
    const { result } = renderHook(useCampaign, { wrapper });
    act(() => {
      result.current.start(company(), 'party-1', undefined, 'The Iron Hymn');
    });
    expect(result.current.current!.campaign.name).toBe('The Iron Hymn');
    expect(result.current.current!.campaign.partyId).toBe('party-1');
  });

  it('retires, deletes, and ignores unknown ids', () => {
    const { result } = renderHook(useCampaign, { wrapper });
    let id = '';
    act(() => {
      id = result.current.start(company());
    });
    playOut(result);
    expect(result.current.current!.state.ending).toBe('retired');
    expect(result.current.campaigns[0].retired).toBe(true);
    act(() => result.current.open('nope'));
    expect(result.current.current).toBeUndefined();
    act(() => result.current.remove(id));
    expect(result.current.campaigns).toEqual([]);
  });

  it('casts saved side characters, notes their use, and keeps records (stage 5)', () => {
    saveNpcs(
      ['a', 'b', 'c', 'd'].map((id) => ({
        ...brennaThistledown,
        id,
        firstName: `Saved-${id}`,
      })),
    );
    const withNpcs = ({ children }: { children: ReactNode }) => (
      <NpcProvider>
        <CampaignProvider>{children}</CampaignProvider>
      </NpcProvider>
    );
    const { result, unmount } = renderHook(useCampaign, { wrapper: withNpcs });
    const members = company().map((c, i) => ({ ...c, id: `saved-${i}` }));
    let id = '';
    act(() => {
      id = result.current.start(members);
    });
    const cast = result.current.current!.campaign.arcs[0].cast!;
    const fromCollection = cast.filter((c) => c.sourceId);
    expect(fromCollection.length).toBeGreaterThan(0);
    expect(fromCollection.length).toBeLessThanOrEqual(cast.length / 2);
    playOut(result);
    expect(result.current.recordOf('saved-0')?.arcs).toBe(1);
    unmount();
    const stored = parseStoredCampaigns(localStorage.getItem(CAMPAIGNS_KEY));
    for (const c of fromCollection) {
      expect(stored.npcUse[c.sourceId!]).toEqual([`${id}:0`]);
    }
    expect(localStorage.getItem(CAMPAIGN_RECORDS_KEY)).toContain('saved-0');
    // Deleting the campaign forgets its use.
    const again = renderHook(useCampaign, { wrapper: withNpcs }).result;
    act(() => again.current.remove(id));
    expect(again.current.recordOf('saved-0')?.arcs).toBe(1);
  });

  it('throws without a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(useCampaign)).toThrow(
      'useCampaign must be used within a CampaignProvider',
    );
  });
});
