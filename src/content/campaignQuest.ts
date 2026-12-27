/**
 * The quest in words (spec 020, contracts/quest-view.md): what the trail, the quest journal, the shared arc and the
 * chronicle show. Words only: no field holds a number except the notebook's days.
 */
import { translate, type Locale, type MessageKey } from '../i18n';
import type {
  Act,
  Campaign,
  CampaignState,
  ClueKind,
  Pace,
  QuestRef,
  ThreadEnd,
  ThreadKind,
} from '../types/campaign';
import { renderCharacter } from './character';
import { threadEnd } from './campaignThreads';
import { arcOf, castOf, characterOf, isFriendly } from './campaign';
import { captivesOf } from './campaignDefeat';
import { cluesFor } from './campaignClues';
import { hasPlaytestFixes, rulesOf } from './campaignPlot';
import { finaleAt } from './campaignFinale';
import { handShortName, traceTexts } from './campaignHand';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { knowledgeOf as paceKnowledge } from './campaignPace';
import { renderEntry } from './campaignText';
import {
  clueText,
  goalOf,
  itemThe,
  itemName,
  capitalized,
  lieutenantName,
  placeTitle,
  questText,
  villainOf,
  withMarkPeople,
} from './campaignTextPeople';
import { endTitleKey } from './campaignTextNarrator';
import { lieutenantsOf, schemeStage } from './campaignAdversary';
import { createRandom } from './random';
import { activeRival, openDebts, openFavours } from './campaignMarks';
import { holderOf, relicStatus } from './campaignRelics';
import { gratefulRival, outOfRace, roleOf } from './campaignRivals';
import { clueSource, leadsOf, textsFor } from './campaignTextStory';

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
  clues: { kind: ClueKind; found: boolean; text: string; source?: string }[];
  /**
   * What is still in shadow, in words: only what every hunt implies (the adversary's fear, the way to its lair).
   * A right hand or someone who might turn is never hinted at before it is found (maintainer feedback).
   */
  shadow: string[];
  /** Stage 2: what else the company knows: studies, open rumours, friendly advice, what the watch saw. */
  knowledge: string[];
  /** Spec 020 stage 5: what outlives a scene and is still open (debts, favours, rivals, omens, towns), in words. */
  /** `arc`: where the mark was made (none for a town's standing, which belongs to the whole road). */
  sideQuests: { kind: SideQuestKind; text: string; arc?: number }[];
  /** Spec 023 stage 1: the members' personal quests met so far, open ones first (none before rules 22). */
  personal: PersonalQuestView[];
  /** Spec 027 stage 3: the storied relics met, those still with the company first, in words. */
  relics: RelicView[];
  /** Spec 023 stage 3: the hidden hand, once a trace of it is found: its name once named, the traces in words. */
  /** Spec 029: `understood` once the letters were compared. */
  hand?: { name?: string; understood?: true; traces: string[] };
};

/** Spec 027 stage 3: a relic as the journal shows it: only what the company knows, never whom it matters to. */
export type RelicView = {
  id: string;
  title: string;
  look: string;
  /** The pieces of its story told so far. */
  known: string[];
  /** Where it is, or what became of it. */
  where: string[];
  /** Given back, destroyed, entrusted, let go or gone: nothing more to tell. */
  ended: boolean;
};

/** Spec 023 stage 1: a member's personal quest as the journal shows it, in words (the notebook's days aside). */
export type PersonalQuestView = {
  member: string;
  name: string;
  title: string;
  kind: ThreadKind;
  sentence: string;
  /** How it ended, once it has (an unfinished quest ends when its member can no longer walk it). */
  ending?: ThreadEnd;
  /** What the company knows: the figure met, the secret in full once it is out. */
  known: string[];
  notebook: { day: number; text: string }[];
};

export type SideQuestKind =
  | 'debt'
  | 'favour'
  | 'rival'
  | 'omen'
  | 'standing'
  /** Spec 021 stage 3: an item lost after a failure, still to win back. */
  | 'recover'
  /** Spec 022 stage 4: a member taken captive after a defeat, still to free. */
  | 'rescue'
  /** Rules ≥ 26: a rumour heard that leads to a place. */
  | 'rumour'
  /** Spec 028: a road the arc's story leaves open, and why it is worth taking. */
  | 'lead';

/** Spec 020 stage 5: the open marks, one line each (an omen never says which scene it foretells). */
const sentenceOf = (
  texts: NonNullable<(typeof CAMPAIGN_TEXTS)[Locale]['threads']>,
  kind: ThreadKind,
  motif: string,
  own: boolean,
) => {
  const sentence = texts.sentences[kind][motif] ?? '';
  return own
    ? sentence
    : sentence.replace(/[\s\u202f]*:[\s\u202f]*\{(aim|past|flaw)\}/, '');
};

/**
 * Spec 023 stage 1: every personal quest that has surfaced, open ones first in company order, then ended ones in the
 * order they ended. Its notebook tells each step by day; nothing says how far it has gone.
 */
export const personalQuestsOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): PersonalQuestView[] => {
  const texts = CAMPAIGN_TEXTS[locale].threads;
  if (!texts || !state.threads) return [];
  const views: (PersonalQuestView & { order: number })[] = [];
  for (const [member, thread] of Object.entries(state.threads)) {
    if (thread.state === 'dormant') continue;
    const character = characterOf(campaign, member);
    const name = character?.firstName ?? '';
    const quest: QuestRef = {
      member,
      kind: thread.kind,
      motif: thread.motif,
      ...(thread.ref && { ref: thread.ref }),
      figure: thread.figure,
    };
    const say = (text: string) => questText(text, quest, name, locale);
    // A character without that part of their depth has no phrase of their own: the sentence stops before it.
    const own = !!thread.ref;
    // Fourth playtest: the notes of one kind take turns over the whole company.
    const noted: Record<string, number> = {};
    const notebook = state.history.flatMap((e) =>
      e.effects.flatMap((x) => {
        if (x.kind !== 'thread') return [];
        const key = `${x.change}:${x.thread}`;
        const before = noted[key] ?? 0;
        noted[key] = before + 1;
        if (x.member !== member) return [];
        const notes = texts.notes[x.change][x.thread];
        return [
          { day: e.day ?? state.day, text: say(notes[before % notes.length]) },
        ];
      }),
    );
    const figure = texts.figures[thread.motif]?.[thread.figure];
    const secret =
      thread.kind === 'past' &&
      state.revealed.includes(member) &&
      character?.content
        ? renderCharacter(character, locale).depth.secret
        : undefined;
    const ending = threadEnd(
      thread,
      state.members[member]?.status,
      !!state.ending || !!campaign.retired,
    );
    const order = state.order.indexOf(member);
    views.push({
      member,
      name,
      title: texts.titles[thread.motif]?.[thread.title] ?? '',
      kind: thread.kind,
      sentence: say(sentenceOf(texts, thread.kind, thread.motif, own)),
      ...(ending && { ending }),
      known: [
        ...(figure
          ? [
              translate(locale, 'campaign.quest.personal.figure', {
                figure,
              }),
            ]
          : []),
        ...(secret ? [secret] : []),
      ],
      notebook,
      order: ending
        ? 1000 + (thread.ended ?? state.arc) * 10 + Math.max(0, order)
        : Math.max(0, order),
    });
  }
  return views
    .sort((a, b) => a.order - b.order)
    .map((view) => {
      const { order, ...rest } = view;
      void order;
      return rest;
    });
};

export const relicsOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): RelicView[] => {
  const texts = CAMPAIGN_TEXTS[locale];
  return Object.entries(state.relics ?? {})
    .map(([id, relic]) => {
      const status = relicStatus(state, id)!;
      const holder = holderOf(state, id);
      const name = (holder && characterOf(campaign, holder)?.firstName) ?? '';
      const chosen = status === 'kept' || status === 'inherited';
      return {
        id,
        title: capitalized(itemName(id, locale)),
        look: texts.relics[id].look,
        known: texts.relics[id].pieces.slice(0, relic.told),
        where: [
          status,
          ...(chosen && holder ? (['carried'] as const) : []),
        ].map((s) => texts.relicStatus[s].replaceAll('{name}', name)),
        ended: relic.state !== 'carried' && relic.state !== 'lost',
      };
    })
    .sort((a, b) => Number(a.ended) - Number(b.ended));
};

const sideQuestsOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): QuestView['sideQuests'] => {
  // Spec 021 stage 3: items lost after a failure, most recent first.
  // Rules 31: a broken item is no lead (older arcs could still go looking for it).
  const whole = hasPlaytestFixes(campaign, state.arc);
  const recover: QuestView['sideQuests'] = (state.lost ?? [])
    .filter((l) => !l.recovered && !(whole && l.how === 'broken'))
    .reverse()
    .map((l) => ({
      kind: 'recover' as const,
      text: translate(locale, 'quest.side.recover', {
        item: itemThe(l.item, locale),
      }),
      arc: l.arc,
    }))
    // Third playtest: two waterskins lost are one thing to look for.
    .filter((q, i, all) => all.findIndex((o) => o.text === q.text) === i);
  // Spec 022 stage 4: captives still held, the longest held first.
  const rescue = captivesOf(state).map((id) => ({
    kind: 'rescue' as const,
    text: translate(locale, 'quest.side.rescue', {
      name: characterOf(campaign, id)?.firstName ?? id,
    }),
    arc: state.members[id].captiveSince,
  }));
  recover.unshift(
    ...leadsOf(campaign, state, locale).map(({ place, text }) => ({
      kind: 'lead' as const,
      text: translate(locale, 'quest.side.lead', {
        Place: placeTitle(place, locale),
        reason: text,
      }),
    })),
    ...rescue,
  );
  // Rules ≥ 26: rumours that lead somewhere, and where.
  recover.push(
    ...state.rumours.flatMap((id) => {
      const place = state.rumourPlaces?.[id];
      const rumour = CAMPAIGN_TEXTS[locale].towns.rumours[id];
      return place && rumour
        ? [
            {
              kind: 'rumour' as const,
              text: translate(locale, 'quest.side.rumour', {
                Place: placeTitle(place, locale),
                rumour,
              }),
            },
          ]
        : [];
    }),
  );
  const marks = state.marks;
  const texts = CAMPAIGN_TEXTS[locale].marks;
  if (!marks || !texts) return recover;
  const named = (text: string, who: { creditor?: string; rival?: string }) =>
    withMarkPeople(text, campaign, locale, who);
  const rival = activeRival(state);
  const grateful = gratefulRival(state);
  return [
    ...recover,
    ...openDebts(state).map((d) => ({
      kind: 'debt' as const,
      text: named(texts.debt[d.size], { creditor: d.creditor }),
      arc: d.arc,
    })),
    ...openFavours(state).map((f) => ({
      kind: 'favour' as const,
      text: named(texts.favour[f.way], { creditor: f.who }),
      arc: f.arc,
    })),
    ...(rival && !outOfRace(rival.fortune)
      ? [
          {
            kind: 'rival' as const,
            text: named(texts.rival[rival.fortune], { rival: rival.id }),
            arc: rival.arc,
          },
        ]
      : []),
    // Rules ≥ 30: rivals the company freed owe it their lives.
    ...(grateful && texts.grateful
      ? [
          {
            kind: 'rival' as const,
            text: named(texts.grateful, { rival: grateful.id }),
            arc: grateful.freed,
          },
        ]
      : []),
    ...marks.omens
      .filter((o) => !o.fulfilled)
      .map((o) => ({ kind: 'omen' as const, text: texts.omen, arc: o.arc })),
    ...Object.entries(marks.standing)
      .filter(([, value]) => value !== 0)
      .map(([key, value]) => {
        const place = {
          kind: 'town' as const,
          name: Number(key.split(':')[1]),
        };
        const word = value <= -2 ? 'barred' : value < 0 ? 'cold' : 'welcome';
        return {
          kind: 'standing' as const,
          text: texts.standing[word].replaceAll(
            '{Place}',
            placeTitle(place, locale),
          ),
        };
      }),
  ];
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

/**
 * Spec 021 stage 1: in a paced arc, the banner moves with what the company knows (towards striking) and with the
 * adversary's scheme, never with the number of scenes played.
 */
const pacedShare = (campaign: Campaign, state: CampaignState, pace: Pace) =>
  Math.min(
    1,
    Math.max(
      paceKnowledge(campaign, state) / CAMPAIGN.tuning.pace.strikeKnowledge,
      pace.scheme / 3,
    ),
  );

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
  // Rumours that lead to a place are side leads (rules ≥ 26).
  const rumours = state.rumours
    .filter((id) => !state.rumourPlaces?.[id])
    .map((id) => texts.towns.rumours[id])
    .filter(Boolean);
  // Friendly allies and informants give a word of advice, the same one each time.
  const advice = castOf(campaign, arc).flatMap((member) => {
    const lines = texts.advice[roleOf(state, member)];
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
  // Spec 020 stage 5: signs told and not yet come true.
  const omens = (state.marks?.omens ?? [])
    .filter((o) => !o.fulfilled)
    .map((o) => texts.omens?.[o.id]?.told)
    .filter((line): line is string => !!line);
  return [...studied, ...rumours, ...advice, ...seen, ...omens];
};

/** The quest of the current arc as it stands. */
/** The clue kinds the journal may list as still unknown (rendering only). */
export const SHADOWED: readonly ClueKind[] = ['weakness', 'wayIn'];

export const questOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): QuestView => {
  const arc = state.arc;
  const texts = textsFor(campaign, arc, locale);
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
    const source = found && clueSource(campaign, state, arc, c.id, locale);
    return {
      ...(source && { source }),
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
    shadow: clues
      .filter((c) => !c.found && SHADOWED.includes(c.kind))
      .map((c) => c.text),
    knowledge: plotted
      ? knowledgeOf(campaign, state, locale, villain.name)
      : [],
    sideQuests: sideQuestsOf(campaign, state, locale),
    personal: personalQuestsOf(campaign, state, locale),
    relics: relicsOf(campaign, state, locale),
    ...(state.hand?.hints.length && {
      hand: {
        ...(finaleAt(campaign, arc)
          ? { name: villain.name }
          : state.hand.named && { name: handShortName(campaign, locale) }),
        ...(state.hand.understood !== undefined && {
          understood: true as const,
        }),
        traces: traceTexts(campaign, state.hand.hints, locale),
      },
    }),
  };
  if (!act) {
    return { ...base, sentence: goal.text, progress: 0, notebook };
  }
  const share = state.pace
    ? pacedShare(campaign, state, state.pace)
    : clues.length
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
