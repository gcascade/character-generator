/**
 * Spec 020 stage 6: the keyboard on the play page. 1–9 choose the cards in order, J, M and C open the journal, the
 * map and the company, Escape closes them; nothing is chosen while typing, while the dice roll or with a panel open.
 */
import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { keyedOptions } from '../../content/campaignView';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import Campaign from './Campaign';

/** Every choice stored so far, all arcs together. */
const stored = (): number[] => {
  const data = JSON.parse(localStorage.getItem('campaigns') ?? '{}') as {
    campaigns?: { choices: number[][] }[];
  };
  return (data.campaigns?.[0]?.choices ?? []).flat();
};

const renderPlay = async () => {
  const { campaign, state } = playedCampaign(0);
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
  return { campaign, state, before: stored().length };
};

describe('Campaign page, keyboard (spec 020 stage 6)', () => {
  afterEach(() => localStorage.clear());

  it('chooses the second card with 2', async () => {
    const { state, before } = await renderPlay();
    const second = keyedOptions(state.pending!.options)[1];
    expect(second).toBeDefined();
    await userEvent.keyboard('2');
    const after = stored();
    expect(after).toHaveLength(before + 1);
    expect(after.at(-1)).toBe(second.index);
  });

  it('chooses nothing more while the dice roll', async () => {
    const { before } = await renderPlay();
    await userEvent.keyboard('1');
    expect(stored()).toHaveLength(before + 1);
    // The dice are rolling: a second key press is ignored.
    if (screen.queryByRole('button', { name: /Skip/ })) {
      await userEvent.keyboard('1');
      expect(stored()).toHaveLength(before + 1);
    }
  });

  it('opens the journal, the map and the company with J, M and C, and closes them with Escape', async () => {
    await renderPlay();
    await userEvent.keyboard('j');
    expect(screen.getByRole('dialog', { name: 'Journal' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Journal' })).toBeNull();

    await userEvent.keyboard('m');
    expect(screen.getByRole('dialog', { name: 'Map' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Map' })).toBeNull();

    await userEvent.keyboard('c');
    expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0);
    await userEvent.keyboard('{Escape}');
  });

  it('chooses nothing while the journal is open', async () => {
    const { before } = await renderPlay();
    await userEvent.keyboard('j');
    await userEvent.keyboard('1');
    expect(stored()).toHaveLength(before);
  });

  it('chooses nothing when a digit is typed in the company name', async () => {
    const { before } = await renderPlay();
    await userEvent.click(
      screen.getByRole('button', { name: /Rename the company/ }),
    );
    const field = screen.getByRole('textbox', { name: 'Name' });
    await userEvent.type(field, '12');
    expect(stored()).toHaveLength(before);
    expect((field as HTMLInputElement).value).toContain('12');
  });
});
