/** Spec 028: a written story on the page: reasons on the roads, sources in the journal. */
import { storyCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { questOf } from '../../content/campaignQuest';
import { leadLine } from '../../content/campaignTextStory';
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

describe('Campaign page, a written story (spec 028)', () => {
  afterEach(() => localStorage.clear());

  it.each(['en', 'fr'] as const)(
    'says why to take each road, in %s',
    async (locale) => {
      const { campaign, state } = storyCampaign(
        (s) => s.pending?.kind === 'crossroads',
        'road:1',
      );
      renderPage([campaign], locale);
      await screen.findAllByRole('button');
      const leads = state.pending!.options.filter((o) => o.lead);
      expect(leads.length).toBeGreaterThan(1);
      for (const o of leads)
        expect(
          screen.getAllByText(leadLine(state, campaign, o.lead!, locale)!, {
            exact: false,
          }).length,
          o.lead,
        ).toBeGreaterThan(0);
    },
  );

  it('says in the journal where each clue came from', async () => {
    const { campaign, state } = storyCampaign(
      (s) =>
        (s.cluesFound?.[0]?.length ?? 0) >= 2 &&
        s.pending?.kind === 'situation',
      'clues',
    );
    renderPage([campaign]);
    await userEvent.click(
      await screen.findByRole('button', { name: /^Journal/ }),
    );
    const found = questOf(campaign, state, 'en').clues.filter((c) => c.found);
    expect(found.length).toBeGreaterThanOrEqual(2);
    for (const clue of found)
      expect(await screen.findByText(clue.source!)).toBeVisible();
    // The story's roads are its own quest's, not side leads.
    expect(screen.getByRole('heading', { name: 'Leads' })).toBeVisible();
  });
});
