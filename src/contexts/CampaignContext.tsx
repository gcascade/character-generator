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
import { finaleAt } from '../content/campaignFinale';
import { tracesOf, type Finished } from '../content/campaignLegacy';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  CAMPAIGN_RECORDS_KEY,
  addCampaign,
  parseCampaignRecords,
  saveCampaignRecords,
  type CampaignRecord,
  type CampaignRecords,
} from '../content/storedCampaignRecords';
import { DataContext } from './DataContext';
import { NpcContext } from './NpcContext';
import type { Character } from '../types/character';

export type CampaignContextType = {
  /** Most recently played first. */
  campaigns: Campaign[];
  /** The campaign being played and its state (replayed once when opened). */
  current?: { campaign: Campaign; state: CampaignState };
  /** A new campaign from 1–6 characters; returns its id. */
  /** `placeId`: the party hook's place, where the first arc starts (stage 2). */
  start: (
    company: Character[],
    partyId?: string,
    placeId?: string,
    /** The saved party's name, kept as the company's. */
    name?: string,
  ) => string;
  /** Opens a stored campaign (nothing when the id is unknown). */
  open: (id: string) => void;
  choose: (index: number) => void;
  retire: VoidFunction;
  /** Names the current campaign's company (an empty name draws one from the seed again). */
  rename: (name: string) => void;
  remove: (id: string) => void;
  /** A saved character's campaign record (stage 5), if they ever lived an arc. */
  recordOf: (characterId: string) => CampaignRecord | undefined;
};

/** A company's name, at most (the stored schema allows 200). */
export const MAX_NAME = 60;

export const CampaignContext = createContext<CampaignContextType | undefined>(
  undefined,
);

type Playing = { campaign: Campaign; state: CampaignState };

type Data = {
  stored: StoredCampaigns;
  playing?: Playing;
  /** Saved characters keep what they lived (stage 5): counted once per arc, whatever is replayed. */
  records: CampaignRecords;
};

/** The campaign now played, its lived arcs added to the records. */
const playingWith = (previous: Data, playing: Playing) => ({
  playing,
  records: addCampaign(previous.records, playing.campaign, playing.state),
});

/** What each finished campaign leaves (spec 026 stage 2), replayed once per campaign. */
const left = new WeakMap<Campaign, Finished>();
const finishedOf = (campaigns: Campaign[], except?: string): Finished[] =>
  campaigns
    .filter((c) => c.id !== except)
    .map((c) => {
      let known = left.get(c);
      if (!known) {
        const last = c.arcs.findIndex((_, n) => finaleAt(c, n));
        known = {
          id: c.id,
          traces: tracesOf(c, replay(c)),
          ...(last >= 0 && { finale: c.arcs[last].villainId }),
        };
        left.set(c, known);
      }
      return known;
    })
    .filter((f) => f.traces.length);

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

/** Notes which saved side characters a campaign's arcs used (`${campaignId}:${arc}`), so others come first next time. */
const withNpcUse = (stored: StoredCampaigns, campaign: Campaign) => {
  const npcUse = { ...stored.npcUse };
  let changed = false;
  campaign.arcs.forEach((arc, n) => {
    for (const member of arc.cast ?? []) {
      if (!member.sourceId) continue;
      const key = `${campaign.id}:${n}`;
      const used = npcUse[member.sourceId] ?? [];
      if (used.includes(key)) continue;
      npcUse[member.sourceId] = [...used, key].slice(-MAX_CAMPAIGNS);
      changed = true;
    }
  });
  return changed ? { ...stored, npcUse } : stored;
};

/** Campaigns kept in this browser and the one being played (spec 018). */
export const CampaignProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [data, setData] = useState<Data>(() => ({
    stored: parseStoredCampaigns(localStorage.getItem(CAMPAIGNS_KEY)),
    records: parseCampaignRecords(localStorage.getItem(CAMPAIGN_RECORDS_KEY)),
  }));

  useEffect(() => saveCampaigns(data.stored), [data.stored]);
  // My collection: characters the company may meet and recruit (stage 4). Optional: none outside the app.
  const pool = useContext(DataContext)?.characters;
  // Saved side characters may join an arc's cast (stage 5).
  const npcs = useContext(NpcContext)?.savedNpcs;
  const npcUse = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(data.stored.npcUse).map(([id, used]) => [
          id,
          used.length,
        ]),
      ),
    [data.stored.npcUse],
  );

  useEffect(() => saveCampaignRecords(data.records), [data.records]);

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
            stored: withNpcUse(
              withCampaign(previous.stored, next.campaign),
              next.campaign,
            ),
            ...playingWith(previous, next),
          };
        });
    return {
      campaigns: [...data.stored.campaigns].sort(byPlayed),
      current: data.playing,
      start: (company, partyId, placeId, name) => {
        const started = startCampaign(
          company,
          undefined,
          partyId,
          placeId,
          pool,
          npcs,
          npcUse,
          finishedOf(data.stored.campaigns),
        );
        const campaign = name?.trim()
          ? { ...started, name: name.trim().slice(0, MAX_NAME) }
          : started;
        const state = startState(campaign);
        setData((previous) => ({
          stored: withNpcUse(withCampaign(previous.stored, campaign), campaign),
          ...playingWith(previous, { campaign, state }),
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
            ...playingWith(previous, { campaign, state: replay(campaign) }),
          };
        }),
      choose: (index) =>
        play((c, s) =>
          chooseOption(c, s, index, pool, npcs, npcUse, () =>
            finishedOf(data.stored.campaigns, c.id),
          ),
        )(),
      retire: play(retireCompany),
      rename: (name) =>
        setData((previous) => {
          if (!previous.playing) return previous;
          const campaign = {
            ...previous.playing.campaign,
            name: name.trim().slice(0, MAX_NAME),
          };
          return {
            ...previous,
            stored: withCampaign(previous.stored, campaign),
            playing: { ...previous.playing, campaign },
          };
        }),
      remove: (id) =>
        setData((previous) => ({
          ...previous,
          stored: {
            campaigns: previous.stored.campaigns.filter((c) => c.id !== id),
            npcUse: Object.fromEntries(
              Object.entries(previous.stored.npcUse).map(([npc, ids]) => [
                npc,
                ids.filter((c) => c !== id && !c.startsWith(`${id}:`)),
              ]),
            ),
          },
          playing:
            previous.playing?.campaign.id === id ? undefined : previous.playing,
        })),
      recordOf: (characterId) => data.records.records[characterId],
    };
  }, [data, pool, npcs, npcUse]);

  return (
    <CampaignContext.Provider value={value}>
      {children}
    </CampaignContext.Provider>
  );
};
