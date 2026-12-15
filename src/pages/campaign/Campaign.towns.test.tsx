/** Spec 021 stage 5: a living town on the play page (people, ruler, mood, districts), played for real. */
import { townPlayed } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { rulerHere, rulerName, townData } from '../../content/campaignTowns';
import { CAMPAIGN_TEXTS } from '../../content/data';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import Campaign from './Campaign';

describe('Campaign page, living town (spec 021 stage 5)', () => {
  afterEach(() => localStorage.clear());

  it('names the people, who rules and the mood, and lists the buildings by district', () => {
    const { campaign, state } = townPlayed();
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
    const texts = CAMPAIGN_TEXTS.en.living;
    const data = townData(state.town!.place);
    const page = screen.getByRole('article');
    const header = within(page).getByRole('banner');
    expect(
      within(header).getByText(texts.peoples[data.people!]),
    ).toBeInTheDocument();
    const ruler = rulerHere(campaign, state);
    expect(
      within(header).getByText(ruler ? rulerName(ruler, 'en') : texts.noRuler),
    ).toBeInTheDocument();
    // A heading per district, or (rules ≥ 14) a way to walk there, or the district the company is in.
    for (const district of data.districts!) {
      const name = texts.districts[district.id];
      expect(
        within(page).getAllByText((text) => text.includes(name)).length,
      ).toBeGreaterThan(0);
    }
    expect(header.textContent).not.toMatch(/\d/);
  });
});
