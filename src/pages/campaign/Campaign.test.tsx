import {
  debtPlayed,
  leavingCampaign,
  omenPlayed,
  noReturnCampaign,
  onward,
  dialogueCampaign,
  skyCampaign,
  vigilCampaign,
  retireThrough,
} from '../../../test/stubs/Campaign.stubs';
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
  townOf,
} from '../../content/campaign';
import {
  exitOf,
  leavingLine,
  pendingSetting,
  placeName,
  placeTitle,
  renderDecision,
  endTitleKey,
} from '../../content/campaignText';
import { CAMPAIGN_TEXTS } from '../../content/data';
import enUi from '../../data/locales/en/ui.json';
import { generateRandomCharacter } from '../../content/generate';
import { createRandom, withSeededRandom } from '../../content/random';
import { saveCampaigns } from '../../content/storedCampaigns';
import { epilogueOf } from '../../content/campaignEpilogue';
import { CAMPAIGN_PREFIX, encodeCampaignArc } from '../../content/share';
import { ArenaProvider } from '../../contexts/ArenaContext';
import { CampaignProvider } from '../../contexts/CampaignContext';
import { AlertManagerProvider } from '../../contexts/AlertManagerContext';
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
        <AlertManagerProvider>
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
        </AlertManagerProvider>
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

/** Skips the dice, if a roll is being shown. */
const skipDice = async () => {
  const skip = screen.queryByRole('button', { name: 'Skip' });
  if (skip) await userEvent.click(skip);
};

/** Shows the scene at once, then the option buttons. */
const options = async () => {
  const showAll = screen.queryByRole('button', { name: 'Show the whole text' });
  if (showAll) await userEvent.click(showAll);
  const panel = screen.getByRole('region', {
    name: 'What does the company do?',
  });
  return within(panel).getAllByRole('button');
};

/** The options of the last act, once its text is shown (its two last choices have titles of their own). */
const closingOptions = async () => {
  const showAll = screen.queryByRole('button', { name: 'Show the whole text' });
  if (showAll) await userEvent.click(showAll);
  const panel = screen.getByRole('region', {
    name: /What does the company do|What becomes of all this|Where does the road end/,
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

/** A stored campaign whose company stands in a town with a merchant that opens its shop at once. */
const storedInTown = () => {
  for (let i = 0; i < 200; i++) {
    let campaign = startCampaign(company(`t${i}`), `town${i}`);
    let state = startState(campaign);
    for (let n = 0; n < 40 && state.pending; n++) {
      const pending = state.pending;
      const town =
        pending.kind === 'crossroads' &&
        pending.options.find((o) => o.destination?.place.kind === 'town');
      if (town) {
        ({ campaign, state } = choose(campaign, state, town.index));
        break;
      }
      if (pending.kind === 'arcEnd') break;
      ({ campaign, state } = choose(
        campaign,
        state,
        onward(pending.options).index,
      ));
    }
    const merchant =
      state.pending?.kind === 'town' &&
      state.pending.options.find((o) => o.building === 'merchant');
    if (!merchant || !merchant.available) continue;
    const inside = choose(campaign, state, merchant.index);
    if (inside.state.pending?.kind !== 'service') continue;
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    return { campaign, state, shop: inside.state };
  }
  throw new Error('no campaign in town found');
};

describe('Campaign page (spec 018)', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('visits a town: enters the merchant, buys food, goes back and leaves (stage 3)', async () => {
    const { campaign, state, shop } = storedInTown();
    renderPage(`/campaign/${campaign.id}`);
    const town = townOf(state.place);
    const size = (enUi as Record<string, string>)[`campaign.size.${town.size}`];
    // Stage 6: the scene page is headed by the place, then its size.
    expect(
      screen.getByRole('heading', { name: placeTitle(state.place, 'en') }),
    ).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`^${size} · `))).toBeInTheDocument();
    const reveal = async () => {
      const showAll = screen.queryByRole('button', {
        name: 'Show the whole text',
      });
      if (showAll) await userEvent.click(showAll);
    };
    await reveal();
    const streets = screen.getByRole('region', {
      name: 'Where does the company go?',
    });
    // The buildings, an errand per member when two or more are free (stage 4), and the way out.
    expect(within(streets).getAllByRole('button')).toHaveLength(
      state.pending!.options.length,
    );
    await userEvent.click(
      within(streets).getByRole('button', { name: /Merchant/ }),
    );
    await reveal();
    expect(screen.getByText('Merchant')).toBeInTheDocument();
    const counter = screen.getByRole('region', {
      name: 'What does the company do here?',
    });
    const food = shop.pending!.options.find((o) => o.service === 'supplies')!;
    await userEvent.click(
      within(counter).getByRole('button', { name: /Food for the road/ }),
    );
    // The bar's purse (a price on the counter may read the same).
    expect(
      within(
        screen.getByRole('banner', { name: "The company's state" }),
      ).getByText(`${shop.gold - food.price!} gold`),
    ).toBeInTheDocument();
    // Still at the counter, without telling the shop again.
    expect(
      screen.queryByRole('button', { name: 'Show the whole text' }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Back to the town' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: /Leave the town/ }),
    );
    await reveal();
    expect(
      screen.getByRole('region', { name: 'What does the company do?' }),
    ).toBeInTheDocument();
  });

  it('shows the day, the season and the place, and takes a road (stage 2)', async () => {
    let campaign: CampaignData = {
      ...startCampaign(company('road'), 'road'),
      startSeason: 3,
    };
    let state = startState(campaign);
    while (state.pending && state.pending.kind !== 'crossroads') {
      const option = onward(state.pending.options);
      ({ campaign, state } = choose(campaign, state, option.index));
    }
    expect(state.pending?.kind).toBe('crossroads');
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    // Stage 6: the season and day in the game bar, the place heading the scene.
    expect(
      screen.getByRole('banner', { name: "The company's state" }),
    ).toHaveTextContent(`Winter, day ${state.day}`);
    expect(
      screen.getByRole('heading', { name: placeTitle(state.place, 'en') }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`^${t(state.place.kind)} · `)),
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
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'On the road' }),
    ).toHaveTextContent(placeName(way.destination!.place, 'en'));
    expect(screen.queryByText(/Chapter/i)).not.toBeInTheDocument();
  });

  it('opens the map of the places reached, the current one marked (spec 019)', async () => {
    let campaign = startCampaign(company('road'), 'road');
    let state = startState(campaign);
    while (state.pending && state.pending.kind !== 'crossroads') {
      ({ campaign, state } = choose(
        campaign,
        state,
        onward(state.pending.options).index,
      ));
    }
    const way = state.pending!.options.find((o) => o.destination)!;
    const start = state.place;
    const moved = choose(campaign, state, way.index);
    saveCampaigns({ campaigns: [moved.campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    expect(
      screen.queryByRole('img', { name: "Map of the company's travels" }),
    ).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Map' }));
    const map = screen.getByRole('img', {
      name: "Map of the company's travels",
    });
    expect(
      within(map).getByLabelText(new RegExp(`^${placeTitle(start, 'en')} \\(`)),
    ).not.toHaveAttribute('aria-current');
    expect(
      within(map).getByLabelText(
        new RegExp(`^${placeTitle(way.destination!.place, 'en')} .*here`),
      ),
    ).toHaveAttribute('aria-current', 'location');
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
    // The company's name heads the game bar (stage 6).
    expect(
      within(
        screen.getByRole('banner', { name: "The company's state" }),
      ).getByRole('heading', { level: 2 }),
    ).not.toHaveTextContent('The company');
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
      // The dice roll first, with suspense: the two dice, then the result (maintainer feedback).
      const dice = screen.getByRole('status');
      expect(within(dice).getByText(/rolls the dice/)).toBeInTheDocument();
      expect(within(dice).getAllByRole('img')).toHaveLength(2);
      expect(screen.queryByRole('region', { name })).not.toBeInTheDocument();
      await skipDice();
      const outcome = screen.getByRole('region', { name });
      expect(
        within(outcome).getByText(new RegExp(`rolls ${roll} against`)),
      ).toBeInTheDocument();
      spy.mockRestore();
      unmount();
    }
  });

  it('keeps the bar, the frames and the header as they were until the dice have spoken', async () => {
    // Maintainer feedback: a town's standing changed on the header before the roll was shown.
    const { campaign, state } = storedWhere((s) =>
      s.pending!.options.some((o) => o.available && o.chance !== undefined),
    );
    const index = state.pending!.options.findIndex(
      (o) => o.available && o.chance !== undefined,
    );
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const spy = forceRoll(100);
    // The game bar and the scene's painted header (banners), and the side column with the frames.
    const surroundings = () =>
      [
        ...screen.getAllByRole('banner'),
        ...screen.getAllByRole('complementary'),
      ].map((e) => e.textContent ?? '');
    const choices = await options();
    const shown = surroundings();
    expect(shown.length).toBeGreaterThanOrEqual(3);
    await userEvent.click(choices[index]);
    expect(screen.getByRole('status')).toHaveTextContent(/rolls the dice/);
    expect(surroundings()).toEqual(shown);
    await skipDice();
    expect(screen.queryByText(/rolls the dice/)).not.toBeInTheDocument();
    spy.mockRestore();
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
    renderPage(`/campaign/${campaign.id}`);
    // The dice are forced once the campaign is replayed (earlier rolls stay as they were).
    const buttons = await options();
    forceRoll(11);
    await userEvent.click(buttons[index]);
    await skipDice();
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
    const roll = forceRoll(100);
    const after = choose(campaign, state, index).state;
    roll.mockRestore();
    const labels = [
      ...after.companyStates,
      ...Object.values(after.members).flatMap((m) =>
        m.status === 'free' ? m.dire : [],
      ),
    ].map((d) => CAMPAIGN_TEXTS.en.dire[d.id].label);
    expect(labels).not.toHaveLength(0);
    renderPage(`/campaign/${campaign.id}`);
    const buttons = await options();
    forceRoll(100);
    await userEvent.click(buttons[index]);
    await skipDice();
    // Stage 6: the company's page of the journal.
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Company' }));
    const sheet = screen.getByRole('region', { name: 'The company' });
    for (const label of labels) {
      // A sworn enemy has a face (spec 020 stage 4): "Sworn enemy: <name>".
      expect(
        within(sheet).getAllByText((text) => text.startsWith(label)).length,
      ).toBeGreaterThan(0);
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
    // Spec 021 stage 2: the title names what became of the adversary.
    expect(state.endings[0]).toBe('victory');
    expect(
      screen.getByText(
        (enUi as Record<string, string>)[endTitleKey(state, 0, 'victory')],
      ),
    ).toBeInTheDocument();
    const title = () =>
      within(screen.getByRole('region', { name: 'The quest' })).getByRole(
        'heading',
        { level: 2 },
      ).textContent;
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

    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire for good' }),
    );
    // Spec 026: the last evening, a farewell and its two choices come first.
    for (
      let n = 0;
      n < 4 && !screen.queryByText('The company has retired');
      n++
    )
      await userEvent.click((await closingOptions())[0]);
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

  it('opens the tale with the season, the place and every member (stage 4)', async () => {
    const campaign = startCampaign(company('opening'), 'opening');
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    await options();
    const tale = screen.getByRole('region', { name: 'The tale' });
    for (const member of campaign.company) {
      expect(
        within(tale).getAllByText(new RegExp(member.character.firstName))
          .length,
      ).toBeGreaterThan(0);
    }
  });

  it('meets a newcomer, welcomes them, and sees them in the company (stage 4)', async () => {
    let found: { campaign: CampaignData; state: CampaignState } | undefined;
    for (let i = 0; i < 300 && !found; i++) {
      let campaign = startCampaign(company(`r${i}`), `recruit${i}`);
      let state = startState(campaign);
      for (let n = 0; n < 40 && state.pending; n++) {
        if (state.pending.kind === 'recruit') {
          found = { campaign, state };
          break;
        }
        if (state.pending.kind === 'arcEnd') break;
        ({ campaign, state } = choose(
          campaign,
          state,
          onward(state.pending.options).index,
        ));
      }
    }
    const { campaign, state } = found!;
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    const pending = state.pending!;
    const recruit = pending.kind === 'recruit' && pending.recruit;
    const name = campaign.arcs
      .flatMap((a) => a.recruits ?? [])
      .find((m) => m.id === recruit)!.character.firstName;
    renderPage(`/campaign/${campaign.id}`);
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    await userEvent.click(
      screen.getByRole('button', { name: `Welcome ${name}` }),
    );
    // Stage 6: a frame of their own beside the scene.
    expect(
      screen.getByRole('button', { name: `Open ${name}'s sheet` }),
    ).toBeInTheDocument();
  });

  it('tells what became of everyone after the last word (stage 5)', async () => {
    const started = startCampaign(company(), 'epilogue');
    const { campaign, state } = retireThrough(started, startState(started));
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    for (const epilogue of epilogueOf(campaign, state, 'en')) {
      expect(
        screen.getAllByText(epilogue.parts.join(' ')).length,
      ).toBeGreaterThan(0);
    }
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(
      screen.getByRole('button', { name: 'Share this arc' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Export the chronicle' }),
    ).toBeInTheDocument();
  });

  it('opens a shared arc read-only and starts a campaign with its company (stage 5)', async () => {
    let campaign = startCampaign(company(), 'shared');
    let state = startState(campaign);
    while (state.pending && state.pending.kind !== 'arcEnd' && !state.ending) {
      const option = onward(state.pending.options);
      ({ campaign, state } = choose(campaign, state, option.index));
    }
    const data = await encodeCampaignArc(campaign, 0);
    renderPage(`/campaign#${CAMPAIGN_PREFIX}${data}`);
    expect(await screen.findByText('A shared arc')).toBeInTheDocument();
    const start = await screen.findByRole('button', {
      name: 'Start my own campaign with this company',
    });
    const ending = state.endings[0];
    expect(
      screen.getByText(
        (enUi as Record<string, string>)[endTitleKey(state, 0, ending)],
      ),
    ).toBeInTheDocument();
    await userEvent.click(start);
    expect(await options()).not.toHaveLength(0);
  });

  it('says when a shared arc cannot be read', async () => {
    renderPage(`/campaign#${CAMPAIGN_PREFIX}broken`);
    expect(
      await screen.findByText('This campaign link cannot be read.'),
    ).toBeInTheDocument();
  });

  it('keeps watch, breaks camp and starts the next act on the trail (spec 020)', async () => {
    const { campaign } = vigilCampaign('watch');
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const trail = screen.getByRole('region', { name: 'The quest' });
    expect(trail).toHaveTextContent('The lead');
    const showAll = () =>
      screen.queryByRole('button', { name: 'Show the whole text' });
    if (showAll()) await userEvent.click(showAll()!);
    const watch = screen.getByRole('region', { name: 'The watch' });
    forceRoll(50);
    await userEvent.click(within(watch).getAllByRole('button')[0]);
    await skipDice();
    if (showAll()) await userEvent.click(showAll()!);
    const camp = screen.getByRole('region', { name: 'Before dawn' });
    await userEvent.click(within(camp).getAllByRole('button')[0]);
    expect(screen.getByRole('region', { name: 'The quest' })).toHaveTextContent(
      'The hunt',
    );
  });

  it('prepares once at the point of no return, then strikes and keeps watch (spec 020 stage 2)', async () => {
    const { campaign } = noReturnCampaign();
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = () =>
      screen.queryByRole('button', { name: 'Show the whole text' });
    if (showAll()) await userEvent.click(showAll()!);
    const point = () =>
      screen.queryByRole('region', { name: 'The point of no return' });
    const options = within(point()!).getAllByRole('button');
    expect(options.map((b) => b.textContent)).toEqual([
      expect.stringContaining('Strike now'),
      expect.stringContaining('Take time to prepare'),
    ]);
    await userEvent.click(options[1]);
    if (showAll()) await userEvent.click(showAll()!);
    // The days of preparation lead to one more scene, not straight to the end.
    expect(point()).toBeNull();
    expect(screen.getAllByRole('region').length).toBeGreaterThan(0);
  });

  it('strikes at the point of no return and keeps one last watch (spec 020 stage 2)', async () => {
    const { campaign } = noReturnCampaign();
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = () =>
      screen.queryByRole('button', { name: 'Show the whole text' });
    if (showAll()) await userEvent.click(showAll()!);
    const point = screen.getByRole('region', {
      name: 'The point of no return',
    });
    await userEvent.click(within(point).getAllByRole('button')[0]);
    if (showAll()) await userEvent.click(showAll()!);
    expect(
      screen.getByRole('region', { name: 'The watch' }),
    ).toBeInTheDocument();
  });

  it('tells the outcome, its exit, the leaving, then the roads, in that order (spec 020 stage 3)', async () => {
    const { campaign, state } = leavingCampaign('failure');
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    const at = state.history.findLastIndex((e) => e.kind !== 'announcement');
    const exit = exitOf(state, campaign, at, 'en')!;
    const leaving = leavingLine(campaign, state, at, 'en')!;
    const road = renderDecision(state, campaign, 'en')!.options[0].label;
    expect(
      within(screen.getByRole('region', { name: 'Failure' })).getByText(exit),
    ).toBeInTheDocument();
    const text = document.body.textContent!;
    const order = [
      text.indexOf('Failure'),
      text.indexOf(exit),
      text.indexOf(leaving),
      text.lastIndexOf(road),
    ];
    expect(order.every((n) => n >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('opens a scene on its sky, named in the header with no number (spec 020 stage 3)', async () => {
    const { campaign, state } = skyCampaign('fog');
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    expect(screen.getByText(/, fog$/)).toBeInTheDocument();
    const setting = pendingSetting(campaign, state, 'en')!;
    expect(
      // Spec 024 stage 3: a member's reaction may follow it in the same paragraph.
      within(screen.getByRole('region', { name: 'The tale' })).getAllByText(
        setting,
        { exact: false },
      ).length,
    ).toBeGreaterThan(0);
  });

  it('tells a side character’s scene as speech bubbles (spec 020 stage 4)', async () => {
    const { campaign, state } = dialogueCampaign();
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    const view = renderDecision(state, campaign, 'en')!;
    const tale = within(screen.getByRole('region', { name: 'The tale' }));
    for (const line of view.dialogue!)
      expect(tale.getAllByText(line.name).length).toBeGreaterThan(0);
    // The bubbles are shown; screen readers get the plain text.
    expect(tale.getAllByRole('listitem', { hidden: true }).length).toBe(
      view.dialogue!.length,
    );
  });

  it('keeps an open debt among the side leads of the journal (spec 020 stage 5)', async () => {
    const { campaign } = debtPlayed();
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    const side = screen.getByRole('region', { name: 'Side leads' });
    expect(side).toHaveTextContent(/debt to /);
    expect(side.textContent).not.toMatch(/\d/);
  });

  it('recalls an omen when its scene comes (spec 020 stage 5)', async () => {
    const { campaign, state } = omenPlayed();
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    renderPage(`/campaign/${campaign.id}`);
    const showAll = screen.queryByRole('button', {
      name: 'Show the whole text',
    });
    if (showAll) await userEvent.click(showAll);
    const omen = state.history.at(-1)!.omen!;
    expect(screen.getByRole('region', { name: 'The tale' })).toHaveTextContent(
      CAMPAIGN_TEXTS.en.omens[omen].recall,
    );
  });

  it('says when a campaign no longer exists', () => {
    renderPage('/campaign/nope');
    expect(
      screen.getByText('This campaign no longer exists.'),
    ).toBeInTheDocument();
  });
});
