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
import { arcOf, bondOf, characterOf, partsOf } from './campaign';
import { handFateOf, handName, handSign } from './campaignHand';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';
import {
  activeRival,
  injuriesOf,
  openDebts,
  openFavours,
} from './campaignMarks';
import { questText, withMarkPeople } from './campaignTextPeople';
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

/** Titles a member earned in this campaign: bane of a villain beaten while free, last standing, veteran. */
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
    const bane: CampaignTitle = `bane:${arcOf(campaign, end.arc).villainId}`;
    if (!titles.includes(bane)) titles.push(bane);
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

/** A title in words: "Bane of Vessaline Crowe", "Fléau : Vessaline Crowe". */
export const titleText = (title: string, locale: Locale) => {
  const texts = CAMPAIGN_TEXTS[locale].titles;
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
) => {
  const thread = state.threads?.[id];
  const texts = CAMPAIGN_TEXTS[locale].threads;
  if (!thread || thread.state === 'dormant' || !texts) return undefined;
  const end = threadEnd(thread, state.members[id]?.status, true)!;
  const lines = texts.epilogue[thread.kind][end];
  if (!lines?.length) return undefined;
  const random = createRandom(`${campaign.seed}:epilogue:thread:${id}`);
  return questText(
    random.pick(lines),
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
  for (const other of state.order) {
    if (other === id) continue;
    const bond = bondOf(state, id, other);
    if (bond > value) {
      value = bond;
      best = other;
    }
  }
  return best;
};

/**
 * What became of everyone who was ever in the company (FR-006o, research R16): a paragraph by fate and alignment,
 * a title earned, the closest bond. Drawn from `${seed}:epilogue:${id}`, so it never changes.
 */
export const epilogueOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): Epilogue[] => {
  const texts = CAMPAIGN_TEXTS[locale].epilogues;
  return state.order.flatMap((id) => {
    const character = characterOf(campaign, id);
    if (!character) return [];
    const name = character.firstName;
    const fate = fateOf(state, id);
    const random = createRandom(`${campaign.seed}:epilogue:${id}`);
    const own = partsOf(character.alignment);
    // True neutral characters may take any part's line.
    const parts = own.length ? own : PARTS;
    const lines = parts.flatMap((p) => texts.fates[fate][p]);
    const result: string[] = [random.pick(lines).replaceAll('{name}', name)];
    // Spec 020 stage 5: what the road left on them for good.
    for (const injury of injuriesOf(state, id)) {
      const said = CAMPAIGN_TEXTS[locale].injuries?.[injury.id]?.epilogue;
      if (said?.length)
        result.push(random.pick(said).replaceAll('{name}', name));
    }
    // Spec 021 stage 4: what they carried to the end, overcame or broke.
    for (const a of everyAffliction(state, id)) {
      const said = CAMPAIGN_TEXTS[locale].afflictions[a.kind]?.epilogue;
      const how =
        a.broken !== undefined
          ? 'broken'
          : a.overcome !== undefined
            ? 'overcome'
            : 'carried';
      const lines = said?.[how];
      if (lines?.length)
        result.push(random.pick(lines).replaceAll('{name}', name));
    }
    // Spec 023 stage 1: how their own quest ended, if it ever surfaced (own stream, so the rest never changes).
    const line = threadLine(campaign, state, id, name, locale);
    if (line) result.push(line);
    const titles = titlesIn(campaign, state, id);
    if (titles.length) {
      const title = titles[random.int(titles.length)];
      result.push(
        texts.title
          .replaceAll('{name}', name)
          .replace('{title}', titleText(title, locale)),
      );
    }
    const friend = closestOf(state, id);
    const friendName = friend && characterOf(campaign, friend)?.firstName;
    if (friendName) {
      result.push(
        texts.bond.replaceAll('{name}', name).replace('{friend}', friendName),
      );
    }
    return [{ member: id, fate, parts: result }];
  });
};

/** Every villain has a bane title (data checks). */
export const baneTitles = () =>
  CAMPAIGN.villains.map((v) => `bane:${v.id}` as CampaignTitle);

/**
 * Spec 020 stage 5: what the company left behind (debts unpaid, favours never called in, the rivals' last fortune),
 * told after everyone's fate. Drawn from `${seed}:epilogue:marks`.
 */
export const marksEpilogue = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): string[] => {
  const texts = CAMPAIGN_TEXTS[locale].marks?.epilogue;
  if (!texts) return [];
  const random = createRandom(`${campaign.seed}:epilogue:marks`);
  const lines: string[] = [];
  for (const debt of openDebts(state)) {
    lines.push(
      withMarkPeople(random.pick(texts.debt), campaign, locale, {
        creditor: debt.creditor,
      }),
    );
  }
  for (const favour of openFavours(state, 'owed')) {
    lines.push(
      withMarkPeople(random.pick(texts.favour), campaign, locale, {
        creditor: favour.who,
      }),
    );
  }
  const rival = activeRival(state) ?? state.marks.rivals.at(-1);
  if (rival) {
    lines.push(
      withMarkPeople(
        random.pick(texts.rival[rival.fortune]),
        campaign,
        locale,
        {
          rival: rival.id,
        },
      ),
    );
  }
  // Rules ≥ 30: rivals the company freed from a lair, or left there.
  for (const r of state.marks.rivals) {
    const said = r.lost
      ? texts.lost
      : r.freed !== undefined
        ? r.repaid
          ? texts.repaid
          : texts.freed
        : undefined;
    if (said?.length)
      lines.push(
        withMarkPeople(random.pick(said), campaign, locale, { rival: r.id }),
      );
  }
  return lines;
};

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
