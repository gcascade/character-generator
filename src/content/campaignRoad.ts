/**
 * Roads and places: new places, rumours that lead somewhere, the crossroads. Part of `campaign.ts`; no module-level
 * value may call into the cycle.
 */
import { PLACE_KINDS } from '../types/campaign';
import type {
  Campaign,
  CampaignState,
  Decision,
  OptionView,
  Place,
  PlaceKind,
  Situation,
} from '../types/campaign';
import { limpDays } from './campaignMarks';
import { hasLeadingRumours, rulesOf } from './campaignPlot';
import { factionIn, hasLivingTowns, rulerKeyHere } from './campaignTowns';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import type { Random } from './random';
import {
  T,
  beginSituation,
  companyHas,
  fits,
  freeMembers,
  inRules,
  stageAt,
} from './campaign';
import { rememberingTown } from './campaignLegacy';
import { announce } from './campaignOutcome';
import { isWorldPlace, roadBack } from './campaignStory';

/** Spec 021 stage 5: the faction and ruler a town scene names (rules ≥ 11). */
export const townNames = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  random: Random,
): { faction?: string; ruler?: string } => {
  if (situation.kind !== 'town' || !hasLivingTowns(campaign, state.arc)) {
    return {};
  }
  const place = state.town?.place ?? state.place;
  const kind = situation.when?.townFaction;
  const faction = kind ? factionIn(place, kind, random) : undefined;
  const ruler = rulerKeyHere(campaign, state);
  return { ...(faction && { faction }), ...(ruler && { ruler }) };
};

const NAMES = new Map<string, number[]>();
/** Every name a kind of place may have under these rules (cached: they never change). */
const namesOf = (kind: PlaceKind, rules: number) => {
  const key = `${kind}|${kind === 'town' ? rules : ''}`;
  let names = NAMES.get(key);
  if (!names) {
    // Spec 021 stage 6: places added later (hamlets, the capital) only reach new arcs (research R9).
    names = Array.from(
      { length: CAMPAIGN.places[kind].names },
      (_, i) => i,
    ).filter(
      (i) => kind !== 'town' || (CAMPAIGN.towns[i]?.since ?? 0) <= rules,
    );
    NAMES.set(key, names);
  }
  return names;
};

/** A new place of a kind, its name not yet used (research R8). */
export const newPlace = (
  state: CampaignState,
  random: Random,
  kind: PlaceKind,
  rules: number,
): Place => {
  const used = new Set(
    state.places.filter((p) => p.kind === kind).map((p) => p.name),
  );
  const names = namesOf(kind, rules);
  const fresh = names.filter((n) => !used.has(n));
  return { kind, name: random.pick(fresh.length ? fresh : names) };
};

export const samePlace = (a: Place, b: Place) =>
  a.kind === b.kind && a.name === b.name;

export const visit = (state: CampaignState, place: Place) => {
  state.place = place;
  state.trail.push({ place, arc: state.arc });
  if (!state.places.some((p) => samePlace(p, place))) state.places.push(place);
};

/** Rules ≥ 26: the scenes a rumour leads to. */
const rumourScenes = (rumour: string, rules: number) =>
  CAMPAIGN.situations.filter(
    (s) => s.when?.rumour === rumour && inRules(s, rules),
  );

/**
 * Rules ≥ 26 (maintainer feedback): a rumour heard leads somewhere the roads will then show: a known place of the
 * kind its scene is found in, or a new one (`${seed}:rumour:place:<rumour>:<index>`). Rumours found anywhere lead
 * nowhere in particular.
 */
export const placeRumour = (
  state: CampaignState,
  campaign: Campaign,
  rumour: string,
) => {
  if (!hasLeadingRumours(campaign, state.arc)) return;
  const rules = rulesOf(campaign, state.arc);
  const kinds = [
    ...new Set(rumourScenes(rumour, rules).flatMap((s) => s.places ?? [])),
  ].filter((k) => k !== 'town');
  if (!kinds.length) return;
  const random = createRandom(
    `${campaign.seed}:rumour:place:${rumour}:${state.index}`,
  );
  const known = state.places.filter(
    (p) =>
      !isWorldPlace(p) &&
      (kinds as PlaceKind[]).includes(p.kind) &&
      !samePlace(p, state.place),
  );
  const place =
    known.length && random.next() < 0.5
      ? random.pick(known)
      : newPlace(state, random, random.pick(kinds), rules);
  (state.rumourPlaces ??= {})[rumour] = place;
};

/** Rules ≥ 26: the rumour the roads point to (the oldest one heard whose place is elsewhere). */
const leadingRumour = (state: CampaignState, campaign: Campaign) =>
  hasLeadingRumours(campaign, state.arc)
    ? state.rumours.find((r) => {
        const place = state.rumourPlaces?.[r];
        return !!place && !samePlace(place, state.place);
      })
    : undefined;

/**
 * Rules ≥ 26: the company reached the place a rumour spoke of: its scene, most likely (`tuning.rumours.follow`,
 * `${seed}:rumour:follow:<index>`), else the narrator says it led nowhere and the road goes on.
 */
export const followRumour = (
  state: CampaignState,
  campaign: Campaign,
  rumour: string,
) => {
  const rules = rulesOf(campaign, state.arc);
  if (state.rumourPlaces) delete state.rumourPlaces[rumour];
  const scenes = rumourScenes(rumour, rules).filter(
    (s) =>
      (!s.places || s.places.includes(state.place.kind)) &&
      fits(state, campaign, s),
  );
  const random = createRandom(`${campaign.seed}:rumour:follow:${state.index}`);
  if (
    scenes.length &&
    random.next() < (CAMPAIGN.tuning.rumours?.follow ?? 0.85)
  ) {
    beginSituation(state, campaign, random.pick(scenes).id);
    return true;
  }
  state.rumours = state.rumours.filter((r) => r !== rumour);
  announce(state, 'rumour-cold', [], undefined, undefined, { rumour });
  return false;
};

/** Whether a crossroads comes before the next situation (R8). */
export const crossroadsNow = (state: CampaignState, campaign: Campaign) =>
  state.turn > 0 &&
  stageAt(state, campaign.seed) !== 'climax' &&
  createRandom(`${campaign.seed}:road:${state.arc}:${state.turn}`).next() <
    T.crossroadsChance;

/** 2–3 destinations of distinct kinds, sometimes a known place, and a camp when tired (R8). */
export const crossroadsFor = (
  state: CampaignState,
  campaign: Campaign,
): Decision => {
  const random = createRandom(
    `${campaign.seed}:road:${state.arc}:${state.turn}:ways`,
  );
  const count = 2 + random.int(2);
  const places: { place: Place; known: boolean }[] = [];
  // Spec 028: a story's own places are only gone back to for a reason.
  const known = state.places.filter(
    (p) => !samePlace(p, state.place) && !isWorldPlace(p),
  );
  if (known.length && random.next() < 1 / 3) {
    places.push({ place: random.pick(known), known: true });
  }
  const kinds = PLACE_KINDS.filter(
    (k) => !places.some((p) => p.place.kind === k),
  );
  while (places.length < count) {
    const kind = random.pick(kinds);
    kinds.splice(kinds.indexOf(kind), 1);
    places.push({
      place: newPlace(state, random, kind, rulesOf(campaign, state.arc)),
      known: false,
    });
  }
  // Spec 026 stage 2: a road to a town may lead where an earlier company left its mark.
  const remembering = rememberingTown(state, campaign);
  const town = places.find((p) => p.place.kind === 'town' && !p.known);
  if (
    remembering &&
    town &&
    !state.places.some((p) => samePlace(p, remembering))
  )
    town.place = remembering;
  // Rules ≥ 26: a rumour heard points one road to where it leads (in place of the road of that kind, else the last).
  const rumour = leadingRumour(state, campaign);
  const rumoured = rumour ? state.rumourPlaces![rumour] : undefined;
  if (rumoured && !places.some((p) => samePlace(p.place, rumoured))) {
    const same = places.findIndex((p) => p.place.kind === rumoured.kind);
    places[same >= 0 ? same : places.length - 1] = {
      place: rumoured,
      known: state.places.some((p) => samePlace(p, rumoured)),
    };
  }
  const back = roadBack(state, campaign, random);
  if (back && !places.some((p) => samePlace(p.place, back.place))) {
    const same = places.findIndex(
      (p) =>
        p.place.kind === back.place.kind &&
        !(rumoured && samePlace(p.place, rumoured)),
    );
    places[same >= 0 ? same : places.length] = {
      place: back.place,
      known: true,
    };
  }
  places.sort(
    (a, b) =>
      PLACE_KINDS.indexOf(a.place.kind) - PLACE_KINDS.indexOf(b.place.kind),
  );
  // A cart bought at the stables shortens the next road (stage 3), a map the wild ones (stage 4).
  const cart = state.flags.includes('cart') ? T.cartDays : 0;
  const pathfinder = companyHas(state, 'pathfinder');
  const options: OptionView[] = places.map((destination, index) => {
    const data = CAMPAIGN.places[destination.place.kind];
    const [min, max] = data.travel;
    const days = min + random.int(max - min + 1);
    const wild = ['forest', 'mountain', 'marsh'].includes(
      destination.place.kind,
    );
    const saved = cart + (pathfinder && wild ? 1 : 0);
    return {
      index,
      id: destination.place.kind,
      destination,
      ...(rumoured &&
        samePlace(destination.place, rumoured) && { rumour: rumour! }),
      ...(back &&
        samePlace(destination.place, back.place) && { lead: back.lead }),
      // Spec 020 stage 5: a limp slows the company on wild roads.
      cost: {
        days:
          Math.max(1, days - saved) + limpDays(state, destination.place.kind),
      },
      danger: data.danger,
      modifiers: [],
      available: true,
    };
  });
  const tired = freeMembers(state).some((id) => state.members[id].fatigue >= 2);
  if (tired) {
    options.push({
      index: options.length,
      id: 'camp',
      cost: { days: 1 },
      modifiers: [],
      available: true,
    });
  }
  return { kind: 'crossroads', options };
};
