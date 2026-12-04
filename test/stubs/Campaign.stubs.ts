import {
  applyEffects,
  choose,
  serviceDecision,
  startCampaign,
  startState,
  townDecision,
} from '../../src/content/campaign';
import type {
  BuildingKind,
  Campaign,
  CampaignState,
  OptionView,
} from '../../src/types/campaign';
import { eiraKragnir, eryndorThorne, korvusBlackiron } from './Character.stubs';

/** The option that moves the story on: leaving a town, else the first one available. */
export const onward = (options: OptionView[]) =>
  options.find((o) => o.service === 'leave' || o.service === 'back') ??
  options.find((o) => o.available)!;

/** A campaign of three, a few decisions in, with a wound and a dire state. */
export const playedCampaign = (
  decisions = 3,
): { campaign: Campaign; state: CampaignState } => {
  let campaign = startCampaign(
    [
      { ...korvusBlackiron, id: 'korvus' },
      { ...eryndorThorne, id: 'eryndor' },
      { ...eiraKragnir, id: 'eira' },
    ],
    'stub',
  );
  campaign = {
    ...campaign,
    id: 'campaign-stub',
    createdAt: '2026-11-02T10:00:00.000Z',
    playedAt: '2026-11-03T18:30:00.000Z',
  };
  let state = startState(campaign);
  for (let i = 0; i < decisions && state.pending?.kind === 'situation'; i++) {
    const option = onward(state.pending.options);
    ({ campaign, state } = choose(campaign, state, option.index));
  }
  campaign = { ...campaign, playedAt: '2026-11-03T18:30:00.000Z' };
  return { campaign, state };
};

/** The same, with a wounded, ill member and an outlawed company. */
export const troubledCampaign = () => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  applyEffects(
    copy,
    campaign,
    [
      { wound: 'arm' },
      { dire: 'gravelyIll' },
      { fatigue: 1 },
      { dire: 'outlawed' },
    ],
    { actor: copy.order[0] },
  );
  return { campaign, state: copy };
};

/** A campaign waiting at a crossroads (stage 2). */
export const roadCampaign = (): {
  campaign: Campaign;
  state: CampaignState;
} => {
  let { campaign, state } = playedCampaign(0);
  for (let i = 0; i < 60 && state.pending?.kind === 'situation'; i++) {
    const option = onward(state.pending.options);
    ({ campaign, state } = choose(campaign, state, option.index));
  }
  return { campaign, state };
};

/** The company out of food for a few days, the first member tired (stage 2). */
export const hungryCampaign = () => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  copy.supplies = 0;
  applyEffects(copy, campaign, [{ days: 3 }]);
  applyEffects(copy, campaign, [{ fatigue: 2 }], { actor: copy.order[0] });
  return { campaign, state: copy };
};

/** The company in the streets of a town (stage 3): Duskmoor, a city with most buildings, by default. */
export const townCampaign = (name = 9) => {
  const { campaign, state } = troubledCampaign();
  const copy = structuredClone(state);
  copy.situation = undefined;
  copy.place = { kind: 'town', name };
  copy.places = [...copy.places, copy.place];
  copy.town = { place: copy.place, entered: [] };
  copy.gold = 60;
  copy.flags = ['blessed'];
  const [first] = copy.order;
  copy.members[first].items = [...copy.members[first].items, 'item-sword'];
  copy.members[first].upgrades = { 'item-sword': 1 };
  copy.pending = townDecision(copy);
  return { campaign, state: copy };
};

/** The company inside a building of that town, its services listed. */
export const shopCampaign = (building: BuildingKind = 'merchant', name = 9) => {
  const { campaign, state } = townCampaign(name);
  state.town = { ...state.town!, building, entered: [building] };
  state.pending = serviceDecision(state, campaign, building);
  return { campaign, state };
};
