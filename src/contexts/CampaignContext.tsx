import React, {
  FC,
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  choose as chooseOption,
  replay,
  retire as retireCompany,
  startCampaign,
  startState,
} from '../content/campaign';
import {
  CAMPAIGNS_KEY,
  MAX_CAMPAIGNS,
  parseStoredCampaigns,
  saveCampaigns,
  type StoredCampaigns,
} from '../content/storedCampaigns';
import type { Campaign, CampaignState } from '../types/campaign';
import { DataContext } from './DataContext';
import type { Character } from '../types/character';

export type CampaignContextType = {
  /** Most recently played first. */
  campaigns: Campaign[];
  /** The campaign being played and its state (replayed once when opened). */
  current?: { campaign: Campaign; state: CampaignState };
  /** A new campaign from 1–6 characters; returns its id. */
  /** `placeId`: the party hook's place, where the first arc starts (stage 2). */
  start: (company: Character[], partyId?: string, placeId?: string) => string;
  /** Opens a stored campaign (nothing when the id is unknown). */
  open: (id: string) => void;
  choose: (index: number) => void;
  retire: VoidFunction;
  remove: (id: string) => void;
};

export const CampaignContext = createContext<CampaignContextType | undefined>(
  undefined,
);

type Data = {
  stored: StoredCampaigns;
  playing?: { campaign: Campaign; state: CampaignState };
};

const byPlayed = (a: Campaign, b: Campaign) =>
  (b.playedAt ?? b.createdAt).localeCompare(a.playedAt ?? a.createdAt);

/** Puts a campaign first, replacing its older copy. */
const withCampaign = (stored: StoredCampaigns, campaign: Campaign) => ({
  ...stored,
  campaigns: [
    campaign,
    ...stored.campaigns.filter((c) => c.id !== campaign.id),
  ].slice(0, MAX_CAMPAIGNS),
});

/** Campaigns kept in this browser and the one being played (spec 018). */
export const CampaignProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [data, setData] = useState<Data>(() => ({
    stored: parseStoredCampaigns(localStorage.getItem(CAMPAIGNS_KEY)),
  }));

  useEffect(() => saveCampaigns(data.stored), [data.stored]);
  // My collection: characters the company may meet and recruit (stage 4). Optional: none outside the app.
  const pool = useContext(DataContext)?.characters;

  const value = useMemo<CampaignContextType>(() => {
    const play =
      (
        act: (
          campaign: Campaign,
          state: CampaignState,
        ) => { campaign: Campaign; state: CampaignState },
      ) =>
      () =>
        setData((previous) => {
          if (!previous.playing) return previous;
          const { campaign, state } = previous.playing;
          const next = act(campaign, state);
          if (next.state === state) return previous;
          return {
            stored: withCampaign(previous.stored, next.campaign),
            playing: next,
          };
        });
    return {
      campaigns: [...data.stored.campaigns].sort(byPlayed),
      current: data.playing,
      start: (company, partyId, placeId) => {
        const campaign = startCampaign(
          company,
          undefined,
          partyId,
          placeId,
          pool,
        );
        const state = startState(campaign);
        setData((previous) => ({
          stored: withCampaign(previous.stored, campaign),
          playing: { campaign, state },
        }));
        return campaign.id;
      },
      open: (id) =>
        setData((previous) => {
          if (previous.playing?.campaign.id === id) return previous;
          const campaign = previous.stored.campaigns.find((c) => c.id === id);
          if (!campaign) {
            return previous.playing
              ? { ...previous, playing: undefined }
              : previous;
          }
          return {
            ...previous,
            playing: { campaign, state: replay(campaign) },
          };
        }),
      choose: (index) => play((c, s) => chooseOption(c, s, index, pool))(),
      retire: play(retireCompany),
      remove: (id) =>
        setData((previous) => ({
          stored: {
            campaigns: previous.stored.campaigns.filter((c) => c.id !== id),
            npcUse: Object.fromEntries(
              Object.entries(previous.stored.npcUse).map(([npc, ids]) => [
                npc,
                ids.filter((c) => c !== id),
              ]),
            ),
          },
          playing:
            previous.playing?.campaign.id === id ? undefined : previous.playing,
        })),
    };
  }, [data, pool]);

  return (
    <CampaignContext.Provider value={value}>
      {children}
    </CampaignContext.Provider>
  );
};
