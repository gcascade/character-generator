import { isMessageKey, type Locale } from '../i18n';
import type { Character, Gender } from '../types/character';
import type {
  ReplyKind,
  ArcEnding,
  Modifier,
  Campaign,
  CampAction,
  CampaignState,
  Decision,
  DuelAction,
  FightWord,
  Entry,
  OptionView,
  Outcome,
  Place,
  QuestRef,
  RolledOutcome,
  Sky,
} from '../types/campaign';
import { fillActorText, type TextActor } from './arenaText';
import {
  arcOf,
  castMember,
  characterOf,
  freeMembers,
  isClimax,
  seasonOf,
  situationById,
} from './campaign';
import {
  ARENA_TEXTS,
  CAMPAIGN,
  CAMPAIGN_TEXTS,
  type DialogueSpeaker,
  type NarratorLine,
} from './data';
import { factionName, rulerNameOf } from './campaignTowns';
import { renderCharacter } from './character';
import { label } from './labels';
import { createRandom } from './random';
import { cluesFor, foundOfKind, shownOptions } from './campaignClues';
import { fightBalance } from './campaignDuel';
import { handName, handSign, hintText, traceTexts } from './campaignHand';
import { skyModifiers } from './campaignSky';
import { schemeStage } from './campaignAdversary';
import { standingOf } from './campaignMarks';
import type { Voice } from './storedPlayback';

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

const actorFor = (campaign: Campaign, id?: string): TextActor | undefined => {
  const character = id ? characterOf(campaign, id) : undefined;
  return (
    character && { firstName: character.firstName, gender: character.gender }
  );
};

/** Someone a text names besides the actors (spec 020 stage 4): a lieutenant, a sworn enemy, a side character. */
type Person = { name: string; gender: Gender };

const FORM: Record<Gender, number> = { Male: 0, Female: 1, 'Non-binary': 2 };

/** `{key}`, `{Key}` and `{{key:m|f|n}}` for each person, before the arena's filler sees the text. */
const withPeople = (text: string, people: Record<string, Person>) => {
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
const fill = (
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
  },
): Record<string, Person> => {
  const people: Record<string, Person> = {};
  if (named.quest) Object.assign(people, questPeople(named.quest, locale));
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

const namesFor = (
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

export type RenderedOption = OptionView & {
  label: string;
  /** Stage 2: what an option costs, in words (the point of no return). */
  detail?: string;
  actorName?: string;
  /** Towns: the member a service is for. */
  memberName?: string;
  /** Spec 021 stage 4: why the best-suited member does not lead, in words. */
  blockedLine?: string;
};

/** An item's description without its arena numbers: "A reliable blade." */
export const itemDescription = (id: string, locale: Locale) =>
  (ARENA_TEXTS[locale].items[id]?.description ?? '')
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
  CAMPAIGN_TEXTS[locale].places[place.kind]?.[place.name] ?? place.kind;

const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** A place's name as a title: "The Old Salt Road". */
export const placeTitle = (place: Place, locale: Locale) =>
  capitalized(placeName(place, locale));

export type RenderedDecision = {
  kind:
    | 'situation'
    | 'crossroads'
    | 'town'
    | 'service'
    | 'arcEnd'
    | 'recruit'
    | 'watch'
    | 'camp'
    | 'noReturn'
    | 'bargain'
    | 'surrender'
    | 'toll'
    | 'night';
  /** The scene (or follow-up) text; empty for an arc end. */
  text: string;
  /** The member the scene names, if any. */
  actor?: string;
  /** Stage 5: the side character the scene names. */
  cast?: string;
  /** Boss fights (stage 4): how shaken the enemy is, 0–3. */
  pressure?: number;
  /** Spec 021 stage 2: the fight in words, the adversary's last move, a chase. */
  duel?: { words: FightWord; action?: DuelAction; chase?: true };
  /** A recruit decision (stage 4): the newcomer, and whether they come from My collection. */
  newcomer?: { character: Character; collection: boolean };
  /** Spec 020 stage 4: the scene told as a dialogue (the text stays for screen readers and the journal). */
  dialogue?: DialogueLine[];
  options: RenderedOption[];
};

/** One line of a dialogue (spec 020 stage 4): who speaks, by name, and what is said. */
export type DialogueLine = {
  speaker: DialogueSpeaker;
  name: string;
  text: string;
  /** The company member speaking (actor, other). */
  member?: string;
  /** The side character speaking (npc). */
  cast?: string;
  /** Spec 023 stage 2: by the fire, the member spoken to sits across, on the left. */
  side?: 'left';
};

/** The decision waiting for the player, in words (FR-006, no chapter number). */
export const renderDecision = (
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
): RenderedDecision | undefined => {
  const pending = state.pending;
  if (!pending) return undefined;
  if (pending.kind === 'arcEnd') {
    return {
      kind: 'arcEnd',
      text: '',
      options: pending.options.map((o) => ({ ...o, label: o.id })),
    };
  }
  if (pending.kind === 'crossroads') {
    return {
      kind: 'crossroads',
      text: CAMPAIGN_TEXTS[locale].roads.prompt[state.place.kind] ?? '',
      options: pending.options.map((o) => ({
        ...o,
        label: o.destination ? placeTitle(o.destination.place, locale) : o.id,
      })),
    };
  }
  if (pending.kind === 'watch' || pending.kind === 'camp') {
    // Spec 020: the vigil before an act.
    const vigil = CAMPAIGN_TEXTS[locale].vigil;
    const prompt = createRandom(`${campaign.seed}:vigil:${state.index}`).pick(
      pending.kind === 'watch' ? vigil.watchPrompt : vigil.campPrompt,
    );
    return {
      kind: pending.kind,
      text: prompt,
      options: pending.options.map((o) => {
        const name = o.actor ? characterOf(campaign, o.actor)?.firstName : '';
        return {
          ...o,
          label:
            pending.kind === 'watch'
              ? vigil.options.watch.replace('{name}', name ?? '')
              : (vigil.options[o.id as CampAction] ?? o.id),
          ...(name && { actorName: name }),
        };
      }),
    };
  }
  if (pending.kind === 'noReturn') {
    // Spec 020 stage 2: strike now, or prepare more; the cost in words, and the risk when it is real.
    const texts = CAMPAIGN_TEXTS[locale].noReturn;
    const villain = villainOf(campaign, state.arc, locale);
    const prompt = createRandom(
      `${campaign.seed}:noReturn:${state.index}`,
    ).pick(texts.prompt);
    const free = freeMembers(state);
    const starving = state.supplies < free.length * CAMPAIGN.tuning.prepareDays;
    const hunted = state.companyStates.some((d) => d.id === 'hunted');
    return {
      kind: 'noReturn',
      text: fill(prompt, [], villain),
      options: pending.options.map((o) => {
        const id = o.id as 'strike' | 'prepare';
        const risks =
          id === 'prepare'
            ? [
                ...(starving ? [texts.hints.starving] : []),
                ...(hunted ? [texts.hints.hunted] : []),
              ]
            : [];
        return {
          ...o,
          label: fill(texts.options[id], [], villain),
          detail: [fill(texts.hints[id], [], villain), ...risks].join(' '),
        };
      }),
    };
  }
  if (pending.kind === 'bargain' || pending.kind === 'surrender') {
    // Spec 021 stage 2: the adversary offers a bargain, or lays down its arms.
    const duel = CAMPAIGN_TEXTS[locale].duel;
    const villain = villainOf(campaign, state.arc, locale);
    const random = createRandom(`${campaign.seed}:duel:offer:${state.index}`);
    const prompt =
      pending.kind === 'bargain'
        ? random.pick(
            // Maintainer feedback: an adversary who is not losing bargains from strength, never begs.
            (state.duel &&
              fightBalance(state.duel) !== 'losing' &&
              duel.bargain.strong?.[bargainMark(campaign, state.arc)]) ||
              duel.bargain.offer[bargainMark(campaign, state.arc)],
          )
        : random.pick(duel.surrender.offer);
    const labels: Record<string, string> =
      pending.kind === 'bargain'
        ? duel.bargain.options
        : duel.surrender.options;
    return {
      kind: pending.kind,
      text: fill(prompt, [], villain),
      options: pending.options.map((o) => ({
        ...o,
        label: fill(labels[o.id] ?? o.id, [], villain),
      })),
    };
  }
  if (pending.kind === 'toll') {
    // Spec 021 stage 3: pay to avoid a cost, or yield to it (no roll).
    const texts = CAMPAIGN_TEXTS[locale].toll[pending.toll.kind];
    const villain = villainOf(campaign, state.arc, locale);
    const people = peopleFor(campaign, locale, {
      cast: pending.toll.cast,
      creditor: pending.toll.creditor,
    });
    const prompt = createRandom(`${campaign.seed}:toll:${state.index}`).pick(
      texts?.prompt ?? [''],
    );
    return {
      kind: 'toll',
      text: fill(prompt, [], villain, {}, people),
      options: pending.options.map((o) => ({
        ...o,
        label: fill(
          texts?.options[o.id as 'pay' | 'yield'] ?? o.id,
          [],
          villain,
          {},
          people,
        ),
      })),
    };
  }
  if (pending.kind === 'night') {
    // Spec 021 stage 3: the night asks the watcher something (no roll).
    const watch = state.log.findLast((e) => e.kind === 'watch');
    const choice = CAMPAIGN_TEXTS[locale].vigil.nights[pending.night].choice;
    const names = namesFor(state, campaign, {
      actor: watch?.actor,
      other: watch?.other,
    });
    const villain = villainOf(campaign, state.arc, locale);
    const prompt = createRandom(`${campaign.seed}:night:${state.index}`).pick(
      choice?.prompt ?? [''],
    );
    return {
      kind: 'night',
      text: fill(prompt, names, villain),
      ...(watch?.actor && { actor: watch.actor }),
      options: pending.options.map((o) => ({
        ...o,
        label: fill(choice?.options[o.id] ?? o.id, names, villain),
      })),
    };
  }
  if (pending.kind === 'recruit') {
    const newcomer = campaign.arcs
      .flatMap((a) => a.recruits ?? [])
      .find((m) => m.id === pending.recruit);
    const prompt = createRandom(`${campaign.seed}:recruit:${state.index}`).pick(
      CAMPAIGN_TEXTS[locale].recruits.prompt,
    );
    return {
      kind: 'recruit',
      text: fill(
        prompt,
        [actorFor(campaign, pending.recruit)],
        villainOf(campaign, state.arc, locale),
      ),
      actor: pending.recruit,
      ...(newcomer && {
        newcomer: {
          character: newcomer.character,
          collection: newcomer.origin === 'collection',
        },
      }),
      options: pending.options.map((o) => ({ ...o, label: o.id })),
    };
  }
  if (pending.kind === 'town' || pending.kind === 'service') {
    const towns = CAMPAIGN_TEXTS[locale].towns;
    const text =
      pending.kind === 'town'
        ? (towns.descriptions[pending.place.name] ?? '')
        : (towns.enter[pending.building]?.[pending.place.name % 2] ?? '');
    return {
      kind: pending.kind,
      text,
      options: pending.options.map((o) => ({
        ...o,
        label: o.building ?? o.service ?? o.id,
        ...(o.member && {
          memberName: characterOf(campaign, o.member)?.firstName,
        }),
      })),
    };
  }
  const texts =
    CAMPAIGN_TEXTS[locale].situations[pending.situationId]?.nodes[pending.node];
  const villain = villainOf(campaign, state.arc, locale);
  const names = namesFor(state, campaign, {
    actor: pending.actor,
    other: state.situation?.other,
  });
  const extras = castExtras(campaign, state.situation?.cast, locale);
  const people = peopleFor(campaign, locale, {
    lieutenant: state.situation?.lieutenant,
    swornBy: state.sworn?.by,
    cast: state.situation?.cast,
    creditor: state.situation?.creditor,
    rival: state.situation?.rival,
    faction: state.situation?.faction,
    ruler: state.situation?.ruler,
    quest: state.situation?.quest,
    situationId: pending.situationId,
    item: situationById(pending.situationId)?.when?.lost
      ? state.lost.filter((l) => !l.recovered).at(-1)?.item
      : undefined,
  });
  const speakers = {
    actor: pending.actor ?? freeMembers(state)[0],
    other: state.situation?.other,
  };
  const dialogue = texts?.dialogue?.map(([speaker, line]): DialogueLine => {
    const member =
      speaker === 'actor' || speaker === 'other'
        ? speakers[speaker]
        : undefined;
    const name =
      speaker === 'actor' || speaker === 'other'
        ? ((member && characterOf(campaign, member)?.firstName) ?? '')
        : capitalized(people[speaker]?.name ?? '');
    return {
      speaker,
      name,
      text: fill(line, names, villain, extras, people),
      ...(member && { member }),
      ...((speaker === 'npc' || speaker === 'person') &&
        state.situation?.cast && { cast: state.situation.cast }),
      ...(speaker === 'other' &&
        state.situation?.camp && { side: 'left' as const }),
    };
  });
  const remark = remarkAt(
    campaign,
    state.log,
    state.index,
    state.arc,
    locale,
    pending.situationId,
    pending.node,
    state.situation?.other,
  );
  if (remark && dialogue) dialogue.push(remark.line);
  // Spec 021 stage 2: once the fight is joined at the adversary's feet, each exchange opens on how it goes.
  const fight = duelPrompt(state, campaign, locale, pending);
  return {
    kind: 'situation',
    text: fight
      ? fill(fight, names, villain, extras, people)
      : texts
        ? [fill(texts.text, names, villain, extras, people), remark?.said]
            .filter(Boolean)
            .join(' ')
        : '',
    // A dialogue whose every speaker has a name; otherwise the text alone.
    ...(!fight &&
      dialogue?.length &&
      dialogue.every((l) => l.name) && { dialogue }),
    ...(pending.actor && { actor: pending.actor }),
    ...(state.situation?.cast && { cast: state.situation.cast }),
    ...(pending.pressure !== undefined && { pressure: pending.pressure }),
    ...(pending.duel && { duel: pending.duel }),
    ...(pending.talk && { talk: true as const }),
    // Spec 020 stage 2: options hidden by clues are left out; an opened one stands in its partner's place and
    // takes its words from the clue found, with nothing to tell it apart.
    options: shownOptions(pending.options).map((o) => {
      const opened = optionClue(pending.situationId, pending.node, o.id);
      const clue = opened && foundOfKind(campaign, state, opened);
      const words = clue && CAMPAIGN_TEXTS[locale].clues[clue.id]?.option;
      return {
        ...o,
        label: words
          ? fill(words, names, villain, extras, people)
          : texts?.options[o.id]
            ? fill(texts.options[o.id], names, villain, extras, people)
            : o.reply
              ? fill(
                  replyLabel(campaign, o.reply, locale, o.id, state.index),
                  names,
                  villain,
                  extras,
                  people,
                )
              : o.id,
        actorName: o.actor
          ? characterOf(campaign, o.actor)?.firstName
          : undefined,
        ...(o.blocked && {
          blockedLine: blockedText(o.blocked, campaign, locale),
        }),
      };
    }),
  };
};

/**
 * Maintainer feedback: a duel's words name one fighter, so a blow that wounds the whole company says so (the scene's
 * own outcome, which told it, is not shown during an exchange).
 */
const everyoneHurt = (
  entry: Entry,
  locale: Locale,
  state: CampaignState,
  campaign: Campaign,
  arc: number,
) => {
  const wounds = entry.effects.filter((e) => e.kind === 'wound');
  if (!wounds.length || wounds[0].kind !== 'wound') return '';
  const part = wounds[0].wound;
  if (new Set(wounds.map((e) => e.member)).size >= 2)
    return CAMPAIGN_TEXTS[locale].duel.everyone[part] ?? '';
  // Maintainer feedback: a single wound says where the blow landed, so the chip that follows has a reason.
  const line = CAMPAIGN_TEXTS[locale].duel.wound?.[part];
  return line
    ? fill(
        line,
        namesFor(state, campaign, { actor: wounds[0].member }),
        villainOf(campaign, arc, locale),
      )
    : '';
};

/**
 * Spec 021 stage 2: a duel's lead-in: the chase when the adversary runs, else how the fight goes once the company
 * stands on the adversary's ground again (the node's own text is told only the first time).
 */
const duelPrompt = (
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
  pending: Extract<Decision, { kind: 'situation' }>,
): string | undefined => {
  if (!pending.duel) return undefined;
  const duel = CAMPAIGN_TEXTS[locale].duel;
  const random = createRandom(`${campaign.seed}:duel:prompt:${state.index}`);
  if (pending.duel.chase) return random.pick(duel.chase);
  const again = state.log.some(
    (e) =>
      e.kind === 'situation' &&
      e.duel &&
      e.situationId === pending.situationId &&
      e.node === pending.node,
  );
  if (!again) return undefined;
  // Playtest fix: the lines of a band take turns through the fight, so two exchanges in a row never open alike.
  const lines = duel.prompt[pending.duel.words.foe];
  const start = createRandom(`${campaign.seed}:duel:prompt:${state.arc}`).int(
    lines.length,
  );
  const told = state.log.filter((e) => e.kind === 'situation' && e.duel);
  return lines[(start + told.length) % lines.length];
};

/** The clue kind an option needs to be shown (spec 020 stage 2), if any. */
const optionClue = (situationId: string, node: string, optionId: string) =>
  CAMPAIGN.situations
    .find((s) => s.id === situationId)
    ?.nodes[node]?.options.find((o) => o.id === optionId)?.needs?.clue;

/** A clue in words (spec 020 stage 2): the fact found, the shadow, the option it opens, or what a study adds. */
export const clueText = (
  campaign: Campaign,
  arc: number,
  id: string,
  part: 'found' | 'unknown' | 'option' | 'study',
  locale: Locale,
) => {
  const text = CAMPAIGN_TEXTS[locale].clues[id]?.[part];
  return text ? fill(text, [], villainOf(campaign, arc, locale)) : '';
};

/** Spec 022 stage 2: the reply an entry made in a conversation, if it was one. */
const replyOf = (entry: Entry): ReplyKind | undefined => {
  if (entry.kind !== 'situation' || !entry.situationId || !entry.node) return;
  const situation = situationById(entry.situationId);
  if (!situation?.talk) return;
  return situation.nodes[entry.node]?.options.find((o) => o.id === entry.option)
    ?.reply;
};

/** A reply kind's own words, when the scene wrote none (`talk.labels`), drawn once per decision. */
const replyLabel = (
  campaign: Campaign,
  reply: ReplyKind,
  locale: Locale,
  option: string,
  index: number,
) => {
  const lines = CAMPAIGN_TEXTS[locale].talk.labels[reply];
  return lines.length
    ? createRandom(`${campaign.seed}:reply:${index}:${option}`).pick(lines)
    : option;
};

/** How a reply landed, when the scene wrote nothing for it (`talk.replies`). */
const replyText = (
  campaign: Campaign,
  reply: ReplyKind,
  entry: Entry,
  locale: Locale,
) => {
  const lines = CAMPAIGN_TEXTS[locale].talk.replies[reply]?.[entry.outcome];
  return lines?.length
    ? createRandom(`${campaign.seed}:reply:told:${entry.index}`).pick(lines)
    : undefined;
};

/** Spec 022 stage 2: the words of a reply a conversation's entry made, and who said them. */
export const talkReply = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
  arc = state.arc,
): DialogueLine | undefined => {
  const reply = replyOf(entry);
  if (!reply || !entry.situationId || !entry.node || !entry.option) return;
  const texts =
    CAMPAIGN_TEXTS[locale].situations[entry.situationId]?.nodes[entry.node];
  const names = namesFor(state, campaign, {
    actor: entry.actor,
    other: entry.other,
  });
  const raw =
    texts?.options[entry.option] ??
    replyLabel(campaign, reply, locale, entry.option, entry.index);
  const member = entry.actor ?? freeMembers(state)[0];
  return {
    speaker: 'actor',
    name: (member && characterOf(campaign, member)?.firstName) ?? '',
    text: fill(
      raw,
      names,
      villainOf(campaign, arc, locale),
      castExtras(campaign, entry.cast, locale),
      peopleFor(campaign, locale, entry),
    ),
    ...(member && { member }),
  };
};

/**
 * Rules 24 (rendering only): by the fire, the other member says what they make of the arc: in a talk's last
 * exchange, or as a council opens. The line is spoken by `other` and told "Name: “…”" in the text.
 */
const remarkAt = (
  campaign: Campaign,
  entries: readonly Entry[],
  index: number,
  arc: number,
  locale: Locale,
  situationId: string | undefined,
  node: string | undefined,
  other: string | undefined,
) => {
  const camp = situationId && situationById(situationId)?.camp;
  if (!camp || !other) return undefined;
  if (node !== (camp === 'council' ? 'open' : 'tells')) return undefined;
  const remark = campRemark(campaign, entries, index, arc, locale);
  const name = characterOf(campaign, other)?.firstName;
  if (!remark || !name) return undefined;
  const text = withPeople(
    remark.text.replaceAll('{villain}', villainOf(campaign, arc, locale).name),
    peopleFor(campaign, locale, { lieutenant: remark.lieutenant }),
  );
  return {
    line: {
      speaker: 'other',
      name,
      text,
      member: other,
      side: 'left' as const,
    } satisfies DialogueLine,
    said: CAMPAIGN_TEXTS[locale].talk.said
      .replace('{actor}', name)
      .replace('{line}', text),
  };
};

/** A reply as told in the journal and the chronicles: "Mira: “…”". */
const saidLine = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
  arc: number,
) => {
  const line = talkReply(entry, state, campaign, locale, arc);
  return line
    ? CAMPAIGN_TEXTS[locale].talk.said
        .replace('{actor}', line.name)
        .replace('{line}', line.text)
    : '';
};

/** What happened, in words: the outcome's own text, a road taken, a narrator line. */
export const renderEntry = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
  arc = state.arc,
  voice: Voice = 'classic',
  /** Spec 022 stage 2: tell a conversation's reply too (the page shows it as a bubble instead). */
  said = true,
): string => {
  if (entry.kind === 'crossroads') {
    const roads = CAMPAIGN_TEXTS[locale].roads;
    if (!entry.place) return roads.camp;
    return (entry.known ? roads.back : roads.took).replace(
      '{place}',
      placeName(entry.place, locale),
    );
  }
  if (entry.kind === 'town' || entry.kind === 'service') {
    return townLine(entry, campaign, locale, arc);
  }
  if (entry.kind === 'announcement' && entry.announce) {
    return narratorLine(
      `announce-${entry.announce}`,
      voice,
      locale,
      campaign,
      arc,
      `${arc}:${entry.index}:${entry.announce}`,
      entry.member,
      entry.cast,
      entry,
    );
  }
  if (entry.kind === 'watch' && entry.night) {
    // Spec 021 stage 3: the night the watch drew, and what it cost.
    const lines =
      CAMPAIGN_TEXTS[locale].vigil.nights[entry.night.kind]?.[
        entry.outcome as RolledOutcome
      ] ?? [];
    const line = lines[entry.night.variant % Math.max(1, lines.length)] ?? '';
    const told = fill(
      line,
      namesFor(state, campaign, { actor: entry.actor, other: entry.other }),
      villainOf(campaign, arc, locale),
    );
    return [
      told,
      ...clueLines(entry, campaign, locale),
      ...handLines(entry, campaign, locale, state),
      costLine(entry, state, campaign, locale, arc),
      afflictionLine(entry, state, campaign, locale),
    ]
      .filter(Boolean)
      .join(' ');
  }
  if (entry.kind === 'night' && entry.night) {
    const after =
      CAMPAIGN_TEXTS[locale].vigil.nights[entry.night.kind]?.choice?.after ??
      {};
    const key =
      entry.option === 'follow'
        ? entry.effects.some((e) => e.kind === 'clue')
          ? 'follow-clue'
          : 'follow-hurt'
        : (entry.option ?? '');
    const lines = after[key] ?? [];
    if (!lines.length) return '';
    return fill(
      createRandom(`${campaign.seed}:night:told:${entry.index}`).pick(lines),
      namesFor(state, campaign, { actor: entry.actor, other: entry.other }),
      villainOf(campaign, arc, locale),
    );
  }
  if (entry.kind === 'toll') {
    return costLine(entry, state, campaign, locale, arc);
  }
  if (
    entry.kind === 'vigil' ||
    entry.kind === 'watch' ||
    entry.kind === 'camp'
  ) {
    return vigilLine(entry, campaign, locale, arc, studentOf(entry, state));
  }
  if (entry.kind === 'noReturn') {
    const texts = CAMPAIGN_TEXTS[locale].noReturn;
    return fill(
      createRandom(`${campaign.seed}:noReturn:told:${entry.index}`).pick(
        texts.told[entry.option === 'prepare' ? 'prepare' : 'strike'],
      ),
      [],
      villainOf(campaign, arc, locale),
    );
  }
  if (entry.kind === 'bargain' || entry.kind === 'surrender') {
    const duel = CAMPAIGN_TEXTS[locale].duel;
    const told: Record<string, string[]> =
      entry.kind === 'bargain' ? duel.bargain.told : duel.surrender.told;
    const lines = told[entry.option ?? ''] ?? [];
    if (!lines.length) return '';
    return [
      fill(
        createRandom(`${campaign.seed}:duel:told:${entry.index}`).pick(lines),
        [],
        villainOf(campaign, arc, locale),
      ),
      afflictionLine(entry, state, campaign, locale),
    ]
      .filter(Boolean)
      .join(' ');
  }
  if (entry.kind === 'recruit') {
    // A welcome is told by the narrator; a refusal by the company.
    if (entry.accepted) return '';
    const line = createRandom(`${campaign.seed}:declined:${entry.index}`).pick(
      CAMPAIGN_TEXTS[locale].recruits.declined,
    );
    return fill(
      line,
      [actorFor(campaign, entry.member)],
      villainOf(campaign, arc, locale),
    );
  }
  if (entry.kind !== 'situation' || !entry.situationId || !entry.node)
    return '';
  const texts =
    CAMPAIGN_TEXTS[locale].situations[entry.situationId]?.nodes[entry.node];
  // Spec 021 stage 2: an approach that broke through early, or an exchange at the adversary's feet, is told as a duel.
  const told = entry.duel?.text;
  const fought =
    told && entry.outcome !== 'auto'
      ? [
          createRandom(`${campaign.seed}:duel:text:${entry.index}`).pick(
            (told === 'exchange' && byWords(entry)
              ? CAMPAIGN_TEXTS[locale].duel.exchangeWords
              : CAMPAIGN_TEXTS[locale].duel[told])[entry.outcome] ?? [''],
          ),
          everyoneHurt(entry, locale, state, campaign, arc),
        ]
          .filter(Boolean)
          .join(' ')
      : undefined;
  const reply = replyOf(entry);
  const text =
    fought ||
    texts?.outcomes[entry.option ?? '']?.[entry.outcome] ||
    (reply && replyText(campaign, reply, entry, locale));
  if (!text) return '';
  const names = namesFor(state, campaign, {
    actor: entry.actor,
    other: entry.other,
  });
  const people = peopleFor(campaign, locale, entry);
  const outcome = fill(
    text,
    names,
    villainOf(campaign, arc, locale),
    castExtras(campaign, entry.cast, locale),
    people,
  );
  // Spec 022 stage 2: what was said, before how it landed (the page shows it as a bubble instead).
  const spoken =
    said && reply ? saidLine(entry, state, campaign, locale, arc) : '';
  // Spec 021 stage 3: what the failure cost, told right after.
  const heard = entry.item ? sentenceCase(outcome) : outcome;
  return [
    spoken,
    heard,
    // Spec 022 stage 1: what was found, and what was learned, in full.
    lootLine(entry, campaign, locale),
    ...clueLines(entry, campaign, locale),
    ...handLines(entry, campaign, locale, state),
    hintLine(entry, campaign, locale, arc),
    costLine(entry, state, campaign, locale, arc),
    afflictionLine(entry, state, campaign, locale),
  ]
    .filter(Boolean)
    .join(' ');
};

/**
 * Spec 021 stage 4: what an entry did with afflictions, in words (a burden felt, a vow broken, a fear or a wound
 * gained, deepened, eased or overcome). Empty when it did nothing.
 */
export const afflictionLine = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
): string => {
  const texts = CAMPAIGN_TEXTS[locale].afflictions;
  const random = createRandom(
    `${campaign.seed}:affliction:told:${entry.index}`,
  );
  return entry.effects
    .flatMap((effect) => {
      if (effect.kind !== 'affliction') return [];
      const lines = texts[effect.affliction]?.[effect.how];
      if (!lines?.length) return [];
      return [
        sentenceCase(
          fill(
            random.pick(lines),
            namesFor(state, campaign, { actor: effect.member }),
            villainOf(campaign, state.arc, locale),
          ),
        ),
      ];
    })
    .join(' ');
};

/** Spec 021 stage 4: the words on a card whose best-suited member was kept from leading. */
export const blockedText = (
  blocked: { member: string; kind: string },
  campaign: Campaign,
  locale: Locale,
): string | undefined => {
  const line = CAMPAIGN_TEXTS[locale].afflictions[blocked.kind]?.blocked;
  return line
    ? fill(
        line,
        [actorFor(campaign, blocked.member)],
        villainOf(campaign, 0, locale),
      )
    : undefined;
};

/**
 * Spec 021 stage 3: what a failure cost, in words (an item gone and how, a purse, an ally, a debt, the company's
 * name), or the toll paid instead. Empty when the entry cost nothing.
 */
export const costLine = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
  arc = state.arc,
): string => {
  const cost = entry.cost;
  if (!cost) return '';
  const texts = CAMPAIGN_TEXTS[locale];
  const lines = cost.paid
    ? (texts.toll[cost.kind]?.paid ?? [])
    : cost.item
      ? texts.costs[cost.kind][cost.heavy ? 'heavy' : 'light']
      : ['theft', 'fall', 'flight', 'seizure'].includes(cost.kind)
        ? (texts.costs[cost.kind].purse ?? [])
        : texts.costs[cost.kind][cost.heavy ? 'heavy' : 'light'];
  if (!lines.length) return '';
  return sentenceCase(
    fill(
      inTurn(
        lines,
        `${campaign.seed}:cost:told:${cost.kind}`,
        state.history,
        entry,
        (e) => e.cost?.kind === cost.kind && !e.cost.paid === !cost.paid,
      ),
      // The one who carried the item, not the one who led the scene.
      namesFor(state, campaign, { actor: loserOf(entry) ?? entry.actor }),
      villainOf(campaign, arc, locale),
      {
        ...castExtras(campaign, cost.cast, locale),
        ...(cost.item && { theItem: itemThe(cost.item, locale) }),
      },
      peopleFor(campaign, locale, {
        cast: cost.cast,
        creditor: cost.creditor,
      }),
    ),
  );
};

/** Second playtest: lines of one kind take turns through a campaign, so the same words are long to come back. */
const inTurn = (
  lines: readonly string[],
  key: string,
  history: Entry[],
  entry: Entry,
  alike: (e: Entry) => boolean,
) => {
  let told = 0;
  for (const e of history) {
    if (e === entry) break;
    if (alike(e)) told += 1;
  }
  return lines[(createRandom(key).int(lines.length) + told) % lines.length];
};

const loserOf = (entry: Entry) => {
  const lost = entry.effects.find((e) => e.kind === 'lost');
  return lost?.kind === 'lost' ? lost.member : undefined;
};

/** Each sentence starts with a capital (an item's name may open one: "the sword" → "The sword"). */
const sentenceCase = (text: string) =>
  text.replace(
    /(^|[.!?]\s+)(\p{Ll})/gu,
    (_, before: string, letter: string) => before + letter.toLocaleUpperCase(),
  );

/**
 * Who goes over the clues at camp: the camp entry names nobody (its digest is frozen for older arcs), so the line
 * takes someone from the same vigil: the one who talked by the fire, else the one who kept watch.
 */
const studentOf = (entry: Entry, state: CampaignState) => {
  if (entry.kind !== 'camp' || entry.option !== 'study') return undefined;
  for (let i = state.history.indexOf(entry) - 1; i >= 0; i--) {
    const before = state.history[i];
    if (!before || before.kind === 'arcEnd') break;
    if (before.kind === 'vigil') return before.other ?? before.actor;
    if (before.kind === 'watch' && before.actor) return before.actor;
  }
  return state.order[0];
};

/** The vigil in words (spec 020): the talk by the fire, the watch, the camp action. */
export const vigilLine = (
  entry: Entry,
  campaign: Campaign,
  locale: Locale,
  arc: number,
  /** Camp study entries: who goes over the clues. */
  student?: string,
): string => {
  const vigil = CAMPAIGN_TEXTS[locale].vigil;
  const random = createRandom(
    `${campaign.seed}:vigil:line:${entry.index}:${entry.kind}`,
  );
  let lines: string[];
  let actor = entry.actor;
  let other = entry.other;
  if (entry.kind === 'vigil') {
    const bond = entry.effects.find((e) => e.kind === 'bond');
    lines = entry.campTalk
      ? (vigil.fire ?? vigil.closer)
      : !other
        ? vigil.alone
        : entry.effects.some((e) => e.kind === 'reveal')
          ? vigil.secret
          : bond && bond.kind === 'bond' && bond.value < 0
            ? vigil.apart
            : vigil.closer;
  } else if (entry.kind === 'watch') {
    lines = vigil.watch[entry.outcome as RolledOutcome] ?? vigil.watch.success;
  } else if (entry.option === 'mend') {
    lines = vigil.camp.mend;
  } else if (entry.option === 'study') {
    const studied = entry.effects.find((e) => e.kind === 'clue');
    const fact =
      studied?.kind === 'clue'
        ? clueText(campaign, arc, studied.clue, 'study', locale)
        : '';
    return fill(
      random.pick(vigil.camp.study).replace('{clue}', fact),
      [actorFor(campaign, actor ?? other ?? student)],
      villainOf(campaign, arc, locale),
    );
  } else {
    const cured = entry.effects.find((e) => e.kind === 'cure');
    // Tended: the line names the one cared for.
    if (cured && cured.kind === 'cure' && cured.member) {
      actor = cured.member;
      other = undefined;
      lines = vigil.camp.tend.cured;
    } else {
      lines = vigil.camp.tend.rested;
    }
  }
  return fill(
    random.pick(lines),
    [actorFor(campaign, actor ?? other), actorFor(campaign, other ?? actor)],
    villainOf(campaign, arc, locale),
  );
};

/** A town visit in words: a building entered, a service bought, the town left (stage 3). */
const townLine = (
  entry: Entry,
  campaign: Campaign,
  locale: Locale,
  arc: number,
) => {
  const towns = CAMPAIGN_TEXTS[locale].towns;
  if (entry.kind === 'town') {
    if (entry.building) return towns.went[entry.building] ?? '';
    // Spec 021 stage 6: a walk to another district of a large town.
    if (entry.service === 'district' && entry.district) {
      return towns.walked.replace(
        '{district}',
        CAMPAIGN_TEXTS[locale].living.districts[entry.district],
      );
    }
    return entry.place
      ? towns.leave.replace('{place}', placeName(entry.place, locale))
      : '';
  }
  const line = entry.service ? towns.services[entry.service] : undefined;
  if (!line) return '';
  const member = entry.member && characterOf(campaign, entry.member);
  const item = entry.item;
  const told = line
    .replaceAll('{member}', member ? member.firstName : '')
    .replaceAll('{item}', item ? itemName(item, locale) : '')
    .replaceAll('{theItem}', item ? itemThe(item, locale) : '');
  // Rules ≥ 26: talk of the adversary, a lead on a clue still unknown.
  if (entry.rumour?.startsWith('adversary:')) {
    const lines = towns.adversaryRumours?.[entry.rumour.slice(10)] ?? [];
    if (!lines.length) return told;
    const line = createRandom(
      `${campaign.seed}:rumour:words:${entry.index}`,
    ).pick(lines);
    return `${told} ${fill(line, [], villainOf(campaign, arc, locale))}`;
  }
  return entry.rumour ? `${told} ${towns.rumours[entry.rumour] ?? ''}` : told;
};

/** Spec 022 stage 1: what a chest, a cache or a search held, in words (gold never in digits). */
export const lootLine = (entry: Entry, campaign: Campaign, locale: Locale) => {
  const loot = entry.effects.find((e) => e.kind === 'loot');
  if (!loot || loot.kind !== 'loot') return '';
  const texts = CAMPAIGN_TEXTS[locale].loot;
  const random = createRandom(`${campaign.seed}:loot:told:${entry.index}`);
  if (!loot.item) return random.pick(texts.gold[loot.size]);
  const member = loot.member && characterOf(campaign, loot.member);
  return random
    .pick(loot.sold ? texts.sold : texts.item)
    .replaceAll('{actor}', member ? member.firstName : '')
    .replaceAll('{theItem}', itemThe(loot.item, locale));
};

/** The entries of the arc that holds `index`, before it (back to the last arc end). */
const arcBefore = (entries: readonly Entry[], index: number) => {
  const before = entries.filter((e) => e.index < index);
  const start = before.findLastIndex((e) => e.kind === 'arcEnd');
  return before.slice(start + 1);
};

/**
 * Rules 24 (rendering only, every camp talk): what the other member says about the arc by the fire. One source is
 * drawn among those the arc's entries give (the adversary's last move, a clue found, the weakness or the way in still
 * missing, a lieutenant met, the adversary), on its own stream: nothing replays differently.
 */
export const campRemark = (
  campaign: Campaign,
  entries: readonly Entry[],
  index: number,
  arc: number,
  locale: Locale,
): { text: string; lieutenant?: string } | undefined => {
  const texts = CAMPAIGN_TEXTS[locale].camp?.remarks;
  if (!texts) return undefined;
  const before = arcBefore(entries, index);
  const clues = cluesFor(campaign, arc);
  const found = before.flatMap((e) =>
    e.effects.flatMap((x) =>
      x.kind === 'clue' && !x.studied
        ? (clues.find((c) => c.id === x.clue)?.kind ?? [])
        : [],
    ),
  );
  const move = before.findLast((e) => e.move)?.move;
  const lieutenant = before.findLast((e) => e.lieutenant)?.lieutenant;
  const missing = (['weakness', 'wayIn'] as const).filter(
    (kind) => clues.some((c) => c.kind === kind) && !found.includes(kind),
  );
  const sources: { weight: number; lines?: string[]; lieutenant?: string }[] = [
    { weight: 3, lines: move && texts.move[move] },
    { weight: 2, lines: found.length ? texts.found[found.at(-1)!] : [] },
    ...missing.map((kind) => ({ weight: 1, lines: texts.missing[kind] })),
    {
      weight: 2,
      lines: lieutenant ? texts.lieutenant : [],
      ...(lieutenant && { lieutenant }),
    },
    { weight: 1, lines: texts.villain },
  ].filter((x) => x.lines?.length);
  const random = createRandom(`${campaign.seed}:remark:${index}`);
  const total = sources.reduce((sum, x) => sum + x.weight, 0);
  let roll = random.next() * total;
  const source = sources.find((x) => (roll -= x.weight) < 0) ?? sources.at(-1);
  if (!source?.lines) return undefined;
  return {
    text: random.pick(source.lines),
    ...(source.lieutenant && { lieutenant: source.lieutenant }),
  };
};

/** The flavour of a member's idea, by class: what they read, what they track, whom they talk to. */
const HINT_FLAVOUR: Record<string, 'lore' | 'tracks' | 'people'> = {
  Mage: 'lore',
  Cleric: 'lore',
  Druid: 'lore',
  Ranger: 'tracks',
  Barbarian: 'tracks',
  Warrior: 'tracks',
  Rogue: 'people',
  Bard: 'people',
  Paladin: 'people',
};

/** Rules 24: a council's idea, in words (a lead flavoured by the member's class, or an opinion on timing). */
export const hintLine = (
  entry: Entry,
  campaign: Campaign,
  locale: Locale,
  arc: number,
) => {
  const hint = entry.effects.find((e) => e.kind === 'hint');
  const texts = CAMPAIGN_TEXTS[locale].camp?.hints;
  if (!hint || hint.kind !== 'hint' || !texts) return '';
  const member = hint.member ? characterOf(campaign, hint.member) : undefined;
  const random = createRandom(`${campaign.seed}:hint:told:${entry.index}`);
  const lines =
    hint.hint === 'lead'
      ? texts.lead[hint.clue]?.[
          HINT_FLAVOUR[member?.characterClass ?? ''] ?? 'lore'
        ]
      : texts.timing[hint.advice];
  if (!lines?.length) return '';
  return random
    .pick(lines)
    .replaceAll('{other}', member?.firstName ?? '')
    .replaceAll('{villain}', villainOf(campaign, arc, locale).name);
};

/** Spec 023 stage 3: a trace of the hidden hand, told in words right after what revealed it. */
export const handLines = (
  entry: Entry,
  campaign: Campaign,
  locale: Locale,
  state?: CampaignState,
) => {
  const drawn = entry.effects.flatMap((e) => (e.kind === 'hand' ? [e] : []));
  if (!drawn.length) return [];
  // Never the same words twice: the traces found up to this one, told as the journal tells them.
  const hints = state?.hand?.hints.filter((h) => h.index <= entry.index) ?? [];
  if (hints.filter((h) => h.index === entry.index).length !== drawn.length)
    return drawn.map((e) => hintText(campaign, e.hint, e.variant, locale));
  return traceTexts(campaign, hints, locale).filter(
    (_, i) => hints[i].index === entry.index,
  );
};

/** Spec 022 stage 1: a clue found in a scene is told in full at once (every rules version: rendering only). */
export const clueLines = (entry: Entry, campaign: Campaign, locale: Locale) =>
  entry.effects.flatMap((e) =>
    e.kind === 'clue' && !e.studied
      ? [
          clueText(
            campaign,
            clueArcOf(campaign, e.clue),
            e.clue,
            'found',
            locale,
          ),
        ].filter(Boolean)
      : [],
  );

/** The arc a clue belongs to (its id is unique across the campaign). */
const clueArcOf = (campaign: Campaign, id: string) =>
  Math.max(
    0,
    campaign.arcs.findIndex((a) =>
      CAMPAIGN.villains
        .find((v) => v.id === a.villainId)
        ?.clues?.some((c) => c.id === id),
    ),
  );

/** Second playtest: an exchange of words (any in a parley, else by its approach) is not told as a sword fight. */
const byWords = (entry: Entry) => {
  const situation = situationById(entry.situationId ?? '');
  return (
    situation?.family === 'standing' ||
    situation?.nodes[entry.node ?? '']?.options.find(
      (o) => o.id === entry.option,
    )?.approach === 'words'
  );
};

/** Second playtest: a duel that comes back to a ground does not tell the place again, as if for the first time. */
const againInDuel = (entry: Entry, state: CampaignState) => {
  if (!entry.duel) return false;
  for (let j = state.history.indexOf(entry) - 1; j >= 0; j--) {
    const before = state.history[j];
    if (before.kind === 'arcEnd') return false;
    if (before.situationId === entry.situationId && before.node === entry.node)
      return true;
  }
  return false;
};

/** The scene text an entry answered (for the journal). */
export const renderEntryScene = (
  entry: Entry,
  state: CampaignState,
  campaign: Campaign,
  locale: Locale,
  arc = state.arc,
): string => {
  if (!entry.situationId || !entry.node) return '';
  if (againInDuel(entry, state)) return '';
  const texts =
    CAMPAIGN_TEXTS[locale].situations[entry.situationId]?.nodes[entry.node];
  if (!texts) return '';
  const remark = remarkAt(
    campaign,
    state.history,
    entry.index,
    arc,
    locale,
    entry.situationId,
    entry.node,
    entry.other,
  );
  return [
    fill(
      texts.text,
      namesFor(state, campaign, { actor: entry.actor, other: entry.other }),
      villainOf(campaign, arc, locale),
      castExtras(campaign, entry.cast, locale),
      peopleFor(campaign, locale, entry),
    ),
    remark?.said,
  ]
    .filter(Boolean)
    .join(' ');
};

/** The label of the option an entry chose (a side character's name filled in). */
export const entryOption = (
  entry: Entry,
  locale: Locale,
  campaign?: Campaign,
) => {
  const label =
    (entry.situationId &&
      entry.node &&
      entry.option &&
      CAMPAIGN_TEXTS[locale].situations[entry.situationId]?.nodes[entry.node]
        ?.options[entry.option]) ||
    '';
  if (!campaign) return label;
  const named = withPeople(label, peopleFor(campaign, locale, entry));
  if (!entry.cast) return named;
  const extras = castExtras(campaign, entry.cast, locale);
  return named.replace(/\{(npc|npcRole)\}/g, (_, key: string) => extras[key]);
};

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
  >
>;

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
  const texts = CAMPAIGN_TEXTS[locale];
  const villainTexts = texts.villains[arcOf(campaign, arc).villainId];
  // The adversary's own way of making a move comes first.
  const own = told.move && villainTexts?.moves?.[told.move];
  const variants =
    (own && own.length ? own : undefined) ??
    texts.narrator[voice]?.[line] ??
    texts.narrator.classic[line] ??
    (told.move ? texts.moves?.[told.move] : undefined) ??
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
      ...(line.startsWith('announce-hand-') && {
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
  if (scheme) return `${said} ${fill(scheme, [], villain)}`;
  // Spec 020 stage 5: an omen is told in full when it is given, and recalled when it comes true.
  const omen = told.omen && texts.omens?.[told.omen];
  if (omen && line === 'announce-omen') return `${said} ${omen.told}`;
  if (omen && line === 'announce-omen-fulfilled')
    return `${said} ${omen.recall}`;
  return said;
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
  CAMPAIGN_TEXTS[locale].items[id] ?? ARENA_TEXTS[locale].items[id]?.a ?? id;

/** An item with its definite article: "the sword", "l'épée". */
export const itemThe = (id: string, locale: Locale) =>
  ARENA_TEXTS[locale].items[id]?.the ?? itemName(id, locale);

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
  const texts = CAMPAIGN_TEXTS[locale].openings;
  const random = createRandom(`${campaign.seed}:opening:${state.arc}`);
  const season = seasonOf(campaign, state.day);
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
      scene,
      `${rumour} ${random.pick(texts.prologue)}`,
      ...(goal ? [goal] : []),
      ...plan,
      ...act,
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
  const lines = [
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

// --- Spec 020 stage 3: exits, leavings, settings (rendering only, research R6) ---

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
  // Second playtest: every camp talk ended on the same words; they now have several ways to end.
  const line = situationById(entry.situationId!)?.camp
    ? createRandom(`${campaign.seed}:closing:${entry.index}`).pick(
        CAMPAIGN_TEXTS[locale].vigil.closing[entry.outcome],
      )
    : exitLine(entry.situationId!, entry.option, entry.outcome, locale);
  if (!line) return undefined;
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
      arc += 1;
      roads = 0;
    } else if (entry.kind === 'crossroads' && entry.place) roads += 1;
    // Spec 021 stage 6: the confrontation took the company to its adversary's town.
    else if (entry.announce === 'lair-town' && entry.place) roads += 1;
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
  // Second playtest: one farewell is enough. A personal quest's and a camp talk's exit already leaves the scene, and
  // so does the exit of a scene the company only walked past.
  if (situation.when?.thread || situation.camp) return undefined;
  if (entry.outcome === 'auto') {
    const exit = exitLine(situation.id, entry.option, 'auto', locale);
    if (exit && !isCommonExit(exit, locale)) return undefined;
  }
  const texts = CAMPAIGN_TEXTS[locale];
  const kind = entry.inTown ? 'town' : situation.kind;
  const lines = entry.cast
    ? texts.leavings.person
    : (texts.situations[situation.id]?.leave ?? texts.leavings[kind] ?? []);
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

const arcOfIndex = (state: CampaignState, index: number) =>
  state.history.slice(0, index).filter((e) => e.kind === 'arcEnd').length;

/** The scene's setting: its sky and its place (rules ≥ 3). */
export const settingLine = (
  sky: Sky | undefined,
  place: Place,
  locale: Locale,
  key = '',
  told = 0,
) => {
  if (!sky) return undefined;
  const lines = CAMPAIGN_TEXTS[locale].settings[sky.time]?.[sky.weather];
  if (!lines?.length) return undefined;
  // Second playtest: the lines of one sky take turns (`told` = how often this sky was seen before).
  const first = createRandom(`setting:${key}:${sky.time}:${sky.weather}`).int(
    lines.length,
  );
  return withPlace(lines[(first + told) % lines.length], place, locale);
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
    if (before.kind === 'announcement') continue;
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
  const last = state.history.findLast((e) => e.kind !== 'announcement');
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
