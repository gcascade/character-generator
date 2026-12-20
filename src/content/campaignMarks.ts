/**
 * Spec 020 stage 5 (research R9): marks, what outlives a scene. Lasting injuries, debts, favours, town standing, a
 * rival company and omens; each has a way in (an effect), a way back (a `when` condition), a place on the sheet or in
 * the journal, and a line in the epilogue. Marks live in the replayed state (`state.marks`), only in arcs with plot
 * rules ≥ 5; every draw comes from `${seed}:marks:${index}`.
 */
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  Effect,
  InjuryId,
  Marks,
  Modifier,
  OptionView,
  Place,
  SceneOption,
  PlaceKind,
  Situation,
  SituationWhen,
  StandingWord,
} from '../types/campaign';
import type { Skill } from '../types/arena';
import { placeKey } from './campaignAdversary';
import { rulesOf } from './campaignPlot';
import { CAMPAIGN } from './data';
import { G, happens } from './campaignGrades';
import { createRandom } from './random';
import { gratefulRival, outOfRace } from './campaignRivals';

const T = CAMPAIGN.tuning;

/** At most this many lasting injuries per member. */
export const MAX_INJURIES = 2;

export const emptyMarks = (): Marks => ({
  injuries: {},
  debts: [],
  favours: [],
  standing: {},
  rivals: [],
  omens: [],
  afflictions: {},
  regard: {},
  falls: {},
});

/** Arcs where marks are made and come back (plot rules ≥ 5). */
export const hasMarks = (campaign: Campaign, arc: number) =>
  rulesOf(campaign, arc) >= 5;

const markStream = (campaign: Campaign, state: CampaignState, key: string) =>
  createRandom(`${campaign.seed}:marks:${state.index}:${key}`);

const free = (state: CampaignState) =>
  state.order.filter((id) => state.members[id]?.status === 'free');

// --- Who a scene is about --------------------------------------------------------

/** The rival company still in the race (met and not beaten), if any. */
export const activeRival = (state: CampaignState) => {
  const last = state.marks.rivals.at(-1);
  return last && !outOfRace(last.fortune) ? last : undefined;
};

export const openDebts = (state: CampaignState) =>
  state.marks.debts.filter((d) => d.state === 'open');

export const openFavours = (state: CampaignState, way?: 'owed' | 'owing') =>
  state.marks.favours.filter((f) => !f.used && (!way || f.way === way));

/** The omen that foretold this scene, not fulfilled yet. */
export const omenFor = (state: CampaignState, situationId: string) =>
  state.marks.omens.find((o) => o.situationId === situationId && !o.fulfilled);

/** Situations whose effects make or settle a debt or a favour: they name a person (`{creditor}`). */
const usesKey = (situation: Situation, key: 'debt' | 'favour' | 'rival') =>
  Object.values(situation.nodes).some((node) =>
    node.options.some((o) =>
      Object.values(o.outcomes).some((r) => r?.effects.some((e) => key in e)),
    ),
  );

const PERSONS = new WeakMap<Situation, { person: boolean; rival: boolean }>();
const usesOf = (situation: Situation) => {
  let uses = PERSONS.get(situation);
  if (!uses) {
    uses = {
      person: usesKey(situation, 'debt') || usesKey(situation, 'favour'),
      rival: usesKey(situation, 'rival'),
    };
    PERSONS.set(situation, uses);
  }
  return uses;
};

/**
 * The person (`cast:<id>` or `creditor:<id>`), rival company and omen a scene starting now names. A debt or favour
 * coming back names its own person; a new one the scene's side character, else a content person the company has not
 * dealt with yet.
 */
export const sceneMarks = (
  state: CampaignState,
  campaign: Campaign,
  situation: Situation,
  cast: string | undefined,
): { creditor?: string; rival?: string; omen?: string } => {
  if (!hasMarks(campaign, state.arc)) return {};
  // Spec 024 (rules 28): the fight against the rival company names the company that won the lair.
  if (situation.rivalFight) return { rival: state.rivalLair?.rival };
  const when = situation.when ?? {};
  const uses = usesOf(situation);
  if (
    !uses.person &&
    !uses.rival &&
    !when.omen &&
    !when.debt &&
    !when.favour &&
    !when.rival
  )
    return {};
  const random = markStream(campaign, state, situation.id);
  let creditor: string | undefined;
  if (when.debt) creditor = openDebts(state)[0]?.creditor;
  else if (when.favour) creditor = openFavours(state, when.favour)[0]?.who;
  if (!creditor && uses.person) {
    if (cast) creditor = `cast:${cast}`;
    else {
      const known = new Set([
        ...state.marks.debts.map((d) => d.creditor),
        ...state.marks.favours.map((f) => f.who),
      ]);
      const fresh = CAMPAIGN.creditors.filter(
        (id) => !known.has(`creditor:${id}`),
      );
      creditor = `creditor:${random.pick(fresh.length ? fresh : CAMPAIGN.creditors)}`;
    }
  }
  let rival: string | undefined;
  if (when.rival === 'grateful') rival = gratefulRival(state)?.id;
  else if (when.rival || uses.rival) {
    rival = activeRival(state)?.id;
    if (!rival && uses.rival && (!when.rival || when.rival === 'none')) {
      const met = new Set(state.marks.rivals.map((r) => r.id));
      const fresh = CAMPAIGN.rivals.filter((id) => !met.has(id));
      rival = random.pick(fresh.length ? fresh : CAMPAIGN.rivals);
    }
  }
  const omen = when.omen ? omenFor(state, situation.id)?.id : undefined;
  return {
    ...(creditor && { creditor }),
    ...(rival && { rival }),
    ...(omen && { omen }),
  };
};

// --- Effects ---------------------------------------------------------------------

/** The town the company stands in (its key), if any. */
export const townKey = (state: CampaignState) => {
  const place = state.town?.place ?? state.place;
  return place.kind === 'town' ? placeKey(place) : undefined;
};

export type MarkScene = {
  actor?: string;
  other?: string;
  creditor?: string;
  rival?: string;
  situationId?: string;
};

export type MarkEffect = Extract<
  Effect,
  | { injury: unknown }
  | { debt: unknown }
  | { favour: unknown }
  | { standing: unknown }
  | { rival: unknown }
  | { omen: unknown }
>;

export const isMarkEffect = (effect: Effect): effect is MarkEffect =>
  'injury' in effect ||
  'debt' in effect ||
  'favour' in effect ||
  'standing' in effect ||
  'rival' in effect ||
  'omen' in effect;

/** Gives a member a lasting injury (never twice the same; at most `MAX_INJURIES` before rules 13). */
export const injure = (
  state: CampaignState,
  member: string,
  injury: InjuryId,
  situationId: string,
): AppliedEffect | undefined => {
  const list = (state.marks.injuries[member] ??= []);
  // Rules ≥ 13: no cap (each kind still only once); the chance of another fades with each one carried.
  const capped = (state.rules ?? 0) < 13 && list.length >= MAX_INJURIES;
  if (capped || list.some((i) => i.id === injury)) {
    return undefined;
  }
  list.push({ id: injury, arc: state.arc, situationId });
  return { kind: 'injury', member, injury };
};

/**
 * Applies a mark effect; returns what it did, with the gold it moved (a loan or a repayment) for the caller to
 * apply. Marks are only made in arcs with plot rules ≥ 5.
 */
export const applyMark = (
  state: CampaignState,
  campaign: Campaign,
  effect: MarkEffect,
  scene: MarkScene,
): { applied: AppliedEffect[]; gold?: number } => {
  if (!hasMarks(campaign, state.arc)) return { applied: [] };
  const marks = state.marks;
  if ('injury' in effect) {
    const member = effect.who === 'other' ? scene.other : scene.actor;
    if (!member || state.members[member]?.status !== 'free') {
      return { applied: [] };
    }
    const done = injure(state, member, effect.injury, scene.situationId ?? '');
    return { applied: done ? [done] : [] };
  }
  if ('debt' in effect) {
    if (effect.debt === 'small' || effect.debt === 'heavy') {
      if (!scene.creditor) return { applied: [] };
      const size = effect.debt;
      // Rules ≥ 13: the sums are drawn, larger as the campaign goes on, with an interest drawn too.
      const drawn =
        (state.rules ?? 0) >= 13
          ? (() => {
              const random = createRandom(
                `${campaign.seed}:marks:${state.index}:loan`,
              );
              const [low, high] = T.debtGold[size];
              const lent = Math.round(
                (low + random.next() * (high - low)) *
                  (1 + G().debtGrowth * state.arc),
              );
              const [i0, i1] = G().debtInterest;
              const owed = Math.round(lent * (i0 + random.next() * (i1 - i0)));
              return { lent, owed };
            })()
          : undefined;
      marks.debts.push({
        creditor: scene.creditor,
        size,
        arc: state.arc,
        state: 'open',
        ...drawn,
      });
      return {
        applied: [
          { kind: 'debt', creditor: scene.creditor, size, state: 'open' },
        ],
        gold: drawn?.lent ?? T.debtGold[size][0],
      };
    }
    const debt =
      openDebts(state).find((d) => d.creditor === scene.creditor) ??
      openDebts(state)[0];
    if (!debt) return { applied: [] };
    debt.state = effect.debt;
    return {
      applied: [
        {
          kind: 'debt',
          creditor: debt.creditor,
          size: debt.size,
          state: effect.debt,
        },
      ],
      ...(effect.debt === 'paid' && {
        gold: -Math.min(state.gold, debt.owed ?? T.debtGold[debt.size][1]),
      }),
    };
  }
  if ('favour' in effect) {
    if (effect.favour === 'owed' || effect.favour === 'owing') {
      if (!scene.creditor) return { applied: [] };
      marks.favours.push({
        who: scene.creditor,
        way: effect.favour,
        arc: state.arc,
      });
      return {
        applied: [{ kind: 'favour', who: scene.creditor, way: effect.favour }],
      };
    }
    const way = effect.favour === 'called' ? 'owed' : 'owing';
    const favour =
      openFavours(state, way).find((f) => f.who === scene.creditor) ??
      openFavours(state, way)[0];
    if (!favour) return { applied: [] };
    favour.used = true;
    return {
      applied: [{ kind: 'favour', who: favour.who, way, used: true }],
    };
  }
  if ('standing' in effect) {
    const town = townKey(state);
    if (!town || !effect.standing) return { applied: [] };
    const before = marks.standing[town] ?? 0;
    const value = Math.max(-2, Math.min(2, before + effect.standing));
    if (value === before) return { applied: [] };
    marks.standing[town] = value;
    return { applied: [{ kind: 'standing', town, value, by: value - before }] };
  }
  if ('rival' in effect) {
    const rival = scene.rival;
    if (!rival) return { applied: [] };
    // Rules ≥ 30: the grateful rival company has paid what it owed (the scene tells it).
    if (effect.rival === 'repaid') {
      const grateful = gratefulRival(state);
      if (grateful) grateful.repaid = true;
      return { applied: [] };
    }
    const known = marks.rivals.find((r) => r.id === rival);
    if (effect.rival === 'met') {
      // Rules ≥ 27: a company glimpsed from afar is met at last.
      if (known?.fortune === 'glimpsed') known.fortune = 'met';
      else if (known) return { applied: [] };
      else marks.rivals.push({ id: rival, fortune: 'met', arc: state.arc });
      return { applied: [{ kind: 'rival', rival, fortune: 'met' }] };
    }
    if (effect.rival === 'glimpsed') {
      if (known) return { applied: [] };
      marks.rivals.push({ id: rival, fortune: 'glimpsed', arc: state.arc });
    } else if (known) {
      if (outOfRace(known.fortune) || known.fortune === effect.rival) {
        return { applied: [] };
      }
      known.fortune = effect.rival;
    } else {
      marks.rivals.push({ id: rival, fortune: effect.rival, arc: state.arc });
    }
    return { applied: [{ kind: 'rival', rival, fortune: effect.rival }] };
  }
  // An omen: a sign told now, whose scene comes later (never twice the same in a campaign).
  const told = new Set(marks.omens.map((o) => o.id));
  const rules = rulesOf(campaign, state.arc);
  const fresh = Object.entries(CAMPAIGN.omens).filter(
    ([id, situationId]) =>
      !told.has(id) &&
      (effect.omen === 'any' || effect.omen === id) &&
      (situationById(situationId)?.since ?? 0) <= rules,
  );
  if (!fresh.length) return { applied: [] };
  const [id, situationId] = markStream(campaign, state, 'apply').pick(fresh);
  marks.omens.push({
    id,
    situationId,
    arc: state.arc,
    at: state.situations,
  });
  return { applied: [{ kind: 'omen', omen: id }] };
};

/** The omen of a scene now drawn comes true. */
export const fulfilOmen = (state: CampaignState, id: string) => {
  const omen = state.marks.omens.find((o) => o.id === id && !o.fulfilled);
  if (!omen) return undefined;
  omen.fulfilled = true;
  return { kind: 'omen', omen: id, fulfilled: true } as const;
};

// --- Ways back -------------------------------------------------------------------

const SITUATIONS = new Map(CAMPAIGN.situations.map((s) => [s.id, s]));
const situationById = (id: string) => SITUATIONS.get(id);

export const injuriesOf = (state: CampaignState, member: string) =>
  state.marks.injuries[member] ?? [];

/** Whether the marks a scene waits for are there now. */
export const markFits = (
  state: CampaignState,
  situation: Situation,
  when: SituationWhen,
  seed = '',
) => {
  if (when.debt && !openDebts(state).length) return false;
  if (when.favour && !openFavours(state, when.favour).length) return false;
  if (when.standing) {
    const word = standingOf(state, state.town?.place ?? state.place);
    if (
      word !== when.standing &&
      !(when.standing === 'cold' && word === 'barred')
    )
      return false;
  }
  if (when.rival) {
    const rival = activeRival(state);
    // Rules ≥ 27: an entrance needs no company in the race; a first meeting needs one glimpsed; the rest one met.
    if (when.rival === 'grateful') {
      if (!gratefulRival(state)) return false;
    } else if (when.rival === 'none') {
      if (rival) return false;
    } else if (when.rival === 'glimpsed') {
      if (rival?.fortune !== 'glimpsed') return false;
    } else if (
      !rival ||
      rival.fortune === 'glimpsed' ||
      (when.rival === 'ahead' && rival.fortune !== 'ahead')
    ) {
      return false;
    }
  }
  if (when.omen) {
    const omen = omenFor(state, situation.id);
    if (!omen) return false;
    const since = state.situations - omen.at;
    if (state.graded) {
      // Graded rules: the foretold scene grows likelier with each scene since, never at a set count.
      const key = `${seed}:omen:${omen.id}:${state.situations}`;
      if (!happens(key, since, G().omen)) return false;
    } else if (since < T.omenAfter) return false;
  }
  if (when.injury && !free(state).some((id) => injuriesOf(state, id).length)) {
    return false;
  }
  return true;
};

/** A member a personal scene may name: an injury scene names the injured. */
export const markMemberFits = (
  state: CampaignState,
  when: SituationWhen,
  id: string,
) => !when.injury || injuriesOf(state, id).length > 0;

/** Scenes that bring a mark back come first (×`markWeight`), a sworn enemy's revenge too (rules ≥ 5 only). */
export const markWeight = (situation: Situation) => {
  const when = situation.when;
  if (!when) return 1;
  return when.debt ||
    when.favour ||
    when.standing ||
    (when.rival && when.rival !== 'none') ||
    when.omen ||
    when.injury ||
    when.sworn
    ? T.markWeight
    : 1;
};

const WILD: readonly PlaceKind[] = ['forest', 'mountain', 'marsh'];

/** One more day on a wild road while a free member limps. */
export const limpDays = (state: CampaignState, kind: PlaceKind) =>
  WILD.includes(kind) &&
  free(state).some((id) => injuriesOf(state, id).some((i) => i.id === 'limp'))
    ? T.limpDays
    : 0;

/** What a member's lasting injuries do to a skill (source `injury`, told only after the roll). */
export const injuryModifiers = (
  state: CampaignState,
  member: string,
  skill: Skill,
): Modifier[] =>
  (state.marks.injuries[member]?.length ? injuriesOf(state, member) : [])
    .map((i) => T.injuryMalus[i.id]?.[skill] ?? 0)
    .filter((value) => value !== 0)
    .map((value) => ({ source: 'injury', value }));

export const standingValue = (state: CampaignState, place: Place) =>
  place.kind === 'town' ? (state.marks.standing[placeKey(place)] ?? 0) : 0;

/** A town's feeling for the company, in words. */
export const standingOf = (
  state: CampaignState,
  place: Place,
): StandingWord => {
  const value = standingValue(state, place);
  return value <= -2
    ? 'barred'
    : value < 0
      ? 'cold'
      : value > 0
        ? 'welcome'
        : 'neutral';
};

/** Prices in a town: lower where the company is welcome, higher where it is not. */
export const standingFactor = (state: CampaignState, place: Place) => {
  const value = standingValue(state, place);
  return 1 - T.standingPrice * value;
};

/** Every mark made in the campaign, counted (simulations). */
export const markKinds = (marks: Marks) => ({
  injury: Object.values(marks.injuries).flat().length,
  debt: marks.debts.length,
  favour: marks.favours.length,
  standing: Object.keys(marks.standing).length,
  rival: marks.rivals.length,
  omen: marks.omens.length,
});

/**
 * Favour options (like a clue's): shown in their partner's place only while someone owes the company a favour,
 * hidden otherwise; the count, order and look of the cards never tell which one it is.
 */
export const withFavourSlots = (
  state: CampaignState,
  options: readonly SceneOption[],
  views: OptionView[],
): OptionView[] => {
  if (!options.some((o) => o.favour)) return views;
  const owed = openFavours(state, 'owed').length > 0;
  return views.map((view, i) => {
    const option = options[i];
    if (option.favour) {
      const partner = options.findIndex((o) => o.id === option.replaces);
      return owed && partner >= 0
        ? { ...view, slot: partner }
        : { ...view, hidden: true, available: false, reason: 'hidden' };
    }
    return owed && options.some((o) => o.favour && o.replaces === option.id)
      ? { ...view, hidden: true, available: false, reason: 'hidden' }
      : view;
  });
};
