import type { Locale } from '../i18n';
import type {
  AlignmentPart,
  Campaign,
  CampaignState,
  CampaignTitle,
  Epilogue,
  Fate,
} from '../types/campaign';
import { arcOf, bondOf, characterOf, partsOf } from './campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';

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
  return texts[title as 'veteran' | 'lastStanding'] ?? title;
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
