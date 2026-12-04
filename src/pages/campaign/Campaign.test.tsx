import { onward } from '../../../test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
  campaignDice,
  choose,
  situationById,
  startCampaign,
  startState,
} from '../../content/campaign';
import { placeName, placeTitle } from '../../content/campaignText';
import { CAMPAIGN_TEXTS } from '../../content/data';
import enUi from '../../data/locales/en/ui.json';
import { generateRandomCharacter } from '../../content/generate';
import { createRandom, withSeededRandom } from '../../content/random';
import { saveCampaigns } from '../../content/storedCampaigns';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { DataProvider } from '../../contexts/DataContext';
import { PartyProvider } from '../../contexts/PartyContext';
import { LocaleProvider, useLocale } from '../../i18n';
import type {
  Campaign as CampaignData,
  CampaignState,
} from '../../types/campaign';
import Campaign from './Campaign';

const t = (kind: string) => (enUi as Record<string, string>)[`place.${kind}`];

const SwitchToFrench = () => {
  const { setLocale } = useLocale();
  return <button onClick={() => setLocale('fr')}>fr</button>;
};

const renderPage = (entry = '/campaign') =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <LocaleProvider initial="en">
        <DataProvider>
          <PartyProvider>
            <ArenaProvider>
              <CampaignProvider>
                <SwitchToFrench />
                <Routes>
                  <Route path="/campaign" element={<Campaign />} />
                  <Route path="/campaign/new" element={<Campaign />} />
                  <Route path="/campaign/:id" element={<Campaign />} />
                </Routes>
              </CampaignProvider>
            </ArenaProvider>
          </PartyProvider>
        </DataProvider>
      </LocaleProvider>
    </MemoryRouter>,
  );

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

const company = (seed = 'page') =>
  withSeededRandom(seed, () => [
    generateRandomCharacter(),
    generateRandomCharacter(),
  ]);

/** Shows the scene at once, then the option buttons. */
const options = async () => {
  const showAll = screen.queryByRole('button', { name: 'Show the whole text' });
  if (showAll) await userEvent.click(showAll);
  const panel = screen.getByRole('region', {
    name: 'What does the company do?',
  });
  return within(panel).getAllByRole('button');
};

/** A stored campaign, played a little, whose current decision fits `wanted`. */
const storedWhere = (
  wanted: (state: CampaignState) => boolean,
): { campaign: CampaignData; state: CampaignState } => {
  for (let i = 0; i < 200; i++) {
    let campaign = startCampaign(company(`c${i}`), `seed${i}`);
    let state = startState(campaign);
    for (
      let n = 0;
      n < 12 && state.pending && state.pending.kind !== 'arcEnd';
      n++
    ) {
      if (state.pending.kind === 'situation' && wanted(state)) {
        saveCampaigns({ campaigns: [campaign], npcUse: {} });
        return { campaign, state };
      }
      const option = onward(state.pending.options);
      ({ campaign, state } = choose(campaign, state, option.index));
    }
  }
  throw new Error('no campaign found');
};

const firstNode = (state: CampaignState) => {
  const pending = state.pending!;
  if (pending.kind !== 'situation') throw new Error('not a situation');
  return situationById(pending.situationId)!.nodes[pending.node];
};

describe('Campaign page (spec 018)', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows the day, the season and the place, and takes a road (stage 2)', async () => {
    let campaign: CampaignData = {
      ...startCampaign(company('road'), 'road'),
      startSeason: 3,
    };
    let state = startState(campaign);
    while (state.pending?.kind === 'situation') {
      const option = onward(state.pending.options);
      ({ campaign, state } = choose(campaign, state, option.index));
    }
    expect(state.pending?.kind).toBe('crossroads');
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    expect(screen.getByText(`Day ${state.day} · Winter`)).toBeInTheDocument();
    expect(
      screen.getByText(
        `${t(state.place.kind)}: ${placeTitle(state.place, 'en')}`,
      ),
    ).toBeInTheDocument();
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    const panel = screen.getByRole('region', { name: 'Which way?' });
    const way = state.pending!.options.find((o) => o.destination)!;
    const title = placeTitle(way.destination!.place, 'en');
    await userEvent.click(
      within(panel).getByRole('button', { name: new RegExp(title) }),
    );
    expect(
      screen.getByText(`${t(way.destination!.place.kind)}: ${title}`),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'On the road' }),
    ).toHaveTextContent(placeName(way.destination!.place, 'en'));
    expect(screen.queryByText(/Chapter/i)).not.toBeInTheDocument();
  });

  it('composes a company and starts a campaign, without chapter numbers', async () => {
    renderPage('/campaign');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Campaign' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/No campaign yet/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'New campaign' }));
    const start = screen.getByRole('button', { name: 'Start the campaign' });
    expect(start).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Draw (1)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Draw (2)' }));
    expect(
      screen.getByRole('heading', { name: 'Balance' }),
    ).toBeInTheDocument();
    await userEvent.click(start);
    expect(await options()).not.toHaveLength(0);
    expect(
      screen.getByRole('heading', { name: 'The company' }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/chapter/i);
  });

  it('tells each outcome with its own text', async () => {
    const { campaign, state } = storedWhere((s) =>
      s.pending!.options.some((o) => o.available && o.chance !== undefined),
    );
    const index = state.pending!.options.findIndex(
      (o) => o.available && o.chance !== undefined,
    );
    for (const [roll, name] of [
      [5, 'Critical success'],
      [100, 'Critical failure'],
    ] as const) {
      saveCampaigns({ campaigns: [campaign], npcUse: {} });
      const { unmount } = renderPage(`/campaign/${campaign.id}`);
      const spy = forceRoll(roll);
      await userEvent.click((await options())[index]);
      const outcome = screen.getByRole('region', { name });
      expect(
        within(outcome).getByText(new RegExp(`rolls ${roll} against`)),
      ).toBeInTheDocument();
      spy.mockRestore();
      unmount();
    }
  });

  it('follows a result to its follow-up decision', async () => {
    const fits = (s: CampaignState, i: number) =>
      !!firstNode(s).options[i].outcomes.success?.next &&
      s.pending!.options[i].available &&
      (s.pending!.options[i].chance ?? 0) >= 11;
    const { campaign, state } = storedWhere((s) =>
      firstNode(s).options.some((_, i) => fits(s, i)),
    );
    const index = firstNode(state).options.findIndex((_, i) => fits(state, i));
    const next = firstNode(state).options[index].outcomes.success!.next!;
    const pending = state.pending as Extract<
      typeof state.pending,
      { kind: 'situation' }
    >;
    forceRoll(11);
    renderPage(`/campaign/${campaign.id}`);
    await userEvent.click((await options())[index]);
    const label = Object.values(
      CAMPAIGN_TEXTS.en.situations[pending.situationId].nodes[next].options,
    )[0];
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows dire states in the company sheet', async () => {
    const sets = (s: CampaignState, i: number) =>
      s.pending!.options[i].available &&
      !!firstNode(s).options[i].outcomes['critical-failure']?.effects.some(
        (e) => 'dire' in e,
      );
    const { campaign, state } = storedWhere((s) =>
      firstNode(s).options.some((_, i) => sets(s, i)),
    );
    const index = firstNode(state).options.findIndex((_, i) => sets(state, i));
    forceRoll(100);
    const after = choose(campaign, state, index).state;
    const labels = [
      ...after.companyStates,
      ...Object.values(after.members).flatMap((m) =>
        m.status === 'free' ? m.dire : [],
      ),
    ].map((d) => CAMPAIGN_TEXTS.en.dire[d.id].label);
    expect(labels).not.toHaveLength(0);
    renderPage(`/campaign/${campaign.id}`);
    await userEvent.click((await options())[index]);
    const sheet = screen.getByRole('region', { name: 'The company' });
    for (const label of labels) {
      expect(within(sheet).getAllByText(label).length).toBeGreaterThan(0);
    }
  });

  it('ends an arc, starts the next one, then retires', async () => {
    let campaign = startCampaign(company(), 'arc');
    let state = startState(campaign);
    forceRoll(5);
    while (state.pending && state.pending.kind !== 'arcEnd') {
      const option = onward(state.pending.options);
      ({ campaign, state } = choose(campaign, state, option.index));
    }
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    expect(screen.getByText('Victory')).toBeInTheDocument();
    const title = () =>
      screen.getAllByRole('heading', { level: 2 })[0].textContent;
    const firstTitle = title();
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    await userEvent.click(
      screen.getByRole('button', { name: 'Set out again' }),
    );
    expect(await options()).not.toHaveLength(0);
    expect(title()).not.toBe(firstTitle);

    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire for good' }),
    );
    expect(screen.getByText('The company has retired')).toBeInTheDocument();
  });

  it('speaks French', async () => {
    const { campaign } = storedWhere(() => true);
    renderPage(`/campaign/${campaign.id}`);
    await userEvent.click(screen.getByRole('button', { name: 'fr' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Campagne' }),
    ).toBeInTheDocument();
    const showAll = screen.queryByRole('button', {
      name: 'Afficher tout le texte',
    });
    if (showAll) await userEvent.click(showAll);
    expect(
      screen.getByRole('heading', { name: 'Que fait la compagnie ?' }),
    ).toBeInTheDocument();
  });

  it('says when a campaign no longer exists', () => {
    renderPage('/campaign/nope');
    expect(
      screen.getByText('This campaign no longer exists.'),
    ).toBeInTheDocument();
  });
});
