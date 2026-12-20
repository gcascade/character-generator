/** Maintainer feedback: leaving a shop after a rolled scene in its building must not roll the dice again. */
import { shopAfterRoll } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import Campaign from './Campaign';

describe('Campaign page, a shop after a roll', () => {
  afterEach(() => localStorage.clear());

  it('goes back to the town without rolling the dice again', async () => {
    const { campaign } = shopAfterRoll();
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
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    await userEvent.click(
      await screen.findByRole('button', { name: /Back to the town/ }),
    );
    expect(screen.queryByText(/rolls the dice/)).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Where does the company go?' }),
    ).toBeInTheDocument();
  }, 60_000);
});
