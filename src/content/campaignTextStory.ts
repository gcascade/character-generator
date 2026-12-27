/**
 * Written stories in words (spec 028): what is said only if it happened (`[[flag?text]]`, `[[flag?text::else]]`), the
 * story's own words where the shared ones would do for anyone, why a road is taken, who taught a clue, what became of
 * everyone. Rendering only. Part of `campaignText.ts`.
 */
import type { Locale } from '../i18n';
import type { Campaign, CampaignState, Entry, Place } from '../types/campaign';
import { situationById } from './campaign';
import { handSign } from './campaignHand';
import { cluesFor } from './campaignClues';
import {
  holds,
  isWorldPlace,
  openLeads,
  placeOf,
  storyOf,
  worldPlace,
} from './campaignStory';
import { CAMPAIGN_TEXTS } from './data';
import type { CampaignTexts, StoryTexts } from './data';
import { createRandom } from './random';

/** The innermost conditions: one may stand inside another. */
const CONDITION = /\[\[([^?[\]]+)\?((?:(?!\[\[|\]\])[\s\S])*)\]\]/g;

/** Keeps the parts of a text whose condition holds (as the world stood before step `before`). */
export const sift = (
  text: string,
  state: CampaignState,
  before = Infinity,
): string => {
  if (!text.includes('[[')) return text;
  let read = text;
  for (let last = ''; last !== read;) {
    last = read;
    read = read.replace(CONDITION, (_, condition: string, body: string) => {
      const [yes, no = ''] = body.split('::');
      return holds(state, condition, before) ? yes : no;
    });
  }
  return read
    .replace(/ {2,}/g, ' ')
    .replace(/ (?=\u202f)/g, '')
    .replace(/ *\n\n\s*/g, '\n\n')
    .trim();
};

/** The texts of the story an arc tells, if it tells one. */
export const storyTextsOf = (
  campaign: Campaign,
  arc: number,
  locale: Locale,
): StoryTexts | undefined => {
  const story = storyOf(campaign, arc);
  return story && CAMPAIGN_TEXTS[locale].stories[story.id];
};

const MERGED = new Map<string, CampaignTexts>();

/** The campaign's texts as an arc reads them: a written story brings its own words for what the others share. */
export const textsFor = (
  campaign: Campaign,
  arc: number,
  locale: Locale,
): CampaignTexts => {
  const shared = CAMPAIGN_TEXTS[locale];
  const story = storyOf(campaign, arc);
  if (!story) return shared;
  const key = `${locale}:${story.id}`;
  let merged = MERGED.get(key);
  if (!merged) {
    const own = shared.stories[story.id];
    merged = {
      ...shared,
      villains: {
        ...shared.villains,
        [story.villain]: {
          ...shared.villains[story.villain],
          ...own.villain,
        },
      },
      clues: { ...shared.clues, ...own.clues },
      acts: {
        lead: { ...shared.acts.lead, ...own.acts.lead },
        hunt: { ...shared.acts.hunt, ...own.acts.hunt },
        confrontation: {
          ...shared.acts.confrontation,
          ...own.acts.confrontation,
        },
      },
      vigil: {
        ...shared.vigil,
        ...own.vigil,
        nights: { ...shared.vigil.nights, ...own.vigil.nights },
      },
      towns: { ...shared.towns, ...own.towns },
      settings: own.settings ?? shared.settings,
      noReturn: { ...shared.noReturn, ...own.noReturn },
      duel: {
        ...shared.duel,
        ...own.duel,
        bargain: { ...shared.duel.bargain, ...own.duel.bargain },
        surrender: { ...shared.duel.surrender, ...own.duel.surrender },
      },
      narrator: Object.fromEntries(
        Object.entries(shared.narrator).map(([voice, lines]) => [
          voice,
          {
            // Its own last word on an ending stands for every fate of it.
            ...Object.fromEntries(
              Object.entries(lines).filter(
                ([line]) =>
                  !Object.keys(own.narrator).some(
                    (k) => k.startsWith('end-') && line.startsWith(`${k}-`),
                  ),
              ),
            ),
            ...own.narrator,
          },
        ]),
      ) as CampaignTexts['narrator'],
    };
    MERGED.set(key, merged);
  }
  return merged;
};

/** The arc's story opens: what has happened, whom it hurts, why this company goes. */
export const storyOpening = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): string[] | undefined =>
  storyTextsOf(campaign, state.arc, locale)
    ?.opening.map((line) =>
      // Spec 029: a finale opens on the sign at the foot of the letters.
      sift(line, state).replaceAll('{sign}', handSign(campaign, locale)),
    )
    .filter(Boolean);

/** Why a road is worth taking: the lead it follows (in any story), or what the company needs. */
export const leadLine = (
  state: CampaignState,
  campaign: Campaign,
  lead: string,
  locale: Locale,
  arc = state.arc,
): string => {
  const own =
    CAMPAIGN_TEXTS[locale].stories[situationById(lead)?.story?.id ?? ''] ??
    storyTextsOf(campaign, arc, locale);
  return sift(own?.leads[lead] ?? '', state);
};

/** How the company gets there: the first time, or back again. */
export const wayLine = (
  place: Place,
  known: boolean,
  locale: Locale,
  key: string,
  /** The story told now: it may know its own way to a town another one wrote. */
  story?: string,
): string | undefined => {
  const id = isWorldPlace(place) ? worldPlace(place).id : `town:${place.name}`;
  const texts =
    CAMPAIGN_TEXTS[locale].stories[story ?? '']?.places?.[id] ??
    CAMPAIGN_TEXTS[locale].world.places[id];
  const lines = known ? (texts?.back ?? texts?.way) : texts?.way;
  return lines?.length ? createRandom(`way:${key}`).pick(lines) : undefined;
};

/** The leads open now, for the journal: where, and why. */
export const leadsOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): { place: Place; text: string }[] => {
  if (!state.story || state.act === 'confrontation' || state.ending) return [];
  return [
    ...openLeads(state, campaign),
    ...openLeads(state, campaign, true),
  ].flatMap((s) => {
    const text = leadLine(state, campaign, s.id, locale);
    return text && state.situation?.id !== s.id
      ? [{ place: placeOf(s.story!.at!), text }]
      : [];
  });
};

/** Who or what taught a clue of the arc: the scene it was learned in says so. */
export const clueSource = (
  campaign: Campaign,
  state: CampaignState,
  arc: number,
  clue: string,
  locale: Locale,
): string | undefined => {
  const texts = storyTextsOf(campaign, arc, locale);
  if (!texts) return undefined;
  const entry = state.history.find((e) =>
    e.effects.some((x) => x.kind === 'clue' && x.clue === clue && !x.studied),
  );
  const kind = cluesFor(campaign, arc).find((c) => c.id === clue)?.kind;
  if (!entry || !kind) return undefined;
  const { sources } = texts;
  if (entry.kind === 'night') return sources.night;
  if (!entry.situationId) return undefined;
  return sources[`${entry.situationId}.${kind}`] ?? sources[entry.situationId];
};

/** Once the arc is over: what became of everyone the story knows. */
export const storyAftermath = (
  campaign: Campaign,
  state: CampaignState,
  arc: number,
  locale: Locale,
): string => {
  const story = storyOf(campaign, arc);
  const over = story && state.world?.[`over:${story.id}`];
  if (!story || over === undefined) return '';
  return CAMPAIGN_TEXTS[locale].stories[story.id].aftermath
    .map((line) => sift(line, state, over + 1))
    .filter(Boolean)
    .join(' ');
};

/** Spec 029: a letter an older story left behind, and whoever sends it on (read as the world stood that day). */
export const broughtLine = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
): string =>
  sift(
    CAMPAIGN_TEXTS[locale].stories[entry.story ?? '']?.brought ?? '',
    state,
    entry.index + 1,
  ).replaceAll('{sign}', handSign(campaign, locale));

/** Someone or something of the story steps into the confrontation. */
export const stepInLine = (
  entry: Entry,
  campaign: Campaign,
  arc: number,
  locale: Locale,
): string => {
  const texts = storyTextsOf(campaign, arc, locale)?.stepIns[
    entry.prepared?.story ?? ''
  ];
  if (!texts) return '';
  const { risk } = entry.prepared!;
  return [texts.text, risk && texts[risk]].filter(Boolean).join(' ');
};
