/**
 * Spec 021 stage 3: harsher failures on the page. A toll and a watch night are two cards without odds; a lost item
 * shows on the character sheet and as a lead in the journal, in words; the failure run is never shown.
 */
import {
  costCampaign,
  lostCampaign,
  nightCampaign,
  tollCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import CharacterSheet from '../../components/campaign/characterSheet/CharacterSheet';
import DecisionPanel from '../../components/campaign/decisionPanel/DecisionPanel';
import GameBar from '../../components/campaign/gameBar/GameBar';
import Trail from '../../components/campaign/trail/Trail';
import { failureRun } from '../../content/campaignCosts';
import { questOf } from '../../content/campaignQuest';
import { itemThe, renderDecision } from '../../content/campaignText';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import type {
  Campaign as CampaignData,
  CampaignState,
} from '../../types/campaign';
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

describe('Campaign page, harsher failures (spec 021 stage 3)', () => {
  afterEach(() => localStorage.clear());

  it('offers a toll as two cards, the price on the paying one, no odds', async () => {
    const { campaign, state } = tollCampaign();
    renderPage(campaign);
    const decision = await screen.findByRole('region', {
      name: 'A price to pay',
    });
    const cards = within(decision).getAllByRole('button');
    expect(cards).toHaveLength(2);
    const price = state.pending?.kind === 'toll' ? state.pending.toll.price : 0;
    expect(cards[0].textContent).toContain(`${price} gold`);
    expect(cards[1].textContent).not.toMatch(/\d|%/);
  });

  it('asks the watch night’s question as two cards, without numbers', async () => {
    const { campaign } = nightCampaign();
    renderPage(campaign);
    const decision = await screen.findByRole('region', {
      name: 'In the night',
    });
    const cards = within(decision).getAllByRole('button');
    expect(cards).toHaveLength(2);
    for (const card of cards) expect(card.textContent).not.toMatch(/\d|%/);
  });

  it('shows a lost item on the sheet and as a lead, in words', () => {
    const { campaign, state } = lostCampaign();
    const loss = state.lost.findLast((l) => !l.recovered)!;
    render(
      <LocaleProvider initial="en">
        <CharacterSheet
          campaign={campaign}
          state={state}
          member={loss.member}
          onClose={() => {}}
          onSwitch={() => {}}
        />
      </LocaleProvider>,
    );
    const marks = screen.getByRole('region', { name: 'Bonds and marks' });
    expect(marks.textContent).toMatch(/stolen|broken|left behind|seized/);
    const leads = questOf(campaign, state, 'en').sideQuests;
    expect(leads.map((q) => q.text)).toContain(
      `Recover ${itemThe(loss.item, 'en')}`,
    );
  });

  it('never shows the run of failures (words only)', () => {
    const { campaign, state } = costCampaign();
    const handlers = {
      onJournal: () => {},
      onMap: () => {},
      onCompany: () => {},
      onBack: () => {},
      onRename: () => {},
      onShare: () => {},
      onRetire: () => {},
    };
    const html = (s: CampaignState) => {
      const { asFragment, unmount } = render(
        <LocaleProvider initial="en">
          <Trail quest={questOf(campaign, s, 'en')} />
          <GameBar campaign={campaign} state={s} {...handlers} />
          <DecisionPanel
            decision={renderDecision(s, campaign, 'en')!}
            onChoose={() => {}}
          />
        </LocaleProvider>,
      );
      const holder = document.createElement('div');
      holder.append(asFragment());
      unmount();
      return holder.innerHTML.replace(/-r[\da-z]+/g, '-id');
    };
    // The same moment after a run of successes, then after a run of failures: nothing on the page tells which.
    const withOutcomes = (outcome: 'success' | 'failure') => {
      const copy = structuredClone(state);
      for (const e of copy.log) {
        if (e.kind === 'situation' && e.roll !== undefined) e.outcome = outcome;
      }
      return copy;
    };
    const shorter = withOutcomes('success');
    const longer = withOutcomes('failure');
    expect(failureRun(longer, 'failure')).toBeGreaterThan(
      failureRun(shorter, 'failure'),
    );
    expect(html(longer)).toBe(html(shorter));
  });
});
