/**
 * The quest in words (spec 020, contracts/quest-view.md): what the trail, the quest journal, the shared arc and the
 * chronicle show. Words only: no field holds a number except the notebook's days.
 */
import { translate, type Locale } from '../i18n';
import type { Act, Campaign, CampaignState } from '../types/campaign';
import { CAMPAIGN_TEXTS } from './data';
import { goalOf, villainOf } from './campaignText';
import { createRandom } from './random';

export type QuestView = {
  /** Undefined for arcs begun before the plot: the trail shows the goal only. */
  act?: Act;
  actName?: string;
  title: string;
  sentence: string;
  adversary: { name: string; epithet: string };
  /** 0..1, for the banner's position only; never rendered as text. */
  progress: number;
  /** Earlier arcs: their title and how they ended, in words. */
  done: { title: string; ending: string }[];
  /** Dated notes (the only numbers). */
  notebook: { day: number; text: string }[];
};

/** Where the company's banner stands on the trail (never shown as a number). */
const PROGRESS: Record<Act, number> = {
  lead: 0.15,
  hunt: 0.5,
  confrontation: 0.9,
};

/** The quest of the current arc as it stands. */
export const questOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): QuestView => {
  const arc = state.arc;
  const texts = CAMPAIGN_TEXTS[locale];
  const goal = goalOf(campaign, arc, locale);
  const villain = villainOf(campaign, arc, locale);
  const act = state.act;
  const done = state.endings.slice(0, arc).map((ending, n) => ({
    title: goalOf(campaign, n, locale).title,
    ending: translate(locale, `arcEnd.title.${ending}`),
  }));
  // The acts begun in this arc, with the day each began.
  const notebook = state.log
    .filter(
      (e) =>
        e.kind === 'announcement' &&
        (e.announce === 'act-hunt' || e.announce === 'act-confrontation'),
    )
    .map((e) => ({
      day: e.day ?? state.day,
      text: texts.acts[e.announce!.slice(4) as Act].name,
    }));
  const base = {
    title: goal.title,
    adversary: { name: villain.name, epithet: villain.epithet },
    done,
  };
  if (!act) {
    return { ...base, sentence: goal.text, progress: 0, notebook };
  }
  const sentence = createRandom(`${campaign.seed}:trail:${arc}:${act}`)
    .pick(texts.acts[act].sentence)
    .replaceAll('{villain}', villain.name);
  const first = state.log.find((e) => e.day !== undefined)?.day;
  return {
    ...base,
    act,
    actName: texts.acts[act].name,
    sentence,
    progress: PROGRESS[act],
    notebook: [
      ...(first !== undefined
        ? [{ day: first, text: texts.acts.lead.name }]
        : []),
      ...notebook,
    ],
  };
};
