import {
  applyEffects,
  beginSituation,
  choose,
  storiesWaiting,
  serviceDecision,
  startCampaign,
  startState,
  townDecision,
  freeMembers,
  retire,
  situationById,
} from '../../src/content/campaign';
import type {
  Act,
  BuildingKind,
  Campaign,
  CampaignState,
  DuelAction,
  LieutenantFate,
  MoveId,
  OptionView,
  ThreadFamily,
  CampKind,
  VillainFate,
  Weather,
  Trace,
  TraceKind,
} from '../../src/types/campaign';
import { factText } from '../../src/content/campaignEpilogue';
import { factsOf } from '../../src/content/campaignFacts';
import { cluesFor, revealClue } from '../../src/content/campaignClues';
import { introOf, type MeetingKind } from '../../src/content/campaignIntros';
import { handOf } from '../../src/content/campaignHand';
import { createRandom, withSeededRandom } from '../../src/content/random';
import { generateRandomCharacter } from '../../src/content/generate';
import { CAMPAIGN, CAMPAIGN_TEXTS } from '../../src/content/data';
import { eiraKragnir, eryndorThorne, korvusBlackiron } from './Character.stubs';

/** The option that moves the story on: leaving a town, else the first one available. */
export const onward = (options: OptionView[]) =>
  options.find((o) => o.service === 'leave' || o.service === 'back') ??
  options.find((o) => o.available)!;

/** A campaign of three, a few decisions in, with a wound and a dire state. */
export const playedCampaign = (
  decisions = 3,
  /** Plot rules for the first arc (older rules replay as they were told); the current ones by default. */
  rules?: number,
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
    ...(rules !== undefined && {
      arcs: campaign.arcs.map((a, i) => (i === 0 ? { ...a, rules } : a)),
    }),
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
export const townCampaign = (
  name = 9,
  /** Spec 021 stage 6: walk the town district by district (rules ≥ 14); else every building is listed at once. */
  walk = false,
) => {
  const { campaign, state } = troubledCampaign();
  if (!walk) {
    const arc = campaign.arcs[state.arc];
    campaign.arcs[state.arc] = { ...arc, rules: Math.min(arc.rules ?? 0, 13) };
  }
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
  copy.pending = townDecision(copy, campaign);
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
export const bossCampaign = (id = 'boss-troll', rules?: number) => {
  const { campaign, state } = playedCampaign(0, rules);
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

/** Spec 024 (rules 28): the revealed traitor turned into the company's agent, the merchant struck down. */
export const castFatesCampaign = () => {
  const { campaign, state } = castCampaign();
  const cast = campaign.arcs[0].cast!;
  state.rivals = {
    grievances: {},
    rivalries: {},
    fates: { [cast[0].id]: 'turned', [cast[2].id]: 'dead' },
  };
  return { campaign, state };
};

/**
 * Spec 024 (rules 27): side characters met: a stranger, a hidden rival (shown as a stranger), a merchant turned rival
 * over an affront, and an informant.
 */
export const rivalsCampaign = () => {
  const played = playedCampaign(0);
  const campaign = structuredClone(played.campaign);
  const state = structuredClone(played.state);
  const cast = campaign.arcs[0].cast!;
  const roles = ['stranger', 'rival', 'merchant', 'informant'] as const;
  roles.forEach((role, i) => (cast[i].role = role));
  cast.slice(0, 4).forEach((c, i) => {
    state.attitudes[c.id] = i === 2 ? -2 : 0;
    state.lastSeen[c.id] = i;
  });
  for (const c of cast.slice(4)) delete state.lastSeen[c.id];
  state.rivals = {
    grievances: { [cast[2].id]: 3 },
    rivalries: { [cast[2].id]: { why: 'affront', since: 1 } },
  };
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
const playUntil = (
  until: (state: CampaignState) => boolean,
  seed = 'plot',
  from: { campaign: Campaign; state: CampaignState } = playedCampaign(0),
) => {
  let { campaign, state } = from;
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
  // Spec 023: a scene of the act itself, not a member's personal quest (an aside outside the act's pace).
  playUntil(
    (s) =>
      s.act === act && s.pending?.kind === 'situation' && !s.situation?.quest,
  );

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

/** Spec 020 stage 2: the point of no return, after `prepared` preparations (strike chosen never, until then). */
export const noReturnCampaign = (prepared = 0, rules?: number) => {
  // At least two free members: one keeps the watch while the others sleep (alone, the watch passes by itself).
  const ready = (s: CampaignState) =>
    s.pending?.kind === 'noReturn' && freeMembers(s).length > 1;
  // Seeded play may miss the point of no return (a game over first): try the next seed of choices.
  let played = playUntil(ready, 'plot', playedCampaign(0, rules));
  for (let n = 1; n < 20 && !ready(played.state); n++) {
    played = playUntil(ready, `plot:${n}`, playedCampaign(0, rules));
  }
  for (let i = 0; i < prepared; i++) {
    const prepare = played.state.pending!.options.findIndex(
      (o) => o.id === 'prepare',
    );
    played = choose(played.campaign, played.state, prepare);
    played = playUntil(
      (s) => s.pending?.kind === 'noReturn',
      `plot:${i}`,
      played,
    );
  }
  return played;
};

/**
 * Spec 020 stage 2: a rules-2 arc at the start of its confrontation, with every clue, none, or the first `found`
 * clues of the arc known (revealed by the engine's own `revealClue`, as clue scenes do).
 */
export const clueCampaign = (found: 'all' | 'none' | number = 'all') => {
  const { campaign, state } = playUntil(
    (s) =>
      s.act === 'confrontation' &&
      s.pending?.kind === 'situation' &&
      s.situation?.node === 'start',
  );
  const copy = structuredClone(state);
  copy.clues = [];
  copy.cluesFound[copy.arc] = [];
  const clues = cluesFor(campaign, copy.arc);
  const count = found === 'all' ? clues.length : found === 'none' ? 0 : found;
  for (const clue of clues.slice(0, count)) {
    revealClue(campaign, copy, clue.kind);
  }
  beginSituation(copy, campaign, copy.situation!.id);
  return { campaign, state: copy };
};

/** Spec 020 stage 2: the camp before the confrontation, with every clue found and none studied yet. */
export const studyCampaign = () => {
  const { campaign, state } = noReturnCampaign();
  let played = { campaign, state: knowing(campaign, structuredClone(state)) };
  played = choose(played.campaign, played.state, 0);
  // The watch, and a watch night that may ask something (spec 021 stage 3), come before the camp when they come.
  for (let n = 0; n < 3 && played.state.pending?.kind !== 'camp'; n++) {
    played = choose(played.campaign, played.state, 0);
  }
  return played;
};

/** Spec 020 stage 3: a scene waiting under the given weather (snow only falls in winter). */
export const skyCampaign = (weather: Weather = 'fog') =>
  playUntil((s) => {
    const last = s.history.findLast((e) => e.kind !== 'announcement');
    return (
      s.pending?.kind === 'situation' &&
      s.situation?.sky?.weather === weather &&
      // The scene has just begun: its setting is told.
      !(last?.kind === 'situation' && last.situationId === s.situation.id)
    );
  }, `sky-${weather}`);

/**
 * Spec 020 stage 3: a scene just ended with the given outcome, and the company is at a crossroads, so the outcome, its
 * exit line, the leaving line and the roads are told in that order.
 */
export const leavingCampaign = (outcome = 'failure') => {
  for (let n = 0; n < 40; n++) {
    const played = playUntil((s) => {
      const last = s.history.findLast((e) => e.kind !== 'announcement');
      return (
        s.pending?.kind === 'crossroads' &&
        last?.kind === 'situation' &&
        last.outcome === outcome
      );
    }, `leaving-${n}`);
    const last = played.state.history.findLast(
      (e) => e.kind !== 'announcement',
    );
    if (
      played.state.pending?.kind === 'crossroads' &&
      last?.outcome === outcome
    )
      return played;
  }
  throw new Error('no leaving found');
};

/** Spec 020 stage 4: plays seeds until `until` holds, so that rare plot states can be reached in tests. */
const searchPlay = (
  until: (state: CampaignState) => boolean,
  name: string,
  tries = 60,
  rules?: number,
) => {
  for (let n = 0; n < tries; n++) {
    const played = playUntil(until, `${name}-${n}`, playedCampaign(0, rules));
    if (until(played.state)) return played;
  }
  throw new Error(`no ${name} found`);
};

/** Spec 020 stage 4: a scene's decision, in an arc where the adversary made that move. */
export const moveCampaign = (move: MoveId = 'lieutenant') =>
  searchPlay(
    (s) => s.moves.includes(move) && s.pending?.kind === 'situation',
    `move-${move}`,
  );

/**
 * Spec 020 stage 4: at a lieutenant scene's decision. With a fate, the scene's lieutenant has met it (set on the state:
 * since spec 021 arcs are shorter, and playing until a fate comes could take dozens of arcs).
 */
export const lieutenantCampaign = (fate?: LieutenantFate) => {
  const played = searchPlay(
    (s) => s.pending?.kind === 'situation' && !!s.situation?.lieutenant,
    'lieutenant-scene',
  );
  if (!fate) return played;
  const { state } = played;
  return {
    ...played,
    state: {
      ...state,
      lieutenants: {
        ...state.lieutenants,
        [state.situation!.lieutenant!]: fate,
      },
    },
  };
};

/** Spec 020 stage 4: the opening of an arc whose adversary got away before and comes back. */
export const returningCampaign = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      s.log.some((e) => e.announce === 'returning') &&
      s.log.every((e) => e.kind === 'announcement'),
    'returning',
    120,
  );

/** Spec 020 stage 4: a scene's decision while someone has sworn the company's ruin. */
export const swornCampaign = () =>
  searchPlay((s) => !!s.sworn && s.pending?.kind === 'situation', 'sworn', 120);

/** Spec 020 stage 4: an arc just ended without a victory, its adversary in the given fate. */
export const fateCampaign = (fate: VillainFate = 'escaped') =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'arcEnd' &&
      s.pending.ending !== 'victory' &&
      s.pending.ending !== 'cold' &&
      // Spec 024: not after a fight against the rival company (its own titles).
      !s.arcEnds.at(-1)?.rivals &&
      s.arcEnds.at(-1)?.fate === fate,
    `fate-${fate}`,
    120,
  );

/** Spec 021 stage 1: an arc whose trail went cold: the adversary slipped away. */
export const coldCampaign = () =>
  searchPlay(
    (s) => s.pending?.kind === 'arcEnd' && s.pending.ending === 'cold',
    'cold',
    300,
  );

/** Spec 020 stage 4: a scene told as a dialogue between a side character and a member. */
export const dialogueCampaign = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      !!s.situation?.cast &&
      !!CAMPAIGN_TEXTS.en.situations[s.situation.id]?.nodes[s.situation.node]
        ?.dialogue,
    'dialogue',
    200,
  );

/** Spec 020 stage 5: a campaign whose state holds a mark of that kind (sheet, journal, cast list). */
export const marksCampaign = (
  kind:
    | 'injury'
    | 'debt'
    | 'favour'
    | 'standing'
    | 'rival'
    | 'omen'
    | 'all' = 'all',
) => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  const marks = copy.marks;
  const [first] = copy.order;
  const all = kind === 'all';
  if (all || kind === 'injury')
    marks.injuries[first] = [
      { id: 'limp', arc: 0, situationId: 'inj-rockfall' },
    ];
  if (all || kind === 'debt')
    marks.debts.push({
      creditor: 'creditor:hesper',
      size: 'heavy',
      arc: 0,
      state: 'open',
    });
  if (all || kind === 'favour')
    marks.favours.push({ who: 'creditor:corwen', way: 'owed', arc: 0 });
  if (all || kind === 'standing') marks.standing['town:9'] = -1;
  if (all || kind === 'rival')
    marks.rivals.push({ id: 'lantern-wolves', fortune: 'ahead', arc: 0 });
  if (all || kind === 'omen')
    marks.omens.push({
      id: 'white-stag',
      situationId: 'om-white-stag',
      arc: 0,
      at: 0,
    });
  return { campaign, state: copy };
};

/** Spec 020 stage 5: a town that barred the company (its buildings refuse). */
export const barredCampaign = () => {
  const { campaign, state } = townCampaign();
  // A whole town barred: the fixed rule of arcs before graded rules (rules < 12).
  delete state.graded;
  state.marks.standing[`town:${state.place.name}`] = -2;
  state.pending = townDecision(state, campaign);
  return { campaign, state };
};

/** Spec 020 stage 5: a hard scene's decision; with `owed`, a favour can be called in. */
export const favourCampaign = (owed = true, id = 'hard-flood') => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  if (owed)
    copy.marks.favours.push({ who: 'creditor:amabel', way: 'owed', arc: 0 });
  beginSituation(copy, campaign, id, copy.order[0]);
  return { campaign, state: copy };
};

/** Spec 020 stage 5: an omen told; `fulfilled`: its scene has come and the narrator recalled it. */
export const omenCampaign = (fulfilled = false) => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  copy.marks.omens.push({
    id: 'white-stag',
    situationId: 'om-white-stag',
    arc: copy.arc,
    at: 0,
  });
  if (fulfilled) {
    copy.situations += 3;
    beginSituation(copy, campaign, 'om-white-stag', copy.order[0]);
  }
  return { campaign, state: copy };
};

/** Spec 020 stage 5, played for real (page tests replay it): a debt still open, at a scene's decision. */
export const debtPlayed = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      s.marks.debts.some((d) => d.state === 'open'),
    'debt',
    200,
  );

/** Spec 020 stage 5, played for real: arriving in a town (its standing is mocked by the page test). */
export const townPlayed = (rules?: number) =>
  searchPlay((s) => s.pending?.kind === 'town', 'town', 20, rules);

/** Spec 020 stage 5, played for real: an omen's scene has come and the narrator recalled it. */
export const omenPlayed = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      s.history.at(-1)?.announce === 'omen-fulfilled',
    'omen',
    200,
  );

/** Spec 021 stage 2: at an exchange of a duel (after that adversary action, if given). */
export const duelCampaign = (action?: DuelAction) =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      !!s.pending.duel &&
      (!action || s.pending.duel.action === action),
    `duel-${action ?? 'any'}`,
    200,
  );

/** Spec 021 stage 2: the adversary offers a bargain. */
export const bargainCampaign = () =>
  searchPlay((s) => s.pending?.kind === 'bargain', 'bargain', 200);

/** Spec 021 stage 2: the adversary lays down its arms. */
export const surrenderCampaign = () =>
  searchPlay((s) => s.pending?.kind === 'surrender', 'surrender', 400);

/** Spec 021 stage 2: an arc whose adversary got away in the fight. */
export const fledCampaign = () =>
  searchPlay(
    (s) => s.pending?.kind === 'arcEnd' && s.pending.ending === 'escape',
    'fled',
    300,
  );

/** Spec 021 stage 2: at the confrontation's first decision, before any exchange. */
export const climaxCampaign = (situationId?: string) =>
  searchPlay(
    (s) =>
      (!situationId || s.situation?.id === situationId) &&
      s.pending?.kind === 'situation' &&
      !s.duel &&
      !!s.situation &&
      ['climax', 'boss'].includes(situationKind(s.situation.id)) &&
      s.act === 'confrontation',
    'climax',
    200,
  );

const situationKind = (id: string) =>
  CAMPAIGN.situations.find((s) => s.id === id)?.kind ?? '';

/** Spec 021 stage 3: a toll to pay or yield to (a failure's cost the company can buy off). */
export const tollCampaign = () =>
  searchPlay((s) => s.pending?.kind === 'toll', 'toll', 200);

/** Spec 021 stage 3: a night of the watch that asks the company something (no roll). */
export const nightCampaign = () =>
  searchPlay((s) => s.pending?.kind === 'night', 'night', 200);

/** Spec 021 stage 3: at a scene's decision, after a failure cost the company an item. */
export const lostCampaign = () =>
  searchPlay(
    (s) => s.pending?.kind === 'situation' && s.lost.some((l) => !l.recovered),
    'lost',
    200,
  );

/** Spec 021 stage 3: right after a failure that cost something (the last entry carries the cost). */
export const costCampaign = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      s.log.at(-1)?.kind === 'situation' &&
      !!s.log.at(-1)?.cost,
    'cost',
    200,
  );

/**
 * Spec 021 stage 4: a campaign whose first member carries afflictions: a fear of fire taken deep, a vow of truth and
 * the nightmares overcome (sheet, journal, epilogue).
 */
export const afflictedCampaign = (kind = 'phobia-fire') => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  const [first] = copy.order;
  copy.marks.afflictions[first] = [
    { kind, arc: 0, since: 0, deep: true },
    { kind: 'vow-truth', arc: 0, since: 1 },
    { kind: 'nightmares', arc: 0, since: 1, overcome: 2 },
  ];
  return { campaign, state: copy };
};

/**
 * Spec 021 stage 4: the wolves at night, with the member best suited to drive them off by fire afraid of it: the card
 * names someone else and says why.
 */
export const blockedCampaign = (kind = 'phobia-fire') => {
  const { campaign, state } = playedCampaign(0);
  const plain = structuredClone(state);
  beginSituation(plain, campaign, 'wolves');
  const fire =
    plain.pending?.kind === 'situation'
      ? plain.pending.options.find((o) => o.id === 'fire')
      : undefined;
  const copy = structuredClone(state);
  copy.marks.afflictions[fire?.actor ?? copy.order[0]] = [
    { kind, arc: 0, since: 0 },
  ];
  beginSituation(copy, campaign, 'wolves');
  return { campaign, state: copy };
};

/** Spec 021 stage 4: a scene where a member faces a fear of fire, at its first decision. */
export const overcomeCampaign = (kind = 'phobia-fire') => {
  const { campaign, state } = playedCampaign(0);
  const copy = structuredClone(state);
  const [first] = copy.order;
  copy.marks.afflictions[first] = [{ kind, arc: 0, since: 0 }];
  const scene = CAMPAIGN.situations.find((s) => s.when?.affliction === kind);
  beginSituation(copy, campaign, scene!.id, first);
  return { campaign, state: copy };
};

/**
 * Spec 021 stage 5: the company in a living town (Harrowgate by default: humans, five districts, a ruler drawn for
 * the stub's seed), with regards set beforehand.
 */
export const livingTownCampaign = (
  name = 1,
  regard: Record<string, number> = {},
) => {
  const { campaign, state } = townCampaign(name);
  state.marks.regard = { ...state.marks.regard, ...regard };
  state.pending = townDecision(state, campaign);
  return { campaign, state };
};

/** Spec 021 stage 5: a street scene's decision in a living town (named by the first member who fits). */
export const streetCampaign = (id = 'ts-agent', name = 1) => {
  const { campaign, state } = livingTownCampaign(name);
  beginSituation(state, campaign, id, state.order[0], true);
  return { campaign, state };
};

/** Spec 021 stage 5, played for real: a street scene's decision on entering a town. */
export const streetPlayed = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      CAMPAIGN.streets.includes(s.situation?.id ?? ''),
    'street',
    200,
  );

/**
 * Spec 022 stage 2: a conversation on the road, at its start or at one of its exchanges. `mood` is the other person's
 * humour when the conversation opens (−1 leads to `guarded`, 1 to `tells` after a question).
 */
export const talkCampaign = (
  id = 'talk-hermit',
  at: 'start' | 'open' | 'guarded' | 'tells' = 'open',
  mood?: number,
) => {
  let { campaign, state } = playedCampaign(0);
  state = structuredClone(state);
  beginSituation(state, campaign, id, state.order[0]);
  if (mood !== undefined && state.situation) {
    state.situation.mood = mood;
    state.situation.moodFrom = mood;
  }
  const pick = (option: string) => {
    const view = state.pending?.options.find((o) => o.id === option);
    if (view) ({ campaign, state } = choose(campaign, state, view.index));
  };
  const replaced = CAMPAIGN.situations
    .find((s) => s.id === id)
    ?.nodes.start.options.find((o) => o.outcomes.auto?.next === 'open')?.id;
  if (at !== 'start' && replaced) pick(replaced);
  if (at === 'guarded' || at === 'tells') {
    if (state.situation) state.situation.mood = at === 'guarded' ? -1 : 1;
    pick('t-ask');
  }
  return { campaign, state };
};

/** Spec 022 stage 2, played for real: the first exchange of a conversation (for page tests: it replays). */
export const talkPlayed = () =>
  searchPlay(
    (s) =>
      s.pending?.kind === 'situation' &&
      !!situationOfStub(s.situation?.id)?.talk &&
      s.situation?.node === 'open' &&
      // A flattering reply among the cards (the page test clicks it).
      s.pending.options.some((o) => o.id === 't-flatter'),
    'talk',
    200,
  );

const situationOfStub = (id: string | undefined) =>
  CAMPAIGN.situations.find((s) => s.id === id);

/**
 * Spec 023 stage 1: a scene of a member's personal quest at its decision (of that family: meet, step, setback or
 * resolve), played from the seed.
 */
export const threadCampaign = (family?: ThreadFamily) =>
  playUntil(
    (s) =>
      s.pending?.kind === 'situation' &&
      !!s.situation?.quest &&
      (!family ||
        situationById(s.situation.id)?.when?.thread?.family === family),
    'threads',
  );

/** Spec 023 stage 1: some personal quests met and moved, back at an ordinary scene (for the journal's pages). */
export const personalCampaign = () =>
  playUntil(
    (s) =>
      Object.values(s.threads ?? {}).filter((t) => t.state !== 'dormant')
        .length >= 2 &&
      s.pending?.kind === 'situation' &&
      !s.situation?.quest,
    'threads',
  );

/** Spec 023 stage 2: two members talking by the fire (a camp conversation waiting for a reply), of a kind if given. */
export const campCampaign = (kind?: CampKind) => {
  const until = (s: CampaignState) =>
    s.pending?.kind === 'situation' &&
    !!s.situation?.camp &&
    (!kind || situationById(s.situation.id)?.camp === kind);
  // The first seed whose random play reaches such a talk (later rules may change where a seed leads).
  for (const seed of ['camp', 'camp:2', 'camp:3', 'camp:4', 'camp:5']) {
    const found = playUntil(until, seed);
    if (until(found.state)) return found;
  }
  return playUntil(until, 'camp');
};

/** Spec 023 stage 2: a camp conversation told, back at the next decision (for the journal and page tests). */
export const campPlayed = () =>
  playUntil(
    (s) =>
      !s.situation?.camp &&
      s.history.some((e) => e.situationId?.startsWith('camp-')),
    'camp',
  );

/** Spec 023 stage 2: a camp conversation at its first exchange (the member spoken to has answered). */
export const campTalking = () => {
  const { campaign, state } = campCampaign();
  const talk = state.pending!.options.find((o) => o.id === 'talk')!;
  return choose(campaign, state, talk.index);
};

/** Rules 24: a council by the fire as it opens (the member spoken to says what they make of the arc). */
export const councilTalking = () => {
  const { campaign, state } = campCampaign('council');
  const talk = state.pending!.options.find((o) => o.id === 'talk')!;
  return choose(campaign, state, talk.index);
};

/** Spec 023 stage 3 (state only): traces of the hidden hand found, and the hand named when asked. */
export const handCampaign = (named = false) => {
  const { campaign, state } = playedCampaign();
  const copy = structuredClone(state);
  copy.hand = {
    hints: [
      { kind: 'seal', arc: 0, index: 1, variant: 0 },
      { kind: 'rumour', arc: 0, index: 2, variant: 1 },
    ],
    ...(named && { named: { arc: 0, index: 2 } }),
    moves: 0,
  };
  return { campaign, state: copy };
};

const lairFound = new Map<
  string,
  { campaign: Campaign; state: CampaignState }
>();

/**
 * Spec 024 (rules 28): a campaign played at random until the confrontation finds the rival company ahead with this
 * outcome (`fled` is a won lair whose adversary got away). The state is the one right after the narrator tells it:
 * the climax's first decision, or the arc's end when the company was too late.
 */
export const rivalLairCampaign = (
  outcome: 'beaten' | 'standoff' | 'won' | 'late' | 'fled' | 'held',
): { campaign: Campaign; state: CampaignState } => {
  const found = lairFound.get(outcome);
  if (found) return structuredClone(found);
  const line = `rival-lair-${outcome}`;
  for (let n = 0; n < 400; n++) {
    const random = createRandom(`lair:${n}`);
    const company = withSeededRandom(`lair:company:${n}`, () =>
      Array.from({ length: 3 }, () => generateRandomCharacter()),
    );
    let campaign = startCampaign(company, `lair:seed:${n}`);
    let state = startState(campaign);
    for (
      let guard = 0;
      guard < 4000 && !state.ending && state.pending;
      guard++
    ) {
      if (state.pending.kind === 'arcEnd') {
        if (state.arc >= 4) break;
        ({ campaign, state } = choose(campaign, state, 0));
      } else {
        const open = state.pending.options.filter((o) => o.available);
        if (!open.length) break;
        ({ campaign, state } = choose(
          campaign,
          state,
          random.pick(open).index,
        ));
      }
      if (state.history.some((e) => e.announce === line)) {
        lairFound.set(outcome, { campaign, state });
        return structuredClone({ campaign, state });
      }
    }
  }
  throw new Error(`no lair ${outcome}`);
};

/**
 * Maintainer feedback, played for real: the company entered a building where a scene waited, played it with rolls,
 * and is back among the building's services (or the town's buildings).
 */
export const shopAfterRoll = () => {
  for (let n = 0; n < 40; n++) {
    let played = searchPlay((s) => s.pending?.kind === 'town', `town-${n}`, 40);
    // In a town of several districts, walk into one first.
    const walk = played.state.pending!.options.find(
      (o) => o.service === 'district',
    );
    if (walk && !played.state.pending!.options.some((o) => o.building))
      played = choose(played.campaign, played.state, walk.index);
    if (played.state.pending?.kind !== 'town') continue;
    const building = [...storiesWaiting(played.state, played.campaign)][0];
    if (!building) continue;
    const at = played.state.pending!.options.findIndex(
      (o) => o.building === building && !o.service,
    );
    played = choose(played.campaign, played.state, at);
    for (let step = 0; step < 8; step++) {
      const pending = played.state.pending;
      if (!pending || pending.kind === 'service' || pending.kind === 'town')
        break;
      const option =
        pending.options.find((o) => o.available && o.chance !== undefined) ??
        pending.options.find((o) => o.available)!;
      played = choose(played.campaign, played.state, option.index);
    }
    const last = played.state.history.findLast(
      (e) => e.kind !== 'announcement',
    );
    if (played.state.pending?.kind === 'service' && last?.roll !== undefined)
      return played;
  }
  throw new Error('no shop after a roll found');
};

/** Spec 024 stage 2: introduction cards for the adversary, a lieutenant and a side character (English). */
export const introStubs = () => {
  const { campaign, state } = castCampaign();
  const cast = campaign.arcs[0].cast!.find((c) => c.role === 'merchant')!;
  const villainId = campaign.arcs[0].villainId;
  const lieutenant = Object.keys(CAMPAIGN_TEXTS.en.lieutenants ?? {}).find(
    (id) => id.startsWith(`lt-${villainId.replace(/^villain-/, '')}-`),
  )!;
  const at = { arc: 0, at: 0 };
  const of = (kind: MeetingKind, id: string, key: string) =>
    introOf(campaign, state, { kind, id, key, ...at }, 'en')!;
  return {
    villain: of('villain', villainId, `villain:${villainId}`),
    lieutenant: of('lieutenant', lieutenant, `lt:${lieutenant}`),
    cast: of('cast', cast.id, `cast:${cast.id}`),
    npc: cast.npc,
    hand: of('hand', handOf(campaign).id, 'hand'),
  };
};

/** Spec 026: ends a campaign and plays its last act through (`pick` chooses among the options, the first by default). */
export const retireThrough = (
  campaign: Campaign,
  state: CampaignState,
  pick: (options: OptionView[]) => OptionView = (options) => options[0],
): { campaign: Campaign; state: CampaignState } => {
  let played = retire(campaign, state);
  while (played.state.pending && !played.state.ending)
    played = choose(
      played.campaign,
      played.state,
      pick(played.state.pending.options).index,
    );
  return played;
};

/** Spec 026: the stub's company, `decisions` choices further on whatever they are (roads, towns, vigils, later arcs). */
const longCampaign = (decisions: number, seed = 'long') => {
  let { campaign, state } = playedCampaign(0);
  const random = createRandom(seed);
  for (let i = 0; i < decisions && state.pending; i++) {
    const open = state.pending.options.filter((o) => o.available);
    const option =
      state.pending.kind === 'arcEnd'
        ? open[0]
        : (open.find((o) => o.service === 'leave') ?? random.pick(open));
    ({ campaign, state } = choose(campaign, state, option.index));
  }
  return { campaign, state };
};

/** Spec 026: a company on its last evening, at the farewell, or at one of the two choices after it. */
export const closingCampaign = (
  step: 'farewell' | 'holdings' | 'future' = 'farewell',
  decisions = 8,
) => {
  const { campaign, state } = longCampaign(decisions);
  let played = retire(campaign, state);
  while (played.state.closing?.step !== step)
    played = choose(played.campaign, played.state, 0);
  return played;
};

/** Spec 026: a finished campaign, its last act played. */
export const finishedCampaign = (decisions = 8, seed?: string) => {
  const { campaign, state } = longCampaign(decisions, seed);
  return retireThrough(campaign, state);
};

/** The epilogue's lines about what was promised and the towns, whether the campaign is over or not. */
export const markLines = (
  campaign: Campaign,
  state: CampaignState,
  locale: 'en' | 'fr',
) =>
  factsOf(campaign, state)
    .filter((f) => f.chapter === 'promises' || f.chapter === 'places')
    .map((f) => factText(f, campaign, state, locale));

/** Spec 026 stage 2: the campaign the traces below come from. */
export const earlierCampaign = () => {
  const { campaign } = finishedCampaign(20);
  return { ...campaign, id: 'earlier', name: 'The Amber Lanterns' };
};

/** Spec 026 stage 2: a trace of an earlier company (someone outside the company is the one met, or remembered). */
export const legacyTrace = (
  kind: TraceKind = 'veteran',
  tone: Trace['tone'] = kind === 'grave' ? 'dark' : 'bright',
): Trace => ({
  id: 't0-1',
  kind,
  tone,
  campaign: 'earlier',
  company: { name: 'The Amber Lanterns', index: 0 },
  villainId: 'villain-grey-ledger',
  goalId: 'goal-barrows',
  place: { kind: 'town', name: 2 },
  ...((kind === 'veteran' || kind === 'grave') && {
    member: withSeededRandom('earlier-member', () => generateRandomCharacter()),
  }),
});

/** Spec 026 stage 2: the company in front of a trace of an earlier one (played with seeded choices until it comes). */
export const traceCampaign = (
  kind: 'tale' | 'veteran' | 'grave' = 'veteran',
  tone?: Trace['tone'],
) => {
  const trace = legacyTrace(kind, tone);
  for (let n = 0; n < 60; n++) {
    const started = playedCampaign(0).campaign;
    const [first] = started.arcs;
    let campaign: Campaign = {
      ...started,
      seed: `trace-${n}`,
      choices: [[]],
      arcs: [{ ...first, villainId: 'villain-lantern-widow', legacy: [trace] }],
    };
    let state = startState(campaign);
    const random = createRandom(`trace:${n}`);
    for (let i = 0; i < 40 && state.pending?.kind !== 'arcEnd'; i++) {
      if (!state.pending || state.situation?.trace) break;
      const open = state.pending.options.filter((o) => o.available);
      ({ campaign, state } = choose(campaign, state, random.pick(open).index));
    }
    if (state.situation?.trace) return { campaign, state };
  }
  throw new Error(`no ${kind} met`);
};

/** What the company did with a relic: the option of its choice that brings it about. */
const RELIC_CHOICES = {
  kept: 'keep',
  returned: 'give',
  destroyed: 'destroy',
  passed: 'pass',
} as const;

type RelicMoment =
  'carried' | 'told' | 'choice' | 'lost' | keyof typeof RELIC_CHOICES;

const relicMoments = new Map<
  RelicMoment,
  { campaign: Campaign; state: CampaignState }
>();

/**
 * Spec 027 stage 3: a campaign with a storied relic, played with seeded choices until it is found (`carried`), seen
 * in part (`told`), up for its choice, chosen for, or lost.
 */
export const relicCampaign = (until: RelicMoment = 'told') => {
  const found = relicMoments.get(until) ?? relicAt(until);
  relicMoments.set(until, found);
  return structuredClone(found);
};

const relicAt = (
  until: RelicMoment,
): { campaign: Campaign; state: CampaignState } => {
  if (!(until in RELIC_CHOICES)) return searchRelic(until);
  // What was chosen: one choice further than the moment it is asked.
  const { campaign, state } = relicCampaign('choice');
  const wanted = RELIC_CHOICES[until as keyof typeof RELIC_CHOICES];
  const { index } = state.pending!.options.find((o) => o.id === wanted)!;
  return choose(campaign, state, index);
};

const searchRelic = (until: RelicMoment) => {
  const there = (state: CampaignState) => {
    const relics = Object.values(state.relics ?? {});
    if (until === 'choice')
      return (
        situationById(state.situation?.id ?? '')?.when?.relic?.step === 'choice'
      );
    if (until === 'told')
      return relics.some((r) => r.state === 'carried' && r.told === 1);
    return relics.some((r) => r.state === until);
  };
  for (let n = 0; n < 200; n++) {
    let campaign: Campaign = {
      ...startCampaign(
        [eiraKragnir, eryndorThorne, korvusBlackiron],
        `relic-${n}`,
      ),
      id: `relic-${n}`,
    };
    let state = startState(campaign);
    const random = createRandom(`relic:${n}`);
    for (let i = 0; i < 250 && state.pending && state.arc < 3; i++) {
      if (there(state)) return { campaign, state };
      const open = state.pending.options.filter((o) => o.available);
      // Towns are left as soon as may be: relics are met on the road.
      const leave = open.find(
        (o) => o.service === 'leave' || o.service === 'back',
      );
      ({ campaign, state } = choose(
        campaign,
        state,
        state.pending.kind === 'arcEnd'
          ? 0
          : (leave ?? random.pick(open)).index,
      ));
    }
  }
  throw new Error(`no relic ${until}`);
};

/** A seeded player goes on with the arc until `there` holds (or to its end). */
export const playArc = (
  from: { campaign: Campaign; state: CampaignState },
  seed: string,
  there: (state: CampaignState) => boolean = () => false,
) => {
  let { campaign, state } = from;
  const random = createRandom(`player:${seed}`);
  while (
    state.pending &&
    state.pending.kind !== 'arcEnd' &&
    !state.ending &&
    !there(state)
  ) {
    const open = state.pending.options.filter((o) => o.available);
    // Out of town rather sooner than later.
    const out = open.find((o) => o.service === 'leave' || o.service === 'back');
    const option = out && random.next() < 0.5 ? out : random.pick(open);
    ({ campaign, state } = choose(campaign, state, option.index));
  }
  return { campaign, state };
};

/** Spec 028: a campaign whose first arc is a written story (the first one written unless told otherwise). */
export const storyCampaign = (
  there: (state: CampaignState) => boolean = () => false,
  seed = 'story',
  story = CAMPAIGN.stories[0],
) => {
  const company = withSeededRandom(`company:${seed}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  const started = startCampaign(company, seed);
  const [first] = started.arcs;
  const campaign: Campaign = {
    ...started,
    arcs: [
      {
        villainId: story.villain,
        goalId: story.goal,
        rules: first.rules,
        recruits: first.recruits,
        cast: [],
      },
    ],
  };
  return playArc({ campaign, state: startState(campaign) }, seed, there);
};

/** Spec 029: a campaign of `stories` told one after another, then its finale, played until `there` (or to its end). */
export const finaleCampaign = (
  there: (state: CampaignState) => boolean = () => false,
  seed = 'finale',
  stories = CAMPAIGN.stories.filter((s) => !s.finale).slice(0, 3),
  finale = CAMPAIGN.stories.find((s) => s.finale)!,
) => {
  const { campaign: started } = storyCampaign(() => true, seed, stories[0]);
  const arcs = [...stories, finale].map((story) => ({
    ...started.arcs[0],
    villainId: story.villain,
    goalId: story.goal,
  }));
  const campaign: Campaign = { ...started, arcs };
  let played = { campaign, state: startState(campaign) };
  for (let n = 0; n < arcs.length; n++) {
    if (n) played = choose(played.campaign, played.state, 0);
    played = playArc(
      played,
      `${seed}:${n}`,
      n === stories.length ? there : undefined,
    );
    if (played.state.pending?.kind !== 'arcEnd') break;
  }
  return played;
};
