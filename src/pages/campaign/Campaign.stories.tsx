import type { Meta, StoryObj } from '@storybook/react-vite';

import { AlertManagerProvider } from '@Contexts/AlertManagerContext';
import { ArenaProvider } from '@Contexts/ArenaContext';
import { CampaignProvider } from '@Contexts/CampaignContext';
import { DataProvider } from '@Contexts/DataContext';
import { PartyProvider } from '@Contexts/PartyContext';
import {
  bargainCampaign,
  closingCampaign,
  coldCampaign,
  duelCampaign,
  fateCampaign,
  finishedCampaign,
  traceCampaign,
  relicCampaign,
  fledCampaign,
  nightCampaign,
  playedCampaign,
  tollCampaign,
  townCampaign,
  vigilCampaign,
} from '@Test/stubs/Campaign.stubs';
import type { Campaign as CampaignData } from '@Types/campaign';
import React, { FC } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import Campaign from './Campaign';

type PageProps = {
  /** Which moment of a campaign the page opens on. */
  state:
    | 'scene'
    | 'town'
    | 'vigil'
    | 'arcEnd'
    | 'cold'
    | 'duel'
    | 'bargain'
    | 'fled'
    | 'toll'
    | 'night'
    | 'farewell'
    | 'holdings'
    | 'finished'
    | 'trace'
    | 'relic';
};

const CAMPAIGNS: Record<PageProps['state'], () => { campaign: CampaignData }> =
  {
    scene: () => playedCampaign(2),
    town: () => townCampaign(),
    vigil: () => vigilCampaign('watch'),
    arcEnd: () => fateCampaign('escaped'),
    cold: () => coldCampaign(),
    duel: () => duelCampaign('reinforce'),
    bargain: () => bargainCampaign(),
    fled: () => fledCampaign(),
    toll: () => tollCampaign(),
    night: () => nightCampaign(),
    farewell: () => closingCampaign('farewell'),
    holdings: () => closingCampaign('holdings', 60),
    finished: () => finishedCampaign(90),
    trace: () => traceCampaign('veteran'),
    relic: () => relicCampaign('choice'),
  };

/**
 * Spec 020 stage 6: the play page at one moment of a campaign. Storybook's localStorage is a no-op, so the story
 * hands the campaign to the provider through `getItem` before it mounts.
 */
const Page: FC<PageProps> = ({ state }) => {
  const { campaign } = CAMPAIGNS[state]();
  const stored = JSON.stringify({
    version: 1,
    campaigns: [campaign],
    npcUse: {},
  });
  // Storybook's own localStorage mock, not the browser's: a story may hand it data.
  Object.assign(window.localStorage, {
    getItem: (key: string) => (key === 'campaigns' ? stored : null),
  });
  return (
    <MemoryRouter initialEntries={[`/campaign/${campaign.id}`]}>
      <AlertManagerProvider>
        <DataProvider>
          <PartyProvider>
            <ArenaProvider>
              <CampaignProvider key={state}>
                <Routes>
                  <Route path="/campaign/:id" element={<Campaign />} />
                </Routes>
              </CampaignProvider>
            </ArenaProvider>
          </PartyProvider>
        </DataProvider>
      </AlertManagerProvider>
    </MemoryRouter>
  );
};

const meta: Meta<PageProps> = {
  title: 'Pages/Campaign',
  component: Page,
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scene: Story = { args: { state: 'scene' } };

export const Town: Story = { args: { state: 'town' } };

export const Vigil: Story = { args: { state: 'vigil' } };

export const ArcEnd: Story = { args: { state: 'arcEnd' } };

/** Spec 021 stage 1: an arc whose trail went cold, the adversary gone. */
export const ColdTrail: Story = { args: { state: 'cold' } };

/** Spec 021 stage 2: a confrontation in progress, told in words, after the adversary called reinforcements. */
export const Duel: Story = { args: { state: 'duel' } };

/** Spec 021 stage 2: the adversary offers a bargain. */
export const Bargain: Story = { args: { state: 'bargain' } };

/** Spec 021 stage 2: the adversary got away in the fight. */
export const Fled: Story = { args: { state: 'fled' } };

/** Spec 021 stage 3: a failure's price, to pay or yield to. */
export const Toll: Story = { args: { state: 'toll' } };

/** Spec 021 stage 3: a watch night that asks something. */
export const Night: Story = { args: { state: 'night' } };

/** Spec 026: the last evening, two members saying farewell. */
export const Farewell: Story = { args: { state: 'farewell' } };

/** Spec 026: what the company does with what it holds. */
export const Holdings: Story = { args: { state: 'holdings' } };

/** Spec 026: the campaign is over, its epilogue told by chapters. */
export const Finished: Story = { args: { state: 'finished' } };

/** Spec 026 stage 2: a former member of an earlier company, met by chance. */
export const EarlierCompany: Story = { args: { state: 'trace' } };

/** Spec 027 stage 3: what becomes of a relic. */
export const Relic: Story = { args: { state: 'relic' } };

/** The same scene on a phone: the tab bar holds the sections. */
export const Phone: Story = {
  args: { state: 'scene' },
  globals: { viewport: { value: 'mobile1' } },
};

/** Dark mode, as the toolbar's colour mode sets it. */
export const Dark: Story = {
  args: { state: 'scene' },
  globals: { mode: 'dark' },
};
