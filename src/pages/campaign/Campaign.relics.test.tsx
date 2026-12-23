/** Spec 027 stage 3: the choice about a relic on the page. */
import { relicCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CAMPAIGN_TEXTS } from '../../content/data';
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

describe('Campaign page, a relic to choose for (spec 027 stage 3)', () => {
  afterEach(() => localStorage.clear());

  it.each(['en', 'fr'] as const)(
    'offers four choices alike, without a roll nor a word on which is best (%s)',
    async (locale) => {
      const { campaign, state } = relicCampaign('choice');
      renderPage([campaign], locale);
      const skip = await screen.findByRole('button', {
        name:
          locale === 'en' ? 'Show the whole text' : 'Afficher tout le texte',
      });
      await userEvent.click(skip);
      const { options } =
        CAMPAIGN_TEXTS[locale].situations[state.situation!.id].nodes.start;
      const the = CAMPAIGN_TEXTS[locale].relics[state.situation!.relic!].the;
      const cards = Object.values(options).map((text) =>
        screen.getByRole('button', {
          name: (name) => name.includes(text.replaceAll('{theRelic}', the)),
        }),
      );
      expect(cards).toHaveLength(4);
      for (const card of cards) {
        expect(card).toBeEnabled();
        expect(card.textContent).not.toMatch(/\d|%/);
      }
    },
  );
});
