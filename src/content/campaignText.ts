import { type Locale } from '../i18n';
import type { Character } from '../types/character';
import type {
  CostKind,
  ReplyKind,
  Campaign,
  CampAction,
  CampaignState,
  ClosingChoice,
  Decision,
  DuelAction,
  FightWord,
  Entry,
  OptionView,
  RolledOutcome,
} from '../types/campaign';
import { arcOf, characterOf, freeMembers, situationById } from './campaign';
import { traceOf } from './campaignLegacy';
import { CAMPAIGN, CAMPAIGN_TEXTS, type DialogueSpeaker } from './data';
import { createRandom } from './random';
import { foundOfKind, shownOptions } from './campaignClues';
import { fightBalance } from './campaignDuel';
import type { Voice } from './storedPlayback';
import {
  bargainMark,
  closingKey,
  closingText,
  preparedLine,
  narratorLine,
} from './campaignTextNarrator';
import {
  afflictionLine,
  blockedText,
  campRemark,
  clueLines,
  costLine,
  handLines,
  hintLine,
  lootLine,
  relicLine,
  sentenceCase,
  studentOf,
  townLine,
  vigilLine,
} from './campaignTextLines';
import {
  actorFor,
  capitalized,
  castExtras,
  fill,
  namesFor,
  peopleFor,
  placeName,
  placeTitle,
  villainOf,
  withPeople,
} from './campaignTextPeople';
import { storyOf } from './campaignStory';
import {
  broughtLine,
  leadLine,
  sift,
  textsFor,
  wayLine,
} from './campaignTextStory';
import type { CampaignNodeTexts } from './data';
export {
  villainOf,
  goalOf,
  castExtras,
  actorFor,
  fill,
  withMarkPeople,
  personOf,
  questPeople,
  questText,
  peopleFor,
  namesFor,
  itemDescription,
  companyNameOf,
  oldCompanyName,
  placeName,
  capitalized,
  placeTitle,
  clueText,
  lieutenantName,
  foeName,
  itemName,
  itemThe,
  skillName,
  direText,
} from './campaignTextPeople';
export { lootLine, campRemark, clueLines } from './campaignTextLines';
export {
  narratorLine,
  endLine,
  endTitleKey,
  fateLine,
  preparedLine,
  openingLines,
} from './campaignTextNarrator';
export {
  sceneEnded,
  exitLine,
  exitOf,
  placeAt,
  refusedLine,
  leavingLine,
  settingLine,
  settingOf,
  pendingSetting,
  skyCounted,
  skyCountedKey,
} from './campaignTextScene';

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
    | 'night'
    /** Spec 026: a choice of the last act. */
    | 'closing';
  /** Spec 026: which choice of the last act it is. */
  step?: 'holdings' | 'future';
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
  /** Spec 026 stage 2: the former member of an earlier company speaking (their trace). */
  trace?: string;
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
  if (pending.kind === 'closing') {
    const texts = CAMPAIGN_TEXTS[locale].closing;
    return {
      kind: 'closing',
      step: pending.step,
      text: createRandom(`${campaign.seed}:closing:${pending.step}`).pick(
        texts.prompts[pending.step],
      ),
      options: pending.options.map((o) => ({
        ...o,
        label: closingText(
          texts.options[closingKey(o.id as ClosingChoice, o.about)] ?? o.id,
          campaign,
          state.arc,
          locale,
          o.about,
        ),
      })),
    };
  }
  if (pending.kind === 'crossroads') {
    return {
      kind: 'crossroads',
      text: state.story
        ? ''
        : (CAMPAIGN_TEXTS[locale].roads.prompt[state.place.kind] ?? ''),
      options: pending.options.map((o) => ({
        ...o,
        // Spec 028: why the company would go there.
        ...(o.lead && {
          detail: leadLine(state, campaign, o.lead, locale),
        }),
        label: o.destination ? placeTitle(o.destination.place, locale) : o.id,
      })),
    };
  }
  if (pending.kind === 'watch' || pending.kind === 'camp') {
    // Spec 020: the vigil before an act.
    const vigil = textsFor(campaign, state.arc, locale).vigil;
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
    const texts = textsFor(campaign, state.arc, locale).noReturn;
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
    const duel = textsFor(campaign, state.arc, locale).duel;
    const villain = villainOf(campaign, state.arc, locale);
    const random = createRandom(`${campaign.seed}:duel:offer:${state.index}`);
    // Spec 027: in words of its own, when it has some.
    const own = textsFor(campaign, state.arc, locale).villains[
      arcOf(campaign, state.arc).villainId
    ]?.duel?.[pending.kind];
    const prompt = own
      ? own
      : pending.kind === 'bargain'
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
    return {
      kind: 'toll',
      text: tollPrompt(campaign, state.arc, state.index, pending.toll, locale),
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
    const choice = textsFor(campaign, state.arc, locale).vigil.nights[
      pending.night
    ].choice;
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
  const texts = nodeTexts(pending.situationId, pending.node, locale, state);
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
    trace: state.situation?.trace,
    relic: state.situation?.relic,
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
      ...(speaker === 'veteran' &&
        state.situation?.trace && { trace: state.situation.trace }),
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
  const voice = veteranVoice(
    campaign,
    state.situation?.trace,
    pending.situationId,
    pending.node,
    locale,
  );
  if (voice && dialogue) dialogue.push(voice.line);
  // Spec 021 stage 2: once the fight is joined at the adversary's feet, each exchange opens on how it goes.
  const fight = duelPrompt(state, campaign, locale, pending);
  return {
    kind: 'situation',
    text: fight
      ? fill(fight, names, villain, extras, people)
      : texts
        ? [
            fill(texts.text, names, villain, extras, people),
            remark?.said,
            voice?.said,
          ]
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
      const words =
        clue && textsFor(campaign, state.arc, locale).clues[clue.id]?.option;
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

/** What the company is asked before a toll, seeded by the decision's index. */
const tollPrompt = (
  campaign: Campaign,
  arc: number,
  index: number,
  toll: { kind: CostKind; cast?: string; creditor?: string },
  locale: Locale,
) =>
  fill(
    createRandom(`${campaign.seed}:toll:${index}`).pick(
      CAMPAIGN_TEXTS[locale].toll[toll.kind]?.prompt ?? [''],
    ),
    [],
    villainOf(campaign, arc, locale),
    {},
    peopleFor(campaign, locale, { cast: toll.cast, creditor: toll.creditor }),
  );

/**
 * Fourth playtest (rendering only): what was asked before an answer given without a roll (a toll, the adversary's
 * terms or surrender in its own words), so that the journal and the chronicles never tell an answer alone.
 */
export const askedLine = (
  entry: Entry,
  campaign: Campaign,
  locale: Locale,
  arc: number,
): string => {
  if (entry.kind === 'toll' && entry.cost)
    return tollPrompt(campaign, arc, entry.index, entry.cost, locale);
  if (entry.kind === 'bargain' || entry.kind === 'surrender') {
    const own = textsFor(campaign, arc, locale).villains[
      arcOf(campaign, arc).villainId
    ]?.duel?.[entry.kind];
    return own ? fill(own, [], villainOf(campaign, arc, locale)) : '';
  }
  return '';
};

/** Spec 027: how many times the adversary already did the same in this fight. */
const actedBefore = (entry: Entry, state: CampaignState) => {
  if (!entry.announce?.startsWith('duel-')) return 0;
  let times = 0;
  for (let j = state.history.indexOf(entry) - 1; j >= 0; j--) {
    if (state.history[j].kind === 'arcEnd') break;
    if (state.history[j].announce === entry.announce) times++;
  }
  return times;
};

/** Spec 027: the chase node of an adversary's own confrontation. */
const isOwnChase = (situationId: string, node: string) =>
  !!situationById(situationId)?.nodes[node]?.chase;

/**
 * Spec 027: in an adversary's own confrontation, an exchange is told with its ground's own words; the shared ones
 * serve when the same choice already ended the same way in this fight.
 */
const ownExchange = (entry: Entry, state: CampaignState) => {
  if (!situationById(entry.situationId ?? '')?.villain) return false;
  for (let j = state.history.indexOf(entry) - 1; j >= 0; j--) {
    const before = state.history[j];
    if (before.kind === 'arcEnd') break;
    if (
      before.situationId === entry.situationId &&
      before.node === entry.node &&
      before.outcome === entry.outcome &&
      (before.option === entry.option || entry.outcome.startsWith('critical'))
    )
      return false;
  }
  return true;
};

/** The shared lines of one outcome take turns through a fight: none comes back before the others were told. */
const turnOf = (
  lines: string[],
  entry: Entry,
  state: CampaignState,
  key: string,
) => {
  let told = 0;
  for (let j = state.history.indexOf(entry) - 1; j >= 0; j--) {
    const before = state.history[j];
    if (before.kind === 'arcEnd') break;
    if (before.duel?.text && before.outcome === entry.outcome) told++;
  }
  return lines[(createRandom(key).int(lines.length) + told) % lines.length];
};

/** Spec 028: the line of a ground the duel comes back to (`again`, each in turn), when its story wrote some. */
const backThere = (
  at: { situationId?: string; node?: string },
  state: CampaignState,
  index: number,
  locale: Locale,
) => {
  const lines =
    CAMPAIGN_TEXTS[locale].situations[at.situationId ?? '']?.nodes[
      at.node ?? ''
    ]?.again;
  if (!lines?.length) return undefined;
  let before = 0;
  for (let j = index - 1; j >= 0; j--) {
    const e = state.history[j];
    if (e.kind === 'arcEnd') break;
    if (e.situationId === at.situationId && e.node === at.node) before += 1;
  }
  return before ? lines[(before - 1) % lines.length] : undefined;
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
  const duel = textsFor(campaign, state.arc, locale).duel;
  const random = createRandom(`${campaign.seed}:duel:prompt:${state.index}`);
  // Spec 027: an adversary's own confrontation tells its chase itself, the first time.
  const own = isOwnChase(pending.situationId, pending.node);
  if (pending.duel.chase && !own) return random.pick(duel.chase);
  const again = state.log.some(
    (e) =>
      e.kind === 'situation' &&
      e.duel &&
      e.situationId === pending.situationId &&
      e.node === pending.node,
  );
  if (!again) return undefined;
  // Spec 028: a written story says how its place has changed since.
  const back = backThere(pending, state, state.history.length, locale);
  if (back) return fill(back, [], villainOf(campaign, state.arc, locale));
  if (own) return random.pick(duel.chase);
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
  // Spec 028: in a written story, only its own people speak of it.
  if (!camp || !other || storyOf(campaign, arc)) return undefined;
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

/**
 * Spec 026 stage 2 (rendering only): a former member speaks like the character the player knew: as their scene opens,
 * a line of their own, by alignment (locale `legacy.voices`).
 */
const veteranVoice = (
  campaign: Campaign,
  id: string | undefined,
  situationId: string,
  node: string,
  locale: Locale,
) => {
  const trace = traceOf(campaign, id);
  if (!trace?.member || trace.kind !== 'veteran') return undefined;
  if (node !== situationById(situationId)?.start) return undefined;
  const parts = trace.member.alignment.toLowerCase().split(' ');
  const { voices } = CAMPAIGN_TEXTS[locale].legacy;
  const lines = parts.flatMap((p) => voices[p] ?? []);
  if (!lines.length) return undefined;
  const text = createRandom(`${campaign.seed}:trace:voice:${trace.id}`).pick(
    lines,
  );
  const name = trace.member.firstName;
  return {
    line: {
      speaker: 'veteran',
      name,
      text,
      trace: trace.id,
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
    // Spec 028: the way there, in the words of the place itself.
    const way =
      entry.lead &&
      wayLine(
        entry.place,
        !!entry.known,
        locale,
        `${campaign.seed}:${entry.index}`,
        storyOf(campaign, arc)?.id,
      );
    if (way) return way;
    return (entry.known ? roads.back : roads.took).replace(
      '{place}',
      placeName(entry.place, locale),
    );
  }
  if (entry.kind === 'town' || entry.kind === 'service') {
    return townLine(entry, campaign, locale, arc);
  }
  if (entry.prepared) return preparedLine(entry, state, campaign, arc, locale);
  // Spec 029: a letter sent on by the people of an older story, in their own words.
  if (entry.announce === 'letter-brought')
    return broughtLine(entry, state, campaign, locale);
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
      { ...entry, nth: actedBefore(entry, state) },
    );
  }
  if (entry.kind === 'watch' && entry.night) {
    // Spec 021 stage 3: the night the watch drew, and what it cost.
    const lines =
      textsFor(campaign, arc, locale).vigil.nights[entry.night.kind]?.[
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
      textsFor(campaign, arc, locale).vigil.nights[entry.night.kind]?.choice
        ?.after ?? {};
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
  if (entry.kind === 'closing' && entry.closing) {
    // Spec 026: what the company decided on its last evening.
    const { id, to } = entry.closing;
    const lines = CAMPAIGN_TEXTS[locale].closing.told[closingKey(id, to)] ?? [];
    return lines.length
      ? closingText(
          createRandom(`${campaign.seed}:closing:told:${id}`).pick(lines),
          campaign,
          arc,
          locale,
          to,
        )
      : '';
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
    const texts = textsFor(campaign, arc, locale).noReturn;
    return fill(
      createRandom(`${campaign.seed}:noReturn:told:${entry.index}`).pick(
        texts.told[entry.option === 'prepare' ? 'prepare' : 'strike'],
      ),
      [],
      villainOf(campaign, arc, locale),
    );
  }
  if (entry.kind === 'bargain' || entry.kind === 'surrender') {
    const duel = textsFor(campaign, arc, locale).duel;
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
  // What this very step made happen may be told in its outcome.
  const texts = nodeTexts(
    entry.situationId,
    entry.node,
    locale,
    state,
    entry.index + 1,
  );
  const duelTexts = textsFor(campaign, arc, locale).duel;
  // Spec 021 stage 2: an approach that broke through early, or an exchange at the adversary's feet, is told as a duel.
  const told = entry.duel?.text;
  const fought =
    told && entry.outcome !== 'auto' && !ownExchange(entry, state)
      ? [
          turnOf(
            (told === 'exchange' && byWords(entry)
              ? duelTexts.exchangeWords
              : duelTexts[told])[entry.outcome] ?? [''],
            entry,
            state,
            `${campaign.seed}:duel:text:${arc}`,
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
    relicLine(entry, campaign, locale),
    ...clueLines(entry, campaign, locale),
    ...handLines(entry, campaign, locale, state),
    hintLine(entry, campaign, locale, arc),
    costLine(entry, state, campaign, locale, arc),
    afflictionLine(entry, state, campaign, locale),
  ]
    .filter(Boolean)
    .join(' ');
};

const SIFTED = new WeakMap<CampaignNodeTexts, boolean>();

/** A scene's texts, less what a written story only says if it happened (spec 028; `before` for an older entry). */
const nodeTexts = (
  situationId: string,
  node: string,
  locale: Locale,
  state: CampaignState,
  before?: number,
): CampaignNodeTexts | undefined => {
  const texts = CAMPAIGN_TEXTS[locale].situations[situationId]?.nodes[node];
  if (!texts || !situationById(situationId)?.story) return texts;
  let conditional = SIFTED.get(texts);
  if (conditional === undefined) {
    conditional = JSON.stringify(texts).includes('[[');
    SIFTED.set(texts, conditional);
  }
  if (!conditional) return texts;
  return JSON.parse(JSON.stringify(texts), (_, value: unknown) =>
    typeof value === 'string' ? sift(value, state, before) : value,
  ) as CampaignNodeTexts;
};

/** Second playtest: an exchange of words (any in a parley, else by its approach) is not told as a sword fight. */
const byWords = (entry: Entry) => {
  const situation = situationById(entry.situationId ?? '');
  const option = situation?.nodes[entry.node ?? '']?.options.find(
    (o) => o.id === entry.option,
  );
  return (
    situation?.family === 'standing' ||
    option?.approach === 'words' ||
    // Persuading is talking, however it is done: a question is never answered by a torn page.
    option?.skill === 'persuasion'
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
  if (againInDuel(entry, state)) {
    const back = backThere(entry, state, state.history.indexOf(entry), locale);
    return back ? fill(back, [], villainOf(campaign, arc, locale)) : '';
  }
  const texts = nodeTexts(
    entry.situationId,
    entry.node,
    locale,
    state,
    entry.index,
  );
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
    veteranVoice(campaign, entry.trace, entry.situationId, entry.node, locale)
      ?.said,
  ]
    .filter(Boolean)
    .join(' ');
};

/** The label of the option an entry chose (a side character's name filled in). */
export const entryOption = (
  entry: Entry,
  locale: Locale,
  campaign?: Campaign,
  state?: CampaignState,
) => {
  const told =
    (entry.situationId &&
      entry.node &&
      entry.option &&
      CAMPAIGN_TEXTS[locale].situations[entry.situationId]?.nodes[entry.node]
        ?.options[entry.option]) ||
    '';
  // Spec 028: a story's option may be worded by what was known then.
  const label = state ? sift(told, state, entry.index) : told;
  if (!campaign) return label;
  const named = withPeople(label, peopleFor(campaign, locale, entry)).replace(
    /\{(actor|other)\}/g,
    (kept, who: 'actor' | 'other') =>
      (entry[who] && characterOf(campaign, entry[who])?.firstName) || kept,
  );
  if (!entry.cast) return named;
  const extras = castExtras(campaign, entry.cast, locale);
  return named.replace(/\{(npc|npcRole)\}/g, (_, key: string) => extras[key]);
};

// --- Spec 020 stage 3: exits, leavings, settings (rendering only, research R6) ---
