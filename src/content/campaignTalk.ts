/**
 * Conversations (spec 022 stage 2, research R1): a conversation is a situation with `talk: true`; each node with a
 * `dialogue` is one exchange, and replies route to the next exchange by the other person's mood. The mood is
 * replayed (never stored, never shown as a number): a side character's attitude, or a stranger's drawn humour.
 */
import type {
  Campaign,
  CampaignState,
  Mood,
  Result,
  Situation,
} from '../types/campaign';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const T = CAMPAIGN.tuning;

/** The mood a conversation's value stands for, in words. */
export const moodWord = (mood: number): Mood =>
  mood <= -1 ? 'hostile' : mood >= 1 ? 'friendly' : 'wary';

export const clampMood = (mood: number) => Math.max(-2, Math.min(2, mood));

/**
 * How the other person feels when a conversation opens: a side character's attitude, else a stranger's humour drawn
 * on `${seed}:mood:${index}`.
 */
export const openingMood = (
  campaign: Campaign,
  state: CampaignState,
  cast: string | undefined,
  /** Spec 022 stage 3: how the town sees the company (regard −2..+2): each point makes a cold or warm humour likelier. */
  regard = 0,
): number => {
  if (cast) return clampMood(state.attitudes[cast] ?? 0);
  const lean = T.talk.lean ?? 1;
  const [base, even, kind] = T.talk.moods;
  const cold = regard < 0 ? base * lean ** -regard : base;
  const warm = regard > 0 ? kind * lean ** regard : kind;
  const draw =
    createRandom(`${campaign.seed}:mood:${state.index}`).next() *
    (cold + even + warm);
  return draw < cold ? -1 : draw < cold + even ? 0 : 1;
};

/** The exchange a reply leads to: by the mood once the reply is made, else the plain `next`. */
export const nextOf = (result: Result, mood: number | undefined) =>
  (result.nextBy && mood !== undefined
    ? result.nextBy[moodWord(mood)]
    : undefined) ?? result.next;

/** Whether a situation is a conversation. */
export const isTalk = (situation: Situation | undefined) => !!situation?.talk;

/** Spec 022 stage 3: a conversation held in a town (its scenes, its streets, its buildings). */
export const isTownTalk = (situation: Situation | undefined) =>
  !!situation?.talk &&
  (situation.kind === 'town' || !!situation.places?.includes('town'));

/**
 * Spec 022 stage 3: whose regard a town conversation leans on and moves: the scene's faction, the ruler (audiences),
 * else the townsfolk.
 */
export const townTalkRegard = (
  situation: Situation,
  faction: string | undefined,
): { faction: string } | { ruler: true } | { people: 'town' } =>
  faction
    ? { faction }
    : situation.when?.ruler
      ? { ruler: true }
      : { people: 'town' };
