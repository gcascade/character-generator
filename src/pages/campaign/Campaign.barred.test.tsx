/**
 * Spec 020 stage 5: a town that barred the company, as arcs before graded rules told it (rules 11: graded rules shut
 * doors one by one, by chance, never a whole town at a set count). Being barred takes two bad turns in the same town,
 * which seeded play rarely reaches, so this file mocks every town's standing as barred (engine and page alike).
 */
import { townPlayed } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { placeName } from '../../content/campaignText';
import { CAMPAIGN_TEXTS } from '../../content/data';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import Campaign from './Campaign';

vi.mock('../../content/campaignMarks', async (original) => {
  const actual = await original<typeof import('../../content/campaignMarks')>();
  return {
    ...actual,
    standingOf: (
      ...args: Parameters<typeof actual.standingOf>
    ): ReturnType<typeof actual.standingOf> =>
      args[1].kind === 'town' ? 'barred' : actual.standingOf(...args),
  };
});

describe('Campaign page, barred town (spec 020 stage 5)', () => {
  afterEach(() => localStorage.clear());

  it('is turned away: the header says so in words, the tale tells why, every building refuses', async () => {
    const { campaign, state } = townPlayed(11);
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
    expect(screen.getAllByText('Barred').length).toBeGreaterThan(0);
    const name = placeName(state.town!.place, 'en').toLowerCase();
    const tale = screen
      .getByRole('region', { name: 'The tale' })
      .textContent!.toLowerCase();
    expect(
      CAMPAIGN_TEXTS.en.standing.refused.some((line) =>
        tale.includes(line.toLowerCase().replaceAll('{place}', name)),
      ),
    ).toBe(true);
    // Every building refuses and says why; the way out stays open.
    const buildings = state.pending!.options.filter((o) => o.building);
    expect(buildings.length).toBeGreaterThan(0);
    for (const option of buildings) {
      expect(option.available).toBe(false);
      expect(option.reason).toBe('barred');
    }
    expect(
      screen.getAllByText(/This town has barred the company/).length,
    ).toBeGreaterThan(0);
  });
});
