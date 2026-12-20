/** Spec 024 stage 2: introduction cards on the page, once per person, after the tale is told. */
import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { villainOf } from '../../content/campaignText';
import { pendingBeats } from '../../content/campaignBeats';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import type { Campaign as CampaignData } from '../../types/campaign';
import Campaign from './Campaign';

const renderPage = (campaign: CampaignData) => {
  saveCampaigns({ campaigns: [campaign], npcUse: {} });
  return render(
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
};

describe('Campaign page, introductions (spec 024 stage 2)', () => {
  afterEach(() => localStorage.clear());

  it('tells the scene with a member’s reaction or its stake (spec 024 stage 3)', async () => {
    const { campaign, state } = playedCampaign(0);
    const beats = pendingBeats(campaign, state, 'en');
    const lines = [beats.reaction, beats.stake].filter(
      (line): line is string => !!line,
    );
    expect(lines.length).toBeGreaterThan(0);
    renderPage(campaign);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Show the whole text' }),
    );
    for (const line of lines)
      expect(
        screen.getAllByText(line, { exact: false }).length,
      ).toBeGreaterThan(0);
  });

  it('introduces the adversary at the start, once the tale is told, and not again after a choice', async () => {
    const { campaign } = playedCampaign(0);
    renderPage(campaign);
    const name = villainOf(campaign, 0, 'en').name;
    expect(screen.queryByRole('region', { name })).not.toBeInTheDocument();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Show the whole text' }),
    );
    expect(await screen.findByRole('region', { name })).toHaveAttribute(
      'data-intro',
      'villain',
    );
    const panel = screen.getByRole('region', {
      name: 'What does the company do?',
    });
    await userEvent.click(within(panel).getAllByRole('button')[0]);
    // The dice (if any), then the next scene told at once.
    for (let i = 0; i < 2; i++) {
      const next = await screen.findByRole('button', {
        name: /^(Skip|Show the whole text)$/,
      });
      const done = next.textContent === 'Show the whole text';
      await userEvent.click(next);
      if (done) break;
    }
    expect(screen.queryByRole('region', { name })).not.toBeInTheDocument();
  });
});
