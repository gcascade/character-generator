/**
 * Spec 023 stage 2: a talk by the fire on the page. The member spoken to answers from across the fire (on the left);
 * the replies are cards with their kind and no odds.
 */
import { campTalking, councilTalking } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { characterOf } from '../../content/campaign';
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

describe('Campaign page, talks by the fire (spec 023 stage 2)', () => {
  afterEach(() => localStorage.clear());

  it('shows the member spoken to across the fire, and replies without odds', async () => {
    const { campaign, state } = campTalking();
    renderPage(campaign);
    const decision = renderDecision(state, campaign, 'en')!;
    const other = characterOf(campaign, state.situation!.other!)!;
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    const tale = within(screen.getByRole('region', { name: 'The tale' }));
    const bubbles = tale.getAllByRole('listitem', { hidden: true });
    expect(bubbles.length).toBe(decision.dialogue!.length);
    for (const li of bubbles) {
      expect(li).toHaveTextContent(other.firstName);
      expect(li).toHaveAttribute('data-side', 'left');
    }
    for (const option of decision.options) {
      const card = screen.getByRole('button', {
        name: new RegExp(option.label.slice(1, 20)),
      });
      expect(card.textContent).not.toMatch(/\d+ ?%/);
    }
  });

  it('opens a council on what the member makes of the arc, across the fire', async () => {
    const { campaign, state } = councilTalking();
    renderPage(campaign);
    const decision = renderDecision(state, campaign, 'en')!;
    const remark = decision.dialogue!.at(-1)!;
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    const tale = within(screen.getByRole('region', { name: 'The tale' }));
    const bubbles = tale.getAllByRole('listitem', { hidden: true });
    expect(bubbles.length).toBe(decision.dialogue!.length);
    const last = bubbles.at(-1)!;
    expect(last).toHaveTextContent(remark.text);
    expect(last).toHaveAttribute('data-side', 'left');
  });
});
