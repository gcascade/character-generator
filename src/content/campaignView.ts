import { freeMembers } from './campaign';
import { renderEntryScene } from './campaignText';
import { placeTitle } from './campaignTextPeople';
import type { Locale, MessageKey } from '../i18n';
import type { Campaign, CampaignState, Entry } from '../types/campaign';

/**
 * Spec 020 stage 6: pure helpers for the play page. Words for numbers, the scene before the outcome, the
 * pictograms of a member's condition and what changed after a choice. Never reads a hidden value (discontent,
 * tolerance, clashes).
 */

/** The reputation as a word key: −3 (hated) to 3 (renowned); the engine's −5..5 is clamped. */
export const reputationWord = (value: number): MessageKey =>
  `campaign.reputation.word.${Math.max(-3, Math.min(3, Math.round(value)))}` as MessageKey;

/** A number of days in words, for the cards: "two days", « deux jours »; "many days" past twelve. */
export const daysWord = (days: number, t: (key: MessageKey) => string) =>
  days >= 1 && days <= 12
    ? t(`campaign.card.days.${Math.round(days)}` as MessageKey)
    : t('campaign.card.days.many');

/** Rations as whole days of food for the free members. */
export const foodDays = (state: CampaignState) =>
  Math.floor(state.supplies / Math.max(1, freeMembers(state).length));

/** The last entry that was a choice (not the narrator, not an arc's end), and where it is in the history. */
export const lastChoice = (state: CampaignState) => {
  for (let i = state.history.length - 1; i >= 0; i--) {
    const entry = state.history[i];
    // Spec 026: the last evening answers no scene.
    if (entry.kind === 'arcEnd' || entry.announce?.startsWith('evening-'))
      return undefined;
    if (entry.kind !== 'announcement') return { entry, at: i };
  }
  return undefined;
};

/**
 * The scene the shown outcome answered, folded to one line: its place and its text. Undefined at an arc's start,
 * after a road, a town or a recruit.
 */
export const previousScene = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): { place: string; text: string } | undefined => {
  const last = lastChoice(state);
  if (!last || last.entry.kind !== 'situation') return undefined;
  const text = renderEntryScene(last.entry, state, campaign, locale);
  if (!text) return undefined;
  return { place: placeTitle(state.place, locale), text };
};

/** A member's condition, as pictogram ids, always in this order. */
export const CONDITIONS = [
  'wound',
  'fatigue',
  'ailment',
  'curse',
  'dire',
  'injury',
  'hunger',
] as const;

export type Condition = (typeof CONDITIONS)[number];

export const conditionsOf = (state: CampaignState, id: string): Condition[] => {
  const m = state.members[id];
  if (!m) return [];
  const cursed =
    m.ailments.some((a) => a.id === 'cursed') ||
    m.dire.some((d) => d.id === 'cursed');
  const has: Record<Condition, boolean> = {
    wound: m.wounds.length > 0,
    fatigue: m.fatigue > 0,
    ailment: m.ailments.some((a) => a.id !== 'cursed'),
    curse: cursed,
    dire: m.dire.some((d) => d.id !== 'cursed'),
    injury: (state.marks?.injuries[id]?.length ?? 0) > 0,
    hunger: m.hunger > 0,
  };
  return CONDITIONS.filter((c) => has[c]);
};

export type Trend = 'up' | 'down';

/** What changed between two states, for glows, shakes, seals and the tab dot (never shown as numbers). */
export type News = {
  gold?: Trend;
  supplies?: Trend;
  reputation?: Trend;
  /** Clues found since (their kinds). */
  clues: string[];
  /** Members who took a wound, an ailment, a dire state or an injury. */
  hurt: string[];
  /** Someone joined, left, fell or came back. */
  members: boolean;
  /** A side lead opened (a debt, a favour, a rival, an omen). */
  leads: boolean;
};

const trend = (before: number, after: number): Trend | undefined =>
  after > before ? 'up' : after < before ? 'down' : undefined;

const hurtCount = (state: CampaignState, id: string) => {
  const m = state.members[id];
  if (!m) return 0;
  return (
    m.wounds.length +
    m.ailments.length +
    m.dire.length +
    (state.marks?.injuries[id]?.length ?? 0)
  );
};

const leadCount = (state: CampaignState) => {
  const marks = state.marks;
  if (!marks) return 0;
  return (
    marks.debts.length +
    marks.favours.length +
    marks.rivals.length +
    marks.omens.length
  );
};

export const newsOf = (before: CampaignState, after: CampaignState): News => {
  const known = new Set(before.clues);
  const members =
    before.order.length !== after.order.length ||
    after.order.some(
      (id) => before.members[id]?.status !== after.members[id]?.status,
    );
  return {
    gold: trend(before.gold, after.gold),
    supplies: trend(before.supplies, after.supplies),
    reputation: trend(before.reputation, after.reputation),
    clues: after.clues.filter((c) => !known.has(c)),
    hurt: after.order.filter(
      (id) =>
        after.members[id]?.status !== 'dead' &&
        hurtCount(after, id) > hurtCount(before, id),
    ),
    members,
    leads: leadCount(after) > leadCount(before),
  };
};

/** Nothing at all changed. */
export const isQuiet = (news: News) =>
  !news.gold &&
  !news.supplies &&
  !news.reputation &&
  !news.clues.length &&
  !news.hurt.length &&
  !news.members &&
  !news.leads;

/** The entry an outcome is about, when it is a scene. */
export const isScene = (entry?: Entry) => entry?.kind === 'situation';

/**
 * The options keys 1–9 choose, in display order: the available ones (every option at an arc's end or for a
 * recruit, which are never shut).
 */
export const keyedOptions = <O extends { available: boolean; index: number }>(
  options: O[],
): O[] => options.filter((o) => o.available).slice(0, 9);

/** The key (1–9) of an option, or undefined. */
export const keyOf = <O extends { available: boolean; index: number }>(
  options: O[],
  option: O,
) => {
  const n = keyedOptions(options).indexOf(option);
  return n < 0 ? undefined : String(n + 1);
};
