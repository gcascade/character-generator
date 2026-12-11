/**
 * Spec 021 stage 1: paced arcs on the page. A cold trail ends the arc in words; the hidden pace (scenes, stale scenes,
 * the scheme's clock) never shows: two states that differ only there render the same.
 */
import { actCampaign, coldCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import GameBar from '../../components/campaign/gameBar/GameBar';
import Trail from '../../components/campaign/trail/Trail';
import { questOf } from '../../content/campaignQuest';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import type { CampaignState } from '../../types/campaign';
import Campaign from './Campaign';

const handlers = {
  onJournal: vi.fn(),
  onMap: vi.fn(),
  onCompany: vi.fn(),
  onBack: vi.fn(),
  onRename: vi.fn(),
  onShare: vi.fn(),
  onRetire: vi.fn(),
};

describe('Campaign page, paced arcs (spec 021 stage 1)', () => {
  afterEach(() => localStorage.clear());

  it('ends an arc whose trail went cold, in words', async () => {
    const { campaign } = coldCampaign();
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    render(
      <MemoryRouter initialEntries={[`/campaign/${campaign.id}`]}>
        <LocaleProvider initial="en">
          <AlertManagerProvider>
            <DataProvider>
              <PartyProvider>
                <ArenaProvider>
                  <CampaignProvider>
                    <Routes>
                      <Route path="/campaign/:id" element={<Campaign />} />
                    </Routes>
                  </CampaignProvider>
                </ArenaProvider>
              </PartyProvider>
            </DataProvider>
          </AlertManagerProvider>
        </LocaleProvider>
      </MemoryRouter>,
    );
    expect(
      (await screen.findAllByText('The trail went cold')).length,
    ).toBeGreaterThan(0);
  });

  it('never shows the hidden pace', () => {
    const { campaign, state } = actCampaign('hunt');
    const variant = (change: (s: CampaignState) => void) => {
      const copy = structuredClone(state);
      change(copy);
      const { asFragment, unmount } = render(
        <>
          <Trail quest={questOf(campaign, copy, 'en')} />
          <GameBar campaign={campaign} state={copy} {...handlers} />
        </>,
      );
      // React's generated ids differ from one render to the next.
      const holder = document.createElement('div');
      holder.append(asFragment());
      const html = holder.innerHTML.replace(/-r[\da-z]+/g, '-id');
      unmount();
      return html;
    };
    const one = variant(() => {});
    const other = variant((s) => {
      s.pace!.scenes += 4;
      s.pace!.stale += 3;
      s.pace!.clock += 2;
      s.pace!.offered = s.pace!.scenes;
    });
    expect(other).toBe(one);
  });
});
