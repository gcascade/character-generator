/**
 * Spec 021 stage 4 (research R5): lasting afflictions that are not numbers. A member may carry phobias, handicaps,
 * vows, the blood curse or nightmares (no limit, never the same kind twice). An affliction weighs on the options whose
 * tags it reads: the bearer leads them only when nobody else can (blocked), keeps the worse of two rolls (burdened),
 * or breaks a vow by leading them. Some can be lifted by their own scenes; a scene first eases a deep one. Only in arcs
 * with plot rules ≥ 10. Pure: every draw takes a `Random` the caller seeds (`${seed}:affliction:${index}`).
 */
import type {
  Affliction,
  AfflictionHow,
  AfflictionKind,
  AfflictionTag,
  AppliedEffect,
  CampaignState,
  SceneOption,
} from '../types/campaign';
import { CAMPAIGN } from './data';
import { G } from './campaignGrades';
import type { Random } from './random';

export const AFFLICTIONS: readonly AfflictionKind[] = CAMPAIGN.afflictions;

export type AfflictionApplied = Extract<AppliedEffect, { kind: 'affliction' }>;

const BY_ID = new Map(AFFLICTIONS.map((kind) => [kind.id, kind]));

export const afflictionKind = (id: string) => BY_ID.get(id);

const SPEAK = new Set(['persuasion', 'deception', 'intimidation']);

const gives = (option: SceneOption) =>
  (['critical-success', 'success'] as const).some((o) =>
    option.outcomes[o]?.effects.some((e) => 'gold' in e && e.gold > 0),
  );

const TAGS = new WeakMap<SceneOption, readonly AfflictionTag[]>();

/** What an option asks of whoever leads it: its own tags, plus those its skill and approach imply. */
export const tagsOf = (option: SceneOption): readonly AfflictionTag[] => {
  let tags = TAGS.get(option);
  if (tags) return tags;
  const set = new Set<AfflictionTag>(option.tags ?? []);
  const skill = option.skill;
  if (skill && SPEAK.has(skill)) set.add('speak');
  if (skill === 'deception') set.add('lie');
  if (skill === 'ranged') {
    set.add('twoHands');
    set.add('sight');
  }
  if (skill === 'perception') set.add('sight');
  if (skill === 'magic' || skill === 'healing') set.add('blood');
  if (skill === 'melee' && option.approach === 'force') set.add('kill');
  if (gives(option)) set.add('gold');
  tags = [...set];
  TAGS.set(option, tags);
  return tags;
};

const open = (a: Affliction) =>
  a.overcome === undefined && a.broken === undefined;

/** Every affliction a member ever carried, lifted and broken ones included (titles, epilogue). */
export const everyAffliction = (state: CampaignState, member: string) =>
  state.marks.afflictions?.[member] ?? [];

/** The afflictions a member carries now. */
export const afflictionsOf = (state: CampaignState, member: string) =>
  everyAffliction(state, member).filter(open);

/** Whether anyone in the company carries an affliction now (a quick test before the per-option work). */
export const anyAfflicted = (state: CampaignState) =>
  Object.values(state.marks.afflictions ?? {}).some((list) => list.some(open));

export type Weight = {
  /** The affliction that keeps the member from leading (another leads, or they lead burdened). */
  blocks?: string;
  burdens?: string;
  /** A vow the member would break by leading. */
  breaks?: string;
};

/** How a member's afflictions weigh on an option's tags (the first of each sort). */
export const weightOn = (
  state: CampaignState,
  member: string,
  tags: readonly AfflictionTag[],
): Weight => {
  const weight: Weight = {};
  if (!tags.length) return weight;
  for (const affliction of afflictionsOf(state, member)) {
    const kind = afflictionKind(affliction.kind);
    if (!kind) continue;
    if (!weight.blocks && kind.blocks.some((t) => tags.includes(t))) {
      weight.blocks = kind.id;
    }
    if (!weight.burdens && kind.burdens.some((t) => tags.includes(t))) {
      weight.burdens = kind.id;
    }
    if (!weight.breaks && kind.breaks?.some((t) => tags.includes(t))) {
      weight.breaks = kind.id;
    }
  }
  return weight;
};

/** 0: free to lead, 1: blocked (leads burdened if nobody else can), 2: would break a vow. */
export const tierOf = (weight: Weight) =>
  weight.breaks ? 2 : weight.blocks ? 1 : 0;

/** Kinds of a family (or the kind itself) the member does not carry yet and never carried. */
const fresh = (
  state: CampaignState,
  member: string,
  kindOrFamily: string,
): AfflictionKind[] => {
  const carried = new Set(everyAffliction(state, member).map((a) => a.kind));
  const kind = afflictionKind(kindOrFamily);
  const pool = kind
    ? [kind]
    : AFFLICTIONS.filter((k) => k.family === kindOrFamily);
  return pool.filter((k) => !carried.has(k.id));
};

/** How deep an affliction has sunk (0: not deep). */
export const depthOf = (affliction: Affliction) =>
  affliction.depth ?? (affliction.deep ? 1 : 0);

/** Rules ≥ 13: a deep affliction may sink deeper, less likely each time (before: never more than once). */
const deepensAgain = (state: CampaignState, held: Affliction, random: Random) =>
  (state.rules ?? 0) >= 13 && random.next() < G().deepFade ** depthOf(held);

const deepen = (state: CampaignState, held: Affliction) => {
  if ((state.rules ?? 0) >= 13) held.depth = depthOf(held) + 1;
  held.deep = true;
};

const told = (
  member: string,
  affliction: string,
  how: AfflictionHow,
): AfflictionApplied => ({ kind: 'affliction', member, affliction, how });

/**
 * Gives a member an affliction: a kind, or one of a family drawn among those never carried. A kind already carried
 * deepens instead (once before rules 13, ever less likely since); a kind lifted or broken before never comes back.
 */
export const gainAffliction = (
  state: CampaignState,
  member: string,
  kindOrFamily: string,
  index: number,
  random: Random,
): AfflictionApplied | undefined => {
  const list = (state.marks.afflictions[member] ??= []);
  const kind = afflictionKind(kindOrFamily);
  if (kind) {
    const held = list.find((a) => a.kind === kind.id);
    if (held) {
      if (!open(held)) return undefined;
      if (held.deep && !deepensAgain(state, held, random)) return undefined;
      deepen(state, held);
      return told(member, kind.id, 'deepened');
    }
  }
  const choices = fresh(state, member, kindOrFamily);
  if (!choices.length) {
    // Every kind of the family is carried: one of them deepens.
    const deeper = list.filter(
      (a) =>
        open(a) &&
        (!a.deep || (state.rules ?? 0) >= 13) &&
        afflictionKind(a.kind)?.family === kindOrFamily,
    );
    if (!deeper.length) return undefined;
    const held = random.pick(deeper);
    if (held.deep && !deepensAgain(state, held, random)) return undefined;
    deepen(state, held);
    return told(member, held.kind, 'deepened');
  }
  const chosen = choices.length === 1 ? choices[0] : random.pick(choices);
  list.push({ kind: chosen.id, arc: state.arc, since: index });
  return told(member, chosen.id, 'gained');
};

/** A scene won against an affliction: a deep one eases, else it is lifted (handicaps never go). */
export const easeAffliction = (
  state: CampaignState,
  member: string,
  kind: string,
  index: number,
): AfflictionApplied | undefined => {
  const held = afflictionsOf(state, member).find((a) => a.kind === kind);
  if (!held || !afflictionKind(kind)?.overcome) return undefined;
  if ((held.depth ?? 0) > 1) {
    held.depth! -= 1;
    return told(member, kind, 'eased');
  }
  if (held.deep) {
    delete held.deep;
    delete held.depth;
    return told(member, kind, 'eased');
  }
  held.overcome = index;
  return told(member, kind, 'overcome');
};

/** A vow broken by leading what it forbids: it no longer binds. */
export const breakVow = (
  state: CampaignState,
  member: string,
  kind: string,
  index: number,
): AfflictionApplied | undefined => {
  const held = afflictionsOf(state, member).find((a) => a.kind === kind);
  if (!held) return undefined;
  held.broken = index;
  return told(member, kind, 'broke');
};

/** Whether an affliction matches a scene's condition (a kind id or a family) and can be lifted. */
const matches = (affliction: Affliction, wanted: string) => {
  const kind = afflictionKind(affliction.kind);
  return (
    !!kind && kind.overcome && (kind.id === wanted || kind.family === wanted)
  );
};

/** The affliction a scene `when.affliction` is about for this member, if they carry one. */
export const sceneAffliction = (
  state: CampaignState,
  member: string,
  wanted: string,
) => afflictionsOf(state, member).find((a) => matches(a, wanted))?.kind;

/** Members a scene about this affliction may name. */
export const bearers = (
  state: CampaignState,
  members: readonly string[],
  wanted: string,
) => members.filter((id) => sceneAffliction(state, id, wanted) !== undefined);

/** Afflictions lifted in the campaign (titles and epilogues). */
export const overcomeBy = (state: CampaignState, member: string) =>
  everyAffliction(state, member).filter((a) => a.overcome !== undefined);

/** The fears an option shows (the phobias whose tags it carries). */
export const fearsOf = (option: SceneOption) => {
  const tags = tagsOf(option);
  return AFFLICTIONS.filter(
    (k) => k.family === 'phobia' && k.blocks.some((t) => tags.includes(t)),
  ).map((k) => k.id);
};
