/**
 * What outcomes do to the campaign: days, food, dire states, effects, failure costs, defeats. Part of `campaign.ts`; no
 * module-level value may call into the cycle.
 */
import type { AilmentId, Skill } from '../types/arena';
import { COMPANY_DIRE, DIRE_FAMILY } from '../types/campaign';
import type {
  Announcement,
  AppliedEffect,
  Campaign,
  CampaignState,
  CostKind,
  Decision,
  DireFamily,
  DireId,
  DireState,
  Effect,
  Entry,
  OptionView,
  Outcome,
  RivalryWhy,
  SceneOption,
  Situation,
  ThreadChange,
  Toll,
  Who,
} from '../types/campaign';
import { hasAdversary } from './campaignAdversary';
import {
  afflictionKind,
  afflictionsOf,
  breakVow,
  easeAffliction,
  fearsOf,
  gainAffliction,
  sceneAffliction,
} from './campaignAfflictions';
import { cluesFor, revealClue } from './campaignClues';
import {
  ITEM_COSTS,
  costKindsOf,
  costStream,
  costWanted,
  failureRun,
  goldLoss,
  gradedCostWanted,
  itemToLose,
  leftAMark,
  unrecovered,
} from './campaignCosts';
import { INJURIES, defeatPlan } from './campaignDefeat';
import { G, drawOf, happens, jittered } from './campaignGrades';
import { applyMark, injure, isMarkEffect, townKey } from './campaignMarks';
import type { MarkEffect } from './campaignMarks';
import {
  hasAfflictions,
  hasCamp,
  hasGradedCosts,
  hasLeadingRumours,
  hasPlaytestFixes,
  hasThreads,
  rulesOf,
} from './campaignPlot';
import { hasRivalEndings, hasStoryRivals, settleCast } from './campaignRivals';
import { remember, rememberClue, rememberLieutenant } from './campaignStory';
import { relicDeed } from './campaignRelics';
import { placeRumour } from './campaignRoad';
import { seasonOf } from './campaignStart';
import { clampMood } from './campaignTalk';
import { moveThread, threadOf, threadSkill } from './campaignThreads';
import { applyRegard, echoStanding, fallRuler } from './campaignTowns';
import { giveHint, handHint } from './campaignVigil';
import { applyArrest, applySneak, forgetUpgrade } from './campaignVisit';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import type { Random } from './random';
import {
  ITEMS,
  NAMES_OTHER,
  SAVING_ITEM,
  T,
  addBond,
  characterOf,
  freeMembers,
  hasDire,
  partsOf,
  passivesOf,
  situationOf,
} from './campaign';

export type Context = {
  state: CampaignState;
  campaign: Campaign;
  actor?: string;
  other?: string;
  /** Stage 5: the scene's side character. */
  cast?: string;
  /** Spec 020 stage 4: the lieutenant a scene names. */
  lieutenant?: string;
  /** Spec 023 stage 1: how the roll went and what it tested (a personal quest's step counts them). */
  outcome?: Outcome;
  skill?: Skill;
  random: Random;
  applied: AppliedEffect[];
  /** Narrator announcements raised while applying (told after the entry), with the member they name. */
  announced: (
    | Announcement
    | [Announcement, string]
    | [Announcement, string | undefined, Partial<Entry>]
  )[];
  /** Spec 024: grievances the scene gave its side character (hidden). */
  grievances?: { why: RivalryWhy; by: number }[];
};

/**
 * Spec 023 stage 1 (research R3–R4): the actor's personal quest moves. Seen through, it leaves a gift (the skill it
 * used most grows, discontent eases, a weakness's fear lets go); betrayed, a mark (discontent, the company's name, the
 * weakness may take hold as an affliction). Nothing in older arcs.
 */
const moveQuest = (ctx: Context, change: ThreadChange) => {
  const { state, campaign, actor } = ctx;
  if (!actor || !hasThreads(campaign, state.arc)) return;
  const done = moveThread(
    state,
    campaign.seed,
    actor,
    change,
    ctx.outcome === 'critical-success',
    ctx.skill,
  );
  const thread = threadOf(state, actor);
  if (!done || !thread) return;
  ctx.applied.push({
    kind: 'thread',
    member: actor,
    thread: thread.kind,
    change: done,
  });
  const tuning = T.threads!;
  const m = state.members[actor];
  if (done === 'resolved') {
    const skill = threadSkill(thread);
    if (skill && m.status === 'free')
      grow(ctx, actor, skill, tuning.gift.progress);
    m.discontent = Math.max(0, m.discontent - tuning.gift.discontent);
    if (thread.kind === 'weakness' && hasAfflictions(campaign, state.arc)) {
      const carried = afflictionsOf(state, actor).find(
        (a) =>
          a.overcome === undefined &&
          a.broken === undefined &&
          (a.kind === 'nightmares' || a.kind.startsWith('phobia-')),
      );
      const eased =
        carried && easeAffliction(state, actor, carried.kind, state.index);
      if (eased) ctx.applied.push(eased);
    }
  } else if (done === 'betrayed') {
    m.discontent += tuning.mark.discontent;
    if (thread.kind !== 'weakness')
      applyEffect(ctx, { reputation: -tuning.mark.reputation });
    else if (
      hasAfflictions(campaign, state.arc) &&
      createRandom(`${campaign.seed}:thread:mark:${state.index}`).next() <
        tuning.mark.affliction
    )
      afflict(ctx, actor, 'nightmares', 'thread');
  }
};

/** Spec 021 stage 4: gives a free member an affliction (a kind or a family), drawn from its own stream. */
export const afflict = (
  ctx: Context,
  member: string,
  kindOrFamily: string,
  key: string,
) => {
  const { state, campaign } = ctx;
  if (state.members[member]?.status !== 'free') return;
  const done = gainAffliction(
    state,
    member,
    kindOrFamily,
    state.index,
    createRandom(`${campaign.seed}:affliction:${state.index}:${key}`),
  );
  if (done) ctx.applied.push(done);
};

/**
 * Spec 021 stage 4 (research R5): what an option's roll did with afflictions. A burden is told; a vow broken ends,
 * offends its bearer and costs the company's name; a critical failure facing a fear may leave it, a critically lost
 * exchange of the confrontation a handicap, a death nightmares. Every source is a draw, never certain.
 */
export const afflictionsAfter = (
  ctx: Context,
  view: OptionView,
  option: SceneOption,
  outcome: Outcome,
  duelMode: boolean,
  rolled: boolean,
) => {
  const { state, campaign, actor } = ctx;
  const A = T.afflictions;
  if (actor && view.burdened && rolled) {
    ctx.applied.push({
      kind: 'affliction',
      member: actor,
      affliction: view.burdened,
      how: 'burden',
    });
  }
  if (actor && view.breaks) {
    const done = breakVow(state, actor, view.breaks, state.index);
    if (done) {
      ctx.applied.push(done);
      state.members[actor].discontent += A.vowDiscontent;
      applyEffect(ctx, { reputation: -1 });
    }
  }
  const random = createRandom(`${campaign.seed}:affliction:${state.index}`);
  if (actor && outcome === 'critical-failure') {
    const fears = fearsOf(option);
    if (fears.length && random.next() < A.phobiaChance) {
      afflict(ctx, actor, random.pick(fears), 'fear');
    } else if (duelMode && random.next() < A.handicapChance) {
      afflict(ctx, actor, 'handicap', 'duel');
    }
  }
  if (ctx.applied.some((e) => e.kind === 'death')) nightmares(ctx, random);
};

/** A death or a lost confrontation may leave someone nightmares (a draw, never certain). */
export const nightmares = (ctx: Context, random: Random) => {
  const free = freeMembers(ctx.state);
  if (!free.length || random.next() >= T.afflictions.nightmareChance) return;
  afflict(ctx, random.pick(free), 'nightmares', 'dread');
};

export const contextFor = (
  state: CampaignState,
  campaign: Campaign,
  key: string,
): Context => ({
  state,
  campaign,
  random: createRandom(`${campaign.seed}:${key}:${state.index}`),
  applied: [],
  announced: [],
});

/** A narrator announcement in the journal (no decision). */
const UNSAID = new Set<Announcement>(['clue', 'noReturn', 'swift']);

export const announce = (
  state: CampaignState,
  line: Announcement,
  effects: AppliedEffect[] = [],
  member?: string,
  cast?: string,
  /** Spec 020 stage 4: the move, lieutenant, sworn enemy or act an announcement tells. */
  extra: Partial<Entry> = {},
) => {
  // Spec 028: a written story says these itself, in its scenes.
  if (state.story && (UNSAID.has(line) || line.startsWith('villain-'))) return;
  const entry: Entry = {
    kind: 'announcement',
    announce: line,
    ...(member && { member }),
    ...(cast && { cast }),
    ...extra,
    chosen: -1,
    outcome: 'auto',
    effects,
    index: state.index,
    day: state.day,
  };
  state.log.push(entry);
  state.history.push(entry);
};

export const flush = (ctx: Context) => {
  for (const line of ctx.announced) {
    if (typeof line === 'string') announce(ctx.state, line);
    else announce(ctx.state, line[0], [], line[1], undefined, line[2]);
  }
  ctx.announced = [];
};

/** The villain's clock (R7): days in the arc and what the villain gained. */
export const villainClock = (state: CampaignState) =>
  state.day - state.arcDay + state.villainBonus;

/** The villain's thresholds: fixed before rules 12, drawn per arc around them after (`${seed}:villainDays:${arc}`). */
export const villainDaysOf = (campaign: Campaign, state: CampaignState) =>
  state.graded
    ? jittered(
        `${campaign.seed}:villainDays:${state.arc}`,
        T.villainDays,
        G().villainJitter,
      )
    : T.villainDays;

const advanceVillain = (ctx: Context) => {
  const { state } = ctx;
  const days = villainDaysOf(ctx.campaign, state);
  while (
    state.villainStage < days.length &&
    villainClock(state) >= days[state.villainStage]
  ) {
    state.villainStage += 1;
    ctx.announced.push(`villain-${state.villainStage}` as Announcement);
  }
};

const addAilment = (ctx: Context, id: string, ailment: AilmentId) => {
  const m = ctx.state.members[id];
  // An antidote carried keeps poison away (stage 4).
  if (ailment === 'poisoned' && passivesOf(m).includes('poisonResist')) {
    ctx.applied.push({ kind: 'resisted', member: id, ailment });
    return;
  }
  m.ailments = m.ailments.filter((a) => a.id !== ailment);
  m.ailments.push({ id: ailment, until: ctx.state.clock + T.ailmentTurns });
  ctx.applied.push({ kind: 'ailment', ailment, member: id });
};

/** The company eats: hunger is gone. */
const eat = (ctx: Context) => {
  const hungry = freeMembers(ctx.state).filter(
    (id) => ctx.state.members[id].hunger > 0,
  );
  for (const id of hungry) ctx.state.members[id].hunger = 0;
  if (hungry.length) ctx.applied.push({ kind: 'ate' });
};

/** Days pass (R7): food runs down, hunger bites, seasons turn, the villain moves. */
export const passDays = (ctx: Context, days: number, fed = false) => {
  const { state, campaign } = ctx;
  let worst = 0;
  for (let d = 0; d < days; d++) {
    const season = seasonOf(campaign, state.day);
    state.day += 1;
    const free = freeMembers(state);
    if (fed) {
      // Someone else cooks: an inn's table (stage 3).
      eat(ctx);
    } else if (state.supplies >= free.length) {
      state.supplies -= free.length;
      eat(ctx);
    } else {
      state.supplies = 0;
      for (const id of free) {
        const m = state.members[id];
        m.hunger += 1;
        worst = Math.max(worst, m.hunger);
        if (m.hunger === T.hungerFrom && !ctx.announced.includes('hungry')) {
          ctx.announced.push('hungry');
        }
        // Starving (R7): ailments, never death; they last until the company eats.
        if (state.graded) {
          // Graded rules: each hungry day may bring one, more likely as hunger lasts.
          const key = `${campaign.seed}:starve:${state.day}:${id}`;
          if (happens(key, m.hunger, G().starve)) {
            const sick = drawOf(`${key}:kind`) < 0.5;
            addAilment(ctx, id, sick ? 'sick' : 'exhausted');
          }
        } else {
          const starving = m.hunger - T.starveFrom;
          if (starving >= 0 && starving % 2 === 0) {
            addAilment(ctx, id, starving % 4 === 0 ? 'exhausted' : 'sick');
          }
        }
      }
    }
    const now = seasonOf(campaign, state.day);
    if (now !== season) ctx.announced.push(`season-${now}`);
    advanceVillain(ctx);
  }
  if (worst > 0) ctx.applied.push({ kind: 'hunger', value: worst });
};

const targets = (ctx: Context, who: Who = 'actor'): string[] => {
  const free = freeMembers(ctx.state);
  if (who === 'all') return free;
  if (who === 'other') {
    const other = ctx.other ?? ctx.actor;
    return other && free.includes(other) ? [other] : [];
  }
  if (who === 'weakest') {
    const weakest = [...free].sort(
      (a, b) =>
        ctx.state.members[a].skills.values.endurance -
        ctx.state.members[b].skills.values.endurance,
    )[0];
    return weakest ? [weakest] : [];
  }
  return ctx.actor && free.includes(ctx.actor) ? [ctx.actor] : [];
};

const kill = (ctx: Context, id: string) => {
  const m = ctx.state.members[id];
  // A healing draught pulls them back from the brink, once.
  const potion = m.items.indexOf(SAVING_ITEM);
  if (potion >= 0) {
    m.items.splice(potion, 1);
    if (!hasDire(m, 'deathsDoor'))
      m.dire.push({ id: 'deathsDoor', family: 'body' });
    ctx.applied.push({ kind: 'saved', member: id, item: SAVING_ITEM });
    return;
  }
  m.status = 'dead';
  ctx.state.lastDeath = { arc: ctx.state.arc, turn: ctx.state.turn };
  // Where they fell (records, stage 5).
  ctx.state.fallen[id] = { arc: ctx.state.arc, place: ctx.state.place };
  if (ctx.state.betrayer === id) ctx.state.betrayer = undefined;
  ctx.applied.push({ kind: 'death', member: id });
};

/** A member leaves the company: in anger, or with a betrayal (stage 4). */
const depart = (ctx: Context, id: string, betrayed = false) => {
  const m = ctx.state.members[id];
  if (m.status !== 'free' && m.status !== 'away') return;
  m.status = 'gone';
  if (ctx.state.betrayer === id) ctx.state.betrayer = undefined;
  ctx.applied.push({ kind: betrayed ? 'betrayed' : 'left', member: id });
  ctx.announced.push([betrayed ? 'betrayal' : 'departure', id]);
};

/** The family's worst (R5): death, the hunt, a curse that takes hold. */
export const escalate = (ctx: Context, family: DireFamily, member?: string) => {
  if (family === 'standing') {
    if (!ctx.state.companyStates.some((d) => d.id === 'hunted')) {
      ctx.state.companyStates.push({ id: 'hunted', family: 'standing' });
    }
    ctx.applied.push({ kind: 'dire', dire: 'hunted', escalated: true });
    return;
  }
  if (!member) return;
  const m = ctx.state.members[member];
  if (family === 'body') {
    kill(ctx, member);
    return;
  }
  const curse = m.dire.find((d) => d.id === 'cursed');
  if (curse) curse.held = true;
  else m.dire.push({ id: 'cursed', family: 'magic', held: true });
  ctx.applied.push({ kind: 'dire', dire: 'cursed', member, escalated: true });
};

export const holdsFamily = (
  ctx: Context,
  family: DireFamily,
  member?: string,
) =>
  family === 'standing'
    ? ctx.state.companyStates.length > 0
    : !!member &&
      ctx.state.members[member].dire.some((d) => d.family === family);

export const setDire = (ctx: Context, id: DireId, member?: string) => {
  const family = DIRE_FAMILY[id];
  if (holdsFamily(ctx, family, member)) {
    escalate(ctx, family, member);
    return;
  }
  const state: DireState = { id, family };
  if (COMPANY_DIRE.includes(id)) ctx.state.companyStates.push(state);
  else if (member) ctx.state.members[member].dire.push(state);
  else return;
  ctx.applied.push({ kind: 'dire', dire: id, ...(member && { member }) });
};

export const cure = (
  ctx: Context,
  what: DireId | 'body' | 'wounds' | 'ailments' | 'all',
  ids: string[],
) => {
  if (what === 'all' || (COMPANY_DIRE as readonly string[]).includes(what)) {
    const removed = ctx.state.companyStates.filter(
      (d) => what === 'all' || d.id === what,
    );
    ctx.state.companyStates = ctx.state.companyStates.filter(
      (d) => !removed.includes(d),
    );
    for (const d of removed) ctx.applied.push({ kind: 'cure', dire: d.id });
    if (what !== 'all') return;
  }
  for (const id of ids) {
    const m = ctx.state.members[id];
    const dire = m.dire.filter(
      (d) =>
        what === 'all' ||
        d.id === what ||
        (what === 'body' && d.family === 'body'),
    );
    m.dire = m.dire.filter((d) => !dire.includes(d));
    for (const d of dire) {
      ctx.applied.push({ kind: 'cure', dire: d.id, member: id });
    }
    if (what === 'all' || what === 'wounds' || what === 'body') {
      for (const w of m.wounds) {
        ctx.applied.push({ kind: 'cure', wound: w, member: id });
      }
      m.wounds = [];
    }
    if (what === 'all' || what === 'ailments' || what === 'body') {
      for (const a of m.ailments) {
        ctx.applied.push({ kind: 'cure', ailment: a.id, member: id });
      }
      m.ailments = [];
    }
  }
};

/** Spec 020 stage 4: the sworn enemy lets the grudge go (and the company is no longer anyone's sworn enemy). */
const makeAmends = (ctx: Context) => {
  const sworn = ctx.state.sworn;
  if (!sworn) return;
  delete ctx.state.sworn;
  cure(ctx, 'swornEnemy', []);
  ctx.applied.push({ kind: 'amends', by: sworn.by });
};

/**
 * Spec 020 stage 4, after a scene's effects (rules ≥ 4): a `swornEnemy` gained gets a face (the scene's side
 * character, else whoever the scene names), a cure of it is amends; a hostage freed on a success.
 */
export const adversaryAfter = (
  ctx: Context,
  situation: Situation,
  outcome: Outcome,
): Partial<Entry> => {
  const { state, campaign } = ctx;
  if (!hasAdversary(campaign, state.arc)) return {};
  const extra: Partial<Entry> = {};
  const gained = ctx.applied.some(
    (e) => e.kind === 'dire' && e.dire === 'swornEnemy',
  );
  const by = ctx.cast ? `cast:${ctx.cast}` : situation.swornBy;
  if (gained && by) {
    state.sworn = { by, since: state.index };
    ctx.applied.push({ kind: 'sworn', by });
    extra.swornBy = by;
  }
  const cured = ctx.applied.some(
    (e) => e.kind === 'cure' && e.dire === 'swornEnemy',
  );
  if (cured && state.sworn) {
    const was = state.sworn.by;
    delete state.sworn;
    ctx.applied.push({ kind: 'amends', by: was });
  }
  if (
    situation.when?.move === 'hostage' &&
    (outcome === 'success' || outcome === 'critical-success')
  ) {
    delete state.hostage;
  }
  return extra;
};

/** Stage 2: the clues that counted in a roll (`clue:<kind>` sources), as entry ids to tell after it. */
export const knewOf = (
  campaign: Campaign,
  state: CampaignState,
  view: OptionView,
): { knew?: string[] } => {
  const kinds = view.modifiers
    .filter((m) => m.source.startsWith('clue:'))
    .map((m) => m.source.slice(5));
  if (!kinds.length) return {};
  const knew = cluesFor(campaign, state.arc)
    .filter((c) => kinds.includes(c.kind))
    .map((c) => c.id);
  return knew.length ? { knew } : {};
};

export const applyEffect = (ctx: Context, effect: Effect) => {
  const { state } = ctx;
  // A content fix kept off newer arcs: the effect only holds under older rules.
  const until = (effect as { until?: number }).until;
  if (until !== undefined && rulesOf(ctx.campaign, state.arc) >= until) return;
  if (isMarkEffect(effect)) {
    applyMarkEffect(ctx, effect);
  } else if ('castFate' in effect) {
    // Spec 024 (rules ≥ 28): what a showdown leaves of its side character.
    if (ctx.cast && hasRivalEndings(state)) {
      const fate = settleCast(state, ctx.campaign, ctx.cast, effect.castFate);
      ctx.applied.push({ kind: 'castFate', cast: ctx.cast, fate });
    }
  } else if ('grievance' in effect) {
    // Spec 024: a wrong the scene's side character will remember (rules ≥ 27; read after the outcome).
    if (ctx.cast && hasStoryRivals(state))
      (ctx.grievances ??= []).push({ why: effect.why, by: effect.grievance });
  } else if ('regard' in effect) {
    // Spec 021 stage 5: a people, faction or ruler sees the company differently.
    ctx.applied.push(
      ...applyRegard(
        ctx.campaign,
        state,
        effect.regard,
        state.situation?.faction,
      ),
    );
  } else if ('ruler' in effect) {
    ctx.applied.push(...fallRuler(ctx.campaign, state));
  } else if ('sneak' in effect) {
    applySneak(ctx, effect);
  } else if ('arrest' in effect) {
    applyArrest(ctx, effect.arrest);
  } else if ('lieutenant' in effect) {
    // Spec 020 stage 4: what became of the scene's lieutenant (first sight only for `met`).
    const id = ctx.lieutenant;
    if (!id) return;
    const was = state.lieutenants[id] ?? 'unmet';
    if (effect.lieutenant === 'met' && was !== 'unmet') return;
    if (was === 'beaten') return;
    state.lieutenants[id] = effect.lieutenant;
    rememberLieutenant(state, id, effect.lieutenant);
    ctx.applied.push({
      kind: 'lieutenant',
      lieutenant: id,
      fate: effect.lieutenant,
    });
    // Spec 023 stage 3: a lieutenant beaten or spared may let slip who they really serve.
    if (effect.lieutenant === 'beaten' || effect.lieutenant === 'spared')
      handHint(ctx, 'lieutenant');
  } else if ('story' in effect) {
    for (const flag of [effect.story].flat()) remember(state, flag);
  } else if ('amends' in effect) {
    makeAmends(ctx);
  } else if ('recover' in effect) {
    recover(ctx);
  } else if ('rescue' in effect) {
    rescue(ctx);
  } else if ('affliction' in effect) {
    // Spec 021 stage 4: an affliction comes (or deepens) on the actor or the other.
    if (!hasAfflictions(ctx.campaign, state.arc)) return;
    const member = effect.who === 'other' ? ctx.other : ctx.actor;
    if (member) afflict(ctx, member, effect.affliction, 'effect');
  } else if ('discontent' in effect) {
    // Spec 023 stage 2: hidden, never told.
    for (const id of targets(ctx, effect.who ?? 'actor')) {
      const m = state.members[id];
      if (m) m.discontent = Math.max(0, m.discontent + effect.discontent);
    }
  } else if ('overcome' in effect && state.situation?.camp) {
    // Spec 023 stage 2: a talk by the fire eases what one of the pair carries (the one confiding first).
    if (!hasAfflictions(ctx.campaign, state.arc)) return;
    for (const member of [ctx.other, ctx.actor]) {
      const kind =
        member &&
        afflictionsOf(state, member).find(
          (a) => afflictionKind(a.kind)?.overcome,
        )?.kind;
      if (!member || !kind) continue;
      const done = easeAffliction(state, member, kind, state.index);
      if (done) ctx.applied.push(done);
      break;
    }
  } else if ('overcome' in effect) {
    // The scene's affliction eases, or lets go of its bearer.
    const wanted = state.situation
      ? situationOf(state.situation.id)?.when?.affliction
      : undefined;
    const member = ctx.actor;
    const kind = wanted && member && sceneAffliction(state, member, wanted);
    if (!kind || !hasAfflictions(ctx.campaign, state.arc)) return;
    const done = easeAffliction(state, member, kind, state.index);
    if (done) ctx.applied.push(done);
  } else if ('thread' in effect) {
    moveQuest(ctx, effect.thread);
  } else if ('clue' in effect) {
    // Stage 2: something learned about the adversary (nothing in arcs without clues).
    const clue = revealClue(ctx.campaign, state, effect.clue);
    if (clue) {
      if (effect.clue !== 'any') rememberClue(state, effect.clue);
      ctx.applied.push({ kind: 'clue', clue });
      ctx.announced.push('clue');
      handHint(ctx, 'clue');
    }
  } else if ('gold' in effect) {
    const value = Math.max(-state.gold, effect.gold);
    state.gold += value;
    if (value) ctx.applied.push({ kind: 'gold', value });
  } else if ('supplies' in effect) {
    const next = Math.max(0, state.supplies + effect.supplies);
    if (next !== state.supplies) {
      ctx.applied.push({ kind: 'supplies', value: next - state.supplies });
    }
    state.supplies = next;
    if (effect.supplies > 0) eat(ctx);
  } else if ('days' in effect) {
    if (effect.days > 0) {
      ctx.applied.push({ kind: 'days', value: effect.days });
      passDays(ctx, effect.days);
    }
  } else if ('attitude' in effect) {
    changeAttitude(ctx, effect.attitude);
  } else if ('mood' in effect) {
    // Spec 022 stage 2: told by the other's next line, never as a number.
    const current = state.situation;
    if (current?.mood !== undefined) {
      current.mood = clampMood(current.mood + effect.mood);
    }
  } else if ('villain' in effect) {
    state.villainBonus += effect.villain;
    advanceVillain(ctx);
  } else if ('reputation' in effect) {
    const next = Math.max(
      -5,
      Math.min(5, state.reputation + effect.reputation),
    );
    if (next !== state.reputation) {
      ctx.applied.push({ kind: 'reputation', value: next - state.reputation });
    }
    state.reputation = next;
  } else if ('item' in effect) {
    const [id] = targets(ctx, 'actor').concat(freeMembers(state));
    if (id && ITEMS.has(effect.item)) {
      state.members[id].items.push(effect.item);
      ctx.applied.push({ kind: 'item', item: effect.item, member: id });
    }
  } else if ('relic' in effect) {
    relicDeed(ctx, effect);
  } else if ('loseItem' in effect) {
    const owners = freeMembers(state).filter((id) =>
      effect.loseItem === 'random'
        ? state.members[id].items.length > 0
        : state.members[id].items.includes(effect.loseItem),
    );
    const owner =
      ctx.actor && owners.includes(ctx.actor) ? ctx.actor : owners[0];
    if (!owner) return;
    const items = state.members[owner].items;
    const index =
      effect.loseItem === 'random'
        ? ctx.random.int(items.length)
        : items.indexOf(effect.loseItem);
    const [lost] = items.splice(index, 1);
    forgetUpgrade(state.members[owner], lost);
    ctx.applied.push({ kind: 'loseItem', item: lost, member: owner });
  } else if ('wound' in effect) {
    for (const id of targets(ctx, effect.who)) {
      const m = state.members[id];
      if (m.wounds.includes(effect.wound)) continue;
      m.wounds.push(effect.wound);
      ctx.applied.push({ kind: 'wound', wound: effect.wound, member: id });
    }
  } else if ('ailment' in effect) {
    for (const id of targets(ctx, effect.who)) {
      addAilment(ctx, id, effect.ailment);
    }
  } else if ('fatigue' in effect) {
    for (const id of targets(ctx, effect.who)) tire(ctx, id, effect.fatigue);
  } else if ('dire' in effect) {
    if (COMPANY_DIRE.includes(effect.dire)) setDire(ctx, effect.dire);
    else
      for (const id of targets(ctx, effect.who)) setDire(ctx, effect.dire, id);
  } else if ('cure' in effect) {
    cure(ctx, effect.cure, targets(ctx, effect.who));
  } else if ('rest' in effect) {
    for (const id of freeMembers(state)) {
      const m = state.members[id];
      const wound = m.wounds.shift();
      if (wound) ctx.applied.push({ kind: 'cure', wound, member: id });
      for (const a of m.ailments) {
        ctx.applied.push({ kind: 'cure', ailment: a.id, member: id });
      }
      m.ailments = [];
      m.fatigue = 0;
    }
  } else if ('rumour' in effect) {
    if (!state.rumours.includes(effect.rumour)) {
      state.rumours.push(effect.rumour);
      placeRumour(state, ctx.campaign, effect.rumour);
    }
  } else if ('hint' in effect) {
    giveHint(ctx, effect.hint);
  } else if ('reveal' in effect) {
    for (const id of targets(ctx, effect.reveal)) {
      if (state.revealed.includes(id)) continue;
      state.revealed.push(id);
      ctx.applied.push({ kind: 'reveal', member: id });
      // Spec 023 stage 2: a secret told by the fire wakes or moves the quest of that past.
      const thread = state.situation?.camp ? threadOf(state, id) : undefined;
      if (thread?.kind === 'past' && hasCamp(ctx.campaign, state.arc)) {
        if (thread.state === 'dormant') moveQuest({ ...ctx, actor: id }, 'met');
        else if (thread.state === 'open')
          moveQuest({ ...ctx, actor: id }, 'advanced');
      }
    }
  } else if ('death' in effect) {
    for (const id of targets(ctx, effect.death)) kill(ctx, id);
  } else if ('flag' in effect) {
    if (!state.flags.includes(effect.flag)) {
      state.flags.push(effect.flag);
      ctx.applied.push({ kind: 'flag', flag: effect.flag });
    }
  } else if ('pressure' in effect) {
    if (state.situation) {
      state.situation.pressure =
        (state.situation.pressure ?? 0) + effect.pressure;
    }
  } else if ('outOfFight' in effect) {
    if (state.situation?.out) {
      for (const id of targets(ctx, effect.outOfFight)) {
        if (state.situation.out.includes(id)) continue;
        state.situation.out.push(id);
        ctx.applied.push({ kind: 'outOfFight', member: id });
      }
    }
  } else if ('recruit' in effect) {
    const recruit = ctx.other;
    if (recruit && !state.members[recruit] && state.situation) {
      state.offer = {
        member: recruit,
        situationId: state.situation.id,
        ...(state.situation.inTown && { inTown: true }),
      };
    }
  } else if ('leave' in effect) {
    for (const id of targets(ctx, effect.leave)) {
      depart(ctx, id, effect.betrayed);
    }
  } else if ('away' in effect) {
    for (const id of targets(ctx, effect.away)) {
      // Someone always stays with the company.
      if (freeMembers(state).length < 2) break;
      state.members[id].status = 'away';
      state.members[id].awayUntil = state.situations + effect.turns;
      ctx.applied.push({ kind: 'away', member: id });
    }
  } else if ('bond' in effect) {
    const actor = ctx.actor;
    if (!actor) return;
    const named =
      ctx.other && state.situation && NAMES_OTHER.has(state.situation.id)
        ? [ctx.other]
        : freeMembers(state).filter((id) => id !== actor);
    for (const id of named) {
      if (!state.members[id]) continue;
      const value = addBond(state, actor, id, effect.bond);
      if (value)
        ctx.applied.push({ kind: 'bond', member: actor, other: id, value });
    }
  }
};

/** Spec 020 stage 5: a mark made or settled; loans and repayments move gold, the narrator tells omens and rivals. */
const applyMarkEffect = (ctx: Context, effect: MarkEffect) => {
  const { state } = ctx;
  const { applied, gold } = applyMark(state, ctx.campaign, effect, {
    actor: ctx.actor,
    other: ctx.other,
    creditor: state.situation?.creditor,
    rival: state.situation?.rival,
    situationId: state.situation?.id,
  });
  ctx.applied.push(...applied);
  // Spec 021 stage 5: in a town of one people, its people remember too.
  if ('standing' in effect && applied.some((a) => a.kind === 'standing')) {
    ctx.applied.push(...echoStanding(ctx.campaign, state, effect.standing));
  }
  if (gold) applyEffect(ctx, { gold });
  for (const done of applied) {
    if (done.kind === 'omen' && !done.fulfilled)
      ctx.announced.push(['omen', undefined, { omen: done.omen }]);
    if (done.kind === 'rival' && done.fortune === 'ahead')
      ctx.announced.push(['rival-ahead', undefined, { rival: done.rival }]);
  }
};

/** The scene's side character warms up or cools down (stage 5), within −3..+3. */
export const changeAttitude = (ctx: Context, by: number) => {
  const cast = ctx.cast;
  if (!cast || !by) return;
  const before = ctx.state.attitudes[cast] ?? 0;
  const value = Math.max(-3, Math.min(3, before + by));
  if (value === before) return;
  ctx.state.attitudes[cast] = value;
  ctx.applied.push({ kind: 'attitude', cast, value, by: value - before });
};

type CostPlan = {
  kind: CostKind;
  heavy: boolean;
  item?: { member: string; item: string };
  cast?: string;
  creditor?: string;
};

/** The side character a cost to an ally falls on: the scene's, else the friendliest one met in this arc. */
const allyTarget = (state: CampaignState, cast: string | undefined) => {
  const ok = (id: string) =>
    (state.attitudes[id] ?? 0) > -3 && id !== state.hostage;
  if (cast && ok(cast)) return cast;
  return Object.keys(state.lastSeen)
    .filter((id) => id.startsWith(`c${state.arc}-`) && ok(id))
    .sort(
      (a, b) =>
        (state.attitudes[b] ?? 0) - (state.attitudes[a] ?? 0) ||
        a.localeCompare(b),
    )[0];
};

/**
 * What this outcome costs, if anything: the kind comes from the option, the situation or its kind; an item cost with
 * an empty bag takes gold, with an empty purse the company's name; a cost to an ally with nobody met does too.
 */
export const planCost = (
  ctx: Context,
  situation: Situation,
  option: SceneOption,
  outcome: Outcome,
  creditor: string | undefined,
): CostPlan | undefined => {
  const { state, campaign } = ctx;
  const random = costStream(campaign, state);
  // Rules 8 had a threshold (heavy from the third failure in a row); later rules only raise chances.
  const wanted = (
    hasGradedCosts(campaign, state.arc) ? gradedCostWanted : costWanted
  )(random, outcome, leftAMark(ctx.applied), failureRun(state, outcome));
  if (!wanted) return undefined;
  const { heavy } = wanted;
  let kind = random.pick(
    costKindsOf(
      situation,
      option,
      hasPlaytestFixes(campaign, state.arc),
      !!ctx.cast,
    ),
  );
  if (ITEM_COSTS[kind]) {
    // Spec 027 stage 3: something with a past seldom breaks: its story would stop there.
    const spared =
      !!state.relics &&
      ITEM_COSTS[kind] === 'broken' &&
      drawOf(`${campaign.seed}:relic:break:${state.index}`) >= T.relics!.breaks;
    const item = itemToLose(state, random, ctx.actor, heavy, spared);
    if (item) return { kind, heavy, item };
    if (state.gold > 0) return { kind, heavy };
    kind = 'name';
  }
  if (kind === 'ally') {
    const cast = allyTarget(state, ctx.cast);
    if (cast) return { kind, heavy, cast };
    kind = 'name';
  }
  if (kind === 'debt') {
    const person =
      creditor ??
      (ctx.cast
        ? `cast:${ctx.cast}`
        : `creditor:${random.pick(CAMPAIGN.creditors)}`);
    return { kind, heavy, creditor: person };
  }
  return { kind, heavy };
};

/** Applies a cost; returns what the entry tells of it. */
export const applyCost = (
  ctx: Context,
  plan: CostPlan,
): NonNullable<Entry['cost']> => {
  const { state } = ctx;
  const { kind, heavy } = plan;
  const how = ITEM_COSTS[kind];
  if (how) {
    if (!plan.item) {
      applyEffect(ctx, { gold: -goldLoss(heavy) });
      return { kind, heavy };
    }
    const { member, item } = plan.item;
    const items = state.members[member].items;
    const at = items.indexOf(item);
    if (at >= 0) items.splice(at, 1);
    forgetUpgrade(state.members[member], item);
    const by =
      kind === 'theft' || kind === 'seizure'
        ? ctx.cast
          ? `cast:${ctx.cast}`
          : townKey(state)
        : undefined;
    state.lost.push({
      item,
      member,
      how,
      ...(by && { by }),
      arc: state.arc,
    });
    ctx.applied.push({ kind: 'lost', item, member, how });
    return { kind, heavy, item, how };
  }
  if (kind === 'ally') {
    changeAttitude({ ...ctx, cast: plan.cast }, heavy ? -3 : -1);
    return { kind, heavy, ...(plan.cast && { cast: plan.cast }) };
  }
  if (kind === 'debt' && plan.creditor) {
    const size = heavy ? 'heavy' : 'small';
    state.marks.debts.push({
      creditor: plan.creditor,
      size,
      arc: state.arc,
      state: 'open',
    });
    ctx.applied.push({
      kind: 'debt',
      creditor: plan.creditor,
      size,
      state: 'open',
    });
    return { kind, heavy, creditor: plan.creditor };
  }
  // The company's name: in a town, the town's welcome; elsewhere, its reputation. Rules ≥ 26: the welcome moves one
  // step, and a heavy cost reaches the company's name too (maintainer feedback: one failure closed a whole town).
  if (townKey(state) && hasLeadingRumours(ctx.campaign, state.arc)) {
    applyEffect(ctx, { standing: -1 });
    if (heavy) applyEffect(ctx, { reputation: -1 });
  } else if (townKey(state)) applyEffect(ctx, { standing: heavy ? -2 : -1 });
  else applyEffect(ctx, { reputation: heavy ? -2 : -1 });
  return { kind: 'name', heavy };
};

/** A lost item comes back (the most recent one), to its owner or whoever has room. */
const recover = (ctx: Context) => {
  const { state } = ctx;
  const loss = unrecovered(state, hasPlaytestFixes(ctx.campaign, state.arc)).at(
    -1,
  );
  if (!loss) return;
  loss.recovered = true;
  const free = freeMembers(state);
  const member = [loss.member, ...free].find(
    (id) =>
      state.members[id]?.status === 'free' &&
      state.members[id].items.length < T.maxItems,
  );
  if (!member) return;
  state.members[member].items.push(loss.item);
  ctx.applied.push({ kind: 'recovered', item: loss.item, member });
};

/** Spec 022 stage 4: the captive a rescue scene names comes back, maybe with a lasting injury. */
const rescue = (ctx: Context) => {
  const { state, campaign } = ctx;
  const id = ctx.other;
  const m = id ? state.members[id] : undefined;
  if (!id || !m || m.status !== 'captured') return;
  m.status = 'free';
  delete m.captiveSince;
  ctx.applied.push({ kind: 'rescued', member: id });
  const random = createRandom(`${campaign.seed}:rescue:${state.index}`);
  if (random.next() < (T.defeat?.rescueInjury ?? 0)) {
    const done = injure(state, id, random.pick(INJURIES), 'rescue');
    if (done) ctx.applied.push(done);
  }
};

/** Spec 022 stage 4: a lost confrontation's price, drawn for each free member and for the company. */
export const harshDefeat = (ctx: Context) => {
  const { state, campaign } = ctx;
  const plan = defeatPlan(campaign, state);
  for (const { member, kind, injury } of plan.members) {
    const m = state.members[member];
    if (kind === 'death') kill(ctx, member);
    else if (kind === 'capture') {
      m.status = 'captured';
      m.captiveSince = state.arc;
      delete m.awayUntil;
      if (state.betrayer === member) state.betrayer = undefined;
      ctx.applied.push({ kind: 'captured', member });
    } else if (injury) {
      const done = injure(state, member, injury, 'defeat');
      if (done) ctx.applied.push(done);
    }
  }
  if (plan.loss) {
    const random = createRandom(`${campaign.seed}:defeat:${state.arc}:loss`);
    const item = itemToLose(state, random, undefined, false);
    if (item) applyCost(ctx, { kind: 'seizure', heavy: false, item });
  }
  if (plan.ally) {
    const cast = allyTarget(state, undefined);
    if (cast) applyCost(ctx, { kind: 'ally', heavy: false, cast });
  }
};

export const tollDecision = (toll: Toll): Decision => ({
  kind: 'toll',
  toll,
  options: ['pay', 'yield'].map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
    ...(id === 'pay' && { price: toll.price }),
  })),
});

/** A skill grows (stage 4): never past `base + progressCeiling`, nor `skillMax`. */
export const grow = (ctx: Context, id: string, skill: Skill, by: number) => {
  const m = ctx.state.members[id];
  const ceiling = Math.min(
    T.skillMax,
    (m.base?.[skill] ?? m.skills.values[skill]) + T.progressCeiling,
  );
  const before = m.skills.values[skill];
  const after = Math.max(before, Math.min(ceiling, before + by));
  if (after === before) return;
  m.skills.values[skill] = after;
  ctx.applied.push({
    kind: 'progress',
    member: id,
    skill,
    value: after - before,
  });
};

/**
 * Alignment clashes (research R10): members with a part the option offends disapprove. Their hidden discontent
 * fills by a hidden 1–3; once past their hidden tolerance, a clash may break them: the evil plan a betrayal, the
 * others leave. Nothing of it is shown, only the protest.
 */
export const clash = (ctx: Context, option: SceneOption) => {
  const { state, campaign, actor } = ctx;
  if (!option.clashes?.length || !actor) return;
  const seed = campaign.seed;
  for (const id of freeMembers(state)) {
    if (id === actor) continue;
    const character = characterOf(campaign, id);
    if (!character) continue;
    const parts = partsOf(character.alignment);
    if (!option.clashes.some((p) => parts.includes(p))) continue;
    ctx.applied.push({ kind: 'offended', member: id });
    addBond(state, actor, id, -1);
    const m = state.members[id];
    m.discontent +=
      T.clashMin +
      createRandom(`${seed}:clash:${state.index}:${id}`).int(
        T.clashMax - T.clashMin + 1,
      );
    if (m.discontent < m.tolerance) continue;
    if (
      createRandom(`${seed}:break:${state.index}:${id}`).next() >= T.breakChance
    ) {
      continue;
    }
    if (parts.includes('evil')) {
      state.betrayer ??= id;
    } else if (freeMembers(state).length > 1) {
      depart(ctx, id);
    }
  }
};

export const tire = (ctx: Context, id: string, by: number) => {
  const m = ctx.state.members[id];
  const next = Math.max(0, Math.min(5, m.fatigue + by));
  if (next !== m.fatigue) {
    ctx.applied.push({ kind: 'fatigue', member: id, value: next - m.fatigue });
  }
  m.fatigue = next;
};

/** Applies effects outside a roll (later stages: services; tests). */
export const applyEffects = (
  state: CampaignState,
  campaign: Campaign,
  effects: Effect[],
  named: { actor?: string; other?: string; cast?: string } = {},
): AppliedEffect[] => {
  const ctx: Context = {
    ...contextFor(state, campaign, 'effects'),
    ...named,
  };
  for (const effect of effects) applyEffect(ctx, effect);
  flush(ctx);
  return ctx.applied;
};

/** Ailments pass with time. */
export const expire = (state: CampaignState) => {
  for (const id of state.order) {
    const m = state.members[id];
    m.ailments = m.ailments.filter((a) => a.until > state.clock);
  }
};
