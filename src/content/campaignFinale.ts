/**
 * Spec 029 (rules ≥ 43): the way to a last story. A finale is a written story (spec 028) kept for the end of a campaign.
 * Each told story leaves a letter; one left behind is sent on by its people; several letters, laid side by side, let
 * the company understand that one person wrote them all; from then on an arc's end may offer the last road. Every step
 * is a graded draw on its own stream: nothing here is ever certain, nor told in numbers. Part of `campaign.ts`: no
 * value of this module may call into it while loading.
 */
import { CAMPAIGN } from './data';
import { drawOf, happens } from './campaignGrades';
import { weightedPick } from './campaign';
import { createRandom } from './random';
import { roadGoesOn, storyOf } from './campaignStory';
import { announce } from './campaignOutcome';
import type { Context } from './campaignOutcome';
import type {
  Arc,
  ArcEnding,
  Campaign,
  CampaignState,
  Entry,
  Story,
} from '../types/campaign';

const F = () => CAMPAIGN.tuning.stories!.finale;

/** The stories kept for the end of a campaign. */
export const FINALES: Story[] = CAMPAIGN.stories.filter((s) => s.finale);

/** The finale an arc tells, if it is one. */
export const finaleAt = (campaign: Campaign, arc: number) => {
  const story = storyOf(campaign, arc);
  return story?.finale ? story : undefined;
};

/** Which finale this campaign has (`${seed}:finale`); one the player's finished campaigns told comes less. */
export const finaleArc = (
  campaign: Campaign,
  faced: ReadonlySet<string> = new Set(),
): Pick<Arc, 'villainId' | 'goalId'> => {
  const story = weightedPick(
    createRandom(`${campaign.seed}:finale`),
    FINALES,
    (s) => (faced.has(s.villain) ? F().toldBefore : 1),
  );
  return { villainId: story.villain, goalId: story.goal };
};

/** The ordinary written stories this campaign has told to their end. */
export const storiesTold = (campaign: Campaign, state: CampaignState) =>
  state.arcEnds.flatMap(({ arc }) => {
    const story = storyOf(campaign, arc);
    return story && !story.finale ? [{ arc, story }] : [];
  });

const handIn = (state: CampaignState) =>
  (state.hand ??= { hints: [], moves: 0 });

const LETTER = { kind: 'whisper', variant: 0 } as const;

/** A story whose adversary was reached leaves its letter there, more often than not. */
export const letterFound = (
  ctx: Context,
  ending: ArcEnding,
  fate: string | undefined,
) => {
  const { state, campaign } = ctx;
  if (ending !== 'victory' && ending !== 'bittersweet') return;
  // Whoever struck a bargain is still at home, and tidies their own drawers.
  if (fate === 'bargained') return;
  if (drawOf(`${campaign.seed}:letter:${state.arc}`) >= F().found) return;
  handIn(state).hints.push({ ...LETTER, arc: state.arc, index: state.index });
  ctx.applied.push({ kind: 'hand', hint: LETTER.kind, variant: 0 });
};

/** The letters of older stories the company never saw. */
const missing = (campaign: Campaign, state: CampaignState) =>
  storiesTold(campaign, state).filter(
    ({ arc }) => !state.hand?.hints.some((h) => h.arc === arc),
  );

const bring = (
  state: CampaignState,
  campaign: Campaign,
  key: string,
): boolean => {
  const left = missing(campaign, state);
  if (!left.length) return false;
  const { arc, story } = createRandom(key).pick(left);
  handIn(state).hints.push({ ...LETTER, arc, index: state.index });
  announce(
    state,
    'letter-brought',
    [{ kind: 'hand', hint: LETTER.kind, variant: 0 }],
    undefined,
    undefined,
    { story: story.id },
  );
  return true;
};

/**
 * Between two arcs: a letter may be sent on; the letters may be compared; the last road may open. When no other
 * story is left to tell (`sure`), whatever is still missing comes at once.
 */
export const lettersSettle = (
  state: CampaignState,
  campaign: Campaign,
  sure = !roadGoesOn(campaign, state),
) => {
  const told = storiesTold(campaign, state);
  if (!told.length || !FINALES.length) return;
  const key = `${campaign.seed}:letters:${state.arc}`;
  const older = missing(campaign, state).filter((m) => m.arc < state.arc);
  if (older.length && happens(`${key}:brought`, older.length, F().brought))
    bring(state, campaign, `${key}:which`);
  const hand = handIn(state);
  if (sure)
    for (let i = 0; i < 3 && hand.hints.length < 3; i++)
      if (!bring(state, campaign, `${key}:which:${i}`)) break;
  if (
    hand.understood === undefined &&
    hand.hints.length > 1 &&
    (sure || happens(`${key}:understood`, hand.hints.length, F().understood))
  ) {
    hand.understood = state.arc;
    announce(state, 'letters-compared');
  }
  if (
    hand.understood !== undefined &&
    hand.road === undefined &&
    happens(
      `${key}:road`,
      hand.hints.length + state.arc - hand.understood,
      F().road,
    )
  )
    hand.road = state.arc;
};

/** What an arc's end tells of the letters: it comes after the arc's own last words. */
export const isLetterNews = (entry: Entry) =>
  entry.announce === 'letter-brought' || entry.announce === 'letters-compared';

/** Whether an arc's end offers the last road: once open it stays open, and with no other story it always is. */
export const lastRoadOpen = (campaign: Campaign, state: CampaignState) =>
  FINALES.length > 0 &&
  (state.hand?.road !== undefined ||
    (!roadGoesOn(campaign, state) && storiesTold(campaign, state).length > 0));

/** What a finale takes from the campaign as it opens: a few of its stories, its sign (`trial:<story>`, `sign:<id>`). */
export const finaleFlags = (
  campaign: Campaign,
  state: CampaignState,
  sign: string,
): string[] => {
  const random = createRandom(`${campaign.seed}:trials:${state.arc}`);
  const left = [
    ...new Set(storiesTold(campaign, state).map((t) => t.story.id)),
  ];
  const trials: string[] = [];
  while (left.length && trials.length < F().trials)
    trials.push(...left.splice(random.int(left.length), 1));
  return [
    ...trials.map((id) => `trial:${id}`),
    `sign:${sign.replace('villain-hand-', '')}`,
    ...(state.hand?.named ? ['sign-named'] : []),
  ];
};
