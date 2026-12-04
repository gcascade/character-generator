import { act, renderHook } from '@testing-library/react';
import React, { ReactNode } from 'react';
import { generateRandomCharacter } from '../content/generate';
import { withSeededRandom } from '../content/random';
import { CAMPAIGNS_KEY } from '../content/storedCampaigns';
import useCampaign from '../hooks/useCampaign';
import { CampaignProvider } from './CampaignContext';

const wrapper = ({ children }: { children: ReactNode }) => (
  <CampaignProvider>{children}</CampaignProvider>
);

const company = () =>
  withSeededRandom('context', () => [
    generateRandomCharacter(),
    generateRandomCharacter(),
  ]);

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
    const state = result.current.current!.state;
    expect(state.index).toBe(3);
    unmount();

    expect(localStorage.getItem(CAMPAIGNS_KEY)).toContain(id);
    const reloaded = renderHook(useCampaign, { wrapper }).result;
    expect(reloaded.current.current).toBeUndefined();
    act(() => reloaded.current.open(id));
    expect(reloaded.current.current!.state).toEqual(state);
  });

  it('retires, deletes, and ignores unknown ids', () => {
    const { result } = renderHook(useCampaign, { wrapper });
    let id = '';
    act(() => {
      id = result.current.start(company());
    });
    act(() => result.current.retire());
    expect(result.current.current!.state.ending).toBe('retired');
    expect(result.current.campaigns[0].retired).toBe(true);
    act(() => result.current.open('nope'));
    expect(result.current.current).toBeUndefined();
    act(() => result.current.remove(id));
    expect(result.current.campaigns).toEqual([]);
  });

  it('throws without a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(useCampaign)).toThrow(
      'useCampaign must be used within a CampaignProvider',
    );
  });
});
