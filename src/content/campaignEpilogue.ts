import type { Locale } from '../i18n';
import type {
  AlignmentPart,
  Campaign,
  CampaignState,
  CampaignTitle,
  Epilogue,
  Fate,
  ThreadKind,
} from '../types/campaign';
import {
  arcOf,
  bondOf,
  characterOf,
  isClimax,
  partsOf,
  situationById,
} from './campaign';
import { handFateOf, handName, handSign } from './campaignHand';
import { CAMPAIGN_TEXTS } from './data';
import { createRandom, type Random } from './random';
import { storyOf } from './campaignStory';
import { factsTold, type Fact, type FactChapter } from './campaignFacts';
import { injuriesOf } from './campaignMarks';
import {
  actorFor,
  castExtras,
  fill,
  peopleFor,
  placeName,
  placeTitle,
  questText,
  villainOf,
} from './campaignTextPeople';
import { everyAffliction } from './campaignAfflictions';
import { threadEnd } from './campaignThreads';

/** Arcs a member must live through to be called a veteran. */
export const VETERAN_ARCS = 5;

const PARTS: AlignmentPart[] = ['lawful', 'chaotic', 'good', 'evil'];

/** What became of a member: their status, a betrayal told apart from a departure. */
export const fateOf = (state: CampaignState, id: string): Fate => {
  const status = state.members[id]?.status ?? 'gone';
  if (status !== 'gone') return status;
  const betrayed = state.history.some((e) =>
    e.effects.some((x) => x.kind === 'betrayed' && x.member === id),
  );
  return betrayed ? 'betrayed' : 'gone';
};

/** Titles a member earned in this campaign: a quest seen through while free, last standing, veteran. */
export const titlesIn = (
  campaign: Campaign,
  state: CampaignState,
  id: string,
): CampaignTitle[] => {
  const titles: CampaignTitle[] = [];
  let lived = 0;
  for (const end of state.arcEnds) {
    if (end.present.includes(id)) lived += 1;
    if (end.ending !== 'victory' || !end.free.includes(id)) continue;
    const quest: CampaignTitle = `quest:${arcOf(campaign, end.arc).goalId}`;
    if (!titles.includes(quest)) titles.push(quest);
    if (end.free.length === 1 && !titles.includes('lastStanding')) {
      titles.push('lastStanding');
    }
  }
  if (lived >= VETERAN_ARCS) titles.push('veteran');
  // Spec 021 stage 4: an affliction overcome gives its own title, when it has one.
  for (const a of everyAffliction(state, id)) {
    if (
      a.overcome !== undefined &&
      CAMPAIGN_TEXTS.en.afflictions[a.kind]?.title
    )
      titles.push(`overcame:${a.kind}`);
  }
  // Spec 023 stage 1: a personal quest seen through.
  const thread = state.threads?.[id];
  if (thread?.state === 'resolved') titles.push(`resolved:${thread.kind}`);
  return titles;
};

/** A title in words: "Thornbreaker", "Brise-Ronces". Older records hold `bane:<villain>` titles. */
export const titleText = (title: string, locale: Locale) => {
  const texts = CAMPAIGN_TEXTS[locale].titles;
  if (title.startsWith('quest:')) {
    const goalId = title.slice('quest:'.length);
    return CAMPAIGN_TEXTS[locale].goals[goalId]?.honour ?? goalId;
  }
  if (title.startsWith('bane:')) {
    const villainId = title.slice('bane:'.length);
    const villain = CAMPAIGN_TEXTS[locale].villains[villainId];
    return texts.bane.replace('{villain}', villain?.name ?? villainId);
  }
  if (title.startsWith('overcame:')) {
    const kind = title.slice('overcame:'.length);
    return CAMPAIGN_TEXTS[locale].afflictions[kind]?.title ?? kind;
  }
  if (title.startsWith('resolved:')) {
    const kind = title.slice('resolved:'.length) as ThreadKind;
    return CAMPAIGN_TEXTS[locale].threads?.honours[kind] ?? kind;
  }
  return texts[title as 'veteran' | 'lastStanding'] ?? title;
};

/** Spec 023 stage 1: the epilogue's line for a member's personal quest, drawn on `${seed}:epilogue:thread:${id}`. */
const threadLine = (
  campaign: Campaign,
  state: CampaignState,
  id: string,
  name: string,
  locale: Locale,
  said: Set<string>,
) => {
  const thread = state.threads?.[id];
  const texts = CAMPAIGN_TEXTS[locale].threads;
  if (!thread || thread.state === 'dormant' || !texts) return undefined;
  const status = state.members[id]?.status;
  const end = threadEnd(thread, status, true)!;
  const own = texts.epilogue[thread.kind];
  // Third playtest: a quest its member can no longer follow is told as such, never as one still going on.
  const lines =
    end === 'unfinished' && (status === 'dead' || status === 'captured')
      ? own.cut
      : own[end];
  if (!lines?.length) return undefined;
  const random = createRandom(`${campaign.seed}:epilogue:thread:${id}`);
  return questText(
    fresh(lines, random, said),
    {
      member: id,
      kind: thread.kind,
      motif: thread.motif,
      ...(thread.ref && { ref: thread.ref }),
      figure: thread.figure,
    },
    name,
    locale,
  );
};

/** The member a member was closest to, if any bond is warm. */
const closestOf = (state: CampaignState, id: string) => {
  let best: string | undefined;
  let value = 0;
  // Fourth playtest: whoever parted coldly on the last evening is not told as the closest friend.
  const { tone, pair } = state.closing ?? {};
  for (const other of state.order) {
    if (other === id) continue;
    if (tone === 'cold' && pair?.includes(id) && pair.includes(other)) continue;
    const bond = bondOf(state, id, other);
    if (bond > value) {
      value = bond;
      best = other;
    }
  }
  return best;
};

/** A line of `lines` drawn from `random`, avoiding what the epilogue already said. */
const fresh = (lines: readonly string[], random: Random, said: Set<string>) => {
  const start = random.int(lines.length);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[(start + i) % lines.length];
    if (said.has(line)) continue;
    said.add(line);
    return line;
  }
  return lines[start];
};

/**
 * What became of everyone who was ever in the company (FR-006o, research R16): a paragraph by fate, alignment and (for
 * the living) class, a title earned, the closest bond, told once per pair. Drawn from `${seed}:epilogue:${id}`, so it
 * never changes; two members never get the same line.
 */
export const epilogueOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): Epilogue[] => {
  const texts = CAMPAIGN_TEXTS[locale].epilogues;
  const said = new Set<string>();
  const friends = new Set<string>();
  const honours = new Set<string>();
  return state.order.flatMap((id) => {
    const character = characterOf(campaign, id);
    if (!character) return [];
    const name = character.firstName;
    const fate = fateOf(state, id);
    const random = createRandom(`${campaign.seed}:epilogue:${id}`);
    const own = partsOf(character.alignment);
    // True neutral characters may take any part's line.
    const parts = own.length ? own : PARTS;
    const lines = [
      ...parts.flatMap((p) => texts.fates[fate][p]),
      ...(fate === 'free' ? texts.classes[character.characterClass] : []),
    ];
    const add = (from: readonly string[] | undefined) => {
      if (from?.length)
        result.push(fresh(from, random, said).replaceAll('{name}', name));
    };
    const result: string[] = [];
    add(lines);
    // Third playtest: the dead and the captives have no later years to tell of (no old scar, no fear outgrown).
    const lives = fate !== 'dead' && fate !== 'captured';
    // Spec 020 stage 5: what the road left on them for good.
    for (const injury of lives ? injuriesOf(state, id) : [])
      add(CAMPAIGN_TEXTS[locale].injuries?.[injury.id]?.epilogue);
    // Spec 021 stage 4: what they carried to the end, overcame or broke.
    for (const a of lives ? everyAffliction(state, id) : []) {
      const how =
        a.broken !== undefined
          ? 'broken'
          : a.overcome !== undefined
            ? 'overcome'
            : 'carried';
      add(CAMPAIGN_TEXTS[locale].afflictions[a.kind]?.epilogue?.[how]);
    }
    // Spec 023 stage 1: how their own quest ended, if it ever surfaced (own stream, so the rest never changes).
    const line = threadLine(campaign, state, id, name, locale, said);
    if (line) result.push(line);
    // Spec 026: a title several members earned is told of one of them only.
    const titles = titlesIn(campaign, state, id).filter((t) => !honours.has(t));
    if (titles.length) {
      const title = titles[random.int(titles.length)];
      honours.add(title);
      result.push(
        fresh(lives ? texts.title : texts.titleGone, random, said)
          .replaceAll('{name}', name)
          .replace('{title}', titleText(title, locale)),
      );
    }
    // Spec 026: a bond is told once, and only by someone still there to live it.
    const friend = closestOf(state, id);
    const friendName = friend && characterOf(campaign, friend)?.firstName;
    const pair = friend && [id, friend].sort().join('|');
    if (friendName && pair && !friends.has(pair) && alive(fate)) {
      const other = fateOf(state, friend);
      const from =
        other === 'dead'
          ? texts.mourned
          : alive(other)
            ? texts.bond
            : undefined;
      if (from) {
        friends.add(pair);
        result.push(
          fresh(from, random, said)
            .replaceAll('{name}', name)
            .replaceAll('{friend}', friendName),
        );
      }
    }
    return [{ member: id, fate, parts: result }];
  });
};

/** Free, or away on a road of their own: able to write to a friend. */
const alive = (fate: Fate) => fate === 'free' || fate === 'away';

/**
 * Spec 023 stage 3: how the hidden hand's story ended, told before the members' epilogues: overthrown, escaped or
 * triumphant after the last arc against it, at large when named but never faced, unknown when only its traces were
 * found. Empty otherwise.
 */
export const handEpilogue = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): string => {
  const fate = handFateOf(campaign, state);
  const lines = fate && CAMPAIGN_TEXTS[locale].hand?.epilogue[fate];
  if (!lines?.length) return '';
  return createRandom(`${campaign.seed}:epilogue:hand`)
    .pick(lines)
    .replaceAll('{hand}', handName(campaign, locale))
    .replaceAll('{sign}', handSign(campaign, locale));
};

/** Spec 027 stage 3: a relic's own ending, or how a story without one is told. */
const relicEnds = (relic: string, status: string, locale: Locale) => {
  const { relics, relicUnfinished } = CAMPAIGN_TEXTS[locale];
  const own = (relics[relic]?.ends as Record<string, string> | undefined)?.[
    status
  ];
  return own
    ? [own]
    : (relicUnfinished as Record<string, string[] | undefined>)[status];
};

/** A fact in words, drawn on its own stream (`${seed}:epilogue:fact:<kind>:<subject>`). */
export const factText = (
  fact: Fact,
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
  said: Set<string> = new Set(),
): string => {
  if (fact.kind === 'hand') return handEpilogue(campaign, state, locale);
  // Spec 029: a finale has its own last word on its adversary.
  const own = fact.kind.startsWith('foe.')
    ? CAMPAIGN_TEXTS[locale].stories[storyOf(campaign, fact.arc)?.id ?? '']
        ?.epilogue?.[fact.kind]
    : undefined;
  const lines = own
    ? [own]
    : fact.relic
      ? relicEnds(fact.relic, fact.kind.slice('relic.'.length), locale)
      : CAMPAIGN_TEXTS[locale].closing.facts[fact.kind];
  if (!lines?.length) return '';
  const random = createRandom(
    `${campaign.seed}:epilogue:fact:${fact.kind}:${fact.subject}`,
  );
  return fill(
    fresh(lines, random, said),
    [actorFor(campaign, fact.member), actorFor(campaign, fact.other)],
    villainOf(campaign, fact.arc, locale),
    {
      ...castExtras(campaign, fact.cast, locale),
      ...(fact.place && {
        place: placeName(fact.place, locale),
        Place: placeTitle(fact.place, locale),
      }),
    },
    peopleFor(campaign, locale, {
      cast: fact.cast,
      creditor: fact.creditor,
      rival: fact.rival,
      lieutenant: fact.lieutenant,
      relic: fact.relic,
    }),
  );
};

export type ChapterId = 'fall' | Exclude<FactChapter, 'promises'> | 'members';

export type EpilogueChapter = {
  id: ChapterId;
  /** A member's paragraph names its member. */
  paragraphs: { text: string; member?: string; fact?: string }[];
};

/** Spec 026: nobody was left free: who learned of the fall, and what was found. */
const aftermathOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
) => {
  if (state.ending !== 'gameover') return undefined;
  const last = state.history.findLast((e) => e.kind === 'situation');
  const scene = situationById(last?.situationId ?? '');
  // Third playtest: "the company was taken" only when nobody fell with it.
  const captives = state.order.some(
    (id) => state.members[id].status === 'captured',
  );
  const fell = Object.values(state.fallen).some((f) => f.arc === state.arc);
  const kind = captives
    ? fell
      ? 'scattered'
      : 'chains'
    : scene && isClimax(scene)
      ? 'lair'
      : 'road';
  return fill(
    createRandom(`${campaign.seed}:epilogue:aftermath`).pick(
      CAMPAIGN_TEXTS[locale].closing.aftermath[kind],
    ),
    [],
    villainOf(campaign, state.arc, locale),
    {
      place: placeName(state.place, locale),
      Place: placeTitle(state.place, locale),
    },
  );
};

/**
 * Spec 026: the epilogue as the last chapter of a book: how everyone fell when nobody was left, the company and its last
 * choices, the adversaries, the people met (and what was promised them), the places, then every member. A chapter with
 * nothing to tell is left out; the same facts in both languages. Empty while the campaign goes on.
 */
export const epilogueChapters = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): EpilogueChapter[] => {
  if (!state.ending) return [];
  const said = new Set<string>();
  const told = Object.fromEntries(
    factsTold(campaign, state).map(({ chapter, facts }) => [
      chapter,
      facts.flatMap((fact) => {
        const text = factText(fact, campaign, state, locale, said);
        return text ? [{ text, fact: fact.kind }] : [];
      }),
    ]),
  ) as Record<FactChapter, EpilogueChapter['paragraphs']>;
  const fall = aftermathOf(campaign, state, locale);
  const chapters: EpilogueChapter[] = [
    { id: 'fall', paragraphs: fall ? [{ text: fall }] : [] },
    { id: 'company', paragraphs: told.company },
    { id: 'adversaries', paragraphs: told.adversaries },
    { id: 'people', paragraphs: [...told.people, ...told.promises] },
    { id: 'places', paragraphs: told.places },
    {
      id: 'members',
      paragraphs: epilogueOf(campaign, state, locale).map((e) => ({
        text: e.parts.join(' '),
        member: e.member,
      })),
    },
  ];
  return chapters.filter((c) => c.paragraphs.length);
};
