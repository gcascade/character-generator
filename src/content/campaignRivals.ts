/**
 * Spec 024 stage 1 (rules ≥ 27, research R1–R6): rivals that grow out of the story. Nobody is shown as a rival when
 * first met: an arc's rival slot is a plain stranger or a hidden rival, unmasked by a scene. A side character the
 * company wrongs keeps a hidden grievance; after each outcome a graded draw may turn them into a rival, and kindness
 * may win them back. The rival company is glimpsed before it is met, and its lead moves with the company's luck.
 * Everything here is replayed, never stored, and never shown as a number.
 */
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  CastFate,
  CastMember,
  CastRole,
  RivalFortune,
  RivalLair,
  RivalLairOutcome,
  Rivalry,
  RivalryWhy,
  Situation,
} from '@Types/campaign';

import { CAMPAIGN } from './data';
import { createRandom } from './random';
import { happens } from './campaignGrades';

const T = () => CAMPAIGN.tuning.rivals!;

/** Rules ≥ 27: whether this state's arc plays story rivals. */
export const hasStoryRivals = (state: Pick<CampaignState, 'rules'>) =>
  (state.rules ?? 0) >= 27;

/** Whether an arc of that rules version draws hidden rivals and strangers instead of open rivals. */
export const castRulesRivals = (rules: number) => rules >= 27;

/**
 * Rules ≥ 27: each rival slot of a new arc is a hidden rival (stored as `rival`, shown as a stranger until revealed)
 * with chance `hidden`, else a plain stranger. Occupations stay those drawn for the slot.
 */
export const storyCast = (
  seed: string,
  arc: number,
  cast: CastMember[],
): CastMember[] =>
  cast.map((c, i) => {
    if (c.role !== 'rival') return c;
    const hidden =
      createRandom(`${seed}:cast:${arc}:hidden:${i}`).next() < T().hidden;
    return hidden ? c : { ...c, role: 'stranger' };
  });

const rivalsOf = (state: CampaignState) =>
  (state.rivals ??= { grievances: {}, rivalries: {} });

/** The side character's rivalry, while it lasts. */
export const rivalryOf = (
  state: CampaignState,
  id: string,
): Rivalry | undefined => {
  const rivalry = state.rivals?.rivalries[id];
  return rivalry && rivalry.ended === undefined ? rivalry : undefined;
};

const unmasked = (state: CampaignState, id: string) =>
  state.revealed.includes(`cast:${id}`);

/** A hidden rival not unmasked yet (rules ≥ 27). */
export const isHiddenRival = (state: CampaignState, c: CastMember) =>
  hasStoryRivals(state) && c.role === 'rival' && !unmasked(state, c.id);

/**
 * The role a side character plays now: under older rules the stored one; under rules ≥ 27 a hidden rival passes for a
 * stranger until unmasked, and anyone (but a traitor) who turned rival plays the rival while it lasts.
 */
export const roleOf = (state: CampaignState, c: CastMember): CastRole => {
  if (!hasStoryRivals(state)) return c.role;
  // Rules ≥ 28: a traitor turned works for the company.
  if (c.role === 'traitor')
    return castFateOf(state, c.id) === 'turned' ? 'ally' : 'traitor';
  if (c.role === 'rival') return unmasked(state, c.id) ? 'rival' : 'stranger';
  return rivalryOf(state, c.id) ? 'rival' : c.role;
};

/** The attitude a side character starts an arc with (hidden rivals look like anyone else under rules ≥ 27). */
export const startAttitudeOf = (role: CastRole, rules: number) =>
  role === 'ally' || role === 'traitor'
    ? 1
    : role === 'rival' && !castRulesRivals(rules)
      ? -1
      : 0;

const WEIGHTS = (): Record<RivalryWhy, number> => ({
  hostile: T().grievance.hostile,
  debt: T().grievance.debt,
  affront: 1,
  race: 1,
  promise: 1,
  hidden: 0,
});

/** What an outcome added to grievances, by side character and reason (attitude drops, broken debts, grievances). */
const grievancesFrom = (
  applied: AppliedEffect[],
  scene: { cast?: string; grievances: { why: RivalryWhy; by: number }[] },
) => {
  const added = new Map<string, Map<RivalryWhy, number>>();
  const add = (id: string, why: RivalryWhy, by: number) => {
    const reasons = added.get(id) ?? new Map<RivalryWhy, number>();
    reasons.set(why, (reasons.get(why) ?? 0) + by * WEIGHTS()[why]);
    added.set(id, reasons);
  };
  for (const effect of applied) {
    if (effect.kind === 'attitude' && effect.by < 0)
      add(effect.cast, 'hostile', -effect.by);
    if (
      effect.kind === 'debt' &&
      effect.state === 'broken' &&
      effect.creditor.startsWith('cast:')
    )
      add(effect.creditor.slice(5), 'debt', 1);
  }
  if (scene.cast)
    for (const { why, by } of scene.grievances) add(scene.cast, why, by);
  return added;
};

/**
 * After an outcome (rules ≥ 27): grievances grow, then each side character of the arc with one may turn rival (a
 * graded draw on all they hold, allies a little less, traitors never); a rival warmed up may be won back. Returns the
 * side characters who turned (to be told) and those won back.
 */
export const noteRivals = (
  state: CampaignState,
  campaign: Campaign,
  cast: CastMember[],
  applied: AppliedEffect[],
  scene: { cast?: string; grievances: { why: RivalryWhy; by: number }[] },
): { turned: { cast: string; why: RivalryWhy }[]; won: string[] } => {
  const turned: { cast: string; why: RivalryWhy }[] = [];
  const won: string[] = [];
  if (!hasStoryRivals(state)) return { turned, won };
  // Most outcomes move nobody's feelings: nothing can grow or ease (replays pass here after every outcome).
  if (
    !scene.grievances.length &&
    !applied.some((e) => e.kind === 'attitude' || e.kind === 'debt')
  )
    return { turned, won };
  const rivals = rivalsOf(state);
  const added = grievancesFrom(applied, scene);
  for (const c of cast) {
    if (c.role === 'traitor') continue;
    const more = added.get(c.id);
    if (more) {
      let sum = 0;
      for (const by of more.values()) sum += by;
      rivals.grievances[c.id] = (rivals.grievances[c.id] ?? 0) + sum;
    }
    const grievance = rivals.grievances[c.id] ?? 0;
    const rivalry = rivalryOf(state, c.id);
    // A rival warmed up may let go (never certain).
    if (rivalry && rivalry.why !== 'hidden') {
      const warmed = applied.some(
        (e) => e.kind === 'attitude' && e.cast === c.id && e.by > 0,
      );
      if (
        warmed &&
        happens(
          `${campaign.seed}:rival:won:${state.index}:${c.id}`,
          Math.max(0, state.attitudes[c.id] ?? 0) + 1,
          T().ease,
        )
      ) {
        rivalry.ended = state.index;
        rivals.grievances[c.id] = 0;
        won.push(c.id);
      }
      continue;
    }
    if (rivalry || !more || grievance <= 0 || c.role === 'rival') continue;
    const value = c.role === 'ally' ? grievance * T().allyFactor : grievance;
    if (
      !happens(
        `${campaign.seed}:rivalry:${state.index}:${c.id}`,
        value,
        T().become,
      )
    )
      continue;
    // The reason told is what weighed most this time.
    const why = [...more.entries()].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    rivals.rivalries[c.id] = { why, since: state.index };
    turned.push({ cast: c.id, why });
  }
  return { turned, won };
};

/** A hidden rival unmasked by its scene (rules ≥ 27): told once, a rival from now on. */
export const unmask = (state: CampaignState, id: string) => {
  if (unmasked(state, id)) return false;
  state.revealed.push(`cast:${id}`);
  rivalsOf(state).rivalries[id] = { why: 'hidden', since: state.index };
  return true;
};

const RACE_KINDS = new Set(['journey', 'discovery', 'investigation']);

/**
 * After a rolled scene of the road (journey, discovery, investigation) while a rival company is in the race: a success
 * may put it behind, a failure ahead (criticals weigh double), unless the scene already moved it.
 */
export const raceRival = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  outcome: string,
  applied: AppliedEffect[],
): 'ahead' | 'behind' | undefined => {
  if (!hasStoryRivals(state) || !RACE_KINDS.has(situation.kind)) return;
  const rival = state.marks.rivals.at(-1);
  if (!rival || outOfRace(rival.fortune) || rival.fortune === 'glimpsed')
    return;
  if (applied.some((e) => e.kind === 'rival')) return;
  const good = outcome.endsWith('success');
  const target = good ? 'behind' : 'ahead';
  if (rival.fortune === target) return;
  // Rules ≥ 30: a famous rival company pulls ahead more easily.
  const weight =
    (outcome.startsWith('critical') ? 2 : 1) *
    (target === 'ahead' ? fameFactor(state, rival.fame, 'fameRace') : 1);
  if (
    createRandom(`${campaign.seed}:rival:race:${state.index}`).next() >=
    Math.min(0.95, T().race * weight)
  )
    return;
  rival.fortune = target;
  return target;
};

// --- Rules ≥ 30: what comes after (research R11) --------------------------------------------------------------------

/** Rules ≥ 30: whether this state's arc plays what comes after the rivals' endings. */
export const hasRivalSequels = (state: Pick<CampaignState, 'rules'>) =>
  (state.rules ?? 0) >= 30;

const sequel = () => T().sequel!;

/** How much a rival company's fame weighs (1 under older rules or without fame). */
const fameFactor = (
  state: CampaignState,
  fame = 0,
  key: 'fameRace' | 'fameLair',
) => (hasRivalSequels(state) && fame ? 1 + sequel()[key] * fame : 1);

/** A rival company the company freed in an earlier arc and has not repaid it yet. */
export const gratefulRival = (state: CampaignState) =>
  hasRivalSequels(state)
    ? state.marks.rivals.findLast(
        (r) => r.freed !== undefined && r.freed < state.arc && !r.repaid,
      )
    : undefined;

/**
 * Rules ≥ 30: at the lair, some of the rivals the adversary broke may be held alive (`${seed}:rival:lair:${arc}:held`).
 */
export const heldAtLair = (campaign: Campaign, state: CampaignState) =>
  hasRivalSequels(state) &&
  createRandom(`${campaign.seed}:rival:lair:${state.arc}:held`).next() <
    sequel().held;

/**
 * Rules ≥ 30: at an arc's start, a famous rival company that is not in front may take the lead again (a graded draw on its
 * fame, `${seed}:rival:back:${arc}`). Returns it when it did.
 */
export const rivalBack = (state: CampaignState, campaign: Campaign) => {
  if (!hasRivalSequels(state)) return undefined;
  const rival = state.marks.rivals.at(-1);
  if (
    !rival ||
    !rival.fame ||
    rival.arc >= state.arc ||
    // Only a company met and still in the race, not already in front.
    (rival.fortune !== 'behind' && rival.fortune !== 'met')
  )
    return undefined;
  if (
    !happens(
      `${campaign.seed}:rival:back:${state.arc}`,
      rival.fame,
      sequel().back,
    )
  )
    return undefined;
  rival.fortune = 'ahead';
  return rival;
};

/**
 * Rules ≥ 30, when a new arc is drawn: a rival spared in an earlier arc may cross the company's road again
 * (`${seed}:cast:${arc}:return`), less often each time they came back. They keep their id, their grudge and how they
 * feel about the company. Returns the side characters to add to the arc's cast (none or one).
 */
export const returningCast = (
  campaign: Campaign,
  state: CampaignState,
  arc: number,
): CastMember[] => {
  if ((state.rules ?? 0) < 28) return [];
  const seen = new Map<string, { member: CastMember; arcs: number }>();
  for (const a of campaign.arcs.slice(0, arc))
    for (const c of a.cast ?? []) {
      const known = seen.get(c.id);
      seen.set(c.id, {
        member: known?.member ?? c,
        arcs: (known?.arcs ?? 0) + 1,
      });
    }
  const spared = [...seen.values()].filter(
    ({ member }) =>
      castFateOf(state, member.id) === 'spared' &&
      roleOf(state, member) === 'rival',
  );
  if (!spared.length) return [];
  const random = createRandom(`${campaign.seed}:cast:${arc}:return`);
  const { member, arcs } = spared[random.int(spared.length)];
  const t = sequel();
  return random.next() < t.returns * t.returnFade ** (arcs - 1) ? [member] : [];
};

// --- Rules ≥ 28: the rival company at the lair, showdowns (research R9, R10) ---------------------------------------

/** Rules ≥ 28: whether this state's arc plays the rivals' endings. */
export const hasRivalEndings = (state: Pick<CampaignState, 'rules'>) =>
  (state.rules ?? 0) >= 28;

/** A rival company out of the race: beaten by the company, or broken by an adversary. */
export const outOfRace = (fortune: RivalFortune) =>
  fortune === 'beaten' || fortune === 'fallen';

/** What a showdown left of a side character, if anything. */
export const castFateOf = (state: CampaignState, id: string) =>
  state.rivals?.fates?.[id];

/** A side character the story is done with (dead, or gone from the company's road). */
export const castGone = (state: CampaignState, id: string) => {
  const fate = castFateOf(state, id);
  return fate === 'dead' || fate === 'gone';
};

/**
 * A showdown's end for its side character: dead, spared (they may cross the company's road again), gone, or turned (a
 * traitor offered to turn agrees on a draw, else slips away). A dead or turned rival's grudge ends with them.
 */
export const settleCast = (
  state: CampaignState,
  campaign: Campaign,
  id: string,
  wanted: CastFate,
): CastFate => {
  const fate =
    wanted === 'turned' &&
    createRandom(`${campaign.seed}:rival:turn:${state.index}:${id}`).next() >=
      T().lair!.turn
      ? 'gone'
      : wanted;
  const rivals = rivalsOf(state);
  (rivals.fates ??= {})[id] = fate;
  const rivalry = rivalryOf(state, id);
  if (rivalry && fate !== 'spared') rivalry.ended = state.index;
  return fate;
};

const LAIR_OUTCOMES: RivalLairOutcome[] = ['beaten', 'standoff', 'won', 'late'];

/**
 * When the confrontation begins while the rival company is ahead (`${seed}:rival:lair:${arc}`): broken by the
 * adversary (more often against a boss), a standoff, the rivals' victory (the adversary may have fled wounded) or the
 * company too late (likelier the more it dawdled: each "prepare", each stage of the villain's clock). Never certain.
 */
export const drawLair = (
  campaign: Campaign,
  state: CampaignState,
  boss: boolean,
): RivalLair | undefined => {
  const rival = state.marks.rivals.at(-1);
  if (!rival || rival.fortune !== 'ahead') return undefined;
  const t = T().lair!;
  const dawdled = state.prepared + state.villainStage;
  const weights = LAIR_OUTCOMES.map(
    (o) =>
      t.weights[o] *
      (o === 'late' ? 1 + t.dawdle * dawdled : 1) *
      (o === 'beaten' && boss ? t.boss : 1) *
      (o === 'won' || o === 'late'
        ? fameFactor(state, rival.fame, 'fameLair')
        : 1),
  );
  const random = createRandom(`${campaign.seed}:rival:lair:${state.arc}`);
  let at = random.next() * weights.reduce((a, b) => a + b, 0);
  let outcome = LAIR_OUTCOMES.at(-1)!;
  for (let i = 0; i < LAIR_OUTCOMES.length; i++) {
    at -= weights[i];
    if (at < 0) {
      outcome = LAIR_OUTCOMES[i];
      break;
    }
  }
  const fled = random.next() < t.fled;
  return {
    outcome,
    rival: rival.id,
    ...(outcome === 'won' && { fate: fled ? 'escaped' : 'fallen' }),
    ...(outcome === 'late' && { fate: 'fallen' }),
  };
};
