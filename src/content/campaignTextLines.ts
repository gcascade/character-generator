/**
 * Lines told inside or after an outcome: costs, loot, clues, hints, traces, afflictions, vigils, town talk. Part of
 * `campaignText.ts`.
 */
import type { Locale } from '../i18n';
import type {
  Campaign,
  CampaignState,
  Entry,
  RolledOutcome,
} from '../types/campaign';
import { characterOf, situationById } from './campaign';
import { cluesFor } from './campaignClues';
import { hintText, traceTexts } from './campaignHand';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { storyTextsOf, textsFor } from './campaignTextStory';
import { createRandom } from './random';
import {
  actorFor,
  castExtras,
  clueText,
  fill,
  itemName,
  itemThe,
  namesFor,
  peopleFor,
  placeName,
  relicPeople,
  villainOf,
  withPeople,
} from './campaignTextPeople';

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
export const sentenceCase = (text: string) =>
  text.replace(
    /(^|[.!?]\s+)(\p{Ll})/gu,
    (_, before: string, letter: string) => before + letter.toLocaleUpperCase(),
  );

/**
 * Who goes over the clues at camp: the camp entry names nobody (its digest is frozen for older arcs), so the line
 * takes someone from the same vigil: the one who talked by the fire, else the one who kept watch.
 */
export const studentOf = (entry: Entry, state: CampaignState) => {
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
  const vigil = textsFor(campaign, arc, locale).vigil;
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
export const townLine = (
  entry: Entry,
  campaign: Campaign,
  locale: Locale,
  arc: number,
) => {
  const towns = textsFor(campaign, arc, locale).towns;
  if (entry.kind === 'town') {
    if (entry.building) return towns.went[entry.building] ?? '';
    // Spec 021 stage 6: a walk to another district of a large town.
    if (entry.service === 'district' && entry.district) {
      return towns.walked.replace(
        '{district}',
        CAMPAIGN_TEXTS[locale].living.districts[entry.district],
      );
    }
    const pick = (lines: readonly string[]) =>
      createRandom(`${campaign.seed}:town:told:${entry.index}`).pick(lines);
    // Third playtest: a member sent on an errand leaves; the company does not.
    if (entry.service === 'errand' && entry.member) {
      return pick(towns.errand).replaceAll(
        '{member}',
        characterOf(campaign, entry.member)?.firstName ?? '',
      );
    }
    return entry.place
      ? pick(towns.leave).replace('{place}', placeName(entry.place, locale))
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
  // Spec 028: what is said in town of the arc's own story.
  if (entry.rumour?.startsWith('story:')) {
    const own = storyTextsOf(campaign, arc, locale)?.rumours;
    return `${told} ${own?.[entry.rumour.slice(6)] ?? ''}`;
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

/**
 * Spec 027 stage 3: something with a past comes into the company's hands: where it lay when a chest held it (its own
 * scenes say so themselves), and what one sees looking at it closely.
 */
export const relicLine = (entry: Entry, campaign: Campaign, locale: Locale) => {
  const got = entry.effects.find(
    (e) =>
      e.kind === 'relic' && (e.change === 'found' || e.change === 'inherit'),
  );
  if (got?.kind !== 'relic') return '';
  const texts = CAMPAIGN_TEXTS[locale];
  const look = texts.relics[got.relic]?.look ?? '';
  if (entry.relic) return look;
  const lying = createRandom(`${campaign.seed}:relic:told:${entry.index}`).pick(
    texts.relicLoot,
  );
  return `${withPeople(lying, relicPeople(got.relic, locale))} ${look}`;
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
  // Spec 028: a story's scene has just told it, in someone's own words.
  situationById(entry.situationId ?? '')?.story
    ? []
    : cluesTold(entry, campaign, locale);

const cluesTold = (entry: Entry, campaign: Campaign, locale: Locale) =>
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
