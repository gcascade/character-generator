/**
 * Spec 022 stage 2: a conversation on the page. Replies are cards with their kind and no odds; a reply that asks no roll
 * shows as the company's bubble, then how it landed.
 */
import { talkPlayed } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { renderDecision } from '../../content/campaignText';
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

describe('Campaign page, conversations (spec 022 stage 2)', () => {
  afterEach(() => localStorage.clear());

  it('offers replies as cards, then shows the reply said as a bubble', async () => {
    const { campaign, state } = talkPlayed();
    renderPage(campaign);
    const decision = renderDecision(state, campaign, 'en')!;
    const flatter = decision.options.find((o) => o.id === 't-flatter')!;
    const showAll = await screen.findByRole('button', {
      name: 'Show the whole text',
    });
    await userEvent.click(showAll);
    const card = await screen.findByRole('button', {
      name: new RegExp(flatter.label.slice(1, 20)),
    });
    for (const option of decision.options) {
      const other = screen.getByRole('button', {
        name: new RegExp(option.label.slice(1, 20)),
      });
      expect(other.textContent).not.toMatch(/\d+ ?%/);
    }
    expect(card.textContent).toContain('Flatter');
    await userEvent.click(card);
    expect((await screen.findAllByText(flatter.label)).length).toBeGreaterThan(
      0,
    );
  });
});
