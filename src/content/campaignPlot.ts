/**
 * Campaign plot (spec 020): plot rules per arc, and the three acts laid over the arc's situations.
 * Pure and seeded; nothing here is stored except the arc's `rules`.
 */
import type { Act, Campaign, Situation, Stage } from '../types/campaign';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

/**
 * The plot rules new arcs begin with. Each delivery stage of spec 020 raises it; an arc keeps the rules it began with,
 * so arcs begun earlier replay exactly as they were told (research R1).
 */
export const PLOT_RULES = 43;

/** The plot rules of an arc (0: begun before spec 020). */
export const rulesOf = (campaign: Campaign, arc: number) =>
  campaign.arcs[arc]?.rules ?? 0;

/** Clamps stored or shared rules to what this version knows. */
export const clampRules = (rules: number) =>
  Math.max(0, Math.min(PLOT_RULES, Math.floor(rules)));

export type ActPlan = { huntAt: number; confrontAt: number };

/**
 * Where the hunt and the confrontation begin, in situations (research R2): the lead from `leadMin` to half the arc,
 * the hunt at least `huntMin`, the confrontation is the climax. Its own stream, so `arcPlan` is unchanged. Each
 * "prepare more" at the point of no return (stage 2) puts the confrontation one situation later.
 */
export const actPlan = (
  seed: string,
  arc: number,
  length: number,
  prepared = 0,
): ActPlan => {
  const T = CAMPAIGN.tuning;
  const confrontAt = length - 1;
  const most = Math.max(
    T.leadMin,
    Math.min(Math.floor((length - 1) / 2), confrontAt - T.huntMin),
  );
  const random = createRandom(`${seed}:acts:${arc}`);
  return {
    huntAt: T.leadMin + random.int(most - T.leadMin + 1),
    confrontAt: confrontAt + prepared,
  };
};

/** The act of a situation's turn. */
export const actAt = (turn: number, plan: ActPlan): Act =>
  turn >= plan.confrontAt
    ? 'confrontation'
    : turn >= plan.huntAt
      ? 'hunt'
      : 'lead';

/** The acts a situation may be drawn in: its own list, else from its stages. */
const ACTS = new WeakMap<Situation, readonly Act[]>();

export const actsOf = (situation: Situation): readonly Act[] => {
  if (situation.acts) return situation.acts;
  const known = ACTS.get(situation);
  if (known) return known;
  const acts = new Set<Act>();
  const from: Record<Stage, Act[]> = {
    opening: ['lead'],
    middle: ['lead', 'hunt'],
    twist: ['hunt'],
    climax: ['confrontation'],
  };
  for (const stage of situation.stages)
    for (const act of from[stage]) acts.add(act);
  const list = [...acts];
  // Replays draw thousands of times: each situation's acts are worked out once.
  ACTS.set(situation, list);
  return list;
};

/** The act that follows another. */
export const nextAct = (act: Act): Act | undefined =>
  act === 'lead' ? 'hunt' : act === 'hunt' ? 'confrontation' : undefined;

/** Spec 021 stage 1: the arc's end comes from its pace, not from a drawn length. */
export const hasPace = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 6;

/** Spec 021 stage 2: the confrontation is a duel of wills that lasts as long as the fight. */
export const hasDuel = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 7;

/** Spec 021 stage 3: failures cost more, tolls and watch nights (rules ≥ 8). */
export const hasCosts = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 8;

/** Spec 021 stage 3, maintainer feedback: costs grow by chance with each failure in a row, never at a threshold. */
export const hasGradedCosts = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 9;

/** Spec 021 stage 4: lasting afflictions (phobias, handicaps, vows, the blood curse, nightmares). */
export const hasAfflictions = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 10;

/** Spec 021 stage 5: towns with a people, districts, factions and rulers; standing with them (rules ≥ 11). */
export const hasLivingTowns = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 11;

/** Maintainer feedback after spec 021 stage 5: no threshold the player can feel; chances rise under hidden ceilings. */
export const hasGradedRules = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 12;

/** No caps or "once" left: injuries, deeper afflictions, debts and duel resolves drawn; infiltration (rules ≥ 13). */
export const hasInfiltration = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 13;

/** Spec 021 stage 6: hamlets and a capital, districts to walk between, incidents, lairs in towns (rules ≥ 14). */
export const hasHubs = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 14;

/** Spec 022 stage 1: chests, caches and searches give gold or an item. */
export const hasLoot = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 15;

/** Spec 022 stage 2: people met talk back (conversations replace one-roll talk scenes). */
export const hasTalk = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 16;

/** Spec 022 stage 3: conversations in town lean on how the town sees the company and move it. */
export const hasTownTalk = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 17;

/** Spec 022 stage 4: lost confrontations kill, take captives and scar; rescues bring captives back. */
export const hasHarshDefeats = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 18;

/** Maintainer feedback after spec 022: at the adversary's feet, each exchange is fought on another of the climax's grounds. */
export const hasVariedDuel = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 20;

/** Maintainer feedback after rules 20: confrontation options rely on the clues that match what they do (`relies`). */
export const hasSensibleClues = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 21;

/** Maintainer feedback: a trick a clue opened is played once per scene; later grounds offer the ordinary option. */
export const hasSpentClues = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 29;

/**
 * Playtest fixes (rules 31): personal quests seldom follow one another, a scene another member just lived weighs less,
 * and a failure's cost follows what the company tried (the option's approach).
 */
export const hasPlaytestFixes = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 31;

/** Spec 025: varied quests and camp talks, a gentler first arc, traitors unmasked once known. */
export const hasVariety = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 32;

/**
 * Second playtest (rules 33): a duel never goes back to its approach nor ends on a missed blow, and a scene's sky
 * agrees with what the scene says.
 */
export const hasSoundScenes = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 33;

/** Spec 026 stage 1 (rules 34): ending the campaign plays a last act before the epilogue. */
export const hasLastAct = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 34;

/** Spec 026 stage 2 (rules 35): traces of the player's finished campaigns may be met. */
export const hasLegacy = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 35;

/**
 * Third playtest (rules 36): an adversary whose lair is in a town is never faced on a bridge or in a forest, and an
 * ordinary scene told in the last arcs hardly ever comes back.
 */
export const hasFreshScenes = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 36;

/** Spec 027: each adversary is faced in a confrontation of its own, the first time at least. */
export const hasOwnConfrontation = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 37;

/** Spec 027 stage 2: what was prepared is seen there; the five older boss fights get the same shape. */
export const hasPrepared = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 38;

/** Spec 027 stage 3: storied relics may be found. */
export const hasRelics = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 39;

/**
 * Fourth playtest: a won chase ends in a capture, nobody is praised for haste after taking their time, and an arc's
 * side characters look different from one another.
 */
export const hasFittingEnds = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 40;

/**
 * Spec 028: adversaries whose story is written are told by it, and the world they share is kept from arc to arc.
 */
export const hasStories = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 41;

/** Fifth story: on a bad night, a sleepless companion is the one who gets hurt, never the one who watched. */
export const hasSoundNights = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 42;

/** Spec 029: the letters lead somewhere: they are found, sent on and compared, and a last road may open. */
export const hasFinale = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 43;

/** Spec 023 stage 1: each member has a personal quest from their past, weakness or goal. */
export const hasThreads = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 22;

/** Spec 023 stage 2: two members may talk by the fire at a vigil or between two arcs. */
export const hasCamp = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 23;

/** Spec 023 stage 2 (maintainer feedback): two members may hold a council on the hunt, and have an idea. */
export const hasCouncil = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 24;

/** Spec 023 stage 3: someone stands behind the arcs' villains; hints, a name, moves and a last arc. */
export const hasHand = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 25;

/**
 * Maintainer feedback (rules 26): a rumour heard leads to a place the roads then show; some rumours speak of the
 * adversary; a name cost moves a town's welcome one step; the hidden hand is named more slowly.
 */
export const hasLeadingRumours = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 26;
