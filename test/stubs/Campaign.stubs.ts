import {
  applyEffects,
  beginSituation,
  choose,
  serviceDecision,
  startCampaign,
  startState,
  townDecision,
} from '../../src/content/campaign';
import type {
  Act,
  BuildingKind,
  Campaign,
  CampaignState,
  OptionView,
} from '../../src/types/campaign';
import { cluesFor, revealClue } from '../../src/content/campaignClues';
import { createRandom } from '../../src/content/random';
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

/** A boss fight just begun (stage 4): the troll of the high road by default. */
export const bossCampaign = (id = 'boss-troll') => {
  const { campaign, state } = playedCampaign(0);
  const copy = structuredClone(state);
  beginSituation(copy, campaign, id);
  return { campaign, state: copy };
};

/** A newcomer waiting for the company's answer (stage 4): the arc's generated recruit. */
export const recruitCampaign = () => {
  const { campaign, state } = playedCampaign(0);
  const copy = structuredClone(state);
  const recruit = campaign.arcs[0].recruits![0].id;
  copy.situation = undefined;
  copy.offered = [recruit];
  copy.offer = { member: recruit, situationId: 'recruit-cage' };
  copy.pending = {
    kind: 'recruit',
    recruit,
    options: ['accept', 'decline'].map((id, index) => ({
      index,
      id,
      modifiers: [],
      available: true,
    })),
  };
  return { campaign, state: copy };
};

/** A company grown closer and apart, a skill grown, a member away (stage 4). */
export const splitCampaign = () => {
  const { campaign, state } = playedCampaign(0);
  const copy = structuredClone(state);
  const [first, second, third] = copy.order;
  copy.bonds = { [[first, second].sort().join('|')]: 4 };
  copy.bonds[[first, third].sort().join('|')] = -3;
  copy.members[first].skills.values.stealth += 5;
  copy.members[first].items = [...copy.members[first].items, 'item-lantern'];
  copy.members[third].status = 'away';
  copy.members[third].awayUntil = copy.situations + 2;
  return { campaign, state: copy };
};

/**
 * People met on the road (stage 5): a revealed traitor, a hidden one, a side character from My collection, and
 * attitudes from hostile to loyal. The last one has not been met.
 */
export const castCampaign = () => {
  const played = playedCampaign(0);
  const campaign = structuredClone(played.campaign);
  const state = structuredClone(played.state);
  const cast = campaign.arcs[0].cast!;
  const roles = ['traitor', 'traitor', 'merchant', 'informant'] as const;
  roles.forEach((role, i) => (cast[i].role = role));
  cast[2].sourceId = 'saved-npc';
  const values = [-3, 3, 2, -1];
  cast.slice(0, 4).forEach((c, i) => {
    state.attitudes[c.id] = values[i];
    state.lastSeen[c.id] = i;
  });
  state.revealed = [...state.revealed, `cast:${cast[0].id}`];
  for (const c of cast.slice(4)) delete state.lastSeen[c.id];
  return { campaign, state };
};

/** A campaign played to the end of its first arc, choices drawn from a seed (stage 5 links). */
export const endedArcCampaign = (seed = 'ended') => {
  let { campaign, state } = playedCampaign(0);
  campaign = { ...campaign, name: 'The long road' };
  const random = createRandom(`${seed}:choices`);
  for (let n = 0; n < 2000 && state.pending?.kind !== 'arcEnd'; n++) {
    if (!state.pending || state.ending) break;
    const open = state.pending.options.filter((o) => o.available);
    ({ campaign, state } = choose(campaign, state, random.pick(open).index));
  }
  return { campaign, state };
};

/** A campaign played over `arcs` arcs with seeded random choices, stopped at the last arc's end (spec 019). */
export const travelledCampaign = (arcs = 2, seed = 'travels') => {
  let { campaign, state } = playedCampaign(0);
  const random = createRandom(`${seed}:choices`);
  for (let n = 0; n < 4000 && !state.ending && state.pending; n++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.5 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state };
};

/**
 * Spec 020: a campaign played on (onward choices, then seeded ones) until `until` holds. Arcs begun after spec 020
 * carry plot rules, so the stub's arc runs in acts.
 */
const playUntil = (until: (state: CampaignState) => boolean, seed = 'plot') => {
  let { campaign, state } = playedCampaign(0);
  const random = createRandom(`${seed}:choices`);
  for (let n = 0; n < 2000 && !until(state); n++) {
    if (!state.pending || state.ending) break;
    if (state.pending.kind === 'arcEnd') {
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave ?? random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state };
};

/** An arc in the given act (spec 020), at a scene's decision. */
export const actCampaign = (act: Act = 'hunt') =>
  playUntil((s) => s.act === act && s.pending?.kind === 'situation');

/** The vigil before the hunt (spec 020): waiting for the watch, or for the camp action. */
export const vigilCampaign = (step: 'watch' | 'camp' = 'watch') =>
  playUntil((s) => s.pending?.kind === step);

/**
 * Spec 020 stage 2: the company knows every clue of its arc (a test shortcut, as if each clue scene had gone well),
 * so that a confrontation won outright is a clean victory.
 */
export const knowing = (campaign: Campaign, state: CampaignState) => {
  for (const clue of cluesFor(campaign, state.arc)) {
    revealClue(campaign, state, clue.kind);
  }
  return state;
};
