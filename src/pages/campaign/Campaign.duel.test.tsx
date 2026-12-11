/**
 * Spec 021 stage 2: the duel on the page. The fight is told in words only (SC-009): two states whose resolves differ
 * within the same words render the same. A bargain shows two cards; a fled adversary ends the arc in words, also in
 * the chronicle.
 */
import {
  bargainCampaign,
  duelCampaign,
  fledCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import DecisionPanel from '../../components/campaign/decisionPanel/DecisionPanel';
import GameBar from '../../components/campaign/gameBar/GameBar';
import Trail from '../../components/campaign/trail/Trail';
import { chronicleOf, chronicleText } from '../../content/campaignChronicle';
import { fightWords } from '../../content/campaignDuel';
import { questOf } from '../../content/campaignQuest';
import { renderDecision } from '../../content/campaignText';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import type { Campaign as CampaignData } from '../../types/campaign';
import type { CampaignState } from '../../types/campaign';
import Campaign from './Campaign';

const handlers = {
  onJournal: vi.fn(),
  onMap: vi.fn(),
  onCompany: vi.fn(),
  onBack: vi.fn(),
  onRename: vi.fn(),
  onShare: vi.fn(),
  onRetire: vi.fn(),
};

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

describe('Campaign page, the duel (spec 021 stage 2)', () => {
  afterEach(() => localStorage.clear());

  it('never shows the resolves: words only, the same within a word', () => {
    const { campaign, state } = duelCampaign();
    const variant = (change: (s: CampaignState) => void) => {
      const copy = structuredClone(state);
      change(copy);
      const decision = renderDecision(copy, campaign, 'en')!;
      const { asFragment, unmount } = render(
        <>
          <Trail quest={questOf(campaign, copy, 'en')} />
          <GameBar campaign={campaign} state={copy} {...handlers} />
          <DecisionPanel decision={decision} onChoose={() => {}} />
        </>,
      );
      const holder = document.createElement('div');
      holder.append(asFragment());
      const html = holder.innerHTML.replace(/-r[\da-z]+/g, '-id');
      unmount();
      return html;
    };
    const one = variant(() => {});
    const other = variant((s) => {
      const duel = s.duel!;
      const words = fightWords(duel);
      // A resolve nudged by one, if the words stay the same.
      for (const by of [1, -1]) {
        const moved = { ...duel, foe: duel.foe + by };
        if (JSON.stringify(fightWords(moved)) === JSON.stringify(words)) {
          s.duel = moved;
          break;
        }
      }
    });
    expect(other).toBe(one);
    const panel = document.createElement('div');
    panel.innerHTML = one;
    // Accessible names are computed inside the document.
    document.body.append(panel);
    const fight = within(panel).getByRole('region', { name: 'The fight' });
    expect(fight.textContent).not.toMatch(/\d/);
    panel.remove();
  });

  it('offers a bargain as two cards', async () => {
    const { campaign } = bargainCampaign();
    renderPage(campaign);
    const decision = await screen.findByRole('region', { name: 'A bargain' });
    expect(
      within(decision).getByText('Refuse and fight on'),
    ).toBeInTheDocument();
    expect(
      within(decision).getByText('Accept the bargain'),
    ).toBeInTheDocument();
  });

  it('ends an arc whose adversary fled, in words, also in the chronicle', async () => {
    const { campaign, state } = fledCampaign();
    renderPage(campaign);
    expect(
      (await screen.findAllByText('The adversary fled the fight')).length,
    ).toBeGreaterThan(0);
    const text = chronicleText(chronicleOf(campaign, state, 'en'));
    expect(text).toContain('The adversary fled the fight');
    expect(text).not.toMatch(/\{\w+\}/);
  });
});
