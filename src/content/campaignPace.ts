/**
 * Campaign pace (spec 021 stage 1, research R2): arcs begun with rules ≥ 6 have no length drawn in advance. The
 * adversary's scheme advances with days, scenes, failures and moves and forces the confrontation; what the company
 * knows opens the point of no return; scenes without progress let the trail go cold. Pure and seeded; replayed, never
 * stored, never shown.
 */
import type {
  Campaign,
  CampaignState,
  Entry,
  Outcome,
  Pace,
} from '../types/campaign';
import { cluesFor } from './campaignClues';
import { CAMPAIGN } from './data';
import { G, happens, rising } from './campaignGrades';
import { hasVariety } from './campaignPlot';
import { createRandom } from './random';
import { castOf } from './campaign';

const P = () => CAMPAIGN.tuning.pace;

/** Clue kinds that count double: they open the way to the adversary. */
const KEY_CLUES = new Set(['weakness', 'wayIn']);

export const startPace = (at?: [number, number, number]): Pace => ({
  scheme: 0,
  clock: 0,
  knowledge: 0,
  run: 0,
  stale: 0,
  scenes: 0,
  offered: -1,
  ...(at && { at }),
});

const succeeded = (outcome: Outcome | undefined) =>
  outcome === 'success' || outcome === 'critical-success';
const failed = (outcome: Outcome | undefined) =>
  outcome === 'failure' || outcome === 'critical-failure';

/**
 * What the company knows of the adversary: clues found (weakness and way in count double), clues studied, and the
 * advice of friendly allies and informants.
 */
export const knowledgeOf = (campaign: Campaign, state: CampaignState) => {
  const clues = cluesFor(campaign, state.arc);
  const found = clues.filter((c) => state.clues.includes(c.id));
  const weight = found.reduce(
    (sum, c) => sum + (KEY_CLUES.has(c.kind) ? 2 : 1),
    0,
  );
  const studied = found.filter((c) => state.studied.includes(c.id)).length;
  return weight + studied + friendlyAdvice(campaign, state);
};

/** Friendly allies and informants of the arc (attitude ≥ 2): each gives a word of advice. */
const friendlyAdvice = (campaign: Campaign, state: CampaignState) => {
  const cast = castOf(campaign, state.arc).filter(
    (c) => c.role === 'ally' || c.role === 'informant',
  );
  // Graded rules: every bit of warmth counts a little, not only friendship.
  if (state.graded) {
    return cast.reduce(
      (sum, c) =>
        sum + Math.min(1.5, Math.max(0, state.attitudes[c.id] ?? 0) / 2),
      0,
    );
  }
  return cast.filter((c) => (state.attitudes[c.id] ?? 0) >= 2).length;
};

/** Whether a scene moved the hunt forward: a clue, a notable success, a lieutenant met, a critical success. */
const progressed = (entry: Entry) =>
  entry.outcome === 'critical-success' ||
  Boolean(entry.lieutenant) ||
  entry.effects.some(
    (e) =>
      e.kind === 'clue' || e.kind === 'progress' || e.kind === 'lieutenant',
  );

/** The scheme's clock: what the pace counted, plus the days spent in the arc. */
export const schemeClock = (pace: Pace, state: CampaignState) =>
  pace.clock + Math.max(0, state.day - state.arcDay);

/** The scheme's stage (0–3) for a clock value. */
export const schemeStage = (
  clock: number,
  at: readonly number[] = P().schemeAt,
): Pace['scheme'] => {
  return (at.filter((t) => clock >= t).length as Pace['scheme']) ?? 0;
};

/**
 * Updates the scheme's stage from its clock; returns how many stages it rose (each is told once).
 */
export const raiseScheme = (pace: Pace, state: CampaignState) => {
  const stage = schemeStage(schemeClock(pace, state), pace.at);
  const risen = Math.max(0, stage - pace.scheme);
  if (risen) pace.scheme = stage;
  return risen;
};

/** A finished scene (errands excepted): counts it, its failure or success, and whether it moved the hunt. */
export const notePace = (
  pace: Pace,
  campaign: Campaign,
  state: CampaignState,
  entry: Entry,
  // Spec 024: a scene beside the hunt neither cools the trail nor warms it.
  aside = false,
) => {
  const T = P();
  pace.scenes += 1;
  pace.clock += T.schemeScene;
  if (failed(entry.outcome)) {
    pace.run += 1;
    pace.clock += T.schemeFailure;
  } else if (succeeded(entry.outcome)) {
    pace.run = 0;
  }
  if (progressed(entry)) pace.stale = 0;
  else if (!aside) pace.stale += 1;
  pace.knowledge = knowledgeOf(campaign, state);
  // Graded rules: each failure in a row makes it likelier that danger rises; a success ends it.
  if (state.graded) {
    pace.raised =
      pace.run > 0 &&
      happens(
        `${campaign.seed}:run:${state.arc}:${pace.scenes}`,
        pace.run,
        G().run,
      );
  }
};

/** The adversary moved: its scheme goes on. */
export const noteMove = (pace: Pace) => {
  pace.clock += P().schemeMove;
};

/** Whether the company knows enough to strike, and was not offered it too recently. */
export const canStrike = (pace: Pace) =>
  pace.knowledge >= P().strikeKnowledge &&
  (pace.offered < 0 || pace.scenes - pace.offered >= P().strikeEvery);

/**
 * Graded rules: the offer to strike comes by chance, likelier with knowledge, and fades back in after an offer
 * declined.
 */
export const strikeDrawn = (pace: Pace, draw: number) => {
  const since = pace.offered < 0 ? Infinity : pace.scenes - pace.offered;
  const recency = Math.min(1, since * G().strikeRecency);
  return draw < rising(pace.knowledge, G().strike) * recency;
};

export type PaceStep = 'go' | 'hunt' | 'strikeOffer' | 'forced' | 'cold';

/**
 * What happens after a finished scene of a paced arc: the scheme (or the hidden ceiling) forces the confrontation,
 * the lead gives way to the hunt, the company may strike, the trail goes cold, or the story goes on.
 */
/**
 * Spec 025 (rules 32): in the first arc, the trail grows cold less readily while the company knows little; the
 * easing fades as knowledge grows (never a threshold: a factor between the base and one).
 */
export const firstArcEase = (campaign: Campaign, state: CampaignState) => {
  if (state.arc !== 0 || !state.pace || !hasVariety(campaign, state.arc))
    return 1;
  const v = CAMPAIGN.tuning.variety!.firstArc;
  return Math.min(1, v.base + v.step * state.pace.knowledge);
};

/** Spec 028: a written story takes its time: its scenes are where the clues are. */
export const paceOfStory = (state: CampaignState) =>
  state.story
    ? inFinale(state)
      ? CAMPAIGN.tuning.stories!.finale.pace
      : { ...CAMPAIGN.tuning.stories!.pace, ceiling: 1 }
    : { scheme: 1, lead: 1, strike: 1, ceiling: 1 };

/** Spec 029: a last story takes longer, and its trail never goes cold. */
const inFinale = (state: CampaignState) =>
  !!CAMPAIGN.stories.find((s) => s.id === state.story?.id)?.finale;

export const paceStep = (
  campaign: Campaign,
  state: CampaignState,
): PaceStep => {
  const pace = state.pace;
  if (!pace || !state.act || state.act === 'confrontation') return 'go';
  const T = P();
  const due =
    pace.scheme >= 3 ||
    pace.scenes >= T.paceCeiling * paceOfStory(state).ceiling;
  // Still in the lead when the scheme is complete: the hunt comes first, then the confrontation.
  if (due) return state.act === 'lead' ? 'hunt' : 'forced';
  const draw = (what: string) =>
    createRandom(`${campaign.seed}:${what}:${state.arc}:${state.turn}`).next();
  if (state.act === 'lead' && state.graded) {
    // Graded rules: the lead may end after any scene, likelier with a clue and as scenes pass.
    const g = G();
    const chance =
      (state.clues.length > 0 ? g.leadWithClue : g.leadWithout) *
      Math.min(1, pace.scenes / g.leadScenes);
    if (draw('lead') < chance * paceOfStory(state).lead) return 'hunt';
  } else if (state.act === 'lead') {
    // The lead lasts a little while; then the first clue, or the trail itself, leads on to the hunt.
    if (
      pace.scenes >= T.leadMin &&
      (state.clues.length > 0 || draw('lead') < T.leadEndChance)
    ) {
      return 'hunt';
    }
  } else if (
    state.graded
      ? strikeDrawn(pace, draw('strike') / paceOfStory(state).strike)
      : canStrike(pace)
  ) {
    return 'strikeOffer';
  }
  if (inFinale(state)) return 'go';
  if (state.graded) {
    if (
      pace.stale > 0 &&
      draw('cold') <
        rising(pace.stale, G().cold) * firstArcEase(campaign, state)
    ) {
      return 'cold';
    }
  } else if (pace.stale >= T.coldAfter) {
    const chance = T.coldChance + T.coldStep * (pace.stale - T.coldAfter);
    if (draw('cold') < chance) return 'cold';
  }
  return 'go';
};

/** A danger step higher after a run of failures (outside towns). */
export const runRaisesDanger = (pace: Pace | undefined) =>
  Boolean(pace && (pace.raised ?? pace.run >= P().runDanger));
