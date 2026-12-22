/** Spec 026 stage 1: the last act and the epilogue on the play page. */
import { AlertManagerProvider } from '@Contexts/AlertManagerContext';
import { ArenaProvider } from '@Contexts/ArenaContext';
import { CampaignProvider } from '@Contexts/CampaignContext';
import { DataProvider } from '@Contexts/DataContext';
import { PartyProvider } from '@Contexts/PartyContext';
import {
  closingCampaign,
  fateCampaign,
  finishedCampaign,
} from '@Test/stubs/Campaign.stubs';
import type { Campaign as CampaignData } from '@Types/campaign';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { epilogueChapters } from '../../content/campaignEpilogue';
import { saveCampaigns } from '../../content/storedCampaigns';
import Campaign from './Campaign';

const renderPage = (campaign: CampaignData) => {
  saveCampaigns({ campaigns: [campaign], npcUse: {} });
  return render(
    <MemoryRouter initialEntries={[`/campaign/${campaign.id}`]}>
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
    </MemoryRouter>,
  );
};

const showAll = async () => {
  const button = screen.queryByRole('button', { name: 'Show the whole text' });
  if (button) await userEvent.click(button);
};

const cards = (name: string) =>
  within(screen.getByRole('region', { name })).getAllByRole('button');

const epilogue = () =>
  screen.queryByRole('region', { name: 'What became of them' });

describe('the last act on the page (spec 026)', () => {
  afterEach(() => localStorage.clear());

  it('asks before ending at an arc end, and lets one go back', async () => {
    const { campaign } = fateCampaign('escaped');
    renderPage(campaign);
    await showAll();
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Not yet' }));
    expect(
      screen.getByRole('button', { name: 'Set out again' }),
    ).toBeInTheDocument();
    // The keys move the story on, they never end it.
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire for good' }),
    );
    await showAll();
    expect(screen.queryByText('The company has retired')).toBeNull();
    expect(cards('What does the company do?').length).toBeGreaterThan(1);
  });

  it('plays the farewell, then its two choices, and only then the epilogue', async () => {
    const { campaign } = closingCampaign('farewell', 30);
    renderPage(campaign);
    await showAll();
    expect(epilogue()).toBeNull();
    // Nothing left to retire once the last evening has begun.
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(
      screen.queryByRole('button', { name: 'Retire the company' }),
    ).toBeNull();
    await userEvent.keyboard('{Escape}');
    const seen: string[] = [];
    for (let n = 0; n < 4 && !epilogue(); n++) {
      await showAll();
      const panel = screen.getByRole('region', {
        name: /What does the company do|What becomes of all this|Where does the road end/,
      });
      seen.push(panel.textContent!);
      expect(epilogue()).toBeNull();
      await userEvent.click(within(panel).getAllByRole('button')[0]);
      // No dice in the last act.
      expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
      await showAll();
    }
    expect(seen.at(-2)).toContain('What becomes of all this?');
    expect(seen.at(-1)).toContain('Where does the road end?');
    expect(epilogue()).toBeInTheDocument();
    expect(screen.getByText('The company has retired')).toBeInTheDocument();
    // Spec 026 stage 3: once the epilogue is read, the campaign becomes a book.
    await userEvent.click(
      screen.getByRole('button', { name: 'Close the book' }),
    );
    expect(screen.getByText('A finished campaign')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Epilogue' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(epilogue()).toBeInTheDocument();
  });

  it('opens a finished campaign on its epilogue, chapter by chapter', async () => {
    const { campaign, state } = finishedCampaign(20);
    renderPage(campaign);
    // A book at once: no tale typed again, no game bar, nothing left to choose.
    expect(await screen.findByText('A finished campaign')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Close the book' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Journal/ })).toBeNull();
    for (const chapter of epilogueChapters(campaign, state, 'en'))
      for (const p of chapter.paragraphs)
        expect(within(epilogue()!).getByText(p.text)).toBeInTheDocument();
  });
});
