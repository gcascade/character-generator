/**
 * Names in campaign texts: villains, goals, items, skills, people met, and the placeholders they fill. Part of
 * `campaignText.ts` (import its API from there).
 */
import type { Locale } from '../i18n';
import type {
  Campaign,
  CampaignState,
  Place,
  QuestRef,
  Trace,
} from '../types/campaign';
import type { Gender } from '../types/character';
import { fillActorText } from './arenaText';
import type { TextActor } from './arenaText';
import {
  arcOf,
  castMember,
  characterOf,
  freeMembers,
  situationById,
} from './campaign';
import { finaleAt } from './campaignFinale';
import { handSign } from './campaignHand';
import { traceOf } from './campaignLegacy';
import { factionName, rulerNameOf } from './campaignTowns';
import { ARENA_TEXTS, CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { label } from './labels';
import { isWorldPlace, worldPlace } from './campaignStory';
import { textsFor } from './campaignTextStory';
import { createRandom } from './random';

const GENDERS: Record<'m' | 'f' | 'n', Gender> = {
  m: 'Male',
  f: 'Female',
  n: 'Non-binary',
};

/** The arc's villain as a text actor (`{villain}`, `{{villain:m|f|n}}`). */
export const villainOf = (campaign: Campaign, arc: number, locale: Locale) => {
  const { villainId } = arcOf(campaign, arc);
  const villain = CAMPAIGN.villains.find((v) => v.id === villainId);
  const texts = CAMPAIGN_TEXTS[locale].villains[villainId];
  return {
    name: texts?.name ?? villainId,
    epithet: texts?.epithet ?? '',
    gender: GENDERS[villain?.gender ?? 'n'],
  };
};

/** The arc's goal: its title is the arc's title (no chapter number, FR-006e). */
export const goalOf = (campaign: Campaign, arc: number, locale: Locale) => {
  const { goalId } = arcOf(campaign, arc);
  const goal = CAMPAIGN_TEXTS[locale].goals[goalId];
  const villain = villainOf(campaign, arc, locale);
  return {
    title: goal?.title ?? goalId,
    text: goal ? fill(goal.text, [], villain) : '',
  };
};

type Named = { actor?: string; other?: string };

/** A side character's name and trade (`{npc}`, `{npcRole}`, stage 5); empty when the scene names none. */
export const castExtras = (
  campaign: Campaign,
  id: string | undefined,
  locale: Locale,
): Record<string, string> => {
  const cast = id ? castMember(campaign, id) : undefined;
  if (!cast) return {};
  const { npc } = cast;
  return {
    npc: npc.firstName,
    npcRole: label(
      'occupation',
      npc.occupation,
      npc.gender,
      locale,
    ).toLocaleLowerCase(locale),
  };
};

export const actorFor = (
  campaign: Campaign,
  id?: string,
): TextActor | undefined => {
  const character = id ? characterOf(campaign, id) : undefined;
  return (
    character && { firstName: character.firstName, gender: character.gender }
  );
};

/** Someone a text names besides the actors (spec 020 stage 4): a lieutenant, a sworn enemy, a side character. */
type Person = { name: string; gender: Gender };

const FORM: Record<Gender, number> = { Male: 0, Female: 1, 'Non-binary': 2 };

/** `{key}`, `{Key}` and `{{key:m|f|n}}` for each person, before the arena's filler sees the text. */
export const withPeople = (text: string, people: Record<string, Person>) => {
  let prepared = text;
  for (const [key, person] of Object.entries(people)) {
    prepared = prepared
      .replace(
        new RegExp(`\\{\\{${key}:([^}]*)\\}\\}`, 'g'),
        (_, forms: string) => {
          const parts = forms.split('|');
          return parts[FORM[person.gender]] ?? parts[0];
        },
      )
      .replaceAll(`{${key}}`, person.name)
      .replaceAll(`{${capitalized(key)}}`, capitalized(person.name));
  }
  return prepared;
};

/** Campaign placeholders become the arena's: actor → a, other → b, villain → c. */
export const fill = (
  text: string,
  actors: (TextActor | undefined)[],
  villain: { name: string; gender: Gender },
  extras: Record<string, string> = {},
  people: Record<string, Person> = {},
) => {
  let prepared = withPeople(text, people)
    .replace(/\{\{actor:/g, '{{a:')
    .replace(/\{\{other:/g, '{{b:')
    .replace(/\{\{villain:/g, '{{c:')
    .replace(/\{actor\}/g, '{a}')
    .replace(/\{other\}/g, '{b}')
    .replace(/\{villain\}/g, '{c}');
  for (const [key, value] of Object.entries(extras)) {
    prepared = prepared.replaceAll(`{${key}}`, value);
  }
  const fallback = actors.find(Boolean) ?? {
    firstName: '',
    gender: 'Non-binary' as Gender,
  };
  return fillActorText(prepared, [
    actors[0] ?? fallback,
    actors[1] ?? actors[0] ?? fallback,
    { firstName: villain.name, gender: villain.gender },
  ]);
};

/** Spec 020 stage 5: a line naming the marks' people (`{creditor}`, `{rival}` and their capitalised forms). */
export const withMarkPeople = (
  text: string,
  campaign: Campaign,
  locale: Locale,
  named: { creditor?: string; rival?: string },
) => withPeople(text, peopleFor(campaign, locale, named));

/** Spec 020 stage 5: a person of the marks (`cast:<id>` or `creditor:<id>`), by name. */
export const personOf = (
  campaign: Campaign,
  locale: Locale,
  who: string,
): Person | undefined => {
  if (who.startsWith('cast:')) {
    const cast = castMember(campaign, who.slice(5));
    return cast && { name: cast.npc.firstName, gender: cast.npc.gender };
  }
  // Spec 021 stage 2: a bargain with the adversary leaves a debt or a vow to the adversary itself.
  if (who.startsWith('villain:')) {
    const id = who.slice(8);
    const villain = CAMPAIGN_TEXTS[locale].villains[id];
    const data = CAMPAIGN.villains.find((v) => v.id === id);
    return (
      villain && { name: villain.name, gender: GENDERS[data?.gender ?? 'n'] }
    );
  }
  const texts =
    CAMPAIGN_TEXTS[locale].creditors?.[who.replace(/^creditor:/, '')];
  return texts && { name: texts.name, gender: GENDERS[texts.gender] };
};

/** Spec 020 stage 4: the people a scene or a line names: the lieutenant, the sworn enemy, the side character. */
/**
 * Spec 023 stage 1: what a personal quest's texts name: `{figure}` (someone from the motif, with an article; once met,
 * `{theFigure}`), `{aim}`
 * (the member's goal), `{past}` (their secret) and `{flaw}` (their weakness), each with its article; a character
 * without depth gets the motif's own words.
 */
export const questPeople = (
  quest: QuestRef,
  locale: Locale,
): Record<string, Person> => {
  const texts = CAMPAIGN_TEXTS[locale].threads;
  if (!texts) return {};
  const own = (list: Record<string, string>) =>
    (quest.ref && list[quest.ref]) || texts.generic[quest.motif] || '';
  const person = (name: string): Person => ({ name, gender: 'Non-binary' });
  return {
    figure: person(texts.figures[quest.motif]?.[quest.figure] ?? ''),
    theFigure: person(
      texts.theFigures?.[quest.motif]?.[quest.figure] ??
        texts.figures[quest.motif]?.[quest.figure] ??
        '',
    ),
    aim: person(own(texts.aims)),
    past: person(own(texts.pasts)),
    flaw: person(own(texts.flaws)),
  };
};

/** Spec 023 stage 1: a personal quest's own line (journal, notebook, epilogue), with its member named `{name}`. */
export const questText = (
  text: string,
  quest: QuestRef,
  name: string,
  locale: Locale,
) =>
  withPeople(text, {
    ...questPeople(quest, locale),
    name: { name, gender: 'Non-binary' },
  });

/** An earlier company's name (spec 026 stage 2): the one it was given, else the drawn one in the reader's language. */
export const oldCompanyName = (trace: Trace, locale: Locale) => {
  const names = CAMPAIGN_TEXTS[locale].companyNames;
  return trace.company.name ?? names[trace.company.index % names.length];
};

/**
 * Spec 026 stage 2: what a trace's texts name: `{oldCompany}`, `{oldVillain}`, `{oldQuest}` (the title of the arc
 * people talk about), `{oldPlace}` (its article included: after a colon or "beyond" only), and `{veteran}` or
 * `{fallen}`, by their first name.
 */
export const tracePeople = (
  trace: Trace,
  locale: Locale,
): Record<string, Person> => {
  const texts = CAMPAIGN_TEXTS[locale];
  const plain = (name: string): Person => ({ name, gender: 'Non-binary' });
  const { member } = trace;
  const villain = CAMPAIGN.villains.find((v) => v.id === trace.villainId);
  return {
    oldCompany: plain(oldCompanyName(trace, locale)),
    oldVillain: {
      name: texts.villains[trace.villainId]?.name ?? '',
      gender: GENDERS[villain?.gender ?? 'n'],
    },
    oldQuest: plain(texts.goals[trace.goalId]?.title ?? ''),
    oldPlace: plain(placeName(trace.place, locale)),
    ...(member && {
      [trace.kind === 'grave' ? 'fallen' : 'veteran']: {
        name: member.firstName,
        gender: member.gender,
      },
    }),
  };
};

/**
 * Spec 027 stage 3: a relic's words, articles included: `{aRelic}` (first seen), `{theRelic}` (once known) and
 * `{seeker}` (who wants it). Never after an elidable word nor à/de/le…, never the subject of a French participle.
 */
export const relicPeople = (
  relic: string,
  locale: Locale,
): Record<string, Person> => {
  const texts = CAMPAIGN_TEXTS[locale].relics[relic];
  if (!texts) return {};
  const plain = (name: string): Person => ({ name, gender: 'Non-binary' });
  return {
    theRelic: plain(texts.the),
    aRelic: plain(texts.a),
    seeker: plain(texts.seeker),
  };
};

export const peopleFor = (
  campaign: Campaign,
  locale: Locale,
  named: {
    lieutenant?: string;
    swornBy?: string;
    cast?: string;
    creditor?: string;
    rival?: string;
    /** Spec 021 stage 3: the lost item a recovery scene is about (`{theLost}`). */
    item?: string;
    /** Spec 021 stage 5: the faction (`{faction}`) and the ruler (`{ruler}`, a ruler key) a town scene names. */
    faction?: string;
    ruler?: string;
    /** Spec 022 stage 2: a conversation's scene names its other person (`{person}`). */
    situationId?: string;
    /** Spec 023 stage 1: a personal quest's scene names its figure, aim, past and weakness. */
    quest?: QuestRef;
    /** Spec 026 stage 2: the trace of a finished campaign a scene or a line tells. */
    trace?: string;
    /** Spec 027 stage 3: the storied relic a scene or a line is about. */
    relic?: string;
  },
): Record<string, Person> => {
  const people: Record<string, Person> = {};
  if (named.quest) Object.assign(people, questPeople(named.quest, locale));
  const trace = traceOf(campaign, named.trace);
  if (trace) Object.assign(people, tracePeople(trace, locale));
  if (named.relic) Object.assign(people, relicPeople(named.relic, locale));
  // Spec 029: the finale speaks of the sign at the foot of the letters.
  if (campaign.arcs.some((_, n) => finaleAt(campaign, n)))
    people.sign = { name: handSign(campaign, locale), gender: 'Non-binary' };
  const talking = named.situationId && situationById(named.situationId)?.talk;
  if (named.faction) {
    people.faction = {
      name: factionName(named.faction, locale),
      gender: 'Non-binary',
    };
  }
  const ruler = named.ruler && rulerNameOf(campaign, named.ruler, locale);
  if (ruler) people.ruler = { name: ruler, gender: 'Non-binary' };
  if (named.item) {
    people.theLost = { name: itemThe(named.item, locale), gender: 'Male' };
  }
  // Spec 020 stage 5: the person the company owes or is owed, and the rival company.
  const creditor = named.creditor && personOf(campaign, locale, named.creditor);
  if (creditor) people.creditor = creditor;
  const rival =
    named.rival && CAMPAIGN_TEXTS[locale].rivals?.[named.rival]?.name;
  if (rival) people.rival = { name: rival, gender: 'Male' };
  if (named.lieutenant) {
    const texts = CAMPAIGN_TEXTS[locale].lieutenants?.[named.lieutenant];
    if (texts)
      people.lieutenant = { name: texts.name, gender: GENDERS[texts.gender] };
  }
  const cast = named.cast ? castMember(campaign, named.cast) : undefined;
  if (cast) people.npc = { name: cast.npc.firstName, gender: cast.npc.gender };
  if (talking) {
    const described =
      CAMPAIGN_TEXTS[locale].situations[named.situationId!]?.person;
    if (cast) people.person = people.npc!;
    else if (described)
      people.person = { name: described, gender: 'Non-binary' };
  }
  if (named.swornBy) {
    if (named.swornBy.startsWith('cast:')) {
      const foe = castMember(campaign, named.swornBy.slice(5));
      if (foe) people.foe = { name: foe.npc.firstName, gender: foe.npc.gender };
    } else {
      const group = CAMPAIGN_TEXTS[locale].foes?.[named.swornBy];
      if (group)
        people.foe = { name: group.name, gender: GENDERS[group.gender] };
    }
  }
  return people;
};

export const namesFor = (
  state: CampaignState,
  campaign: Campaign,
  named: Named,
): (TextActor | undefined)[] => {
  const free = freeMembers(state);
  return [
    actorFor(campaign, named.actor ?? free[0]),
    actorFor(campaign, named.other ?? named.actor ?? free[0]),
  ];
};

/** An item's description without its arena numbers: "A reliable blade." */
export const itemDescription = (id: string, locale: Locale) =>
  (
    CAMPAIGN_TEXTS[locale].relics[id]?.look ??
    ARENA_TEXTS[locale].items[id]?.description ??
    ''
  )
    .replace(/\s*\([^)]*\)/g, '')
    .trim();

/** The company's name (maintainer feedback): the one given by the player, else one drawn from the seed. */
export const companyNameOf = (campaign: Campaign, locale: Locale) => {
  if (campaign.name.trim()) return campaign.name.trim();
  const names = CAMPAIGN_TEXTS[locale].companyNames;
  return names[createRandom(`${campaign.seed}:company`).int(names.length)];
};

/** A place's name as told: "the Old Salt Road", "la vieille route du Sel". */
export const placeName = (place: Place, locale: Locale) =>
  (isWorldPlace(place)
    ? CAMPAIGN_TEXTS[locale].world.places[worldPlace(place)?.id ?? '']?.name
    : CAMPAIGN_TEXTS[locale].places[place.kind]?.[place.name]) ?? place.kind;

export const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** A place's name as a title: "The Old Salt Road". */
export const placeTitle = (place: Place, locale: Locale) =>
  capitalized(placeName(place, locale));

/** A clue in words (spec 020 stage 2): the fact found, the shadow, the option it opens, or what a study adds. */
export const clueText = (
  campaign: Campaign,
  arc: number,
  id: string,
  part: 'found' | 'unknown' | 'option' | 'study',
  locale: Locale,
) => {
  const text = textsFor(campaign, arc, locale).clues[id]?.[part];
  return text ? fill(text, [], villainOf(campaign, arc, locale)) : '';
};

/** An item as told: "a sword", "une épée". */
/** Spec 020 stage 4: a lieutenant's name, with its epithet on first mention. */
export const lieutenantName = (
  id: string,
  locale: Locale,
  full = false,
): string => {
  const texts = CAMPAIGN_TEXTS[locale].lieutenants?.[id];
  if (!texts) return '';
  return full ? `${texts.name}, ${texts.epithet}` : texts.name;
};

/** Spec 020 stage 4: who swore the company's ruin (a side character met, or a group). */
export const foeName = (
  campaign: Campaign,
  by: string,
  locale: Locale,
): string => {
  if (by.startsWith('cast:'))
    return castMember(campaign, by.slice(5))?.npc.firstName ?? '';
  return CAMPAIGN_TEXTS[locale].foes?.[by]?.name ?? '';
};

export const itemName = (id: string, locale: Locale) =>
  CAMPAIGN_TEXTS[locale].relics[id]?.a ??
  CAMPAIGN_TEXTS[locale].items[id] ??
  ARENA_TEXTS[locale].items[id]?.a ??
  id;

/** An item with its definite article: "the sword", "l'épée". */
export const itemThe = (id: string, locale: Locale) =>
  CAMPAIGN_TEXTS[locale].relics[id]?.the ??
  ARENA_TEXTS[locale].items[id]?.the ??
  itemName(id, locale);

/** A skill's name: "Melee", "Mêlée". */
export const skillName = (skill: string, locale: Locale) =>
  (ARENA_TEXTS[locale].skills as Record<string, string>)[skill] ?? skill;

/** A dire state's name and what it does. */
export const direText = (id: string, locale: Locale) =>
  (
    CAMPAIGN_TEXTS[locale].dire as Record<
      string,
      { label: string; hint: string }
    >
  )[id] ?? { label: id, hint: '' };
