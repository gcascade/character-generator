/**
 * Spec 023 stage 3: the hidden hand. One mastermind per campaign, drawn from the seed, stands behind the arcs'
 * villains. Its traces (hints) are found by graded draws; once enough is known it may be named (a graded draw, never
 * certain), then it moves against the company and a last arc may face it. Everything here is pure; the engine keeps
 * `state.hand` (replayed, never stored).
 */
import type {
  Campaign,
  CampaignState,
  HandFate,
  HandHint,
  HandSource,
  Villain,
} from '../types/campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import type { Locale } from '../i18n';
import { createRandom } from './random';
import { storyOf } from './campaignStory';

/** The masterminds: villains never drawn for an ordinary arc. */
export const HANDS: Villain[] = CAMPAIGN.villains.filter(
  (v) => v.hand && !v.finale,
);

const T = () => CAMPAIGN.tuning.hand!;

/** The campaign's mastermind (`${seed}:hand`). */
export const handOf = (campaign: Campaign): Villain =>
  HANDS[createRandom(`${campaign.seed}:hand`).int(HANDS.length)];

/** The last arc's goal against that mastermind. */
export const handGoalOf = (handId: string) =>
  CAMPAIGN.goals.find((g) => g.hand === handId)?.id ?? CAMPAIGN.goals[0].id;

/** Whether an arc is the last one, against the mastermind. */
export const isFinalArc = (campaign: Campaign, arc: number) =>
  !!CAMPAIGN.villains.find((v) => v.id === campaign.arcs[arc]?.villainId)?.hand;

/** The kinds of trace each source can leave. */
const KINDS: Record<HandSource, HandHint[]> = {
  villain: ['whisper', 'seal'],
  lieutenant: ['double', 'whisper'],
  clue: ['ledger', 'seal'],
  talk: ['rumour', 'ledger'],
};

/**
 * Whether a source leaves a trace (`${seed}:hand:hint:<index>:<source>`): its own chance, fading with every trace
 * already found, never certain. Returns the kind and its text variant.
 */
export const hintDrawn = (
  seed: string,
  index: number,
  source: HandSource,
  known: number,
): { kind: HandHint; variant: number } | undefined => {
  const random = createRandom(`${seed}:hand:hint:${index}:${source}`);
  const chance = Math.min(0.95, T().sources[source] * T().fade ** known);
  if (random.next() >= chance) return undefined;
  return { kind: random.pick(KINDS[source]), variant: random.int(2) };
};

/** The mastermind's name and epithet, as the narrator says it. */
export const handName = (campaign: Campaign, locale: Locale) => {
  const texts = CAMPAIGN_TEXTS[locale].villains[handOf(campaign).id];
  return texts ? `${texts.name}, ${texts.epithet}` : '';
};

/** The mastermind's sign, as the traces show it (an article included). */
export const handSign = (campaign: Campaign, locale: Locale) =>
  CAMPAIGN_TEXTS[locale].hand?.signs[handOf(campaign).id] ?? '';

/** A trace in words (`{sign}` filled). */
export const hintText = (
  campaign: Campaign,
  hint: HandHint,
  variant: number,
  locale: Locale,
) => {
  const lines = CAMPAIGN_TEXTS[locale].hand?.hints[hint] ?? [];
  const line = lines[variant % Math.max(1, lines.length)] ?? '';
  return line
    .replaceAll('{sign}', handSign(campaign, locale))
    .replaceAll('{Sign}', capitalised(handSign(campaign, locale)));
};

/**
 * Every trace in words, none told twice: a trace whose text was already told takes the next of its kind's texts
 * (rendering only; the variant drawn stays what it was).
 */
export const traceTexts = (
  campaign: Campaign,
  hints: { kind: HandHint; variant: number; arc?: number }[],
  locale: Locale,
) => {
  const used = new Map<HandHint, Set<number>>();
  return hints.map((h) => {
    // Spec 028: what a written story's adversary left behind is told in the story's words.
    const own =
      h.arc !== undefined && storyOf(campaign, h.arc)
        ? CAMPAIGN_TEXTS[locale].stories[storyOf(campaign, h.arc)!.id].trace
        : undefined;
    if (own) return own.replaceAll('{sign}', handSign(campaign, locale));
    const count = Math.max(
      1,
      CAMPAIGN_TEXTS[locale].hand?.hints[h.kind]?.length ?? 0,
    );
    const taken = used.get(h.kind) ?? new Set<number>();
    used.set(h.kind, taken);
    let variant = h.variant % count;
    for (let step = 0; step < count && taken.has(variant); step++)
      variant = (variant + 1) % count;
    taken.add(variant);
    return hintText(campaign, h.kind, variant, locale);
  });
};

/** The mastermind's name alone, without the epithet (the journal's heading). */
export const handShortName = (campaign: Campaign, locale: Locale) =>
  CAMPAIGN_TEXTS[locale].villains[handOf(campaign).id]?.name ?? '';

const capitalised = (text: string) =>
  text ? text[0].toUpperCase() + text.slice(1) : text;

/** Whether the campaign ever played under the hand's rules. */
export const handInPlay = (campaign: Campaign) =>
  campaign.arcs.some((a) => (a.rules ?? 0) >= 25);

/**
 * How the hand's story ends: faced in a last arc (overthrown, escaped, triumphant), or never faced (named: at large;
 * traces only: unknown). Undefined while the campaign goes on or when it never played under these rules.
 */
export const handFateOf = (
  campaign: Campaign,
  state: CampaignState,
): HandFate | undefined => {
  if (!handInPlay(campaign)) return undefined;
  const last = state.arcEnds.findLast((e) => isFinalArc(campaign, e.arc));
  if (last) {
    if (last.ending === 'victory' || last.ending === 'bittersweet')
      return last.fate === 'bargained' ? 'escaped' : 'overthrown';
    return last.ending === 'defeat' ? 'triumphant' : 'escaped';
  }
  if (!state.ending) return undefined;
  // Everyone fell (or was taken) before the last arc's end: the hand won.
  if (isFinalArc(campaign, state.arc) && state.ending !== 'retired')
    return 'triumphant';
  if (state.hand?.named) return 'atLarge';
  return state.hand?.hints.length ? 'unknown' : undefined;
};
