/**
 * Campaign vigils and acts (spec 020, research R3, R5): the night between two acts (camp talk, watch, night, camp),
 * the point of no return, and the adversary's moves at each act. Moved out of `campaign.ts`, which steps these
 * decisions.
 */

import { CAMP_ACTIONS } from '../types/campaign';
import type {
  Act,
  AlignmentPart,
  Arc,
  Campaign,
  CampaignState,
  Decision,
  Entry,
  HandMove,
  HandSource,
  NightKind,
} from '../types/campaign';
import {
  allyCandidates,
  freeLieutenant,
  hasAdversary,
  hostageCandidates,
  moveFor,
  placeKey,
  townToClose,
} from './campaignAdversary';
import { sceneAffliction } from './campaignAfflictions';
import {
  campDrawn,
  campKind,
  campMood,
  campPair,
  councilWeight,
  pairFits,
  sinceCamp,
} from './campaignCamp';
import { clueWanted, cluesFor, foundClues, foundOfKind } from './campaignClues';
import { itemToLose, nightAsks, nightFor } from './campaignCosts';
import { happens } from './campaignGrades';
import { handGoalOf, handOf, hintDrawn, isFinalArc } from './campaignHand';
import { noteMove } from './campaignPace';
import {
  PLOT_RULES,
  hasAfflictions,
  hasCamp,
  hasCosts,
  hasCouncil,
  hasHand,
  hasLeadingRumours,
  hasFinale,
  hasSoundNights,
  hasVariety,
  rulesOf,
} from './campaignPlot';
import { suitsStory } from './campaignStory';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';
import type { Context } from './campaignOutcome';
import {
  addBond,
  bondOf,
  campaignDice,
  characterOf,
  depthOf,
  drawSituation,
  freeMembers,
  inRules,
  isCursed,
  outcomeOf,
  overIfNobody,
  partsOf,
  shownChance,
  situationDecision,
  skillBreakdown,
  startSituation,
  sum,
  T,
  weightedPick,
} from './campaign';
import {
  announce,
  applyCost,
  applyEffect,
  contextFor,
  expire,
  flush,
  passDays,
  setDire,
  tire,
} from './campaignOutcome';

// --- Vigils and acts (spec 020, research R3) ----------------------------------------

/** How likely a talk by the fire brings two members closer: shared ideals help, opposed ones hurt. */
const closerChance = (
  state: CampaignState,
  campaign: Campaign,
  a: string,
  b: string,
) => {
  const pa = partsOf(characterOf(campaign, a)?.alignment ?? '');
  const pb = partsOf(characterOf(campaign, b)?.alignment ?? '');
  const shared = pa.filter((p) => pb.includes(p)).length;
  const opposed = pa.filter((p) => pb.includes(OPPOSED_PART[p])).length;
  const bond = bondOf(state, a, b);
  const leaning = state.graded
    ? Math.max(-0.15, Math.min(0.15, (0.1 * bond) / T.bondAt))
    : bond >= T.bondAt
      ? 0.1
      : bond <= -T.bondAt
        ? -0.1
        : 0;
  return Math.max(
    0.15,
    Math.min(0.85, 0.55 + 0.15 * shared - 0.2 * opposed + leaning),
  );
};

const OPPOSED_PART: Record<AlignmentPart, AlignmentPart> = {
  lawful: 'chaotic',
  chaotic: 'lawful',
  good: 'evil',
  evil: 'good',
};

/** A secret kept until a vigil, now and then told by the fire. */
const VIGIL_SECRET_CHANCE = 0.35;

export const pushEntry = (state: CampaignState, entry: Entry) => {
  state.log.push(entry);
  state.history.push(entry);
};

/** The act is over: the company makes camp. A talk by the fire, then who keeps watch. */
export const beginVigil = (
  state: CampaignState,
  campaign: Campaign,
  act: Act,
) => {
  state.vigil = { act };
  const ctx = contextFor(state, campaign, 'vigil');
  // A night passes.
  passDays(ctx, 1);
  const random = createRandom(`${campaign.seed}:vigil:${state.arc}:${act}`);
  const free = freeMembers(state);
  // Spec 023 stage 2: two members may talk it out by the fire instead (a conversation of its own).
  const camp = campFor(state, campaign, act);
  if (camp) {
    pushEntry(state, {
      kind: 'vigil',
      act,
      actor: camp.actor,
      other: camp.other,
      campTalk: camp.kind,
      chosen: -1,
      outcome: 'auto',
      effects: ctx.applied,
      index: state.index,
      day: state.day,
    });
    flush(ctx);
    if (overIfNobody(state)) return;
    startCamp(state, campaign, camp, { act });
    return;
  }
  let actor: string | undefined;
  let other: string | undefined;
  if (free.length >= 2) {
    // The one least heard from speaks first.
    actor = [...free].sort(
      (a, b) => state.members[a].lastFeatured - state.members[b].lastFeatured,
    )[0];
    other = random.pick(free.filter((id) => id !== actor));
    const hidden = [actor, other].filter((id) => {
      const character = characterOf(campaign, id);
      return (
        !!character &&
        !!depthOf(character)?.secretId &&
        !state.revealed.includes(id)
      );
    });
    if (hidden.length && random.next() < VIGIL_SECRET_CHANCE) {
      const id = hidden[0];
      state.revealed.push(id);
      ctx.applied.push({ kind: 'reveal', member: id });
      // The secret is told to the other: they speak in that order.
      if (id !== actor) [actor, other] = [id, actor];
    } else {
      const closer =
        random.next() < closerChance(state, campaign, actor, other);
      const value = addBond(state, actor, other, closer ? 1 : -1);
      ctx.applied.push({
        kind: 'bond',
        member: actor,
        other,
        value: value || (closer ? 1 : -1),
      });
    }
  } else {
    actor = free[0];
  }
  pushEntry(state, {
    kind: 'vigil',
    act,
    ...(actor && { actor }),
    ...(other && { other }),
    chosen: -1,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  flush(ctx);
  if (overIfNobody(state)) return;
  state.pending = watchDecision(state, act);
  // Alone, the watch is theirs: nobody to choose.
  if (free.length === 1) resolveWatch(state, campaign, 0, true);
};

/**
 * Spec 023 stage 2: whether two members talk by the fire, who and about what. Counted from the last camp; drawn on
 * its own streams, so an older vigil's talk is untouched. Nothing before rules 23.
 */
export const campFor = (
  state: CampaignState,
  campaign: Campaign,
  at: string,
) => {
  if (!hasCamp(campaign, state.arc)) return undefined;
  const free = freeMembers(state);
  const entries = sinceCamp(state);
  state.campAt = state.index;
  const key = `${campaign.seed}:camp:${state.arc}:${at}`;
  const found = campPair(
    free,
    entries,
    (a, b) => bondOf(state, a, b),
    (id) => state.members[id].lastFeatured,
    createRandom(`${key}:pair`),
  );
  // Rules ≥ 24: at a vigil, a stalled hunt calls for a council.
  const council =
    at !== 'arc' && !state.story && hasCouncil(campaign, state.arc)
      ? councilWeight(
          state.pace?.stale ?? 0,
          (['weakness', 'wayIn'] as const).filter(
            (kind) =>
              cluesFor(campaign, state.arc).some((c) => c.kind === kind) &&
              !foundOfKind(campaign, state, kind),
          ).length,
        )
      : 0;
  if (!found || !campDrawn(key, found.events, council)) return undefined;
  const [actor, other] = found.pair;
  const person = (id: string) => {
    const character = characterOf(campaign, id);
    return {
      cls: character?.characterClass,
      parts: partsOf(character?.alignment ?? ''),
    };
  };
  const hidden = [actor, other].some((id) => {
    const character = characterOf(campaign, id);
    return (
      !!character &&
      !!depthOf(character)?.secretId &&
      !state.revealed.includes(id)
    );
  });
  const kind = campKind(
    found.events,
    bondOf(state, actor, other),
    person(actor),
    person(other),
    hidden,
    createRandom(`${key}:kind`),
    council,
  );
  return {
    actor,
    other,
    kind,
    key,
    events: found.events,
    people: [person(actor), person(other)] as const,
  };
};

const CAMP_SCENES = CAMPAIGN.situations.filter((s) => s.camp);

/**
 * Rules ≥ 24: the other member of a council has an idea. A lead points at a clue still unknown (its scenes weigh
 * more for the rest of the arc); without one, or for a timing idea, an opinion on when to strike.
 */
export const giveHint = (ctx: Context, hint: 'lead' | 'timing') => {
  const { state, campaign } = ctx;
  const member = ctx.other ?? ctx.actor;
  const key = `${campaign.seed}:hint:${state.index}`;
  if (hint === 'lead') {
    const unknown = cluesFor(campaign, state.arc).filter(
      (c) => !state.clues.includes(c.id) && !state.leads?.includes(c.kind),
    );
    if (unknown.length > 0) {
      const clue = createRandom(key).pick(unknown).kind;
      (state.leads ??= []).push(clue);
      ctx.applied.push({ kind: 'hint', hint: 'lead', clue, member });
      return;
    }
  }
  const known = (['weakness', 'wayIn'] as const).some(
    (kind) => !!foundOfKind(campaign, state, kind),
  );
  const scheme = state.pace?.scheme ?? 0;
  const random = createRandom(`${key}:timing`);
  const advice =
    scheme >= 2 && random.next() < 0.7 ? 'hurry' : known ? 'strike' : 'search';
  ctx.applied.push({ kind: 'hint', hint: 'timing', advice, member });
};

/** Starts a camp conversation between the pair; when it ends, the night goes on to the watch (or the arc begins). */
export const startCamp = (
  state: CampaignState,
  campaign: Campaign,
  camp: NonNullable<ReturnType<typeof campFor>>,
  after: { act?: Act; closing?: true },
) => {
  const rules = rulesOf(campaign, state.arc);
  const scenes = CAMP_SCENES.filter(
    (s) =>
      s.camp === camp.kind &&
      inRules(s, rules) &&
      suitsStory(campaign, state.arc, s.id),
  );
  const random = createRandom(`${camp.key}:scene`);
  // Spec 025 (rules 32): a talk made for this pair weighs more, one already had much less; others never fit them.
  const variety = hasVariety(campaign, state.arc)
    ? CAMPAIGN.tuning.variety!
    : undefined;
  const bond = bondOf(state, camp.actor, camp.other);
  const situation = variety
    ? weightedPick(
        random,
        scenes.filter((s) =>
          pairFits(s.pair, camp.people[0], camp.people[1], bond, camp.events),
        ),
        (s) =>
          (s.weight ?? 1) *
          (s.pair ? variety.pairWeight : 1) *
          (state.told[s.id] !== undefined ? variety.livedWeight : 1),
      )
    : weightedPick(
        random,
        scenes,
        (s) => (s.weight ?? 1) * (state.told[s.id] !== undefined ? 0.3 : 1),
      );
  startSituation(state, campaign, situation, random, false, camp.actor);
  const mood = campMood(bondOf(state, camp.actor, camp.other), random);
  state.situation = {
    ...state.situation!,
    other: camp.other,
    camp: after,
    mood,
    moodFrom: mood,
  };
  state.pending = situationDecision(state, campaign);
};

/**
 * Spec 023 stage 2: a camp conversation is over. The pair's bond moves the way the talk went (warmer, colder, or as
 * their ideals lean when it went nowhere), unless an outcome moved it already.
 */
export const endCampTalk = (
  ctx: Context,
  current: NonNullable<CampaignState['situation']>,
) => {
  const { state, campaign } = ctx;
  const actor = current.actor;
  const other = current.other;
  if (!actor || !other || ctx.applied.some((e) => e.kind === 'bond')) return;
  const moved = Math.sign((current.mood ?? 0) - (current.moodFrom ?? 0));
  const by =
    moved ||
    Math.sign(current.mood ?? 0) ||
    (createRandom(`${campaign.seed}:camp:bond:${state.index}`).next() <
    closerChance(state, campaign, actor, other)
      ? 1
      : -1);
  const value = addBond(state, actor, other, by);
  if (value) ctx.applied.push({ kind: 'bond', member: actor, other, value });
};

/** One option per free member: who keeps watch (a perception roll). */
export const watchDecision = (state: CampaignState, act: Act): Decision => ({
  kind: 'watch',
  act,
  options: freeMembers(state).map((id, index) => {
    const { base, modifiers } = skillBreakdown(state, id, 'perception');
    return {
      index,
      id,
      actor: id,
      skill: 'perception' as const,
      chance: shownChance(base + sum(modifiers)),
      base,
      modifiers,
      ...(isCursed(state.members[id]) && { worseOfTwo: true }),
      available: true,
    };
  }),
});

const WATCH_WOUNDS = ['arm', 'leg', 'head'] as const;

export const resolveWatch = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
  alone = false,
) => {
  const pending = state.pending;
  const view = pending?.kind === 'watch' ? pending.options[choice] : undefined;
  if (!pending || pending.kind !== 'watch' || !view?.available || !view.actor) {
    return false;
  }
  const act = pending.act;
  const actor = view.actor;
  const random = campaignDice.stream(`${campaign.seed}:roll:${state.index}`);
  const first = random.roll();
  let roll = first;
  let rolls: number[] | undefined;
  if (view.worseOfTwo) {
    const second = random.roll();
    rolls = [first, second];
    roll = Math.max(first, second);
  }
  const outcome = outcomeOf(roll, view.chance!);
  const ctx: Context = {
    state,
    campaign,
    actor,
    random,
    applied: [],
    announced: [],
  };
  const free = freeMembers(state);
  // Spec 021 stage 3 (FR-067): the night brings something of its own.
  let night: Entry['night'] = hasCosts(campaign, state.arc)
    ? nightFor(
        campaign,
        state,
        createRandom(`${campaign.seed}:night:${state.arc}:${act}`),
      )
    : undefined;
  // Spec 021 stage 4: a watcher with nightmares may spend the night with them instead.
  if (
    hasAfflictions(campaign, state.arc) &&
    sceneAffliction(state, actor, 'nightmares')
  ) {
    const dream = createRandom(
      `${campaign.seed}:nightmare:${state.arc}:${act}`,
    );
    if (dream.next() < T.afflictions.nightmareNight) {
      night = { kind: 'nightmare', variant: dream.int(2) };
    }
  }
  const thief =
    night?.kind === 'thief' &&
    (outcome === 'failure' || outcome === 'critical-failure');
  if (night?.kind === 'sleepless') {
    ctx.other = createRandom(`${campaign.seed}:night:who:${state.index}`).pick(
      free.filter((id) => id !== actor),
    );
  }
  let stolen: Entry['cost'];
  if (thief) {
    // Someone crept into the camp: a light purse or bag, a relic on a critical failure.
    const heavy = outcome === 'critical-failure';
    const item = itemToLose(
      state,
      createRandom(`${campaign.seed}:night:thief:${state.index}`),
      undefined,
      heavy,
    );
    stolen = applyCost(ctx, { kind: 'theft', heavy, ...(item && { item }) });
  } else if (outcome === 'critical-success') {
    // A quiet night, well kept: everyone wakes rested.
    for (const id of free) tire(ctx, id, -state.members[id].fatigue);
    // Stage 2: the watch saw something: a clue, or something worth knowing.
    if (rulesOf(campaign, state.arc) >= 2) {
      const look = createRandom(`${campaign.seed}:watch:clue:${state.index}`);
      if (
        // Spec 028: in a written story, a clue has a source: nobody learns one from the dark.
        !state.story &&
        clueWanted(campaign, state, 'any') &&
        look.next() < T.watchClueChance
      ) {
        applyEffect(ctx, { clue: 'any' });
      } else {
        const seen = look.pick(CAMPAIGN_TEXTS.en.vigil.seen.map((_, i) => i));
        state.seen.push(`${state.arc}:${seen}`);
      }
    }
  } else if (outcome === 'failure') {
    applyEffect(ctx, { supplies: -T.watchLoss * free.length });
  } else if (outcome === 'critical-failure') {
    const hurt = random.pick(free);
    if (night?.kind !== 'sleepless' || !hasSoundNights(campaign, state.arc)) {
      ctx.other = hurt;
    }
    applyEffect(ctx, { wound: random.pick(WATCH_WOUNDS), who: 'other' });
  }
  // A night spent with nightmares leaves the watcher worn.
  if (
    night?.kind === 'nightmare' &&
    (outcome === 'failure' || outcome === 'critical-failure')
  ) {
    tire(ctx, actor, 1);
  }
  pushEntry(state, {
    kind: 'watch',
    act,
    actor,
    ...(ctx.other && { other: ctx.other }),
    ...(night && { night }),
    ...(stolen && { cost: stolen }),
    chosen: alone ? -1 : choice,
    roll,
    ...(rolls && { rolls }),
    chance: view.chance,
    outcome,
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  expire(state);
  if (overIfNobody(state)) return true;
  state.pending =
    night && nightAsks(night.kind) && state.members[actor].status === 'free'
      ? nightDecision(night.kind, act)
      : campDecision(state, campaign, act);
  return true;
};

/** Spec 021 stage 3: what a night asks of the watcher (two options, no roll). */
const NIGHT_OPTIONS: Partial<Record<NightKind, [string, string]>> = {
  visitor: ['share', 'send'],
  sleepless: ['sit', 'rest'],
  sign: ['follow', 'ignore'],
};

const nightDecision = (night: NightKind, act: Act): Decision => ({
  kind: 'night',
  night,
  act,
  options: (NIGHT_OPTIONS[night] ?? ['rest', 'rest']).map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

export const resolveNight = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const view = pending?.kind === 'night' ? pending.options[choice] : undefined;
  const watch = state.log.findLast((e) => e.kind === 'watch');
  if (pending?.kind !== 'night' || !view || !watch?.night || !watch.actor) {
    return false;
  }
  const ctx = contextFor(state, campaign, 'night');
  ctx.actor = watch.actor;
  if (watch.other) ctx.other = watch.other;
  const watcher = watch.actor;
  if (view.id === 'share') {
    // A stranger fed and warmed: the road talks kindly of the company, the stores a little less full.
    applyEffect(ctx, { supplies: -1 });
    applyEffect(ctx, { reputation: 1 });
  } else if (view.id === 'sit' && watch.other) {
    const value = addBond(state, watcher, watch.other, 1);
    ctx.applied.push({
      kind: 'bond',
      member: watcher,
      other: watch.other,
      value: value || 1,
    });
  } else if (view.id === 'rest') {
    tire(ctx, watcher, -state.members[watcher].fatigue);
  } else if (view.id === 'follow') {
    const look = createRandom(`${campaign.seed}:night:sign:${state.index}`);
    if (
      clueWanted(campaign, state, 'any') &&
      look.next() < T.nights.signClueChance
    ) {
      applyEffect(ctx, { clue: 'any' });
    } else {
      applyEffect(ctx, { wound: 'leg', who: 'actor' });
    }
  }
  pushEntry(state, {
    kind: 'night',
    act: pending.act,
    actor: watcher,
    ...(watch.other && { other: watch.other }),
    night: { ...watch.night, choice: view.id },
    chosen: choice,
    option: view.id,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  if (overIfNobody(state)) return true;
  state.pending = campDecision(state, campaign, pending.act);
  return true;
};

/** A clue found and not studied yet (stage 2): the vigil may look into it. */
const toStudy = (state: CampaignState, campaign: Campaign) =>
  rulesOf(campaign, state.arc) >= 2
    ? foundClues(campaign, state).find((id) => !state.studied.includes(id))
    : undefined;

const campDecision = (
  state: CampaignState,
  campaign: Campaign,
  act: Act,
): Decision => ({
  kind: 'camp',
  act,
  options: CAMP_ACTIONS.filter(
    (id) => id !== 'study' || !!toStudy(state, campaign),
  ).map((id, index) => ({
    index,
    id,
    modifiers: [],
    available: true,
  })),
});

export const resolveCamp = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const view = pending?.kind === 'camp' ? pending.options[choice] : undefined;
  if (!pending || pending.kind !== 'camp' || !view) return false;
  const act = pending.act;
  const ctx = contextFor(state, campaign, 'camp');
  const free = freeMembers(state);
  if (view.id === 'tend') {
    // The most hurt is tended: one wound or ailment; with nobody hurt, everyone rests.
    const hurt = (id: string) =>
      state.members[id].wounds.length + state.members[id].ailments.length;
    const patient = [...free].sort((a, b) => hurt(b) - hurt(a))[0];
    const m = patient ? state.members[patient] : undefined;
    if (m && m.wounds.length) {
      const wound = m.wounds.shift()!;
      ctx.applied.push({ kind: 'cure', wound, member: patient });
    } else if (m && m.ailments.length) {
      const ailment = m.ailments.shift()!;
      ctx.applied.push({ kind: 'cure', ailment: ailment.id, member: patient });
    } else {
      for (const id of free) tire(ctx, id, -state.members[id].fatigue);
    }
  } else if (view.id === 'study') {
    // Stage 2: the company goes over what it learned: one more fact, a firmer grip on it.
    const clue = toStudy(state, campaign);
    if (clue) {
      state.studied.push(clue);
      ctx.applied.push({ kind: 'clue', clue, studied: true });
    }
  } else {
    // Gear mended, boots dried, food gathered around the camp.
    for (const id of free) tire(ctx, id, -state.members[id].fatigue);
    applyEffect(ctx, { supplies: free.length });
  }
  pushEntry(state, {
    kind: 'camp',
    act,
    option: view.id,
    chosen: choice,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day: state.day,
  });
  state.index += 1;
  flush(ctx);
  state.vigil = undefined;
  startAct(state, campaign, act);
  return true;
};

// --- The point of no return (spec 020 stage 2, research R5) ---------------------------

export const noReturnDecision = (state: CampaignState): Decision => ({
  kind: 'noReturn',
  options: [
    { index: 0, id: 'strike', modifiers: [], available: true },
    {
      index: 1,
      id: 'prepare',
      modifiers: [],
      // Spec 021 stage 1: in a paced arc, the scheme bounds the waiting, not a count.
      available: state.pace
        ? state.pace.scheme < 3
        : state.prepared < T.prepareMax,
      ...(!state.pace &&
        state.prepared >= T.prepareMax && { reason: 'noReturn' }),
    },
  ],
});

/** Strike now (the vigil, then the confrontation), or prepare a little more while the adversary moves. */
export const resolveNoReturn = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const view = state.pending?.options[choice];
  if (state.pending?.kind !== 'noReturn' || !view?.available) return false;
  const ctx = contextFor(state, campaign, 'noReturn');
  const day = state.day;
  if (view.id === 'prepare') {
    passDays(ctx, T.prepareDays);
    applyEffect(ctx, { villain: T.prepareVillain });
    ctx.announced.push('prepare');
  }
  const preparing = view.id === 'prepare' && hasAdversary(campaign, state.arc);
  pushEntry(state, {
    kind: 'noReturn',
    option: view.id,
    chosen: choice,
    outcome: 'auto',
    effects: ctx.applied,
    index: state.index,
    day,
  });
  state.index += 1;
  state.clock += 1;
  flush(ctx);
  expire(state);
  if (overIfNobody(state)) return true;
  if (view.id === 'strike') {
    beginVigil(state, campaign, 'confrontation');
    return true;
  }
  state.prepared += 1;
  if (preparing) {
    makeMove(state, campaign);
    handMove(state, campaign);
  }
  drawSituation(state, campaign);
  return true;
};

/** A new act: the narrator says it, then its first situation. */
const startAct = (state: CampaignState, campaign: Campaign, act: Act) => {
  state.act = act;
  state.actStart = state.index;
  // Spec 020 stage 4: while the company camped, the adversary moved; the scheme goes on.
  if (act !== 'lead' && hasAdversary(campaign, state.arc)) {
    makeMove(state, campaign);
    handMove(state, campaign);
    // Spec 021 stage 1: in a paced arc, the scheme is told when its clock says so, not at each act.
    if (!state.pace) {
      announce(state, 'scheme', [], undefined, undefined, { act });
    }
  }
  if (act !== 'lead') announce(state, `act-${act}`);
  drawSituation(state, campaign);
};

/** Whether the arc has named one of the adversary's people yet (a scene or a move). */
const lieutenantNamed = (state: CampaignState) =>
  state.log.some((e) => e.lieutenant);

/** Spec 020 stage 4: the adversary's next move, told and applied (between acts, and on each "prepare more"). */
/**
 * Spec 023 stage 3: a source may leave a trace of the hidden hand (graded, fading with what is known); each new trace
 * may get the hand named (graded on the traces known, never certain). Never in the last arc against it.
 */
export const handHint = (ctx: Context, source: HandSource) => {
  const { state, campaign } = ctx;
  if (!hasHand(campaign, state.arc) || isFinalArc(campaign, state.arc)) return;
  // Spec 028: a written story's scenes tell of nobody but its own people; its end may.
  if (state.story && source !== 'villain') return;
  // Spec 029: its letter is found otherwise (`letterFound`).
  if (state.story && hasFinale(campaign, state.arc)) return;
  const hand = (state.hand ??= { hints: [], moves: 0 });
  const drawn = hintDrawn(
    campaign.seed,
    state.index,
    source,
    hand.hints.length,
  );
  if (!drawn) return;
  hand.hints.push({ ...drawn, arc: state.arc, index: state.index });
  const slowHand = hasLeadingRumours(campaign, state.arc);
  ctx.applied.push({ kind: 'hand', hint: drawn.kind, variant: drawn.variant });
  if (
    !hand.named &&
    happens(
      `${campaign.seed}:hand:name:${state.index}`,
      // Rules ≥ 26 (maintainer feedback: named at the first arc's end): the traces and the arcs already played.
      slowHand ? hand.hints.length + state.arc : hand.hints.length,
      (slowHand && CAMPAIGN.tuning.hand!.named) || CAMPAIGN.tuning.hand!.name,
    )
  ) {
    hand.named = { arc: state.arc, index: state.index };
    ctx.announced.push('hand-named');
  }
};

/** Spec 023 stage 3: once named, the next arc may be the last, against the hand (graded on what is known and time). */
export const finalDrawn = (
  campaign: Campaign,
  state: CampaignState,
  n: number,
): Arc | undefined => {
  const named = state.hand?.named;
  if (!named || PLOT_RULES < 25) return undefined;
  const known = state.hand!.hints.length + (n - 1 - named.arc);
  if (
    !happens(
      `${campaign.seed}:hand:final:${n}`,
      known,
      CAMPAIGN.tuning.hand!.final,
    )
  )
    return undefined;
  const hand = handOf(campaign);
  return { villainId: hand.id, goalId: handGoalOf(hand.id) };
};

/**
 * Spec 023 stage 3: where the adversary moves, a named hand may move too (a draw below certainty, so never more
 * often): it buys an ally, turns a town, frees a beaten lieutenant, or sends an agent (the scheme hurries).
 */
const handMove = (state: CampaignState, campaign: Campaign) => {
  if (state.story) return;
  if (!hasHand(campaign, state.arc) || isFinalArc(campaign, state.arc)) return;
  if (!state.hand?.named) return;
  const key = `${campaign.seed}:hand:move:${state.index}`;
  const random = createRandom(key);
  if (random.next() >= CAMPAIGN.tuning.hand!.move) return;
  const ally = allyCandidates(campaign, state)[0];
  const towns = [
    ...new Map(
      state.trail
        .filter((s) => s.place.kind === 'town')
        .map((s) => [placeKey(s.place), s.place] as const),
    ).values(),
  ].filter((p) => (state.marks.standing[placeKey(p)] ?? 0) > -2);
  const freed = Object.entries(state.lieutenants)
    .filter(([, fate]) => fate === 'beaten')
    .map(([id]) => id);
  const moves: HandMove[] = [
    ...(ally ? (['buyAlly'] as const) : []),
    ...(towns.length ? (['turnTown'] as const) : []),
    ...(freed.length ? (['freeFoe'] as const) : []),
    'agent',
  ];
  const move = random.pick(moves);
  const ctx = contextFor(state, campaign, `hand:${state.hand.moves}`);
  const extra: Partial<Entry> = {};
  let cast: string | undefined;
  if (move === 'buyAlly') {
    cast = ally.id;
    const was = state.attitudes[cast] ?? 0;
    state.attitudes[cast] = -2;
    ctx.applied.push({ kind: 'attitude', cast, value: -2, by: -2 - was });
  } else if (move === 'turnTown') {
    const place = random.pick(towns);
    const town = placeKey(place);
    const before = state.marks.standing[town] ?? 0;
    state.marks.standing[town] = before - 1;
    ctx.applied.push({ kind: 'standing', town, value: before - 1, by: -1 });
    extra.place = place;
  } else if (move === 'freeFoe') {
    const id = random.pick(freed);
    state.lieutenants[id] = 'escaped';
    extra.lieutenant = id;
  } else {
    applyEffect(ctx, { villain: 1 });
  }
  state.hand.moves += 1;
  announce(state, `hand-${move}`, ctx.applied, undefined, cast, extra);
  flush(ctx);
};

const makeMove = (state: CampaignState, campaign: Campaign) => {
  // Spec 028: in a written story, the adversary's answer is a scene; only the clock runs the same.
  if (state.story) {
    if (state.pace) noteMove(state.pace);
    return;
  }
  let move = moveFor(campaign, state, state.moves.length);
  // Before the confrontation, the company has at least heard of one of the adversary's people.
  if (
    state.act === 'confrontation' &&
    !lieutenantNamed(state) &&
    freeLieutenant(campaign, state)
  ) {
    move = 'lieutenant';
  }
  if (!move) return;
  if (!state.moves.includes(move)) state.moves.push(move);
  if (state.pace) noteMove(state.pace);
  const ctx = contextFor(state, campaign, `move:${state.moves.length}`);
  const extra: Partial<Entry> = { move };
  let cast: string | undefined;
  switch (move) {
    case 'lieutenant':
      extra.lieutenant = freeLieutenant(campaign, state);
      break;
    case 'closeTown':
      state.closedTown = townToClose(state);
      break;
    case 'hostage':
      cast = ctx.random.pick(hostageCandidates(campaign, state)).id;
      state.hostage = cast;
      break;
    case 'bounty':
      if (!state.companyStates.some((d) => d.id === 'hunted'))
        setDire(ctx, 'hunted');
      else applyEffect(ctx, { villain: 1 });
      break;
    case 'ally': {
      cast = allyCandidates(campaign, state)[0].id;
      const was = state.attitudes[cast] ?? 0;
      state.attitudes[cast] = -2;
      ctx.applied.push({ kind: 'attitude', cast, value: -2, by: -2 - was });
      break;
    }
    case 'ward':
      break;
  }
  announce(state, `move-${move}`, ctx.applied, undefined, cast, extra);
  flush(ctx);
};
