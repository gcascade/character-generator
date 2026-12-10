/**
 * Spec 020 stage 6: where things sit on the play page. On a desktop the choices live in the main column, the party
 * frames and the minimap in the side column; on a phone a tab bar holds the sections and the page leaves room for it.
 * Opening a panel never takes the choices away.
 */
import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { saveCampaigns } from '../../content/storedCampaigns';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider } from '../../i18n';
import Campaign from './Campaign';

const renderPlay = async () => {
  const { campaign } = playedCampaign(0);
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
};

/** The first choice card: the one played with key 1. */
const firstCard = () =>
  screen
    .getAllByRole('button')
    .find((b) => b.getAttribute('aria-keyshortcuts') === '1')!;

const regionOf = (element: Element) =>
  // eslint-disable-next-line testing-library/no-node-access
  element.closest('[data-region]')?.getAttribute('data-region');

/** A phone: every max-width query matches (MUI's `down('sm')`). */
const phone = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));

describe('Campaign page, layout (spec 020 stage 6)', () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('puts the choices in the main column, the frames and the minimap beside them', async () => {
    await renderPlay();
    expect(regionOf(firstCard())).toBe('main');
    expect(
      regionOf(screen.getAllByRole('button', { name: /^Open .+'s sheet$/ })[0]),
    ).toBe('side');
    expect(
      regionOf(screen.getByRole('region', { name: 'Around the company' })),
    ).toBe('side');
    expect(screen.queryByRole('navigation', { name: 'Sections' })).toBeNull();
  });

  it('on a phone, shows the tab bar and no side column', async () => {
    phone();
    await renderPlay();
    const tabs = screen.getByRole('navigation', { name: 'Sections' });
    expect(tabs).toBeVisible();
    expect(screen.getByRole('button', { name: 'Tale' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(regionOf(firstCard())).toBe('main');
    expect(
      screen.queryByRole('region', { name: 'Around the company' }),
    ).toBeNull();
  });

  it('keeps the choices when a panel opens and closes', async () => {
    await renderPlay();
    const label = firstCard().textContent;
    for (const name of ['Journal', 'Map']) {
      await userEvent.click(
        screen.getAllByRole('button', { name: new RegExp(`^${name}`) })[0],
      );
      await userEvent.keyboard('{Escape}');
      expect(firstCard()).toBeInTheDocument();
      expect(firstCard().textContent).toBe(label);
    }
  });
});
