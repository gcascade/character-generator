/**
 * Drawing the campaign's scenes (spec 018, research R8; acts from spec 020, paces from spec 021): which situation
 * comes next, by place, act, conditions and weights, personal quests, rumours followed, arcs begun and the lair.
 * Moved out of `campaign.ts`.
 */

import { PLACE_KINDS } from '../types/campaign';
import type {
  Act,
  Arc,
  ArcEnding,
  Campaign,
  CampaignState,
  DireId,
  Place,
  PlaceKind,
  QuestRef,
  Situation,
  SituationWhen,
  Stage,
  VillainFate,
} from '../types/campaign';
import { freeLieutenant, hasAdversary, villainAt } from './campaignAdversary';
import { sceneAffliction } from './campaignAfflictions';
import { clueWanted, revealClue } from './campaignClues';
import { unrecovered } from './campaignCosts';
import { captivesOf } from './campaignDefeat';
import { G, drawOf, jittered } from './campaignGrades';
import { isFinalArc } from './campaignHand';
import {
  fulfilOmen,
  hasMarks,
  markFits,
  markMemberFits,
  markWeight,
  sceneMarks,
} from './campaignMarks';
import { startPace } from './campaignPace';
import {
  actsOf,
  hasDuel,
  hasGradedRules,
  hasHand,
  hasHubs,
  hasLeadingRumours,
  hasPace,
  hasPlaytestFixes,
  hasTalk,
  hasThreads,
  hasTownTalk,
  rulesOf,
} from './campaignPlot';
import {
  drawLair,
  hasRivalEndings,
  hasRivalSequels,
  heldAtLair,
  outOfRace,
  rivalBack,
  startAttitudeOf,
} from './campaignRivals';
import { skyOf } from './campaignSky';
import { isTownTalk, openingMood, townTalkRegard } from './campaignTalk';
import {
  longestAsleep,
  questDrawn,
  startThreads,
  threadFits,
  threadOf,
} from './campaignThreads';
import {
  factionIn,
  factionKey,
  hasLivingTowns,
  regardValue,
  rulerKeyHere,
  townData,
  townFits,
  townMemberFits,
  townRegard,
} from './campaignTowns';
import { campFor, startCamp } from './campaignVigil';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import type { Random } from './random';
import type { Context } from './campaign';
import {
  HUB,
  T,
  announce,
  applyEffect,
  arcEndDecision,
  arcPlan,
  castFit,
  castOf,
  withCastMemo,
  closeArc,
  contextFor,
  drawArc,
  seasonOf,
} from './campaign';
import {
  characterOf,
  dangerHere,
  depthOf,
  freeMembers,
  isClimax,
  partsOf,
  situationDecision,
  situationOf,
} from './campaignMembers';

// --- Drawing situations -------------------------------------------------------------

export const stageAt = (state: CampaignState, seed: string): Stage => {
  // Spec 021 stage 1: a paced arc reaches its climax when the confrontation begins, its twist when the scheme turns.
  if (state.pace) {
    if (state.act === 'confrontation') return 'climax';
    if (state.turn === 0) return 'opening';
    return state.twistDue && state.act === 'hunt' ? 'twist' : 'middle';
  }
  // Each "prepare more" (stage 2) puts the climax one situation later.
  if (state.turn >= state.length - 1 + state.prepared) return 'climax';
  if (state.turn === 0) return 'opening';
  return state.turn === arcPlan(seed, state.arc).twistAt ? 'twist' : 'middle';
};

const companyHolds = (state: CampaignState, ids: readonly DireId[]) =>
  state.companyStates.some((d) => ids.includes(d.id)) ||
  freeMembers(state).some((id) =>
    state.members[id].dire.some((d) => ids.includes(d.id)),
  );

/** Members a personal situation may name (its `when` read for one member). */
/** Whether a free member may act in a situation. */
const memberFits = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  id: string,
) => {
  const when = whenOf(situation);
  const character = characterOf(campaign, id);
  if (!character) return false;
  if (when.betrayer && id !== state.betrayer) return false;
  if (when.classes && !when.classes.includes(character.characterClass)) {
    return false;
  }
  if (
    when.alignments &&
    !when.alignments.some((p) => partsOf(character.alignment).includes(p))
  ) {
    return false;
  }
  const depth = depthOf(character);
  if (when.weakness && !when.weakness.includes(depth?.weaknessId ?? '')) {
    return false;
  }
  if (when.trait && !when.trait.includes(depth?.traitId ?? '')) return false;
  if (when.secret && (!depth?.secretId || state.revealed.includes(id))) {
    return false;
  }
  if (
    situation.scope === 'personal' &&
    when.dire &&
    !state.members[id].dire.some((d) => when.dire!.includes(d.id))
  ) {
    return false;
  }
  // Spec 020 stage 5: an injury scene names the injured.
  if (!markMemberFits(state, when, id)) return false;
  // Spec 021 stage 4: a scene about an affliction names someone who carries it.
  if (when.affliction && !sceneAffliction(state, id, when.affliction)) {
    return false;
  }
  // Spec 021 stage 5: a scene about kin or distrust names a member of that people.
  if (!townMemberFits(state, when, character.race)) return false;
  // Spec 023 stage 1: a scene of a personal quest names the member it belongs to, where their quest stands.
  if (when.thread && !threadFits(state, id, when.thread)) return false;
  return true;
};

const fittingMembers = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
) =>
  freeMembers(state).filter((id) => memberFits(state, campaign, situation, id));

/** Every condition a situation may set, in one order (spec 020 stage 5: replays read them thousands of times). */
const WHEN_KEYS = [
  'classes',
  'alignments',
  'weakness',
  'trait',
  'secret',
  'rumour',
  'dire',
  'members',
  'minGold',
  'noSupplies',
  'recruit',
  'desperate',
  'betrayer',
  'cast',
  'attitude',
  'clue',
  'lieutenant',
  'move',
  'sworn',
  'debt',
  'favour',
  'standing',
  'rival',
  'omen',
  'injury',
  'lost',
  'captive',
  'affliction',
  'ruler',
  'rule',
  'regard',
  'kin',
  'distrusted',
  'townFaction',
  'thread',
  'hidden',
  'unmasked',
  'lairWon',
] as const satisfies readonly (keyof SituationWhen)[];
const WHENS = new WeakMap<Situation, SituationWhen>();
/**
 * A situation's conditions with every key present in the same order: one object shape for all situations keeps the
 * many reads in `fits`, `memberFits` and `weightOf` fast. Same values as `situation.when ?? {}`.
 */
const whenOf = (situation: Situation): SituationWhen => {
  let when = WHENS.get(situation);
  if (!when) {
    const source = (situation.when ?? {}) as Record<string, unknown>;
    when = Object.fromEntries(
      WHEN_KEYS.map((key) => [key, source[key]]),
    ) as SituationWhen;
    WHENS.set(situation, when);
  }
  return when;
};

/** Conditions `memberFits` reads about the member (the rest are about the company). */
const MEMBER_KEYS = [
  'betrayer',
  'classes',
  'alignments',
  'weakness',
  'trait',
  'secret',
  'dire',
  'injury',
  'affliction',
  'kin',
  'distrusted',
  'thread',
] as const;
const NAMES_MEMBER = new Map<Situation, boolean>();
const namesMember = (situation: Situation) => {
  let names = NAMES_MEMBER.get(situation);
  if (names === undefined) {
    const when = (situation.when ?? {}) as Record<string, unknown>;
    names = MEMBER_KEYS.some((key) => when[key] !== undefined);
    NAMES_MEMBER.set(situation, names);
  }
  return names;
};

/** A scene without conditions, season or roaming boss: `fits` only asks for a free member. */
const isPlain = (situation: Situation) =>
  !situation.when && !situation.seasons && situation.kind !== 'boss';

export const fits = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  // Counted once per draw by the caller (replays draw thousands of times).
  free = freeMembers(state).length,
) => {
  // Most scenes set no condition: nothing below could refuse them (replays draw thousands of times).
  if (isPlain(situation)) return free > 0;
  const when = whenOf(situation);
  if (when.members?.min && free < when.members.min) return false;
  if (when.members?.max && free > when.members.max) return false;
  if (when.minGold && state.gold < when.minGold) return false;
  if (when.rumour && !state.rumours.includes(when.rumour)) return false;
  if (when.dire && !companyHolds(state, when.dire)) return false;
  if (when.noSupplies && state.supplies >= 2 * free) return false;
  if (when.desperate && free !== 1) return false;
  if (
    when.betrayer &&
    !(state.betrayer && freeMembers(state).includes(state.betrayer))
  ) {
    return false;
  }
  if (when.recruit && !recruitFor(state, campaign, when.recruit)) return false;
  if (when.cast && !castFit(state, campaign, situation)) return false;
  // Spec 024: the last fight against the rival company is only ever played when it beat the adversary.
  if (when.lairWon && state.rivalLair?.outcome !== 'won') return false;
  // Stage 2: a clue scene only while such a clue is still to be found.
  if (when.clue && !clueWanted(campaign, state, when.clue)) return false;
  // Spec 020 stage 4: the adversary's people, moves and sworn enemies.
  if (when.lieutenant && !freeLieutenant(campaign, state)) return false;
  if (when.move && !state.moves.includes(when.move)) return false;
  if (when.move === 'hostage' && !state.hostage) return false;
  if (when.sworn && !state.sworn) return false;
  // Spec 020 stage 5: debts, favours, standing, rivals, omens and injuries come back.
  if (!markFits(state, situation, when, campaign.seed)) return false;
  // Spec 021 stage 3: a recovery scene needs something lost.
  if (
    when.lost &&
    !unrecovered(state, hasPlaytestFixes(campaign, state.arc)).length
  )
    return false;
  // Spec 022 stage 4: a rescue needs someone held.
  if (when.captive && !captivesOf(state).length) return false;
  // Spec 021 stage 5: a street scene answers the town's ruler, regard and factions.
  if (!townFits(campaign, state, when)) return false;
  if (
    situation.kind === 'boss' &&
    !isClimax(situation) &&
    (!roamingFits(state) || (state.act && state.act !== 'hunt'))
  ) {
    return false;
  }
  if (
    situation.seasons &&
    !situation.seasons.includes(seasonOf(campaign, state.day))
  ) {
    return false;
  }
  // Without conditions, any free member fits; nor do conditions about the company, not about who acts.
  if (!situation.when || !namesMember(situation)) return free > 0;
  return state.order.some(
    (id) =>
      state.members[id].status === 'free' &&
      memberFits(state, campaign, situation, id),
  );
};

/** Whether a situation could be drawn now (tests). */
export const situationFits = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
) => {
  const situation = situationOf(id);
  return !!situation && fits(state, campaign, situation);
};

/** Members the company counts (free, away or captured): recruits fill it up to six. */
export const companySize = (state: CampaignState) =>
  state.order.filter((id) =>
    ['free', 'away', 'captured'].includes(state.members[id].status),
  ).length;

/** The newcomer a recruit scene would bring now, if any (research R12, R13). */
const recruitFor = (
  state: CampaignState,
  campaign: Campaign,
  origin: 'generated' | 'collection',
) => {
  if (!T.recruitWeights[companySize(state)]) return undefined;
  if (state.recruitedArc === state.arc) return undefined;
  const death = state.lastDeath;
  if (death && death.arc === state.arc) {
    const since = state.turn - death.turn;
    if (state.graded) {
      // Graded rules: mourning fades turn by turn, never at a set count.
      const { start, step } = G().mourning;
      const key = `${campaign.seed}:mourning:${state.arc}:${state.turn}:${origin}`;
      if (drawOf(key) < start - step * since) return undefined;
    } else if (since < T.recruitCooldown) {
      return undefined;
    }
  }
  return arcOf(campaign, state.arc).recruits?.find(
    (m) =>
      (m.origin ?? 'generated') === origin &&
      !state.offered.includes(m.id) &&
      !state.members[m.id],
  );
};

/** The last situation told in this arc. */
const lastSituation = (state: CampaignState) => {
  const entry = state.log.findLast((e) => e.kind === 'situation' && !e.inTown);
  return entry?.situationId ? situationOf(entry.situationId) : undefined;
};

/** Roaming bosses: from the third situation, once per arc, never right after a fight. */
const roamingFits = (state: CampaignState) => {
  if (state.turn < T.bossFromTurn) return false;
  if (roamingBosses().some((s) => state.told[s.id] === state.arc)) return false;
  const last = lastSituation(state);
  return !last || (last.kind !== 'boss' && last.kind !== 'encounter');
};

/** How much each situation weighs in this draw; what holds for the whole draw is worked out once. */
const weigher = (state: CampaignState, campaign: Campaign) => {
  const adversary = hasAdversary(campaign, state.arc);
  const haunted = adversary
    ? villainAt(campaign, state.arc)?.places
    : undefined;
  const marks = hasMarks(campaign, state.arc);
  const danger = T.dangerWeight[dangerHere(state)];
  return (situation: Situation) =>
    weightOf(state, campaign, situation, adversary, haunted, marks, danger);
};

const weightOf = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  adversary: boolean,
  haunted: readonly PlaceKind[] | undefined,
  marks: boolean,
  danger: number,
) => {
  const when = whenOf(situation);
  let weight = situation.weight ?? 1;
  // Side characters come back (stage 5): first those not met yet, then the ones whose feelings have turned.
  if (when.cast) {
    const cast = castFit(state, campaign, situation);
    if (cast && state.lastSeen[cast.id] === undefined) weight *= T.castWeight;
    if (when.attitude) weight *= T.attitudeWeight;
  }
  // Small companies meet more newcomers (R12); the betrayer's hour comes fast.
  if (when.recruit) weight *= T.recruitWeights[companySize(state)];
  if (when.betrayer) weight *= T.betrayalWeight;
  const last = state.told[situation.id];
  if (last !== undefined && last >= state.arc - 2) weight *= 0.3;
  // A dire state calls its remedies and its hunters (R5), hunger its food.
  if (when.dire) weight *= 3;
  if (when.noSupplies) weight *= 3;
  // A rumour heard in town leads somewhere (stage 3).
  if (when.rumour) weight *= 3;
  // Stage 2: the trail leads to what is still unknown.
  if (when.clue) weight *= T.clueWeight;
  // Rules ≥ 24: a council pointed the way.
  if (when.clue && when.clue !== 'any' && state.leads?.includes(when.clue))
    weight *= CAMPAIGN.tuning.camp?.council?.leadWeight ?? 1;
  // The place shows (R8): its own situations come first, and dangerous roads bring encounters.
  if (situation.places) weight *= 1.5;
  if (situation.kind === 'encounter') {
    weight *= danger;
  }
  // Spec 020 stage 4: the adversary's people come after a move, sworn enemies come back, favourite haunts.
  if (adversary) {
    if (when.lieutenant && state.moves.includes('lieutenant'))
      weight *= T.moveWeight;
    if (when.move) weight *= T.moveWeight;
    if (when.sworn) weight *= T.swornWeight;
    const haunts = situation.places && haunted;
    if (haunts && situation.places!.some((p) => haunts.includes(p)))
      weight *= T.placeWeight;
  }
  // Spec 021 stage 3: what was lost can be found again.
  if (when.lost) weight *= T.markWeight;
  if (when.captive) weight *= T.defeat?.rescueWeight ?? 1;
  // Spec 021 stage 4: an affliction brings its own scenes.
  if (when.affliction) weight *= T.markWeight;
  // Spec 020 stage 5: what the company left behind comes back first.
  return marks ? weight * markWeight(situation) : weight;
};

export const weightedPick = <T>(
  random: Random,
  items: readonly T[],
  weight: (item: T) => number,
) => {
  // Each weight once (the same sums, in the same order, as weighing twice).
  const weights = items.map(weight);
  const total = weights.reduce((s, w) => s + w, 0);
  let roll = random.next() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
};

const STAGES: Stage[] = ['opening', 'middle', 'twist', 'climax'];

/** Situations the arc draws by itself. */
const drawable = (s: Situation) =>
  s.kind !== 'town' && s.kind !== 'errand' && !s.camp;

/**
 * Situations per stage, climaxes apart, in content order. Built on first use: this module and `campaign.ts` import
 * each other, so nothing from there may run while the modules load.
 */
let byStage: Record<Stage, { climax: Situation[]; other: Situation[] }>;
const byStageOf = () => (byStage ??= buildByStage());
const buildByStage = () =>
  Object.fromEntries(
    STAGES.map((stage) => {
      // Town situations only start in their buildings (stage 3), errands when leaving a town (stage 4).
      const at = CAMPAIGN.situations.filter(
        (s) => s.stages.includes(stage) && drawable(s),
      );
      return [
        stage,
        {
          // Villain bosses come with their villain, never at random.
          climax: at.filter((s) => s.kind === 'climax'),
          other: at.filter((s) => !isClimax(s)),
        },
      ];
    }),
  ) as Record<Stage, { climax: Situation[]; other: Situation[] }>;

/**
 * The stage's situations that fit a place, a rules level and an act, in content order (cached: these never change).
 * `place` undefined keeps every place.
 */
/** A situation drawn in arcs of these rules: not before its `since`, not from its `until` (spec 022 stage 2). */
export const inRules = (s: Situation, rules: number) =>
  (s.since ?? 0) <= rules && (s.until === undefined || rules < s.until);

type Pool = {
  situations: Situation[];
  /** Ids, read in one place: situations have many shapes, so reading `s.id` in the loop is slow. */
  ids: string[];
  /** Scenes without any condition: only a free member is needed. */
  plain: boolean[];
};
const POOLS = new Map<string, Pool>();
const poolFor = (
  stage: Stage,
  climax: boolean,
  place: string | undefined,
  rules: number,
  act: string | undefined,
): Pool => {
  const key = `${stage}|${climax}|${place}|${rules}|${act}`;
  let pool = POOLS.get(key);
  if (!pool) {
    const situations = byStageOf()[stage][climax ? 'climax' : 'other'].filter(
      (s) =>
        // Spec 023: personal quest scenes have a draw of their own (`drawQuest`).
        !s.when?.thread &&
        (!place || !s.places || s.places.includes(place as PlaceKind)) &&
        inRules(s, rules) &&
        (!act || actsOf(s).includes(act as Act)),
    );
    pool = {
      situations,
      ids: situations.map((s) => s.id),
      plain: situations.map(isPlain),
    };
    POOLS.set(key, pool);
  }
  return pool;
};

/** Bosses that roam the roads (stage 4). */
/** Roaming bosses (built on first use, like `byStageOf`). */
let roaming: Situation[];
const roamingBosses = () =>
  (roaming ??= CAMPAIGN.situations.filter(
    (s) => s.kind === 'boss' && !isClimax(s),
  ));

/** The arc's climax is its villain's boss fight, half the time (`${seed}:arc:${n}:boss`). */
export const villainBossOf = (campaign: Campaign, arc: number) => {
  const villain = CAMPAIGN.villains.find(
    (v) => v.id === arcOf(campaign, arc).villainId,
  );
  if (!villain?.bossId) return undefined;
  const drawn =
    createRandom(`${campaign.seed}:arc:${arc}:boss`).next() <
    T.bossClimaxChance;
  return drawn ? situationOf(villain.bossId) : undefined;
};

/** The next situation of the arc, by weight among those whose stage and conditions hold. */
/** Spec 023 stage 1: the personal quest scenes, drawn apart from the others. */
const QUEST_SCENES = CAMPAIGN.situations.filter((s) => s.when?.thread);

/**
 * Spec 023 stage 1 (research R2): before an ordinary scene, a member's quest may take the evening, more likely the
 * longer it has slept (graded, own streams `${seed}:quest:${arc}:${situations}`); the hunt's own draws stay as they
 * were. The member whose quest slept longest gets it; a scene they already lived weighs less.
 */
const drawQuest = (state: CampaignState, campaign: Campaign) => {
  if (!hasThreads(campaign, state.arc)) return false;
  const key = `${campaign.seed}:quest:${state.arc}:${state.situations}`;
  const spaced = hasPlaytestFixes(campaign, state.arc);
  const everyone = freeMembers(state);
  // The draw's chance only grows with the longest sleep, and the members a scene fits are free members: when the same
  // draw over everyone free says no, it says no for them too (replays draw here before every scene).
  if (!questDrawn(state, everyone, key, spaced)) return false;
  const rules = rulesOf(campaign, state.arc);
  const free = everyone.length;
  const scenes = QUEST_SCENES.filter(
    (s) => inRules(s, rules) && fits(state, campaign, s, free),
  );
  if (!scenes.length) return false;
  // Who each scene could name, worked out once.
  const fitting = scenes.map((s) => fittingMembers(state, campaign, s));
  const members = [...new Set(fitting.flat())];
  if (!questDrawn(state, members, key, spaced)) return false;
  const member = longestAsleep(state, members)[0];
  const told = threadOf(state, member)?.told ?? [];
  const mine = scenes.filter((_, i) => fitting[i].includes(member));
  const random = createRandom(`${key}:scene`);
  // Rules 31: a scene someone else lived in this arc weighs less too.
  const heard = (s: Situation) => spaced && state.told[s.id] === state.arc;
  const situation = weightedPick(
    random,
    mine,
    (s) =>
      (s.weight ?? 1) * (told.includes(s.id) ? 0.3 : 1) * (heard(s) ? 0.3 : 1),
  );
  if (spaced) state.questAt = state.situations;
  startSituation(state, campaign, situation, random, false, member);
  return true;
};

export const drawSituation = (state: CampaignState, campaign: Campaign) => {
  const random = createRandom(
    `${campaign.seed}:draw:${state.arc}:${state.turn}`,
  );
  const stage = stageAt(state, campaign.seed);
  if (stage !== 'climax' && state.turn > 0 && drawQuest(state, campaign))
    return;
  // The twist is drawn once.
  if (stage === 'twist' && state.pace) state.twistDue = false;
  const climax = stage === 'climax';
  const free = freeMembers(state).length;
  // Spec 024 (rules ≥ 28): the rival company may have reached the lair first; too late, there is no confrontation.
  if (climax && rivalAtLair(state, campaign)) return;
  // Spec 020: newer scenes never reach older arcs; with acts, a scene keeps to its acts.
  const rules = rulesOf(campaign, state.arc);
  const known = (s: Situation) => inRules(s, rules);
  // Place, rules and act come from a cached pool; only what changes with the state is checked here.
  const byStage = (wanted: Stage, placed: boolean) => {
    const { situations, ids, plain } = poolFor(
      wanted,
      climax,
      placed ? state.place.kind : undefined,
      rules,
      state.act,
    );
    const fitting: Situation[] = [];
    for (let i = 0; i < situations.length; i++) {
      if (state.told[ids[i]] === state.arc) continue;
      if (plain[i] ? free > 0 : fits(state, campaign, situations[i], free)) {
        fitting.push(situations[i]);
      }
    }
    return fitting;
  };
  const pick = () => {
    // The place first (R8), then any place: the arc never gets stuck.
    let pool = byStage(stage, true);
    if (!pool.length && !climax) pool = byStage('middle', true);
    if (!pool.length) pool = byStage(stage, false);
    if (!pool.length && !climax) pool = byStage('middle', false);
    if (!pool.length) {
      pool = CAMPAIGN.situations.filter(
        (s) =>
          drawable(s) &&
          known(s) &&
          s.kind !== 'boss' &&
          (s.kind === 'climax') === climax &&
          !s.when?.thread &&
          fits(state, campaign, s),
      );
    }
    // Never stuck: a party situation without conditions always fits.
    if (!pool.length) {
      pool = CAMPAIGN.situations.filter(
        (s) =>
          drawable(s) &&
          s.kind !== 'boss' &&
          known(s) &&
          (s.kind === 'climax') === climax &&
          s.scope === 'party' &&
          !s.when,
      );
    }
    return (
      (climax && state.rivalLair?.outcome === 'won' && RIVAL_PRIZE) ||
      (climax && villainBossOf(campaign, state.arc)) ||
      weightedPick(random, pool, weigher(state, campaign))
    );
  };
  // `castFit` answers once per set of conditions while the pool is checked and weighed.
  const situation = withCastMemo(pick);
  // Spec 021 stage 6: an adversary with a lair in a town waits for the company there, in one of its districts.
  if (climax) goToLair(state, campaign);
  // Reaching the climax before the villain's plan has moved is rewarded (R7).
  if (climax && state.villainStage === 0) {
    const ctx = contextFor(state, campaign, 'swift');
    applyEffect(ctx, { gold: T.swiftReward.gold });
    applyEffect(ctx, { reputation: T.swiftReward.reputation });
    announce(state, 'swift', ctx.applied);
  }
  startSituation(state, campaign, situation, random);
};

/** Spec 021 stage 6: a town lair (rules ≥ 14), drawn at the confrontation: a town met before, or a new one. */
const goToLair = (state: CampaignState, campaign: Campaign) => {
  if (state.lairTown || !hasHubs(campaign, state.arc)) return;
  const villainId = arcOf(campaign, state.arc).villainId;
  if (CAMPAIGN.villains.find((v) => v.id === villainId)?.lair !== 'town')
    return;
  const random = createRandom(`${campaign.seed}:lair:${state.arc}`);
  const known = state.places.filter((p) => p.kind === 'town');
  const place =
    known.length && random.next() < 0.7
      ? random.pick(known)
      : newPlace(state, random, 'town', rulesOf(campaign, state.arc));
  const districts = townData(place).districts ?? [];
  const district = districts.length ? random.pick(districts).id : undefined;
  state.lairTown = { place, ...(district && { district }) };
  state.town = undefined;
  visit(state, place);
  announce(state, 'lair-town', [], undefined, undefined, {
    place,
    ...(district && { district }),
  });
};

/** Spec 021 stage 6: the lair's town takes the confrontation's outcome to heart. */
/** Spec 024 (rules ≥ 28): the last fight when the rival company beat the adversary (never drawn otherwise). */
const RIVAL_PRIZE = CAMPAIGN.situations.find((s) => s.id === 'rv-prize');

/**
 * Spec 024 (rules ≥ 28, research R9): when the confrontation begins with the rival company ahead (never in the hidden
 * hand's last arc), what the company finds: the rivals broken by the adversary (who is worn; a clue on them, maybe), a
 * standoff (worn, the rivals behind), the rivals' victory (the last fight is against them) or nothing left to do: too
 * late, the arc ends. Returns whether the arc ended.
 */
const rivalAtLair = (state: CampaignState, campaign: Campaign) => {
  if (
    !hasRivalEndings(state) ||
    state.rivalLair ||
    isFinalArc(campaign, state.arc)
  )
    return false;
  const lair = drawLair(
    campaign,
    state,
    !!villainAt(campaign, state.arc)?.bossId,
  );
  if (!lair) return false;
  state.rivalLair = lair;
  const rival = state.marks.rivals.at(-1)!;
  const ctx = contextFor(state, campaign, 'rival');
  // Rules ≥ 30: some of the broken rivals may be held alive in the lair.
  const held = lair.outcome === 'beaten' && heldAtLair(campaign, state);
  if (held) rival.held = state.arc;
  if (lair.outcome === 'beaten' || lair.outcome === 'standoff') {
    rival.fortune = lair.outcome === 'beaten' ? 'fallen' : 'behind';
    ctx.applied.push({
      kind: 'rival',
      rival: rival.id,
      fortune: rival.fortune,
    });
  }
  // On the broken rivals, or from those who fell back bloodied (half as often), something learned about the adversary.
  if (
    (lair.outcome === 'beaten' || lair.outcome === 'standoff') &&
    createRandom(`${campaign.seed}:rival:lair:${state.arc}:clue`).next() <
      T.rivals!.lair!.clue * (lair.outcome === 'beaten' ? 1 : 0.5)
  ) {
    const clue = revealClue(campaign, state, 'weakness');
    if (clue) ctx.applied.push({ kind: 'clue', clue });
  }
  if (lair.outcome === 'late') {
    rival.fame = (rival.fame ?? 0) + 1;
    applyEffect(ctx, { reputation: -1 });
  }
  const line = held
    ? 'rival-lair-held'
    : lair.outcome === 'won' && lair.fate === 'escaped'
      ? 'rival-lair-fled'
      : (`rival-lair-${lair.outcome}` as const);
  announce(state, line, ctx.applied, undefined, undefined, { rival: rival.id });
  if (lair.outcome !== 'late') return false;
  state.situation = undefined;
  state.endings[state.arc] = 'late';
  closeArc(state, campaign, 'late', lair.fate);
  state.pending = arcEndDecision('late');
  return true;
};

/** The fight against the rival company: won, a bitter victory (the adversary fell to others); lost, forestalled. */
export const prizeEnd = (
  ending: ArcEnding,
  fate: VillainFate = 'fallen',
): { ending: ArcEnding; fate: VillainFate } =>
  ending === 'victory' || ending === 'bittersweet'
    ? { ending: 'bittersweet', fate }
    : { ending: 'forestalled', fate };

/** Spec 024: a confrontation with the adversary (not the fight against the rival company that beat it). */
export const facesAdversary = (situation: Situation) =>
  isClimax(situation) && !situation.rivalFight;

/**
 * Spec 021 stage 2: a confrontation is fought as a duel from rules 7; spec 024: never the fight against the rival
 * company (a scene of its own, whose foes are many).
 */
export const isDuel = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
) =>
  hasDuel(campaign, state.arc) && isClimax(situation) && !situation.rivalFight;

/** After the fight against the rival company: beaten, or richer in fame. */
export const prizeSettled = (ctx: Context, ending: ArcEnding) => {
  const { state } = ctx;
  const lair = state.rivalLair;
  if (lair?.outcome !== 'won') return;
  const rival = state.marks.rivals.findLast((r) => r.id === lair.rival);
  if (!rival) return;
  if (ending === 'forestalled') rival.fame = (rival.fame ?? 0) + 1;
  else {
    rival.fortune = 'beaten';
    ctx.applied.push({ kind: 'rival', rival: rival.id, fortune: 'beaten' });
  }
};

/**
 * Rules ≥ 30: rivals held at the lair go free when the company wins (they owe it their lives), and stay in chains when
 * it does not.
 */
export const captivesSettled = (ctx: Context, ending: ArcEnding) => {
  const { state } = ctx;
  const rival = state.marks.rivals.find((r) => r.held === state.arc);
  if (!rival) return;
  delete rival.held;
  const won = ending === 'victory' || ending === 'bittersweet';
  if (won) rival.freed = state.arc;
  else rival.lost = true;
  ctx.announced.push([
    won ? 'rival-freed' : 'rival-captives-lost',
    undefined,
    { rival: rival.id },
  ]);
};

/**
 * Spec 024 (rules ≥ 28): a rival company that got there first, or took the prize, is praised in the towns of later
 * arcs: told at most once an arc, more likely the more fame it has (never certain).
 */
export const hailRivals = (state: CampaignState, campaign: Campaign) => {
  if (!hasRivalEndings(state) || state.told['rival-hailed'] === state.arc)
    return;
  const rival = state.marks.rivals.findLast(
    (r) => (r.fame ?? 0) > 0 && !outOfRace(r.fortune) && r.arc < state.arc,
  );
  if (!rival) return;
  const chance = 1 - T.rivals!.lair!.hailed ** (rival.fame ?? 0);
  if (
    createRandom(`${campaign.seed}:rival:hailed:${state.index}`).next() >=
    chance
  )
    return;
  state.told['rival-hailed'] = state.arc;
  announce(state, 'rival-hailed', [], undefined, undefined, {
    rival: rival.id,
  });
};

export const lairTownReacts = (ctx: Context, ending: ArcEnding) => {
  const { state } = ctx;
  const lair = state.lairTown;
  if (!lair || !samePlace(state.place, lair.place)) return;
  const won = ending === 'victory' || ending === 'bittersweet';
  const by = HUB().lairStanding * (won ? 1 : -1);
  applyEffect(ctx, { standing: by });
  announce(
    state,
    won ? 'lair-town-won' : 'lair-town-lost',
    [],
    undefined,
    undefined,
    {
      place: lair.place,
    },
  );
};

/** The sky over a scene (spec 020 stage 3): none in towns, on errands, or in arcs begun before rules 3. */
const skyFor = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  inTown = false,
) =>
  inTown || situation.kind === 'town' || situation.kind === 'errand'
    ? undefined
    : skyOf(campaign, state.arc, state.turn, seasonOf(campaign, state.day));

/** A situation begins: who it names, and its first decision. */
export const startSituation = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  random: Random,
  inTown = false,
  /** Errands (stage 4): the member sent on it. */
  forced?: string,
) => {
  const fitting = forced
    ? [forced]
    : fittingMembers(state, campaign, situation);
  const oldest = Math.min(
    ...fitting.map((id) => state.members[id].lastFeatured),
  );
  const actor =
    situation.scope === 'personal'
      ? random.pick(
          fitting.filter((id) => state.members[id].lastFeatured === oldest),
        )
      : undefined;
  const others = freeMembers(state).filter((id) => id !== actor);
  // A recruit scene's other is the newcomer (stage 4).
  const recruit = situation.when?.recruit
    ? recruitFor(state, campaign, situation.when.recruit)?.id
    : undefined;
  if (recruit) state.offered.push(recruit);
  // Spec 022 stage 4: a rescue names the captive, the longest held first.
  const captive = situation.when?.captive ? captivesOf(state)[0] : undefined;
  const other =
    recruit ?? captive ?? (others.length ? random.pick(others) : undefined);
  // Spec 020 stage 4: a rescue names the hostage; a lieutenant scene the first lieutenant still free.
  const cast =
    situation.when?.move === 'hostage'
      ? state.hostage
      : castFit(state, campaign, situation)?.id;
  if (cast) state.lastSeen[cast] = state.index;
  const lieutenant = situation.when?.lieutenant
    ? freeLieutenant(campaign, state)
    : undefined;
  // Spec 020 stage 5: the person, rival company and omen the scene names.
  const marked = sceneMarks(state, campaign, situation, cast);
  if (marked.omen) foretold(state, marked.omen);
  if (situation.kind === 'boss') announce(state, 'boss');
  if (actor) state.members[actor].lastFeatured = state.index;
  state.told[situation.id] = state.arc;
  // The rumour has led here: it is spent.
  const rumour = situation.when?.rumour;
  if (rumour) state.rumours = state.rumours.filter((r) => r !== rumour);
  const sky = skyFor(state, campaign, situation, inTown);
  // Spec 023 stage 1: a scene of a personal quest names its figure and its member's own aim, past or weakness.
  const thread =
    actor && situation.when?.thread ? threadOf(state, actor) : undefined;
  if (thread) thread.told = [...(thread.told ?? []), situation.id];
  const quest: QuestRef | undefined = thread && {
    member: actor!,
    kind: thread.kind,
    motif: thread.motif,
    ...(thread.ref && { ref: thread.ref }),
    figure: thread.figure,
  };
  state.situation = {
    id: situation.id,
    node: situation.start,
    ...(actor && { actor }),
    ...(other && { other }),
    ...(inTown && { inTown }),
    ...(cast && { cast }),
    ...(lieutenant && { lieutenant }),
    ...(situation.kind === 'boss' && { pressure: 0, out: [] }),
    ...(sky && { sky }),
    ...(quest && { quest }),
    ...marked,
    ...townNames(state, campaign, situation, random),
  };
  // Spec 022 stage 2: the other person in a conversation starts from their attitude, or a stranger's humour.
  if (situation.talk && hasTalk(campaign, state.arc)) {
    const mood = openingMood(
      campaign,
      state,
      cast,
      townTalkLean(campaign, state, situation),
    );
    state.situation.mood = mood;
    state.situation.moodFrom = mood;
  }
  state.pending = situationDecision(state, campaign);
};

/** Spec 022 stage 3: how the town sees the company, for a conversation held there (0 elsewhere and before). */
const townTalkLean = (
  campaign: Campaign,
  state: CampaignState,
  situation: Situation,
) => {
  if (!hasTownTalk(campaign, state.arc) || !isTownTalk(situation)) return 0;
  const who = townTalkRegard(situation, state.situation?.faction);
  if ('faction' in who) return regardValue(state, factionKey(who.faction));
  if ('ruler' in who) {
    const key = state.situation?.ruler;
    return key ? regardValue(state, key) : 0;
  }
  const place = state.town?.place ?? state.place;
  return place.kind === 'town' ? townRegard(state, place) : 0;
};

/** The omen of a scene comes true (spec 020 stage 5): the narrator recalls it. */
const foretold = (state: CampaignState, omen: string) => {
  const done = fulfilOmen(state, omen);
  if (done)
    announce(state, 'omen-fulfilled', [done], undefined, undefined, { omen });
};

/** Starts a given situation now (tests and later stages: towns, rumours). */
export const beginSituation = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  actor?: string,
  /** Spec 021 stage 5: begun in a town (street scenes): the company comes back to it after. */
  inTown = false,
) => {
  const situation = situationOf(id);
  if (!situation) return;
  const others = freeMembers(state).filter((m) => m !== actor);
  state.told[id] = state.arc;
  const rumour = situation.when?.rumour;
  if (rumour) state.rumours = state.rumours.filter((r) => r !== rumour);
  // A recruit scene names its newcomer (stage 4).
  const recruit = situation.when?.recruit
    ? recruitFor(state, campaign, situation.when.recruit)?.id
    : undefined;
  if (recruit) state.offered.push(recruit);
  const captive = situation.when?.captive ? captivesOf(state)[0] : undefined;
  const other = recruit ?? captive ?? others[0];
  const cast = castFit(state, campaign, situation)?.id;
  if (cast) state.lastSeen[cast] = state.index;
  const marked = sceneMarks(state, campaign, situation, cast);
  if (marked.omen) foretold(state, marked.omen);
  const sky = skyFor(state, campaign, situation);
  state.situation = {
    id,
    node: situation.start,
    ...(actor && { actor }),
    ...(other && { other }),
    ...(inTown && { inTown }),
    ...(cast && { cast }),
    ...(situation.kind === 'boss' && { pressure: 0, out: [] }),
    ...(sky && { sky }),
    ...marked,
    ...townNames(
      state,
      campaign,
      situation,
      createRandom(`${campaign.seed}:town:${state.index}`),
    ),
  };
  state.pending = situationDecision(state, campaign);
};

/** Spec 021 stage 5: the faction and ruler a town scene names (rules ≥ 11). */
const townNames = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  random: Random,
): { faction?: string; ruler?: string } => {
  if (situation.kind !== 'town' || !hasLivingTowns(campaign, state.arc)) {
    return {};
  }
  const place = state.town?.place ?? state.place;
  const kind = situation.when?.townFaction;
  const faction = kind ? factionIn(place, kind, random) : undefined;
  const ruler = rulerKeyHere(campaign, state);
  return { ...(faction && { faction }), ...(ruler && { ruler }) };
};

/** A new place of a kind, its name not yet used (research R8). */
export const newPlace = (
  state: CampaignState,
  random: Random,
  kind: PlaceKind,
  rules: number,
): Place => {
  const count = CAMPAIGN.places[kind].names;
  const used = new Set(
    state.places.filter((p) => p.kind === kind).map((p) => p.name),
  );
  // Spec 021 stage 6: places added later (hamlets, the capital) only reach new arcs (research R9).
  const names = Array.from({ length: count }, (_, i) => i).filter(
    (i) => kind !== 'town' || (CAMPAIGN.towns[i]?.since ?? 0) <= rules,
  );
  const fresh = names.filter((n) => !used.has(n));
  return { kind, name: random.pick(fresh.length ? fresh : names) };
};

export const samePlace = (a: Place, b: Place) =>
  a.kind === b.kind && a.name === b.name;

export const visit = (state: CampaignState, place: Place) => {
  state.place = place;
  state.trail.push({ place, arc: state.arc });
  if (!state.places.some((p) => samePlace(p, place))) state.places.push(place);
};

/** Rules ≥ 26: the scenes a rumour leads to. */
const rumourScenes = (rumour: string, rules: number) =>
  CAMPAIGN.situations.filter(
    (s) => s.when?.rumour === rumour && inRules(s, rules),
  );

/**
 * Rules ≥ 26 (maintainer feedback): a rumour heard leads somewhere the roads will then show: a known place of the
 * kind its scene is found in, or a new one (`${seed}:rumour:place:<rumour>:<index>`). Rumours found anywhere lead
 * nowhere in particular.
 */
export const placeRumour = (
  state: CampaignState,
  campaign: Campaign,
  rumour: string,
) => {
  if (!hasLeadingRumours(campaign, state.arc)) return;
  const rules = rulesOf(campaign, state.arc);
  const kinds = [
    ...new Set(rumourScenes(rumour, rules).flatMap((s) => s.places ?? [])),
  ].filter((k) => k !== 'town');
  if (!kinds.length) return;
  const random = createRandom(
    `${campaign.seed}:rumour:place:${rumour}:${state.index}`,
  );
  const known = state.places.filter(
    (p) =>
      (kinds as PlaceKind[]).includes(p.kind) && !samePlace(p, state.place),
  );
  const place =
    known.length && random.next() < 0.5
      ? random.pick(known)
      : newPlace(state, random, random.pick(kinds), rules);
  (state.rumourPlaces ??= {})[rumour] = place;
};

/** Rules ≥ 26: the rumour the roads point to (the oldest one heard whose place is elsewhere). */
export const leadingRumour = (state: CampaignState, campaign: Campaign) =>
  hasLeadingRumours(campaign, state.arc)
    ? state.rumours.find((r) => {
        const place = state.rumourPlaces?.[r];
        return !!place && !samePlace(place, state.place);
      })
    : undefined;

/**
 * Rules ≥ 26: the company reached the place a rumour spoke of: its scene, most likely (`tuning.rumours.follow`,
 * `${seed}:rumour:follow:<index>`), else the narrator says it led nowhere and the road goes on.
 */
export const followRumour = (
  state: CampaignState,
  campaign: Campaign,
  rumour: string,
) => {
  const rules = rulesOf(campaign, state.arc);
  if (state.rumourPlaces) delete state.rumourPlaces[rumour];
  const scenes = rumourScenes(rumour, rules).filter(
    (s) =>
      (!s.places || s.places.includes(state.place.kind)) &&
      fits(state, campaign, s),
  );
  const random = createRandom(`${campaign.seed}:rumour:follow:${state.index}`);
  if (
    scenes.length &&
    random.next() < (CAMPAIGN.tuning.rumours?.follow ?? 0.85)
  ) {
    beginSituation(state, campaign, random.pick(scenes).id);
    return true;
  }
  state.rumours = state.rumours.filter((r) => r !== rumour);
  announce(state, 'rumour-cold', [], undefined, undefined, { rumour });
  return false;
};

export const beginArc = (
  state: CampaignState,
  campaign: Campaign,
  arc: number,
) => {
  state.arc = arc;
  state.turn = 0;
  state.length = arcPlan(campaign.seed, arc).length;
  state.log = [];
  state.situation = undefined;
  // Between two arcs, weeks pass: the company rests, eats and restocks (R7).
  if (arc > 0) state.day += T.arcGapDays;
  for (const id of state.order) {
    const m = state.members[id];
    m.fatigue = 0;
    m.hunger = 0;
    // Those sent away are back (stage 4).
    if (m.status === 'away') {
      m.status = 'free';
      delete m.awayUntil;
    }
  }
  state.used = {};
  state.errand = undefined;
  // The arc's side characters (stage 5).
  for (const c of castOf(campaign, arc)) {
    state.attitudes[c.id] ??= startAttitudeOf(c.role, rulesOf(campaign, arc));
  }
  state.supplies = Math.max(
    state.supplies,
    T.restockDays * freeMembers(state).length,
  );
  state.arcDay = state.day;
  state.villainBonus = 0;
  state.villainStage = 0;
  // Spec 020: arcs begun with the plot open on the lead.
  state.act = rulesOf(campaign, arc) >= 1 ? 'lead' : undefined;
  state.actStart = state.index;
  state.vigil = undefined;
  // Stage 2: a new arc, new clues to find.
  state.clues = [];
  state.leads = undefined;
  state.prepared = 0;
  // Spec 021 stage 1: no drawn length: the arc's pace decides when it ends.
  // Graded rules (rules ≥ 12): no threshold the player can feel.
  const graded = hasGradedRules(campaign, arc);
  if (graded) state.graded = true;
  else delete state.graded;
  if (rulesOf(campaign, arc) >= 13) state.rules = rulesOf(campaign, arc);
  else delete state.rules;
  // Spec 023 stage 1: every member has a personal quest from now on.
  if (hasThreads(campaign, arc))
    startThreads(state, campaign, (id) => characterOf(campaign, id));
  if (hasPace(campaign, arc)) {
    state.pace = startPace(
      graded
        ? (jittered(
            `${campaign.seed}:schemeAt:${arc}`,
            CAMPAIGN.tuning.pace.schemeAt,
            G().schemeJitter,
          ) as [number, number, number])
        : undefined,
    );
  } else delete state.pace;
  delete state.twistDue;
  state.studied = [];
  state.seen = [];
  // Stage 4: the adversary's moves are this arc's.
  state.moves = [];
  delete state.hostage;
  delete state.closedTown;
  delete state.lairTown;
  delete state.rivalLair;
  const random = createRandom(`${campaign.seed}:place:${arc}`);
  const hooked = arc === 0 ? arcOf(campaign, 0).placeId : undefined;
  const kind =
    (hooked && CAMPAIGN.hookPlaces[hooked]) || random.pick(PLACE_KINDS);
  visit(state, newPlace(state, random, kind, rulesOf(campaign, arc)));
  // Spec 020 stage 4: an adversary who got away comes back, and the company remembers where.
  const villainId = arcOf(campaign, arc).villainId;
  if (hasAdversary(campaign, arc) && state.foes[villainId] === 'escaped') {
    const before = campaign.arcs.findLastIndex(
      (a, i) => i < arc && a.villainId === villainId,
    );
    const where = state.trail.findLast((stop) => stop.arc === before)?.place;
    announce(state, 'returning', [], undefined, undefined, {
      ...(where && { place: where }),
    });
  }
  // Spec 023 stage 3: the last arc, against the hand itself.
  if (hasHand(campaign, arc) && isFinalArc(campaign, arc)) {
    announce(state, 'hand-final');
  }
  // Rules ≥ 30: a spared rival is back on the road; a famous rival company may be in front again.
  if (hasRivalSequels(state)) {
    for (const c of castOf(campaign, arc))
      if (!c.id.startsWith(`c${arc}-`))
        announce(state, 'rival-returns', [], undefined, c.id);
    const back = rivalBack(state, campaign);
    if (back)
      announce(
        state,
        'rival-back-ahead',
        [{ kind: 'rival', rival: back.id, fortune: 'ahead' }],
        undefined,
        undefined,
        { rival: back.id },
      );
  }
  // Spec 023 stage 2: between two arcs, two members may talk by the fire before the road begins.
  const camp = arc > 0 ? campFor(state, campaign, 'arc') : undefined;
  if (camp) {
    startCamp(state, campaign, camp, {});
    return;
  }
  drawSituation(state, campaign);
};

/** The arc's villain and goal (drawn again if the stored arc is missing). */
export const arcOf = (campaign: Campaign, n: number): Arc =>
  campaign.arcs[n] ?? drawArc(campaign.seed, n, campaign.arcs.slice(0, n));
