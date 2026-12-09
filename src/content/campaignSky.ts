/**
 * Campaign plot (spec 020) stage 3: the time of day and the weather of each scene (research R7).
 * Drawn from its own stream `${seed}:sky:${arc}:${turn}`, so no other draw changes; only arcs with rules ≥ 3 have one.
 */
import type { Locale } from '../i18n';
import type {
  Campaign,
  Modifier,
  Season,
  Sky,
  TimeOfDay,
  Weather,
} from '../types/campaign';
import { TIMES_OF_DAY, WEATHERS } from '../types/campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { rulesOf } from './campaignPlot';
import { createRandom, type Random } from './random';

const draw = <T extends string>(
  random: Random,
  items: readonly T[],
  weights: Record<T, number>,
): T => {
  const total = items.reduce((s, item) => s + (weights[item] ?? 0), 0);
  let roll = random.next() * total;
  for (const item of items) {
    roll -= weights[item] ?? 0;
    if (roll < 0) return item;
  }
  return items[items.length - 1];
};

/** The sky of the scene drawn at `turn` of `arc`; `undefined` for arcs begun before stage 3. */
export const skyOf = (
  campaign: Campaign,
  arc: number,
  turn: number,
  season: Season,
): Sky | undefined => {
  if (rulesOf(campaign, arc) < 3) return undefined;
  const weights = CAMPAIGN.tuning.sky.weights[season];
  const random = createRandom(`${campaign.seed}:sky:${arc}:${turn}`);
  const time = draw<TimeOfDay>(random, TIMES_OF_DAY, weights.time);
  const weather = draw<Weather>(random, WEATHERS, weights.weather);
  return { time, weather };
};

/** What the sky does to a roll of `skill` (source `sky.<weather or time>`), weather first. */
export const skyModifiers = (
  sky: Sky | undefined,
  skill: string,
): Modifier[] => {
  if (!sky) return [];
  const modifiers: Modifier[] = [];
  for (const part of [sky.weather, sky.time]) {
    const table = CAMPAIGN.tuning.sky.modifiers[part];
    if (!table) continue;
    const value = table[skill] ?? table['*'];
    if (value) modifiers.push({ source: `sky.${part}`, value });
  }
  return modifiers;
};

/** The sky in words, for the page header. */
export const skyWords = (sky: Sky, locale: Locale) => {
  const words = CAMPAIGN_TEXTS[locale].sky;
  return { time: words.time[sky.time], weather: words.weather[sky.weather] };
};

/** Whether a sky makes some rolls harder (its setting line then says so). */
export const skyIsHard = (sky: Sky | undefined) =>
  !!sky &&
  [sky.weather, sky.time].some((part) => CAMPAIGN.tuning.sky.modifiers[part]);
