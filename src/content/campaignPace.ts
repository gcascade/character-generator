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
import { createRandom } from './random';

const P = () => CAMPAIGN.tuning.pace;

/** Clue kinds that count double: they open the way to the adversary. */
const KEY_CLUES = new Set(['weakness', 'wayIn']);

export const startPace = (): Pace => ({
  scheme: 0,
  clock: 0,
  knowledge: 0,
  run: 0,
  stale: 0,
  scenes: 0,
  offered: -1,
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
  const cast = campaign.arcs[state.arc]?.cast ?? [];
  return cast.filter(
    (c) =>
      (c.role === 'ally' || c.role === 'informant') &&
      (state.attitudes[c.id] ?? 0) >= 2,
  ).length;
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
export const schemeStage = (clock: number): Pace['scheme'] => {
  const at = P().schemeAt;
  return (at.filter((t) => clock >= t).length as Pace['scheme']) ?? 0;
};

/**
 * Updates the scheme's stage from its clock; returns how many stages it rose (each is told once).
 */
export const raiseScheme = (pace: Pace, state: CampaignState) => {
  const stage = schemeStage(schemeClock(pace, state));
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
  pace.stale = progressed(entry) ? 0 : pace.stale + 1;
  pace.knowledge = knowledgeOf(campaign, state);
};

/** The adversary moved: its scheme goes on. */
export const noteMove = (pace: Pace) => {
  pace.clock += P().schemeMove;
};

/** Whether the company knows enough to strike, and was not offered it too recently. */
export const canStrike = (pace: Pace) =>
  pace.knowledge >= P().strikeKnowledge &&
  (pace.offered < 0 || pace.scenes - pace.offered >= P().strikeEvery);

export type PaceStep = 'go' | 'hunt' | 'strikeOffer' | 'forced' | 'cold';

/**
 * What happens after a finished scene of a paced arc: the scheme (or the hidden ceiling) forces the confrontation,
 * the lead gives way to the hunt, the company may strike, the trail goes cold, or the story goes on.
 */
export const paceStep = (
  campaign: Campaign,
  state: CampaignState,
): PaceStep => {
  const pace = state.pace;
  if (!pace || !state.act || state.act === 'confrontation') return 'go';
  const T = P();
  const due = pace.scheme >= 3 || pace.scenes >= T.paceCeiling;
  // Still in the lead when the scheme is complete: the hunt comes first, then the confrontation.
  if (due) return state.act === 'lead' ? 'hunt' : 'forced';
  const draw = (what: string) =>
    createRandom(`${campaign.seed}:${what}:${state.arc}:${state.turn}`).next();
  if (state.act === 'lead') {
    // The lead lasts a little while; then the first clue, or the trail itself, leads on to the hunt.
    if (
      pace.scenes >= T.leadMin &&
      (state.clues.length > 0 || draw('lead') < T.leadEndChance)
    ) {
      return 'hunt';
    }
  } else if (canStrike(pace)) {
    return 'strikeOffer';
  }
  if (pace.stale >= T.coldAfter) {
    const chance = T.coldChance + T.coldStep * (pace.stale - T.coldAfter);
    if (draw('cold') < chance) return 'cold';
  }
  return 'go';
};

/** A danger step higher after a run of failures (outside towns). */
export const runRaisesDanger = (pace: Pace | undefined) =>
  Boolean(pace && pace.run >= P().runDanger);
