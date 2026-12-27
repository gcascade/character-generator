/**
 * The narrator: announcements, arc endings and their titles, openings. Part of `campaignText.ts`.
 */
import { seasonNow, storyOf } from './campaignStory';
import { isMessageKey } from '../i18n';
import type { Locale } from '../i18n';
import type {
  ArcEnding,
  Campaign,
  CampaignState,
  VillainFate,
  ClosingChoice,
  ClosingTo,
  Entry,
} from '../types/campaign';
import { arcOf, castMember, characterOf, situationById } from './campaign';
import { schemeStage } from './campaignAdversary';
import { handName, handSign } from './campaignHand';
import { renderCharacter } from './character';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import type { NarratorLine } from './data';
import { label } from './labels';
import { createRandom } from './random';
import type { Voice } from './storedPlayback';
import {
  sift,
  stepInLine,
  storyAftermath,
  storyOpening,
  textsFor,
} from './campaignTextStory';
import {
  actorFor,
  castExtras,
  fill,
  goalOf,
  lieutenantName,
  peopleFor,
  placeName,
  placeTitle,
  villainOf,
} from './campaignTextPeople';

/** What a narrator line tells besides its actor (spec 020 stage 4): the adversary's move, people, place, act. */
export type Told = Partial<
  Pick<
    Entry,
    | 'lieutenant'
    | 'swornBy'
    | 'place'
    | 'act'
    | 'move'
    | 'creditor'
    | 'rival'
    | 'omen'
    | 'trace'
    | 'relic'
  >
> & {
  /** Spec 027: how many times the adversary already did the same in this fight. */
  nth?: number;
};

/** Spec 027: the adversary's acts that have words of its own. */
const OWN_ACTS: Partial<Record<NarratorLine, 'press' | 'reinforce' | 'lair'>> =
  {
    'announce-duel-press': 'press',
    'announce-duel-reinforce': 'reinforce',
    'announce-duel-lair': 'lair',
  };

const SCHEME_STAGE = { lead: 0, hunt: 1, confrontation: 2 } as const;

/** A narrator line in a voice, one of its variants drawn from a key (FR-006g). */
export const narratorLine = (
  line: NarratorLine,
  voice: Voice,
  locale: Locale,
  campaign: Campaign,
  arc: number,
  key: string,
  actor?: string,
  /** Stage 5: the side character the line names. */
  cast?: string,
  /** Spec 020 stage 4: what else the line tells. */
  told: Told = {},
): string => {
  const texts = textsFor(campaign, arc, locale);
  const villainTexts = texts.villains[arcOf(campaign, arc).villainId];
  // The adversary's own way of making a move comes first.
  // Spec 027: so do its own words in the fight, each told once.
  const acted = OWN_ACTS[line];
  const act = acted && villainTexts?.duel?.[acted][told.nth ?? 0];
  const own = act ? [act] : told.move && villainTexts?.moves?.[told.move];
  const variants =
    (own && own.length ? own : undefined) ??
    texts.narrator[voice]?.[line] ??
    texts.narrator.classic[line] ??
    (told.move ? texts.moves?.[told.move] : undefined) ??
    // Spec 028: a story's own last word on an ending stands for every fate of it.
    texts.narrator.classic[
      line.replace(/^(end-[^-]+)-.*/, '$1') as NarratorLine
    ] ??
    [];
  if (!variants.length) return '';
  const text = createRandom(`${campaign.seed}:narrator:${key}`).pick(variants);
  const villain = villainOf(campaign, arc, locale);
  const goal = goalOf(campaign, arc, locale);
  const people = peopleFor(campaign, locale, { ...told, cast });
  // A lieutenant sent by a move is named in full, epithet and all.
  if (told.move === 'lieutenant' && people.lieutenant && told.lieutenant) {
    people.lieutenant.name = lieutenantName(told.lieutenant, locale, true);
  }
  const said = fill(
    text,
    [actorFor(campaign, actor)],
    villain,
    {
      goal: goal.title,
      // Spec 023 stage 3: the hidden hand's name and sign (its own lines only).
      ...((line.startsWith('announce-hand-') ||
        line === 'announce-letters-compared') && {
        hand: handName(campaign, locale),
        sign: handSign(campaign, locale),
      }),
      ...castExtras(campaign, cast, locale),
      ...(told.place && {
        place: placeName(told.place, locale),
        Place: placeTitle(told.place, locale),
      }),
    },
    people,
  );
  // The scheme moves on: the narrator says where the adversary's plan stands.
  const scheme =
    line === 'announce-scheme' && told.act
      ? villainTexts?.scheme?.[SCHEME_STAGE[told.act]]
      : undefined;
  if (scheme)
    return [said.trim(), fill(scheme, [], villain)].filter(Boolean).join(' ');
  // Spec 020 stage 5: an omen is told in full when it is given, and recalled when it comes true.
  const omen = told.omen && texts.omens?.[told.omen];
  if (omen && line === 'announce-omen') return `${said} ${omen.told}`;
  if (omen && line === 'announce-omen-fulfilled')
    return `${said} ${omen.recall}`;
  return said;
};

/**
 * Spec 027 stage 2: what was prepared, or left undone, seen at the confrontation; the variants of one kind take turns
 * over the campaign.
 */
export const preparedLine = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  arc: number,
  locale: Locale,
): string => {
  const { prepared } = entry;
  if (!prepared) return '';
  // Spec 028: someone of the arc's story, in its own words.
  if (prepared.story)
    return fill(
      sift(stepInLine(entry, campaign, arc, locale), state, entry.index),
      [actorFor(campaign, entry.member)],
      villainOf(campaign, arc, locale),
    );
  const all = CAMPAIGN_TEXTS[locale].prepared;
  const { villainId } = arcOf(campaign, arc);
  const trade = castMember(campaign, entry.cast ?? '')?.npc.occupation;
  const relic = CAMPAIGN_TEXTS[locale].relics[entry.relic ?? ''];
  const listOf = (p: NonNullable<Entry['prepared']>): string[] => {
    // Spec 027 stage 3: each relic has its own words before an adversary who knows it.
    if (p.id === 'relicFears') return relic ? [relic.fears] : [];
    if (p.id === 'relicWants') return relic ? [relic.wants] : [];
    if (p.id === 'inside')
      return [CAMPAIGN_TEXTS[locale].villains[villainId]?.inside ?? ''];
    if (p.id === 'friend') return trade ? all.trades[trade] : [];
    if (p.id === 'grudge') return all.grudge[p.grudge ?? 'hostile'];
    return all[p.id];
  };
  const turn = (list: string[], same: (e: Entry) => boolean, key: string) => {
    if (!list.length) return '';
    const at = state.history.indexOf(entry);
    const before = state.history.filter((e, i) => i < at && same(e)).length;
    const first = createRandom(`${campaign.seed}:prepared:${key}`).int(
      list.length,
    );
    return list[(first + before) % list.length];
  };
  const lines = [
    turn(
      listOf(prepared),
      (e) => e.prepared?.id === prepared.id,
      `${prepared.id}:${prepared.grudge ?? trade ?? ''}`,
    ),
    prepared.risk
      ? turn(
          all.risk[prepared.risk],
          (e) => e.prepared?.risk === prepared.risk,
          `risk:${prepared.risk}`,
        )
      : '',
  ];
  const people = peopleFor(campaign, locale, entry);
  const helper = people.creditor ?? people.npc;
  return fill(
    lines.filter(Boolean).join(' '),
    // Who carries the relic an adversary knows.
    entry.member ? [actorFor(campaign, entry.member)] : [],
    villainOf(campaign, arc, locale),
    entry.place && {
      place: placeName(entry.place, locale),
      Place: placeTitle(entry.place, locale),
    },
    { ...people, ...(helper && { helper }) },
  );
};

/** Spec 020 stage 4: the narrator's last word on an arc, told by what became of the adversary when it has a line. */
export const endLine = (
  state: CampaignState,
  arc: number,
  ending: ArcEnding,
  locale: Locale,
): NarratorLine => {
  const end = state.arcEnds.find((e) => e.arc === arc);
  const fate = end?.fate;
  const own = end?.rivals
    ? (`end-rivals-${ending}` as const)
    : fate && fate !== 'beaten'
      ? (`end-${ending}-${fate}` as const)
      : undefined;
  return own && CAMPAIGN_TEXTS[locale].narrator.classic[own]
    ? own
    : `end-${ending}`;
};

/**
 * Spec 027: what becomes of what the adversary was doing, told after the narrator's last word on an arc (rendering
 * only; an adversary who surrendered was taken).
 */
export const fateLine = (
  state: CampaignState,
  campaign: Campaign,
  arc: number,
  locale: Locale,
): string => {
  const hostage = hostageLine(state, campaign, arc, locale);
  const end = state.arcEnds.find((e) => e.arc === arc);
  if (!end?.fate || end.rivals) return hostage;
  const { villainId } = arcOf(campaign, arc);
  const fates = textsFor(campaign, arc, locale).villains[villainId]?.fates;
  const line =
    fates?.[end.fate as VillainFate] ??
    (end.fate === 'surrendered' ? fates?.taken : undefined);
  // A story's own ending may hold conditions, read as the world stood when the arc was over.
  const over = state.world?.[`over:${storyOf(campaign, arc)?.id}`];
  const told =
    line && sift(line, state, over === undefined ? undefined : over + 1);
  const fate = told ? fill(told, [], villainOf(campaign, arc, locale)) : '';
  return [hostage, fate, storyAftermath(campaign, state, arc, locale)]
    .filter(Boolean)
    .join(' ');
};

/** The entries of one arc, whatever arc the company is in now. */
const entriesOf = (state: CampaignState, arc: number) => {
  const { history } = state;
  let at = 0;
  let from = 0;
  for (let i = 0; i < history.length; i++) {
    if (history[i].kind !== 'arcEnd') continue;
    if (at === arc) return history.slice(from, i);
    at += 1;
    from = i + 1;
  }
  return at === arc ? history.slice(from) : [];
};

/** Fourth playtest (rendering only): a hostage never freed on the way is not forgotten when the arc ends. */
const hostageLine = (
  state: CampaignState,
  campaign: Campaign,
  arc: number,
  locale: Locale,
): string => {
  let held: string | undefined;
  for (const entry of entriesOf(state, arc)) {
    if (entry.move === 'hostage') held = entry.cast;
    else if (
      situationById(entry.situationId ?? '')?.when?.move === 'hostage' &&
      (entry.outcome === 'success' || entry.outcome === 'critical-success')
    )
      held = undefined;
  }
  const ending = state.endings[arc];
  if (!held || !ending) return '';
  const lines =
    CAMPAIGN_TEXTS[locale].hostage[
      ending === 'victory' || ending === 'bittersweet' ? 'freed' : 'lost'
    ];
  return fill(
    createRandom(`${campaign.seed}:hostage:${arc}`).pick(lines),
    [],
    villainOf(campaign, arc, locale),
    {},
    peopleFor(campaign, locale, { cast: held }),
  );
};

/** Spec 021 stage 2: what the villain's bargain leaves (a debt by default). */
export const bargainMark = (campaign: Campaign, arc: number) =>
  CAMPAIGN.villains.find((v) => v.id === arcOf(campaign, arc).villainId)
    ?.bargain?.mark ?? 'debt';

/** Spec 020 stage 4: the arc's end title, with the adversary's fate when it is told apart. */
export const endTitleKey = (
  state: CampaignState,
  arc: number,
  ending: ArcEnding,
) => {
  const end = state.arcEnds.find((e) => e.arc === arc);
  const fate = end?.fate;
  const rivals = `arcEnd.title.${ending}.rivals`;
  if (end?.rivals && isMessageKey(rivals)) return rivals;
  const own = `arcEnd.title.${ending}.${fate}`;
  // Spec 021 stage 2: a title of its own for each fate that has one (a duel's victories name the fate too).
  return ending !== 'cold' && fate && fate !== 'beaten' && isMessageKey(own)
    ? own
    : (`arcEnd.title.${ending}` as const);
};

/** Spec 026: the texts of a closing choice, by what it is about: `give.cast`, `amend.place`, `settle`… */
export const closingKey = (id: ClosingChoice, to?: ClosingTo) =>
  id === 'give' || id === 'amend'
    ? `${id}.${(['cast', 'member', 'creditor', 'foe', 'place'] as const).find((k) => to?.[k]) ?? 'foe'}`
    : id;

/** Spec 026: a text of the last act, with the people and the place it is about. */
export const closingText = (
  text: string,
  campaign: Campaign,
  arc: number,
  locale: Locale,
  to: ClosingTo = {},
) =>
  fill(
    text,
    [actorFor(campaign, to.member)],
    villainOf(campaign, arc, locale),
    {
      ...castExtras(campaign, to.cast, locale),
      ...(to.place && {
        place: placeName(to.place, locale),
        Place: placeTitle(to.place, locale),
      }),
    },
    peopleFor(campaign, locale, { cast: to.cast, creditor: to.creditor }),
  );

const names = (campaign: Campaign, ids: string[], locale: Locale) => {
  const first = ids.map((id) => characterOf(campaign, id)?.firstName ?? '');
  if (first.length < 2) return first.join('');
  const and = locale === 'fr' ? ' et ' : ' and ';
  return `${first.slice(0, -1).join(', ')}${and}${first.at(-1)}`;
};

/**
 * How a campaign or an arc opens (maintainer feedback): the season and the place, then the company introduced
 * (at the start) or who is still there and who is missing (at an arc's start).
 */
export const openingLines = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): string[] => {
  // Spec 028: a written story opens in its own words, then the company sets out.
  const own = storyOpening(campaign, state, locale);
  const texts = CAMPAIGN_TEXTS[locale].openings;
  const random = createRandom(`${campaign.seed}:opening:${state.arc}`);
  const season = seasonNow(campaign, state);
  const extras = {
    season: texts.seasons[season],
    place: placeName(state.place, locale),
    Place: placeTitle(state.place, locale),
  };
  const villain = villainOf(campaign, state.arc, locale);
  const free = state.order.filter((id) => state.members[id].status === 'free');
  // The arc's goal, the adversary named.
  const goal = goalOf(campaign, state.arc, locale).text;
  // A scene first (maintainer feedback): the season, the place, the talk of the villain.
  const scene = [
    random.pick(texts.seasonScenes[season]),
    fill(random.pick(texts.placeScenes[state.place.kind]), [], villain, extras),
  ].join(' ');
  // Spec 020 stage 4: an adversary who got away is back, and the company remembers where.
  const back = state.log.find((e) => e.announce === 'returning');
  const rumour =
    back && texts.returning?.length
      ? fill(
          random.pick(texts.returning),
          [],
          villain,
          back.place
            ? {
                place: placeName(back.place, locale),
                Place: placeTitle(back.place, locale),
              }
            : extras,
        )
      : fill(random.pick(texts.rumours), [], villain, extras);
  // The adversary's scheme, as it stands when the arc begins.
  const scheme =
    schemeStage(campaign, state) === 0
      ? CAMPAIGN_TEXTS[locale].villains[arcOf(campaign, state.arc).villainId]
          ?.scheme?.[0]
      : undefined;
  const plan = scheme ? [fill(scheme, [], villain)] : [];
  // Spec 020: the lead begins.
  const lead = CAMPAIGN_TEXTS[locale].acts.lead.opening;
  const act =
    state.act === 'lead' && lead
      ? [
          fill(
            createRandom(`${campaign.seed}:opening:act:${state.arc}`).pick(
              lead,
            ),
            [],
            villain,
          ),
        ]
      : [];
  if (state.arc === 0) {
    const lines = [
      ...(own ?? [
        scene,
        `${rumour} ${random.pick(texts.prologue)}`,
        ...(goal ? [goal] : []),
        ...plan,
        ...act,
      ]),
      fill(
        random.pick(free.length === 1 ? texts.members.one : texts.members.many),
        [],
        villain,
        { count: String(free.length) },
      ),
    ];
    for (const id of free) {
      const character = characterOf(campaign, id);
      if (!character) continue;
      const { gender } = character;
      const trait = renderCharacter(character, locale).depth.trait;
      const introduced = texts.member
        .replace('{name}', character.firstName)
        .replace(
          '{class}',
          label('class', character.characterClass, gender, locale),
        )
        .replace('{race}', label('race', character.race, gender, locale));
      lines.push(trait ? `${introduced} ${trait}` : introduced);
    }
    return lines;
  }
  const lines = own ?? [
    `${random.pick(texts.arc)} ${scene}`,
    rumour,
    ...(goal ? [goal] : []),
    ...plan,
    ...act,
  ];
  if (free.length) {
    lines.push(
      (free.length === 1 ? texts.alone : texts.still).replace(
        '{names}',
        names(campaign, free, locale),
      ),
    );
  }
  const missing = state.order.filter((id) =>
    ['dead', 'gone'].includes(state.members[id].status),
  );
  if (missing.length) {
    lines.push(
      texts.missing.replace('{names}', names(campaign, missing, locale)),
    );
  }
  return lines;
};
