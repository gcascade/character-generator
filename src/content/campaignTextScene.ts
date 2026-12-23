/**
 * What stands around a scene: exits, farewells, settings, the sky after a roll. Rendering only. Part of
 * `campaignText.ts`.
 */
import type { Locale } from '../i18n';
import type {
  Campaign,
  CampaignState,
  Entry,
  Modifier,
  Outcome,
  Place,
  Sky,
} from '../types/campaign';
import { isClimax, situationById } from './campaign';
import { standingOf } from './campaignMarks';
import { skyModifiers } from './campaignSky';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';
import {
  capitalized,
  castExtras,
  fill,
  namesFor,
  peopleFor,
  placeName,
  villainOf,
} from './campaignTextPeople';
import { textsFor } from './campaignTextStory';

const FAILED = new Set<Outcome>(['failure', 'critical-failure']);

/** Entries told within a scene without ending it: the narrator, terms refused in the middle of a duel. */
const within = (entry: Entry) =>
  entry.kind === 'announcement' || entry.kind === 'bargain';

/** The entry at `index` ended its scene: the next thing told is not that scene going on. */
export const sceneEnded = (state: CampaignState, index: number) => {
  const entry = state.history[index];
  if (entry?.kind !== 'situation' || !entry.situationId) return false;
  for (let j = index + 1; j < state.history.length; j++) {
    const next = state.history[j];
    if (next.kind === 'announcement') continue;
    return !(
      next.kind === 'situation' && next.situationId === entry.situationId
    );
  }
  return state.situation?.id !== entry.situationId;
};

/** What an outcome that ends a scene means (an option's own line first). */
export const exitLine = (
  situationId: string,
  optionId: string | undefined,
  outcome: Outcome,
  locale: Locale,
): string | undefined => {
  const exits = CAMPAIGN_TEXTS[locale].situations[situationId]?.exits;
  if (!exits) return undefined;
  const own = optionId ? exits[optionId] : undefined;
  const line =
    (typeof own === 'object' ? own[outcome] : undefined) ?? exits[outcome];
  return typeof line === 'string' ? line : undefined;
};

/** The entry's scene was the arc's last (a climax): its ending tells what it meant. */
const endsArc = (entry: Entry) => {
  const situation = entry.situationId && situationById(entry.situationId);
  return !!situation && isClimax(situation);
};

/** The exit line of the entry at `index`, when it ended its scene (not a climax). */
export const exitOf = (
  state: CampaignState,
  campaign: Campaign,
  index: number,
  locale: Locale,
  arc = arcOfIndex(state, index),
) => {
  const entry = state.history[index];
  if (!sceneEnded(state, index) || endsArc(entry)) return undefined;
  // Spec 026: the last evening's farewell ends on its own words.
  if (situationById(entry.situationId!)?.camp === 'farewell') return undefined;
  // Second playtest: every camp talk ended on the same words; they now have several ways to end.
  const line = situationById(entry.situationId!)?.camp
    ? createRandom(`${campaign.seed}:closing:${entry.index}`).pick(
        CAMPAIGN_TEXTS[locale].vigil.closing[entry.outcome],
      )
    : exitLine(entry.situationId!, entry.option, entry.outcome, locale);
  if (!line) return undefined;
  // Third playtest: an exit that only says the outcome over again is not told.
  if (repeatsOutcome(entry, line, locale)) return undefined;
  // Second playtest: "the company goes its own way", then "the company leaves the forest": the farewell is enough.
  if (isCommonExit(line, locale) && leavingLine(campaign, state, index, locale))
    return undefined;
  return fill(
    line,
    namesFor(state, campaign, { actor: entry.actor, other: entry.other }),
    villainOf(campaign, arc, locale),
    castExtras(campaign, entry.cast, locale),
    peopleFor(campaign, locale, entry),
  );
};

const repeatsOutcome = (entry: Entry, exit: string, locale: Locale) =>
  CAMPAIGN_TEXTS[locale].situations[entry.situationId ?? '']?.nodes[
    entry.node ?? ''
  ]?.outcomes[entry.option ?? '']?.[entry.outcome] === exit;

/** Exits written once for many scenes: they say nothing the outcome has not told (counted once per locale). */
const COMMON_EXIT = 4;
const commonExits = new Map<Locale, Set<string>>();
const isCommonExit = (line: string, locale: Locale) => {
  let common = commonExits.get(locale);
  if (!common) {
    const uses = new Map<string, number>();
    for (const { exits } of Object.values(CAMPAIGN_TEXTS[locale].situations))
      for (const exit of Object.values(exits ?? {}))
        if (typeof exit === 'string') uses.set(exit, (uses.get(exit) ?? 0) + 1);
    common = new Set(
      [...uses].filter(([, n]) => n >= COMMON_EXIT).map(([exit]) => exit),
    );
    commonExits.set(locale, common);
  }
  return common.has(line);
};

/** Where the company was when the entry at `index` was told: the arc's start, then each road taken. */
export const placeAt = (state: CampaignState, index: number): Place => {
  let arc = 0;
  let roads = 0;
  for (let j = 0; j < index && j < state.history.length; j++) {
    const entry = state.history[j];
    if (entry.kind === 'arcEnd') {
      if (arc === state.arc) break;
      arc += 1;
      roads = 0;
    } else if (entry.kind === 'crossroads' && entry.place) roads += 1;
    // Spec 021 stage 6, spec 027: the confrontation took the company to its adversary's lair.
    else if (
      (entry.announce === 'lair-town' || entry.announce === 'lair-wild') &&
      entry.place
    )
      roads += 1;
  }
  const stops = state.trail.filter((s) => s.arc === arc);
  return (stops[roads] ?? stops.at(-1) ?? { place: state.place }).place;
};

const withPlace = (text: string, place: Place, locale: Locale) => {
  const name = placeName(place, locale);
  return text
    .replaceAll('{Place}', capitalized(name))
    .replaceAll('{place}', name);
};

/**
 * Spec 020 stage 5: a town that barred the company says so on arrival, before the list of its buildings (all shut).
 * The line is drawn from the day and the town, so it stays the same when the page is opened again.
 */
export const refusedLine = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): string | undefined => {
  const place = state.town?.place;
  if (state.pending?.kind !== 'town' || !place || !state.marks)
    return undefined;
  if (state.graded) {
    // Graded rules: the gate line only when every building turned the company away on this visit.
    const doors = state.pending.options.filter((o) => o.building);
    if (!doors.length || doors.some((o) => o.available)) return undefined;
  } else if (standingOf(state, place) !== 'barred') return undefined;
  const lines = CAMPAIGN_TEXTS[locale].standing.refused;
  const random = createRandom(
    `${campaign.seed}:refused:${state.day}:${place.name}`,
  );
  return withPlace(random.pick(lines), place, locale);
};

/** Scenes met in the street; the other town scenes outside a building (gates, arrests) end on their own words. */
const STREET_SCENES = new Set([
  ...CAMPAIGN.streets,
  ...CAMPAIGN.incidents,
  'debt-collector',
]);

/**
 * Third playtest: where a town scene ends: a building's door only closes behind a company that had walked in, the
 * street's scenes end in the street.
 */
const townFarewell = (state: CampaignState, index: number, scene: string) => {
  for (let j = index - 1; j >= 0; j--) {
    const before = state.history[j];
    if (before.kind === 'announcement' || before.situationId === scene)
      continue;
    if (before.building && before.kind !== 'situation') return 'town';
    break;
  }
  return STREET_SCENES.has(scene) ? 'street' : undefined;
};

/**
 * The company leaving the scene of the entry at `index`, told before what comes next (a road, a town, an act, another
 * scene). Nothing while the scene goes on, after a climax, or when the story stops there.
 */
export const leavingLine = (
  campaign: Campaign,
  state: CampaignState,
  index: number,
  locale: Locale,
) => {
  const entry = state.history[index];
  if (!sceneEnded(state, index) || endsArc(entry)) return undefined;
  const next = state.history
    .slice(index + 1)
    .find((e) => e.kind !== 'announcement');
  if (next?.kind === 'arcEnd') return undefined;
  if (!next && (state.ending || state.pending?.kind === 'arcEnd')) {
    return undefined;
  }
  const situation = situationById(entry.situationId!)!;
  // Spec 028: a story's scene is over when it says so.
  if (situation.story) return undefined;
  // Second playtest: one farewell is enough. A personal quest's and a camp talk's exit already leaves the scene, and
  // so does the exit of a scene the company only walked past.
  if (
    situation.when?.thread ||
    situation.when?.trace ||
    situation.when?.relic ||
    situation.camp
  )
    return undefined;
  if (entry.outcome === 'auto') {
    const exit = exitLine(situation.id, entry.option, 'auto', locale);
    if (
      exit &&
      !isCommonExit(exit, locale) &&
      !repeatsOutcome(entry, exit, locale)
    )
      return undefined;
  }
  // Third playtest: a hostage not freed never waves the company goodbye.
  if (situation.when?.move === 'hostage' && FAILED.has(entry.outcome))
    return undefined;
  const texts = CAMPAIGN_TEXTS[locale];
  const kind = entry.inTown
    ? townFarewell(state, index, situation.id)
    : situation.kind;
  const lines = entry.cast
    ? texts.leavings.person
    : (texts.situations[situation.id]?.leave ??
      (kind && texts.leavings[kind]) ??
      []);
  if (!lines.length) return undefined;
  const random = createRandom(`${campaign.seed}:leave:${entry.index}`);
  const line = random.pick(lines);
  return fill(
    withPlace(line, placeAt(state, index), locale),
    namesFor(state, campaign, { actor: entry.actor, other: entry.other }),
    villainOf(campaign, arcOfIndex(state, index), locale),
    castExtras(campaign, entry.cast, locale),
    peopleFor(campaign, locale, entry),
  );
};

/** The last act (spec 026) follows its arc's end, and still belongs to it. */
const arcOfIndex = (state: CampaignState, index: number) =>
  Math.min(
    state.arc,
    state.history.slice(0, index).filter((e) => e.kind === 'arcEnd').length,
  );

/** The scene's setting: its sky and its place (rules ≥ 3). */
export const settingLine = (
  sky: Sky | undefined,
  place: Place,
  locale: Locale,
  key = '',
  told = 0,
  settings = CAMPAIGN_TEXTS[locale].settings,
) => {
  if (!sky) return undefined;
  const lines = settings[sky.time]?.[sky.weather];
  if (!lines?.length) return undefined;
  // Second playtest: the lines of one sky take turns (`told` = how often this sky was seen before).
  const first = createRandom(`setting:${key}:${sky.time}:${sky.weather}`).int(
    lines.length,
  );
  return withPlace(lines[(first + told) % lines.length], place, locale);
};

/** The arc history position `index` belongs to. */
const arcAt = (state: CampaignState, index: number) => {
  let arc = 0;
  for (let j = 0; j < index; j++)
    if (state.history[j].kind === 'arcEnd') arc += 1;
  return arc;
};

/** How many scenes before history position `index` stood under the same sky. */
const skyTold = (state: CampaignState, index: number, sky: Sky) => {
  let n = 0;
  let scene: string | undefined;
  for (let j = 0; j < index && j < state.history.length; j++) {
    const entry = state.history[j];
    if (entry.kind === 'announcement') continue;
    const opens = entry.situationId !== scene;
    scene = entry.situationId;
    if (
      opens &&
      entry.sky?.time === sky.time &&
      entry.sky.weather === sky.weather
    )
      n += 1;
  }
  return n;
};

/**
 * Second playtest: whether the setting would say again what the scene before it said (same sky, same place), or call a
 * fireside talk's night a day (arcs before rules 33 drew a sky for it).
 */
const sameSetting = (
  state: CampaignState,
  index: number,
  situationId: string | undefined,
  sky: Sky,
  place: Place,
) => {
  if (situationById(situationId ?? '')?.camp) return true;
  for (let j = index - 1; j >= 0; j--) {
    const before = state.history[j];
    if (before.kind === 'announcement') continue;
    if (before.kind !== 'situation' || !before.sky) return false;
    const there = placeAt(state, j);
    return (
      before.sky.time === sky.time &&
      before.sky.weather === sky.weather &&
      there.kind === place.kind &&
      there.name === place.name
    );
  }
  return false;
};

/** Where the entry at `index` opens a scene with a sky (rules ≥ 3), the scene's setting. */
export const settingOf = (
  campaign: Campaign,
  state: CampaignState,
  index: number,
  locale: Locale,
) => {
  const entry = state.history[index];
  if (entry?.kind !== 'situation' || !entry.sky) return undefined;
  for (let j = index - 1; j >= 0; j--) {
    const before = state.history[j];
    if (within(before)) continue;
    if (before.kind === 'situation' && before.situationId === entry.situationId)
      return undefined;
    break;
  }
  const place = placeAt(state, index);
  if (sameSetting(state, index, entry.situationId, entry.sky, place))
    return undefined;
  return settingLine(
    entry.sky,
    place,
    locale,
    campaign.seed,
    skyTold(state, index, entry.sky),
    textsFor(campaign, arcAt(state, index), locale).settings,
  );
};

/** The setting of the scene now waiting, when it has just begun (the same line `settingOf` tells later). */
export const pendingSetting = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
) => {
  const sky = state.situation?.sky;
  if (state.pending?.kind !== 'situation' || !sky) return undefined;
  const last = state.history.findLast((e) => !within(e));
  if (last?.kind === 'situation' && last.situationId === state.situation!.id)
    return undefined;
  if (
    sameSetting(
      state,
      state.history.length,
      state.situation!.id,
      sky,
      state.place,
    )
  )
    return undefined;
  return settingLine(
    sky,
    state.place,
    locale,
    campaign.seed,
    skyTold(state, state.history.length, sky),
    textsFor(campaign, state.arc, locale).settings,
  );
};

/** What the sky did to the entry's roll, told after it (never before the choice). */
export const skyCounted = (entry: Entry): Modifier[] => {
  if (entry.roll === undefined || entry.inTown || !entry.sky) return [];
  const option = situationById(entry.situationId ?? '')?.nodes[
    entry.node ?? ''
  ]?.options.find((o) => o.id === entry.option);
  if (!option?.skill || option.reply) return [];
  // Second playtest: only what went the way of the outcome is told (no "the dark counted against them" on a success).
  const won =
    entry.outcome === 'success' || entry.outcome === 'critical-success';
  return skyModifiers(entry.sky, option.skill).filter(
    (m) => m.value > 0 === won,
  );
};

/** The ui key telling one of `skyCounted`'s modifiers (`campaign.skyCounted.<key>`). */
export const skyCountedKey = (
  modifier: Modifier,
): 'fog' | 'storm' | 'snow' | 'night' | 'nightCover' => {
  const part = modifier.source.replace(/^sky\./, '');
  if (part === 'night' && modifier.value > 0) return 'nightCover';
  return part as 'fog' | 'storm' | 'snow' | 'night';
};
