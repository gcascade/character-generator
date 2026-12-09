/**
 * The quest in words (spec 020, contracts/quest-view.md): what the trail, the quest journal, the shared arc and the
 * chronicle show. Words only: no field holds a number except the notebook's days.
 */
import { translate, type Locale, type MessageKey } from '../i18n';
import type { Act, Campaign, CampaignState, ClueKind } from '../types/campaign';
import { arcOf, castOf, isFriendly } from './campaign';
import { cluesFor } from './campaignClues';
import { rulesOf } from './campaignPlot';
import { CAMPAIGN_TEXTS } from './data';
import {
  clueText,
  endTitleKey,
  goalOf,
  lieutenantName,
  placeTitle,
  renderEntry,
  villainOf,
} from './campaignText';
import { lieutenantsOf, schemeStage } from './campaignAdversary';
import { createRandom } from './random';

export type QuestView = {
  /** Undefined for arcs begun before the plot: the trail shows the goal only. */
  act?: Act;
  actName?: string;
  title: string;
  sentence: string;
  adversary: {
    name: string;
    epithet: string;
    /** Stage 4: where the adversary's plan stands, in words. */
    scheme?: string;
    /** Stage 4: a returning adversary, and where the company saw it last. */
    fate?: string;
  };
  /** Stage 4: the adversary's people met, with what became of them in words. */
  people: { name: string; fate: string }[];
  /** Stage 4: the adversary's last move, as the narrator told it. */
  lastMove?: string;
  /** 0..1, for the banner's position only; never rendered as text. */
  progress: number;
  /** Earlier arcs: their title and how they ended, in words. */
  done: { title: string; ending: string }[];
  /** Dated notes (the only numbers). */
  notebook: { day: number; text: string }[];
  /** Stage 2: the arc's clues in order, as facts once found and as shadows until then. */
  clues: { kind: ClueKind; found: boolean; text: string }[];
  /** Stage 2: what else the company knows: studies, open rumours, friendly advice, what the watch saw. */
  knowledge: string[];
};

/** Where the company's banner stands on the trail (never shown as a number). */
const PROGRESS: Record<Act, number> = {
  lead: 0.15,
  hunt: 0.5,
  confrontation: 0.9,
};

/** Stage 2: the banner moves on as clues are found, within its act's stretch of road. */
const STRETCH: Record<Act, [number, number]> = {
  lead: [0.08, 0.3],
  hunt: [0.38, 0.78],
  confrontation: [0.9, 0.9],
};

/** Stage 2: what the company knows besides the clues, in words. */
const knowledgeOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
  name: string,
): string[] => {
  const texts = CAMPAIGN_TEXTS[locale];
  const arc = state.arc;
  const studied = state.studied.map((id) =>
    clueText(campaign, arc, id, 'study', locale),
  );
  const rumours = state.rumours
    .map((id) => texts.towns.rumours[id])
    .filter(Boolean);
  // Friendly allies and informants give a word of advice, the same one each time.
  const advice = castOf(campaign, arc).flatMap((member) => {
    const lines = texts.advice[member.role];
    if (!lines?.length || !isFriendly(state.attitudes[member.id] ?? 0))
      return [];
    return [
      createRandom(`${campaign.seed}:advice:${member.id}`)
        .pick(lines)
        .replaceAll('{npc}', member.npc.firstName)
        .replaceAll('{villain}', name),
    ];
  });
  const seen = state.seen
    .filter((s) => s.startsWith(`${arc}:`))
    .map((s) => texts.vigil.seen[Number(s.split(':')[1])])
    .filter(Boolean);
  return [...studied, ...rumours, ...advice, ...seen];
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
    ending: translate(locale, endTitleKey(state, n, ending)),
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
  const plotted = rulesOf(campaign, arc) >= 2;
  const clues = cluesFor(campaign, arc).map((c) => {
    const found = state.clues.includes(c.id);
    return {
      kind: c.kind,
      found,
      text: clueText(campaign, arc, c.id, found ? 'found' : 'unknown', locale),
    };
  });
  // Clues found in this arc, with the day each was found.
  const learned = plotted
    ? state.log.flatMap((e) =>
        e.effects
          .filter((x) => x.kind === 'clue' && !x.studied)
          .map((x) => ({
            day: e.day ?? state.day,
            text:
              x.kind === 'clue'
                ? clueText(campaign, arc, x.clue, 'found', locale)
                : '',
          })),
      )
    : [];
  // Stage 4: the adversary's plan, return, people and last move.
  const stage = schemeStage(campaign, state);
  const scheme =
    stage === undefined
      ? undefined
      : texts.villains[arcOf(campaign, arc).villainId]?.scheme?.[
          stage
        ]?.replaceAll('{villain}', villain.name);
  const back = state.log.find((e) => e.announce === 'returning');
  const fate = back
    ? translate(
        locale,
        back.place ? 'campaign.quest.returningAt' : 'campaign.quest.returning',
        back.place ? { Place: placeTitle(back.place, locale) } : undefined,
      )
    : undefined;
  const people =
    stage === undefined
      ? []
      : lieutenantsOf(campaign, arc, state)
          .filter((l) => l.fate !== 'unmet')
          .map((l) => ({
            name: lieutenantName(l.id, locale, true),
            fate: translate(locale, `campaign.fate.${l.fate}` as MessageKey),
          }));
  const moved = state.log.findLast((e) => e.announce?.startsWith('move-'));
  const lastMove = moved
    ? renderEntry(moved, state, campaign, locale)
    : undefined;
  const base = {
    title: goal.title,
    adversary: {
      name: villain.name,
      epithet: villain.epithet,
      ...(scheme && { scheme }),
      ...(fate && { fate }),
    },
    people,
    ...(lastMove && { lastMove }),
    done,
    clues,
    knowledge: plotted
      ? knowledgeOf(campaign, state, locale, villain.name)
      : [],
  };
  if (!act) {
    return { ...base, sentence: goal.text, progress: 0, notebook };
  }
  const share = clues.length
    ? clues.filter((c) => c.found).length / clues.length
    : 0;
  const [from, to] = STRETCH[act];
  const progress = plotted ? from + (to - from) * share : PROGRESS[act];
  const sentence = createRandom(`${campaign.seed}:trail:${arc}:${act}`)
    .pick(texts.acts[act].sentence)
    .replaceAll('{villain}', villain.name);
  const first = state.log.find((e) => e.day !== undefined)?.day;
  return {
    ...base,
    act,
    actName: texts.acts[act].name,
    sentence,
    progress,
    notebook: [
      ...(first !== undefined
        ? [{ day: first, text: texts.acts.lead.name }]
        : []),
      ...notebook,
      ...learned,
    ].sort((a, b) => a.day - b.day),
  };
};
