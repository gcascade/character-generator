/** Spec 026 stage 2: a trace of a finished campaign on the page. */
import { earlierCampaign, traceCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { replay } from '../../content/campaign';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import type { Campaign as CampaignData } from '../../types/campaign';
import Campaign from './Campaign';

const renderPage = (campaigns: CampaignData[], locale: 'en' | 'fr' = 'en') => {
  saveCampaigns({ campaigns, npcUse: {} });
  return render(
    <MemoryRouter initialEntries={[`/campaign/${campaigns[0].id}`]}>
      <LocaleProvider initial={locale}>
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

describe('Campaign page, traces of earlier companies (spec 026 stage 2)', () => {
  afterEach(() => localStorage.clear());

  it('meets a former member: named, introduced, with a way to their story', async () => {
    const { campaign, state } = traceCampaign('veteran');
    const name = state.situation!.trace!;
    expect(name).toBe('t0-1');
    const member = campaign.arcs[0].legacy![0].member!;
    renderPage([campaign, earlierCampaign()]);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Show the whole text' }),
    );
    const card = await screen.findByRole('region', {
      name: new RegExp(member.firstName),
    });
    expect(within(card).getByText('From an earlier company')).toBeVisible();
    const links = screen.getAllByRole('link', {
      name: 'An earlier company: The Amber Lanterns. Read its story',
    });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links)
      expect(link).toHaveAttribute('href', '/campaign/earlier');
  });

  it('plays on the same once the finished campaign is deleted, without a link', async () => {
    const { campaign, state } = traceCampaign('grave');
    renderPage([campaign], 'fr');
    expect(
      (
        await screen.findAllByText(
          /^Une ancienne compagnie\s: The Amber Lanterns$/,
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole('link', { name: /Lire son histoire/ }),
    ).not.toBeInTheDocument();
    expect(replay(campaign).history).toEqual(state.history);
  });
});
